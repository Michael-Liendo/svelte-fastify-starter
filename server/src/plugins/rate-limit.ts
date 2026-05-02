import rateLimit from "@fastify/rate-limit";
import fp from "fastify-plugin";
import { getClientIP } from "../utils/clientIp.js";

/**
 * Plugin de rate limiting global.
 *
 * Aplica un limite por defecto de 100 req/min por IP.
 * Usa getClientIP() para resolver la IP real del cliente detras de Cloudflare/proxies.
 * Los modulos individuales pueden aplicar limites mas estrictos
 * usando `config.rateLimit` en las opciones de ruta.
 */
export default fp(async (fastify) => {
	await fastify.register(rateLimit, {
		max: 100,
		timeWindow: "1 minute",
		keyGenerator: (request) => getClientIP(request),
		errorResponseBuilder: (_request, context) => ({
			statusCode: 429,
			error: "Too Many Requests",
			message: `Has excedido el limite de solicitudes. Intenta de nuevo en ${Math.ceil(context.ttl / 1000)} segundos.`,
		}),
		addHeadersOnExceeding: {
			"x-ratelimit-limit": true,
			"x-ratelimit-remaining": true,
			"x-ratelimit-reset": true,
		},
		addHeaders: {
			"x-ratelimit-limit": true,
			"x-ratelimit-remaining": true,
			"x-ratelimit-reset": true,
			"retry-after": true,
		},
	});
});

// ── Rate limit presets reutilizables por los modulos ──

/** Auth: 10 req / 15 min — proteccion contra fuerza bruta */
export const authRateLimit = {
	config: {
		rateLimit: {
			max: 10,
			timeWindow: "15 minutes",
			errorResponseBuilder: () => ({
				statusCode: 429,
				error: "Too Many Requests",
				message:
					"Demasiados intentos de autenticacion. Por seguridad, intenta de nuevo en 15 minutos.",
			}),
		},
	},
};

/** Email (verificacion, reenvio): 5 req / hora */
export const emailRateLimit = {
	config: {
		rateLimit: {
			max: 5,
			timeWindow: "1 hour",
			errorResponseBuilder: () => ({
				statusCode: 429,
				error: "Too Many Requests",
				message: "Has excedido el limite de solicitudes de email. Intenta de nuevo en una hora.",
			}),
		},
	},
};

/** Upload (presign, confirm): 20 req / hora */
export const uploadRateLimit = {
	config: {
		rateLimit: {
			max: 20,
			timeWindow: "1 hour",
			errorResponseBuilder: () => ({
				statusCode: 429,
				error: "Too Many Requests",
				message: "Has excedido el limite de uploads. Intenta de nuevo en una hora.",
			}),
		},
	},
};

/** Analytics (property views): 30 req / min por IP */
export const analyticsRateLimit = {
	config: {
		rateLimit: {
			max: 30,
			timeWindow: "1 minute",
			errorResponseBuilder: () => ({
				statusCode: 429,
				error: "Too Many Requests",
				message: "Demasiadas solicitudes de analitica. Intenta de nuevo en un minuto.",
			}),
		},
	},
};

/** Generacion de contenido IA: 10 req / hora */
export const aiGenerationRateLimit = {
	config: {
		rateLimit: {
			max: 10,
			timeWindow: "1 hour",
			errorResponseBuilder: () => ({
				statusCode: 429,
				error: "Too Many Requests",
				message: "Has excedido el limite de generaciones con IA. Intenta de nuevo en una hora.",
			}),
		},
	},
};

/** Busqueda/listado publico: 200 req / min — mas generoso */
export const publicSearchRateLimit = {
	config: {
		rateLimit: {
			max: 200,
			timeWindow: "1 minute",
			errorResponseBuilder: () => ({
				statusCode: 429,
				error: "Too Many Requests",
				message: "Has realizado demasiadas busquedas. Intenta de nuevo en un minuto.",
			}),
		},
	},
};
