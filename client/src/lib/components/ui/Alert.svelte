<script lang="ts">
	import { AlertCircle, CheckCircle2, Info, X } from 'lucide-svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		variant?: 'error' | 'success' | 'info';
		dismissible?: boolean;
		children?: Snippet;
		message?: string;
		ondismiss?: () => void;
	}

	let { variant = 'error', dismissible = false, children, message, ondismiss }: Props = $props();

	let visible = $state(true);

	function dismiss() {
		visible = false;
		ondismiss?.();
	}

	const config = {
		error: {
			bg: 'bg-red-50',
			border: 'border-red-200',
			text: 'text-red-800',
			iconColor: 'text-red-500',
			Icon: AlertCircle
		},
		success: {
			bg: 'bg-green-50',
			border: 'border-green-200',
			text: 'text-green-800',
			iconColor: 'text-green-500',
			Icon: CheckCircle2
		},
		info: {
			bg: 'bg-blue-50',
			border: 'border-blue-200',
			text: 'text-blue-800',
			iconColor: 'text-blue-500',
			Icon: Info
		}
	};

	const derived = $derived(config[variant]);
</script>

{#if visible}
	<div
		role="alert"
		class="flex items-start gap-3 px-4 py-3 rounded-lg border {derived.bg} {derived.border} {derived.text}"
	>
		<!-- Svelte 5: use {@const} to get a dynamic component reference inside markup -->
		{#if true}
			{@const IconComponent = derived.Icon}
			<IconComponent class="w-5 h-5 flex-shrink-0 mt-0.5 {derived.iconColor}" />
		{/if}

		<div class="flex-1 text-sm">
			{#if children}
				{@render children()}
			{:else if message}
				{message}
			{/if}
		</div>

		{#if dismissible}
			<button
				type="button"
				onclick={dismiss}
				class="flex-shrink-0 {derived.iconColor} hover:opacity-70 transition-opacity"
				aria-label="Cerrar"
			>
				<X class="w-4 h-4" />
			</button>
		{/if}
	</div>
{/if}
