<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { authStore } from '$lib/stores/auth';

	let { children } = $props();

	// Mirror the store into a local reactive variable.
	// We start with loading:true so we always show the spinner first,
	// then flip once the auth check resolves.
	let authState = $state({
		user: null as import('$lib/stores/auth').AuthUser | null,
		loading: true
	});
	authStore.subscribe((s) => (authState = s));

	// Once auth is resolved, redirect logged-in users away from auth pages.
	$effect(() => {
		if (authState.loading) return;

		if (authState.user) {
			const role = authState.user.role;
			if (role === 'agent') {
				goto('/dashboard/agente');
			} else if (role === 'admin') {
				goto('/admin');
			} else {
				goto('/dashboard/comprador');
			}
		}
	});

	// The root layout calls authStore.loadUser() without await, so on fast
	// navigations the store might already be resolved. We call loadUser() here
	// as well — it's safe to call multiple times (the second call just
	// overwrites the state with the same data).
	onMount(() => {
		authStore.loadUser();
	});
</script>

{#if authState.loading}
	<!-- Spinner while we verify the session cookie with the backend -->
	<div class="min-h-screen flex items-center justify-center bg-soft-gray">
		<div
			class="w-8 h-8 rounded-full border-4 border-teal-200 border-t-teal-600 animate-spin"
			aria-hidden="true"
		></div>
	</div>
{:else if !authState.user}
	<!-- No active session — render the auth page normally -->
	{@render children()}
{/if}
