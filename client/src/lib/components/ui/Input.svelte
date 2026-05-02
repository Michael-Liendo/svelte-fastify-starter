<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends HTMLInputAttributes {
		label?: string;
		error?: string;
		hint?: string;
		// Svelte 5: bind:value is handled by the parent through bind:value on this component
		value?: string;
	}

	let {
		label,
		error,
		hint,
		id,
		type = 'text',
		required = false,
		disabled = false,
		value = $bindable(''),
		class: extraClass = '',
		...rest
	}: Props = $props();

	// Generate a stable id if none is provided
	const fallbackId = `input-${Math.random().toString(36).slice(2, 7)}`;
	const inputId = $derived(id ?? fallbackId);
</script>

<div class="flex flex-col gap-1 {extraClass}">
	{#if label}
		<label for={inputId} class="text-sm font-medium text-navy-700">
			{label}{#if required}<span class="text-error ml-0.5" aria-hidden="true">*</span>{/if}
		</label>
	{/if}

	<input
		{type}
		{disabled}
		{required}
		id={inputId}
		bind:value
		aria-invalid={!!error}
		aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
		class="
      w-full px-4 py-3 text-sm text-navy-700 bg-white
      border rounded-lg outline-none transition-colors
      placeholder:text-navy-300
      {error
			? 'border-error focus:ring-2 focus:ring-error/20'
			: 'border-gray-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20'}
      {disabled ? 'bg-navy-50 cursor-not-allowed opacity-60' : ''}
    "
		{...rest}
	/>

	{#if error}
		<p id="{inputId}-error" class="text-xs text-error" role="alert">{error}</p>
	{:else if hint}
		<p id="{inputId}-hint" class="text-xs text-navy-300">{hint}</p>
	{/if}
</div>
