import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { EmailService } from "../services/email.js";

/**
 * Plugin que registra el EmailService como decorator `fastify.email`.
 * Se envuelve con fastify-plugin para que sea accesible en toda la app.
 *
 * Si no hay RESEND_API_KEY configurada, el servicio opera en modo mock
 * (solo loguea en consola, no envia emails reales).
 */
const emailPlugin: FastifyPluginAsync = async (fastify) => {
	const apiKey = fastify.config.RESEND_API_KEY || undefined;
	const from = fastify.config.EMAIL_FROM || "Visitalo <noreply@visitalo.app>";

	const emailService = new EmailService(apiKey, from, fastify.log);

	fastify.decorate("email", emailService);
};

export default fp(emailPlugin, {
	name: "email",
	dependencies: ["@fastify/env"],
});
