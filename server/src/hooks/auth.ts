import { sessions, users } from "@starter/shared/schemas/index.js";
import { eq } from "drizzle-orm";
import type { FastifyReply, FastifyRequest } from "fastify";

/**
 * Hook preHandler que verifica la sesion del usuario.
 * Lee el session_id de la cookie y busca la sesion en la DB.
 * Si es valida, inyecta `request.user` con los datos basicos.
 */
export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
	const sessionId = request.cookies.session_id;

	if (!sessionId) {
		return reply.unauthorized("Se requiere autenticacion");
	}

	const result = await request.server.db
		.select({
			sessionId: sessions.id,
			expiresAt: sessions.expiresAt,
			userId: users.id,
			email: users.email,
			name: users.name,
			role: users.role,
		})
		.from(sessions)
		.innerJoin(users, eq(sessions.userId, users.id))
		.where(eq(sessions.id, sessionId))
		.limit(1);

	const session = result[0];

	if (!session || new Date(session.expiresAt) < new Date()) {
		return reply.unauthorized("Sesion invalida o expirada");
	}

	request.user = {
		id: session.userId,
		email: session.email,
		name: session.name,
		role: session.role,
	};
}

/**
 * Hook preHandler que requiere rol de agente.
 * Debe usarse DESPUES de requireAuth.
 */
export async function requireAgent(request: FastifyRequest, reply: FastifyReply) {
	if (request.user?.role !== "agent") {
		return reply.forbidden("Solo agentes pueden acceder a este recurso");
	}
}

/**
 * Hook preHandler que requiere rol de admin.
 * Debe usarse DESPUES de requireAuth.
 */
export async function requireAdmin(request: FastifyRequest, reply: FastifyReply) {
	if (request.user?.role !== "admin") {
		return reply.forbidden("Solo administradores pueden acceder a este recurso");
	}
}
