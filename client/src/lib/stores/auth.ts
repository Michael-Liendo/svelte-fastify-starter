/**
 * Auth store — tracks the currently authenticated user.
 * Uses Svelte 5 runes via a reactive class pattern exposed as a plain object.
 * Functions:
 *   loadUser()  — calls GET /api/v1/auth/me and populates the store
 *   logout()    — calls POST /api/v1/auth/logout and clears the store
 */

import { writable } from "svelte/store";
import { goto } from "$app/navigation";
import { logout as logoutApi, me as meApi } from "$lib/api/auth";

export interface AuthUser {
	id: string;
	email: string;
	name: string;
	role: string;
	avatarUrl: string | null;
	hasPassword?: boolean;
}

interface AuthState {
	user: AuthUser | null;
	loading: boolean;
}

function createAuthStore() {
	const { subscribe, set, update } = writable<AuthState>({
		user: null,
		loading: false,
	});

	return {
		subscribe,

		/** Fetch current session from the backend. Silently ignores 401 (not logged in). */
		async loadUser(): Promise<void> {
			update((s) => ({ ...s, loading: true }));
			try {
				const data = await meApi();
				set({ user: data.user as AuthUser, loading: false });
			} catch {
				// 401 = no session — that's fine, user is just not logged in
				set({ user: null, loading: false });
			}
		},

		/** Call logout endpoint, clear local state, redirect to home. */
		async logout(): Promise<void> {
			try {
				await logoutApi();
			} catch {
				// Even if the request fails, clear the local state
			}
			set({ user: null, loading: false });
			goto("/");
		},

		/** Set user directly after login/register without a round-trip. */
		setUser(user: AuthUser): void {
			update((s) => ({ ...s, user }));
		},

		/** Clear user from store (e.g. on protected route error). */
		clearUser(): void {
			update((s) => ({ ...s, user: null }));
		},
	};
}

export const authStore = createAuthStore();

// Keep the old currentUser export working for any existing code that imports it
export const currentUser = {
	subscribe: authStore.subscribe,
};
