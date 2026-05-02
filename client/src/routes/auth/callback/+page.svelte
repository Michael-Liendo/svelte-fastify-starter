<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { onMount } from 'svelte';
	import { authStore } from '$lib/stores/auth';
	import Alert from '$lib/components/ui/Alert.svelte';
	

	import { env } from '$env/dynamic/public';
	const API_URL = env.PUBLIC_API_URL ?? 'http://localhost:3000';

	// Read query params from the URL
	const success = $derived($page.url.searchParams.get('success') === 'true');
	const errorParam = $derived($page.url.searchParams.get('error'));

	let processing = $state(true);
	let fatalError = $state('');

	onMount(async () => {
		// If the backend reported an error, surface it and stop processing
		if (errorParam) {
			fatalError = decodeURIComponent(errorParam);
			processing = false;
			return;
		}

		if (!success) {
			fatalError = 'El inicio de sesión no pudo completarse. Intenta de nuevo.';
			processing = false;
			return;
		}

		// Load the authenticated user from the backend session cookie
		try {
			await authStore.loadUser();

			// Read the user that was just loaded
			let user: import('$lib/stores/auth').AuthUser | null = null;
			const unsubscribe = authStore.subscribe((state) => {
				user = state.user;
			});
			unsubscribe();

			if (!user) {
				fatalError = 'No pudimos obtener los datos de tu cuenta. Intenta de nuevo.';
				processing = false;
				return;
			}

			

			// Redirect based on role
			if ((user as import('$lib/stores/auth').AuthUser).role === 'agent') {
				goto('/dashboard/agente');
			} else {
				goto('/dashboard/comprador');
			}
		} catch {
			fatalError = 'Ocurrió un error al cargar tu sesión. Intenta de nuevo.';
			processing = false;
		}
	});
</script>

<svelte:head>
	<title>Iniciando sesión | Visitalo</title>
</svelte:head>

<div class="min-h-screen bg-soft-gray flex items-center justify-center px-4">
	<div class="w-full max-w-md text-center">
		<!-- Logo -->
		<a href="/" class="inline-block mb-8">
			<span class="text-2xl font-bold tracking-tight text-navy-700">
				visitalo<span class="text-teal-500">.app</span>
			</span>
		</a>

		{#if processing}
			<!-- Loading state while we call /auth/me and redirect -->
			<div class="bg-white rounded-2xl shadow-md border border-gray-100 px-8 py-12">
				<div
					class="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-teal-500"
					aria-hidden="true"
				></div>
				<p class="text-navy-700 font-medium">Iniciando sesión&hellip;</p>
				<p class="mt-1 text-sm text-navy-300">Esto solo tomará un momento.</p>
			</div>
		{:else}
			<!-- Error state -->
			<div class="bg-white rounded-2xl shadow-md border border-gray-100 px-8 py-10">
				<h1 class="text-xl font-bold text-navy-700 mb-4">No pudimos iniciar tu sesión</h1>

				<Alert variant="error" message={fatalError} />

				<div class="mt-8 flex flex-col gap-3">
					<a
						href="{API_URL}/api/v1/auth/google"
						class="flex w-full items-center justify-center gap-3 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition-shadow hover:shadow-md"
					>
						Intentar de nuevo con Google
					</a>
					<a href="/auth/login" class="text-sm text-teal-500 hover:text-teal-600 font-medium">
						Volver al inicio de sesión
					</a>
				</div>
			</div>
		{/if}
	</div>
</div>
