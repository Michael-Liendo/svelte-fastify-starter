import type { FastifyInstance } from "fastify";
import Fastify from "fastify";
// Modules
import authModule from "./modules/auth/index.js";
import cookiePlugin from "./plugins/cookie.js";
import corsPlugin from "./plugins/cors.js";
import dbPlugin from "./plugins/db.js";
import emailPlugin from "./plugins/email.js";
// Plugins
import envPlugin from "./plugins/env.js";
import rateLimitPlugin from "./plugins/rate-limit.js";
import sensiblePlugin from "./plugins/sensible.js";
import swaggerPlugin from "./plugins/swagger.js";
import uploadPlugin from "./plugins/upload.js";

export async function buildApp(): Promise<FastifyInstance> {
	const fastify = Fastify({
		logger: {
			level: "info",
			transport:
				process.env.NODE_ENV !== "production"
					? { target: "pino-pretty", options: { colorize: true } }
					: undefined,
		},
	});

	// 1. Env first so config is available everywhere
	await fastify.register(envPlugin);

	// 2. Infrastructure plugins
	await fastify.register(sensiblePlugin);
	await fastify.register(rateLimitPlugin);
	await fastify.register(cookiePlugin);
	await fastify.register(corsPlugin);
	await fastify.register(swaggerPlugin);

	// 3. Database
	await fastify.register(dbPlugin);

	// 4. Email (Resend)
	await fastify.register(emailPlugin);

	// 5. File upload (Cloudflare R2)
	await fastify.register(uploadPlugin);

	// ── Health check ──
	fastify.get("/health", async () => {
		return { status: "ok", timestamp: new Date().toISOString() };
	});

	// ── Feature modules ──
	await fastify.register(
		async (api) => {
			api.register(authModule, { prefix: "/auth" });
			// Add new modules here
		},
		{ prefix: "/api/v1" },
	);

	return fastify;
}
