import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
	emailVerificationTokens,
	passwordResetTokens,
	sessions,
	users,
} from "@starter/shared/schemas/index.js";
import * as argon2 from "argon2";
import { and, eq, gt, isNull } from "drizzle-orm";
import type { Database } from "../../db/index.js";

const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
const RESET_TOKEN_DURATION_MS = 60 * 60 * 1000;
const VERIFICATION_TOKEN_DURATION_MS = 24 * 60 * 60 * 1000;

function hashToken(token: string): string {
	return createHash("sha256").update(token).digest("hex");
}

interface RegisterInput {
	email: string;
	password: string;
	name: string;
	phone?: string;
}

export class AuthService {
	constructor(private db: Database) {}

	async createSession(userId: string): Promise<{ sessionId: string; expiresAt: Date }> {
		const sessionId = randomUUID();
		const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
		await this.db.insert(sessions).values({ id: sessionId, userId, expiresAt });
		return { sessionId, expiresAt };
	}

	async register(data: RegisterInput) {
		const existing = await this.db
			.select({ id: users.id })
			.from(users)
			.where(eq(users.email, data.email.toLowerCase()))
			.limit(1);

		if (existing.length > 0) {
			throw { statusCode: 409, message: "Ya existe una cuenta con este correo" };
		}

		const passwordHash = await argon2.hash(data.password);

		const [user] = await this.db
			.insert(users)
			.values({
				email: data.email.toLowerCase(),
				passwordHash,
				name: data.name,
				phone: data.phone ?? null,
			})
			.returning({
				id: users.id,
				email: users.email,
				name: users.name,
				role: users.role,
				phone: users.phone,
				avatarUrl: users.avatarUrl,
				emailVerified: users.emailVerified,
				createdAt: users.createdAt,
			});

		const session = await this.createSession(user.id);
		return { user, session };
	}

	async login(email: string, password: string) {
		const [user] = await this.db
			.select({
				id: users.id,
				email: users.email,
				name: users.name,
				role: users.role,
				phone: users.phone,
				avatarUrl: users.avatarUrl,
				emailVerified: users.emailVerified,
				passwordHash: users.passwordHash,
				createdAt: users.createdAt,
			})
			.from(users)
			.where(eq(users.email, email.toLowerCase()))
			.limit(1);

		if (!user?.passwordHash) {
			throw { statusCode: 401, message: "Credenciales invalidas" };
		}

		const valid = await argon2.verify(user.passwordHash, password);
		if (!valid) throw { statusCode: 401, message: "Credenciales invalidas" };

		const session = await this.createSession(user.id);
		const { passwordHash: _, ...safeUser } = user;
		return { user: safeUser, session };
	}

	async loginWithGoogle(googleUser: { email: string; name: string; picture?: string }) {
		const email = googleUser.email.toLowerCase();

		const [existing] = await this.db
			.select({
				id: users.id,
				email: users.email,
				name: users.name,
				role: users.role,
				phone: users.phone,
				avatarUrl: users.avatarUrl,
				emailVerified: users.emailVerified,
				createdAt: users.createdAt,
			})
			.from(users)
			.where(eq(users.email, email))
			.limit(1);

		if (existing) {
			const session = await this.createSession(existing.id);
			return { user: existing, session };
		}

		const [newUser] = await this.db
			.insert(users)
			.values({
				email,
				passwordHash: null,
				name: googleUser.name,
				role: "user",
				emailVerified: true,
				avatarUrl: googleUser.picture ?? null,
			})
			.returning({
				id: users.id,
				email: users.email,
				name: users.name,
				role: users.role,
				phone: users.phone,
				avatarUrl: users.avatarUrl,
				emailVerified: users.emailVerified,
				createdAt: users.createdAt,
			});

		const session = await this.createSession(newUser.id);
		return { user: newUser, session };
	}

	async logout(sessionId: string): Promise<void> {
		await this.db.delete(sessions).where(eq(sessions.id, sessionId));
	}

	async getMe(userId: string) {
		const [user] = await this.db
			.select({
				id: users.id,
				email: users.email,
				name: users.name,
				role: users.role,
				phone: users.phone,
				avatarUrl: users.avatarUrl,
				emailVerified: users.emailVerified,
				createdAt: users.createdAt,
				passwordHash: users.passwordHash,
			})
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);

		if (!user) throw { statusCode: 404, message: "Usuario no encontrado" };

		const { passwordHash, ...safeUser } = user;
		return { ...safeUser, hasPassword: !!passwordHash };
	}

	async deleteAccount(userId: string, password?: string): Promise<void> {
		const [user] = await this.db
			.select({ id: users.id, passwordHash: users.passwordHash })
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);

		if (!user) throw { statusCode: 404, message: "Usuario no encontrado" };

		if (user.passwordHash) {
			if (!password) throw { statusCode: 400, message: "Debes confirmar tu password" };
			const valid = await argon2.verify(user.passwordHash, password);
			if (!valid) throw { statusCode: 401, message: "Password incorrecto" };
		}

		await this.db.delete(sessions).where(eq(sessions.userId, userId));
		await this.db.delete(users).where(eq(users.id, userId));
	}

	async setPassword(userId: string, newPassword: string, currentPassword?: string) {
		const [user] = await this.db
			.select({ id: users.id, passwordHash: users.passwordHash })
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);

		if (!user) throw { statusCode: 404, message: "Usuario no encontrado" };

		if (user.passwordHash) {
			if (!currentPassword) {
				throw { statusCode: 400, message: "Debes proporcionar tu contraseña actual" };
			}
			const valid = await argon2.verify(user.passwordHash, currentPassword);
			if (!valid) throw { statusCode: 401, message: "Contraseña actual incorrecta" };
		}

		const newHash = await argon2.hash(newPassword);
		await this.db.update(users).set({ passwordHash: newHash }).where(eq(users.id, userId));

		return {
			message: user.passwordHash
				? "Contraseña actualizada exitosamente"
				: "Contraseña configurada exitosamente",
		};
	}

	async forgotPassword(email: string): Promise<{ token: string; name: string } | null> {
		const [user] = await this.db
			.select({ id: users.id, name: users.name, passwordHash: users.passwordHash })
			.from(users)
			.where(eq(users.email, email.toLowerCase()))
			.limit(1);

		if (!user?.passwordHash) return null;

		const token = randomBytes(32).toString("hex");
		const tokenHash = hashToken(token);
		const expiresAt = new Date(Date.now() + RESET_TOKEN_DURATION_MS);

		await this.db.insert(passwordResetTokens).values({ userId: user.id, tokenHash, expiresAt });

		return { token, name: user.name };
	}

	async resetPassword(email: string, token: string, newPassword: string): Promise<void> {
		const tokenHash = hashToken(token);

		const [user] = await this.db
			.select({ id: users.id })
			.from(users)
			.where(eq(users.email, email.toLowerCase()))
			.limit(1);

		if (!user) throw { statusCode: 400, message: "Token invalido o expirado" };

		const [tokenRow] = await this.db
			.select({ id: passwordResetTokens.id })
			.from(passwordResetTokens)
			.where(
				and(
					eq(passwordResetTokens.userId, user.id),
					eq(passwordResetTokens.tokenHash, tokenHash),
					gt(passwordResetTokens.expiresAt, new Date()),
					isNull(passwordResetTokens.usedAt),
				),
			)
			.limit(1);

		if (!tokenRow) throw { statusCode: 400, message: "Token invalido o expirado" };

		const newHash = await argon2.hash(newPassword);
		await this.db.update(users).set({ passwordHash: newHash }).where(eq(users.id, user.id));
		await this.db
			.update(passwordResetTokens)
			.set({ usedAt: new Date() })
			.where(eq(passwordResetTokens.id, tokenRow.id));
		await this.db.delete(sessions).where(eq(sessions.userId, user.id));
	}

	async generateVerificationToken(userId: string): Promise<string> {
		const token = randomBytes(32).toString("hex");
		const tokenHash = hashToken(token);
		const expiresAt = new Date(Date.now() + VERIFICATION_TOKEN_DURATION_MS);

		await this.db.insert(emailVerificationTokens).values({ userId, tokenHash, expiresAt });

		return token;
	}

	async verifyEmail(email: string, token: string): Promise<void> {
		const tokenHash = hashToken(token);

		const [user] = await this.db
			.select({ id: users.id, emailVerified: users.emailVerified })
			.from(users)
			.where(eq(users.email, email.toLowerCase()))
			.limit(1);

		if (!user) throw { statusCode: 400, message: "Token invalido o expirado" };
		if (user.emailVerified) throw { statusCode: 400, message: "Este email ya fue verificado" };

		const [tokenRow] = await this.db
			.select({ id: emailVerificationTokens.id })
			.from(emailVerificationTokens)
			.where(
				and(
					eq(emailVerificationTokens.userId, user.id),
					eq(emailVerificationTokens.tokenHash, tokenHash),
					gt(emailVerificationTokens.expiresAt, new Date()),
					isNull(emailVerificationTokens.usedAt),
				),
			)
			.limit(1);

		if (!tokenRow) throw { statusCode: 400, message: "Token invalido o expirado" };

		await this.db.update(users).set({ emailVerified: true }).where(eq(users.id, user.id));
		await this.db
			.update(emailVerificationTokens)
			.set({ usedAt: new Date() })
			.where(eq(emailVerificationTokens.id, tokenRow.id));
	}

	async resendVerification(userId: string): Promise<{ token: string; email: string; name: string }> {
		const [user] = await this.db
			.select({
				id: users.id,
				email: users.email,
				name: users.name,
				emailVerified: users.emailVerified,
			})
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);

		if (!user) throw { statusCode: 404, message: "Usuario no encontrado" };
		if (user.emailVerified) throw { statusCode: 400, message: "Tu email ya esta verificado" };

		await this.db
			.update(emailVerificationTokens)
			.set({ usedAt: new Date() })
			.where(
				and(eq(emailVerificationTokens.userId, userId), isNull(emailVerificationTokens.usedAt)),
			);

		const token = await this.generateVerificationToken(userId);
		return { token, email: user.email, name: user.name };
	}
}
