import type { FastifyRequest } from "fastify";

/** IPs privadas/locales que no se deben geolocalizar */
const PRIVATE_IP_PATTERNS = [
	/^::1$/,
	/^127\./,
	/^192\.168\./,
	/^10\./,
	/^172\.(1[6-9]|2\d|3[01])\./,
];

function isPrivateIp(ip: string): boolean {
	return PRIVATE_IP_PATTERNS.some((pattern) => pattern.test(ip));
}

/**
 * Obtiene la IP real del cliente en este orden de prioridad:
 * 1. CF-Connecting-IP — header de Cloudflare (más confiable cuando el tráfico pasa por su CDN)
 * 2. X-Forwarded-For — estándar para proxies/load balancers (toma el primer IP de la lista)
 * 3. socket.remoteAddress — IP directa si no hay proxy
 */
export function getClientIP(request: FastifyRequest): string {
	const cfConnectingIp = request.headers["cf-connecting-ip"];
	if (cfConnectingIp && typeof cfConnectingIp === "string") {
		return cfConnectingIp.trim();
	}

	const xForwardedFor = request.headers["x-forwarded-for"];
	if (xForwardedFor) {
		const raw = Array.isArray(xForwardedFor) ? xForwardedFor[0] : xForwardedFor;
		const firstIp = raw.split(",")[0].trim();
		if (firstIp) return firstIp;
	}

	return request.socket?.remoteAddress ?? "unknown";
}

export interface LocationInfo {
	country: string;
	state: string;
	city: string;
}

/**
 * Geolocaliza una IP usando ip-api.com.
 * Descarta IPs privadas/locales y retorna null si no hay datos suficientes.
 */
export async function getLocationFromIP(ip: string): Promise<LocationInfo | null> {
	if (isPrivateIp(ip) || ip === "unknown") return null;

	try {
		const response = await fetch(
			`http://ip-api.com/json/${ip}?fields=status,message,country,regionName,city`,
		);

		if (!response.ok) return null;

		const data = (await response.json()) as {
			status: string;
			country?: string;
			regionName?: string;
			city?: string;
		};

		if (data.status !== "success" || !data.city) return null;

		return {
			country: data.country ?? "",
			state: data.regionName ?? "",
			city: data.city,
		};
	} catch {
		return null;
	}
}
