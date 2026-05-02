/**
 * Low-level HTTP client. Internal — use typed service modules instead.
 */

import { env } from "$env/dynamic/public";

const BASE_URL = env.PUBLIC_API_URL ?? "http://localhost:3000";

export interface ApiError {
	statusCode: number;
	message: string;
}

export class ApiException extends Error {
	statusCode: number;

	constructor(error: ApiError) {
		super(error.message);
		this.statusCode = error.statusCode;
		this.name = "ApiException";
	}
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
	const hasBody = body !== undefined;
	const response = await fetch(`${BASE_URL}${path}`, {
		method,
		credentials: "include",
		headers: {
			...(hasBody ? { "Content-Type": "application/json" } : {}),
			Accept: "application/json",
		},
		body: hasBody ? JSON.stringify(body) : undefined,
	});

	let data: unknown;
	const contentType = response.headers.get("content-type") ?? "";
	if (contentType.includes("application/json")) {
		data = await response.json();
	} else {
		data = await response.text();
	}

	if (!response.ok) {
		const errorData = data as Partial<ApiError>;
		throw new ApiException({
			statusCode: errorData.statusCode ?? response.status,
			message: errorData.message ?? "Algo no salió bien. Intenta de nuevo.",
		});
	}

	return data as T;
}

export const http = {
	get: <T>(path: string) => request<T>("GET", path),
	post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
	patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
	put: <T>(path: string, body?: unknown) => request<T>("PUT", path, body),
	delete: <T>(path: string, body?: unknown) => request<T>("DELETE", path, body),
};

/**
 * Converts an ApiException into a user-friendly Spanish message.
 */
export function getFriendlyError(error: unknown): string {
	if (!(error instanceof ApiException)) {
		return "Algo no salió bien. Intenta de nuevo.";
	}

	const msg = error.message.toLowerCase();

	if (
		msg.includes("already exists") ||
		msg.includes("duplicate") ||
		msg.includes("ya existe una cuenta")
	) {
		return "Ya existe una cuenta con ese correo. ¿Quieres iniciar sesión?";
	}
	if (error.statusCode === 409) {
		return error.message;
	}
	if (error.statusCode === 401 || msg.includes("invalid password") || msg.includes("incorrect")) {
		return "Contraseña incorrecta. Verifica y vuelve a intentarlo.";
	}
	if (error.statusCode === 402) {
		return error.message;
	}
	if (msg.includes("not found") || msg.includes("no user")) {
		return "No encontramos una cuenta con ese correo.";
	}
	if (error.statusCode === 400) {
		return error.message;
	}

	return "Algo no salió bien. Intenta de nuevo.";
}
