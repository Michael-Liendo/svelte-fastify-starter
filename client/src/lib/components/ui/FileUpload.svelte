<script lang="ts">
	import { Upload, X, CheckCircle, Loader2 } from 'lucide-svelte';

	export type UploadPurpose = 'image' | 'avatar' | 'document';

	export interface UploadedFile {
		key: string;
		publicUrl: string;
		originalName: string;
		size: number;
		mimeType: string;
	}

	let {
		purpose = 'image',
		accept = 'image/*',
		maxSizeMb = 10,
		multiple = false,
		onUpload,
		onError,
	}: {
		purpose?: UploadPurpose;
		accept?: string;
		maxSizeMb?: number;
		multiple?: boolean;
		onUpload?: (file: UploadedFile) => void;
		onError?: (message: string) => void;
	} = $props();

	let dragOver = $state(false);
	let uploading = $state(false);
	let uploadedFiles = $state<UploadedFile[]>([]);
	let error = $state('');

	async function handleFiles(files: FileList | null) {
		if (!files?.length) return;
		error = '';

		for (const file of Array.from(files)) {
			if (file.size > maxSizeMb * 1024 * 1024) {
				error = `El archivo "${file.name}" supera el límite de ${maxSizeMb}MB`;
				onError?.(error);
				continue;
			}

			uploading = true;
			try {
				const formData = new FormData();
				formData.append('file', file);
				formData.append('purpose', purpose);

				const res = await fetch('/api/v1/upload', { method: 'POST', body: formData });
				if (!res.ok) throw new Error('Error al subir el archivo');

				const data = await res.json() as UploadedFile;
				uploadedFiles = [...uploadedFiles, data];
				onUpload?.(data);
			} catch (err) {
				error = err instanceof Error ? err.message : 'Error desconocido';
				onError?.(error);
			} finally {
				uploading = false;
			}
		}
	}

	function handleDrop(e: DragEvent) {
		e.preventDefault();
		dragOver = false;
		handleFiles(e.dataTransfer?.files ?? null);
	}

	function removeFile(index: number) {
		uploadedFiles = uploadedFiles.filter((_, i) => i !== index);
	}
</script>

<div
	role="region" aria-label="Área de carga de archivos" class="border-2 border-dashed rounded-lg p-6 transition-colors {dragOver ? 'border-blue-500 bg-blue-50' : 'border-gray-300'}"
	ondragover={(e) => { e.preventDefault(); dragOver = true; }}
	ondragleave={() => { dragOver = false; }}
	ondrop={handleDrop}
>
	{#if uploading}
		<div class="flex flex-col items-center gap-2">
			<Loader2 class="w-8 h-8 animate-spin text-blue-500" />
			<p class="text-sm text-gray-500">Subiendo...</p>
		</div>
	{:else}
		<label class="flex flex-col items-center gap-2 cursor-pointer">
			<Upload class="w-8 h-8 text-gray-400" />
			<p class="text-sm text-gray-500">Arrastra un archivo o <span class="text-blue-600">haz clic aquí</span></p>
			<p class="text-xs text-gray-400">Máximo {maxSizeMb}MB</p>
			<input type="file" class="hidden" {accept} {multiple} onchange={(e) => handleFiles(e.currentTarget.files)} />
		</label>
	{/if}

	{#if error}
		<p class="mt-2 text-sm text-red-600">{error}</p>
	{/if}

	{#if uploadedFiles.length > 0}
		<ul class="mt-4 space-y-2">
			{#each uploadedFiles as file, i (file.key)}
				<li class="flex items-center gap-2 text-sm">
					<CheckCircle class="w-4 h-4 text-green-500 shrink-0" />
					<span class="truncate">{file.originalName}</span>
					<button type="button" onclick={() => removeFile(i)} class="ml-auto shrink-0">
						<X class="w-4 h-4 text-gray-400 hover:text-red-500" />
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>
