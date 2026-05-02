<script lang="ts">
	import { X, AlertTriangle } from 'lucide-svelte';
	import Button from './Button.svelte';

	interface Props {
		open: boolean;
		title?: string;
		message?: string;
		confirmLabel?: string;
		cancelLabel?: string;
		variant?: 'danger' | 'warning';
		loading?: boolean;
		onconfirm: () => void;
		oncancel: () => void;
	}

	let {
		open,
		title = '¿Estás seguro?',
		message = 'Esta acción no se puede deshacer.',
		confirmLabel = 'Confirmar',
		cancelLabel = 'Cancelar',
		variant = 'danger',
		loading = false,
		onconfirm,
		oncancel
	}: Props = $props();

	function handleBackdrop(e: MouseEvent) {
		if (e.target === e.currentTarget) oncancel();
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') oncancel();
	}
</script>

{#if open}
	<!-- Backdrop -->
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
		onclick={handleBackdrop}
		onkeydown={handleKeydown}
		role="dialog"
		aria-modal="true"
		aria-labelledby="confirm-modal-title"
		tabindex="-1"
	>
		<div class="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 flex flex-col gap-5">
			<!-- Header -->
			<div class="flex items-start justify-between gap-4">
				<div class="flex items-start gap-3">
					<div
						class="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0
						{variant === 'danger' ? 'bg-red-100' : 'bg-yellow-100'}"
					>
						<AlertTriangle
							size={20}
							class={variant === 'danger' ? 'text-red-600' : 'text-yellow-600'}
						/>
					</div>
					<div>
						<h2 id="confirm-modal-title" class="text-base font-semibold text-navy-700">{title}</h2>
						<p class="text-sm text-navy-300 mt-0.5">{message}</p>
					</div>
				</div>
				<button
					type="button"
					onclick={oncancel}
					class="text-navy-300 hover:text-navy-500 transition-colors flex-shrink-0 mt-0.5"
					aria-label="Cerrar"
				>
					<X size={18} />
				</button>
			</div>

			<!-- Actions -->
			<div class="flex justify-end gap-3">
				<Button variant="secondary" size="sm" onclick={oncancel} disabled={loading}>
					{cancelLabel}
				</Button>
				<button
					type="button"
					onclick={onconfirm}
					disabled={loading}
					class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors disabled:opacity-60
						{variant === 'danger'
						? 'bg-red-500 text-white hover:bg-red-600'
						: 'bg-yellow-500 text-white hover:bg-yellow-600'}"
				>
					{#if loading}
						<span class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
						></span>
					{/if}
					{confirmLabel}
				</button>
			</div>
		</div>
	</div>
{/if}
