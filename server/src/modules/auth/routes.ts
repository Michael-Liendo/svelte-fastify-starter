import { randomBytes } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { requireAuth } from "../../hooks/auth.js";
import { authRateLimit, emailRateLimit } from "../../plugins/rate-limit.js";
import {
	deleteAccountSchema,
	forgotPasswordSchema,
	loginSchema,
	logoutSchema,
	meSchema,
	registerSchema,
	resendVerificationSchema,
	resetPasswordSchema,
	setPasswordSchema,
	verifyEmailSchema,
} from "./schemas.js";
import { AuthService } from "./service.js";

const SESSION_COOKIE_OPTIONS = {
	httpOnly: true,
	secure: process.env.NODE_ENV === "production",
	sameSite: "lax" as const,
	path: "/",
};

export async function authRoutes(fastify: FastifyInstance) {
	const authService = new AuthService(fastify.db);

	fastify.post("/login", { schema: loginSchema, ...authRateLimit }, async (request, reply) => {
		const { email, password } = request.body as { email: string; password: string };
		const { user, session } = await authService.login(email, password);

		reply.setCookie("session_id", session.sessionId, {
			...SESSION_COOKIE_OPTIONS,
			expires: session.expiresAt,
		});

		return { user };
	});

	fastify.post(
		"/register",
		{ schema: registerSchema, ...authRateLimit },
		async (request, reply) => {
			const body = request.body as {
				email: string;
				password: string;
				name: string;
				phone?: string;
			};

			const { user, session } = await authService.register(body);

			reply.setCookie("session_id", session.sessionId, {
				...SESSION_COOKIE_OPTIONS,
				expires: session.expiresAt,
			});

			fastify.email.sendWelcome(body.email, body.name).catch(() => {});
			authService
				.generateVerificationToken(user.id)
				.then((token) => fastify.email.sendEmailVerification(body.email, body.name, token))
				.catch((err) => {
					fastify.log.error({ err, email: body.email }, "Error al enviar email de verificacion");
				});

			return reply.code(201).send({ user });
		},
	);

	fastify.post(
		"/logout",
		{ schema: logoutSchema, preHandler: [requireAuth] },
		async (request, reply) => {
			const sessionId = request.cookies.session_id;
			if (sessionId) await authService.logout(sessionId);
			reply.clearCookie("session_id", { path: "/" });
			return { message: "Sesion cerrada exitosamente" };
		},
	);

	fastify.get("/me", { schema: meSchema, preHandler: [requireAuth] }, async (request) => {
		const user = await authService.getMe(request.user!.id);
		return { user };
	});

	fastify.patch(
		"/password",
		{ schema: setPasswordSchema, preHandler: [requireAuth] },
		async (request) => {
			const { currentPassword, newPassword } = request.body as {
				currentPassword?: string;
				newPassword: string;
			};
			return authService.setPassword(request.user!.id, newPassword, currentPassword);
		},
	);

	fastify.delete(
		"/account",
		{ schema: deleteAccountSchema, preHandler: [requireAuth] },
		async (request, reply) => {
			const { password } = (request.body as { password?: string }) ?? {};
			await authService.deleteAccount(request.user!.id, password);
			reply.clearCookie("session_id", { path: "/" });
			return { message: "Cuenta eliminada exitosamente" };
		},
	);

	fastify.post(
		"/verify-email",
		{ schema: verifyEmailSchema, ...emailRateLimit },
		async (request) => {
			const { email, token } = request.body as { email: string; token: string };
			await authService.verifyEmail(email, token);
			return { message: "Email verificado exitosamente" };
		},
	);

	fastify.post(
		"/resend-verification",
		{ schema: resendVerificationSchema, preHandler: [requireAuth], ...emailRateLimit },
		async (request) => {
			const { token, email, name } = await authService.resendVerification(request.user!.id);
			fastify.email.sendEmailVerification(email, name, token).catch((err) => {
				fastify.log.error({ err, email }, "Error al reenviar verificacion");
			});
			return { message: "Email de verificacion reenviado" };
		},
	);

	fastify.post(
		"/forgot-password",
		{ schema: forgotPasswordSchema, ...authRateLimit },
		async (request) => {
			const { email } = request.body as { email: string };
			const result = await authService.forgotPassword(email);
			if (result) {
				fastify.email.sendPasswordReset(email, result.name, result.token).catch((err) => {
					fastify.log.error({ err, email }, "Error al enviar recuperacion de contrasena");
				});
			}
			return { message: "Si el email existe, recibiras instrucciones para recuperar tu contrasena" };
		},
	);

	fastify.post(
		"/reset-password",
		{ schema: resetPasswordSchema, ...emailRateLimit },
		async (request) => {
			const { email, token, newPassword } = request.body as {
				email: string;
				token: string;
				newPassword: string;
			};
			await authService.resetPassword(email, token, newPassword);
			return { message: "Contrasena actualizada. Ya puedes iniciar sesion." };
		},
	);

	// ── Google OAuth ──────────────────────────────────────────────

	fastify.get("/google", async (request, reply) => {
		const { GOOGLE_CLIENT_ID, SERVER_URL } = fastify.config;

		if (!GOOGLE_CLIENT_ID) {
			throw { statusCode: 501, message: "Google OAuth no esta configurado" };
		}

		const state = randomBytes(32).toString("hex");

		reply.setCookie("oauth_state", state, {
			httpOnly: true,
			secure: process.env.NODE_ENV === "production",
			sameSite: "lax",
			path: "/",
			maxAge: 600,
		});

		const params = new URLSearchParams({
			client_id: GOOGLE_CLIENT_ID,
			redirect_uri: `${SERVER_URL}/api/v1/auth/google/callback`,
			response_type: "code",
			scope: "openid email profile",
			state,
			access_type: "offline",
			prompt: "select_account",
		});

		return reply.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
	});

	fastify.get("/google/callback", async (request, reply) => {
		const { CLIENT_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SERVER_URL } = fastify.config;
		const query = request.query as { code?: string; state?: string; error?: string };

		const redirectWithError = (msg: string) =>
			reply.redirect(`${CLIENT_URL}/auth/callback?error=${encodeURIComponent(msg)}`);

		if (query.error) return redirectWithError(query.error);
		if (!query.code || !query.state) return redirectWithError("Faltan parametros de Google");

		const savedState = request.cookies.oauth_state;
		if (!savedState || savedState !== query.state) return redirectWithError("Estado OAuth invalido");

		reply.clearCookie("oauth_state", { path: "/" });

		const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({
				code: query.code,
				client_id: GOOGLE_CLIENT_ID,
				client_secret: GOOGLE_CLIENT_SECRET,
				redirect_uri: `${SERVER_URL}/api/v1/auth/google/callback`,
				grant_type: "authorization_code",
			}).toString(),
		});

		if (!tokenResponse.ok) return redirectWithError("Error al autenticar con Google");

		const { access_token } = (await tokenResponse.json()) as { access_token: string };

		const userInfoResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
			headers: { Authorization: `Bearer ${access_token}` },
		});

		if (!userInfoResponse.ok) return redirectWithError("Error al obtener datos de Google");

		const googleUser = (await userInfoResponse.json()) as {
			email: string;
			name: string;
			picture?: string;
		};

		if (!googleUser.email) return redirectWithError("Google no proporcionó un email");

		const { session } = await authService.loginWithGoogle({
			email: googleUser.email,
			name: googleUser.name || googleUser.email.split("@")[0],
			picture: googleUser.picture,
		});

		reply.setCookie("session_id", session.sessionId, {
			...SESSION_COOKIE_OPTIONS,
			expires: session.expiresAt,
		});

		return reply.redirect(`${CLIENT_URL}/auth/callback?success=true`);
	});
}
