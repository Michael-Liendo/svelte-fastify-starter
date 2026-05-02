import { http } from "./client.js";

export interface UserResponse {
	id: string;
	email: string;
	name: string;
	role: string;
	phone: string | null;
	avatarUrl: string | null;
	emailVerified: boolean;
	createdAt: string;
	hasPassword?: boolean;
}

export function login(email: string, password: string) {
	return http.post<{ user: UserResponse }>("/api/v1/auth/login", { email, password });
}

export function register(body: { email: string; password: string; name: string; phone?: string }) {
	return http.post<{ user: UserResponse }>("/api/v1/auth/register", body);
}

export function logout() {
	return http.post<{ message: string }>("/api/v1/auth/logout");
}

export function me() {
	return http.get<{ user: UserResponse & { hasPassword: boolean } }>("/api/v1/auth/me");
}

export function verifyEmail(email: string, token: string) {
	return http.post<{ message: string }>("/api/v1/auth/verify-email", { email, token });
}

export function resendVerification() {
	return http.post<{ message: string }>("/api/v1/auth/resend-verification");
}

export function forgotPassword(email: string) {
	return http.post<{ message: string }>("/api/v1/auth/forgot-password", { email });
}

export function resetPassword(email: string, token: string, newPassword: string) {
	return http.post<{ message: string }>("/api/v1/auth/reset-password", { email, token, newPassword });
}

export function setPassword(body: { currentPassword?: string; newPassword: string }) {
	return http.patch<{ message: string }>("/api/v1/auth/password", body);
}

export function deleteAccount(body?: { password?: string }) {
	return http.delete<{ message: string }>("/api/v1/auth/account", body);
}
