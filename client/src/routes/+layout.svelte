<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { authStore } from '$lib/stores/auth';

	let { children } = $props();

	onMount(() => {
		authStore.loadUser();
	});
</script>

<div class="flex flex-col min-h-screen">
	<main class="flex-1">
		{@render children()}
	</main>
</div>
