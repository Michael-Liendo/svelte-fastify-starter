<script lang="ts">
	import { authStore } from '$lib/stores/auth';
</script>

<div class="flex flex-col items-center justify-center min-h-screen gap-4">
	<h1 class="text-4xl font-bold">svelte-fastify-starter</h1>
	<p class="text-gray-500">Tu nuevo proyecto empieza aquí.</p>
	{#if $authStore.user}
		<p>Bienvenido, {$authStore.user.name}</p>
		<a href="/auth/login" class="text-blue-600 underline">Ir al dashboard</a>
	{:else}
		<a href="/auth/login" class="text-blue-600 underline">Iniciar sesión</a>
	{/if}
</div>
