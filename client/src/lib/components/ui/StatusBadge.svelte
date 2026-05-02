<script lang="ts">
	interface Props {
		status: string;
		// Map of status key → { label, classes }
		config?: Record<string, { label: string; classes: string }>;
		// Fallback if status not in config
		fallbackLabel?: string;
	}

	const defaultConfig: Record<string, { label: string; classes: string }> = {
		// Properties
		active: { label: 'Activa', classes: 'bg-green-100 text-green-700' },
		paused: { label: 'Pausada', classes: 'bg-yellow-100 text-yellow-700' },
		rejected: { label: 'Rechazada', classes: 'bg-red-100 text-red-700' },
		sold: { label: 'Vendida', classes: 'bg-navy-100 text-navy-500' },
		rented: { label: 'Rentada', classes: 'bg-navy-100 text-navy-500' },
		// Tours
		pending: { label: 'En cola', classes: 'bg-yellow-50 text-yellow-700' },
		processing: { label: 'Procesando', classes: 'bg-teal-50 text-teal-600' },
		ready: { label: 'Listo', classes: 'bg-green-50 text-green-700' },
		failed: { label: 'Error', classes: 'bg-red-50 text-red-700' },
		// Reports
		resolved: { label: 'Resuelto', classes: 'bg-green-100 text-green-700' },
		dismissed: { label: 'Descartado', classes: 'bg-gray-100 text-gray-500' },
		// Generic
		verified: { label: 'Verificado', classes: 'bg-teal-50 text-teal-600' },
		suspended: { label: 'Suspendido', classes: 'bg-red-100 text-red-700' },
		inactive: { label: 'Inactivo', classes: 'bg-gray-100 text-gray-500' }
	};

	let { status, config, fallbackLabel }: Props = $props();

	const merged = $derived({ ...defaultConfig, ...(config ?? {}) });
	const entry = $derived(merged[status]);
	const label = $derived(entry?.label ?? fallbackLabel ?? status);
	const classes = $derived(entry?.classes ?? 'bg-gray-100 text-gray-600');
</script>

<span class="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full {classes}">
	{label}
</span>
