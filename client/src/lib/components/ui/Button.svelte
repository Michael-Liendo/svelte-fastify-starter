<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { Loader2 } from 'lucide-svelte';

	interface Props extends HTMLButtonAttributes {
		variant?: 'primary' | 'secondary' | 'accent' | 'ghost';
		loading?: boolean;
		size?: 'sm' | 'md' | 'lg';
		children: Snippet;
	}

	let {
		variant = 'primary',
		loading = false,
		size = 'md',
		disabled = false,
		type = 'button',
		class: extraClass = '',
		children,
		...rest
	}: Props = $props();

	const isDisabled = $derived(disabled || loading);

	const baseClasses =
		'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2';

	const sizeClasses: Record<string, string> = {
		sm: 'px-3 py-2 text-sm',
		md: 'px-5 py-3 text-sm',
		lg: 'px-7 py-4 text-base'
	};

	const variantClasses: Record<string, string> = {
		// Teal — primary action
		primary:
			'bg-teal-600 text-white hover:bg-teal-700 focus-visible:ring-teal-600 disabled:opacity-60',
		// Outline navy — secondary action
		secondary:
			'bg-transparent border-[1.5px] border-navy-700 text-navy-700 hover:bg-navy-700 hover:text-white focus-visible:ring-navy-700 disabled:opacity-60',
		// Orange — urgent CTA
		accent:
			'bg-accent-500 text-white hover:bg-accent-600 focus-visible:ring-accent-500 disabled:opacity-60',
		// Ghost — navigation / low-emphasis
		ghost:
			'bg-transparent text-teal-600 hover:underline focus-visible:ring-teal-600 disabled:opacity-60'
	};
</script>

<button
	{type}
	disabled={isDisabled}
	class="{baseClasses} {sizeClasses[size]} {variantClasses[variant]} {extraClass}"
	{...rest}
>
	{#if loading}
		<Loader2 class="w-4 h-4 animate-spin" aria-hidden="true" />
	{/if}
	{@render children()}
</button>
