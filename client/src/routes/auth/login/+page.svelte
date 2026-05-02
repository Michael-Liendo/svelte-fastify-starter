<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFriendlyError } from '$lib/api';
	import { login } from '$lib/api/auth';
	import { authStore } from '$lib/stores/auth';
	import Input from '$lib/components/ui/Input.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Alert from '$lib/components/ui/Alert.svelte';
	import GoogleButton from '$lib/components/ui/GoogleButton.svelte';
	

	// --- Form state ---
	let email = $state('');
	let password = $state('');

	// --- UI state ---
	let loading = $state(false);
	let errorMessage = $state('');

	// --- Client-side validation errors ---
	let emailError = $state('');
	let passwordError = $state('');

	function validate(): boolean {
		emailError = '';
		passwordError = '';
		let valid = true;

		if (!email.trim()) {
			emailError = 'El correo es obligatorio.';
			valid = false;
		} else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
			emailError = 'Ingresa un correo válido.';
			valid = false;
		}

		if (!password) {
			passwordError = 'La contraseña es obligatoria.';
			valid = false;
		}

		return valid;
	}

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		errorMessage = '';

		if (!validate()) return;

		loading = true;
		try {
			const data = await login(email.trim(), password);

			authStore.setUser(data.user);
			

			// Redirect based on role
			if (data.user.role === 'agent') {
				goto('/dashboard/agente');
			} else {
				goto('/dashboard/comprador');
			}
		} catch (err) {
			errorMessage = getFriendlyError(err);
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head>
	<title>Iniciar sesión | Visitalo</title>
	<meta name="description" content="Inicia sesión en tu cuenta de Visitalo." />
</svelte:head>

<div class="min-h-screen bg-soft-gray flex items-center justify-center px-4 py-12">
	<div class="w-full max-w-md">
		<!-- Logo -->
		<a href="/" class="flex justify-center mb-8">
			<span class="text-2xl font-bold tracking-tight text-navy-700">
				visitalo<span class="text-teal-600">.app</span>
			</span>
		</a>

		<!-- Card -->
		<div class="bg-white rounded-2xl shadow-md border border-gray-100 px-8 py-10">
			<h1 class="text-2xl font-bold text-navy-700 mb-1">Bienvenido de vuelta</h1>
			<p class="text-sm text-navy-300 mb-8">Ingresa tus datos para continuar.</p>

			<!-- Google OAuth -->
			<GoogleButton label="Continuar con Google" />

			<!-- Separator -->
			<div class="my-6 flex items-center gap-3">
				<div class="h-px flex-1 bg-gray-200"></div>
				<span class="text-xs text-navy-300">o</span>
				<div class="h-px flex-1 bg-gray-200"></div>
			</div>

			<!-- Error global del backend -->
			{#if errorMessage}
				<div class="mb-6">
					<Alert
						variant="error"
						message={errorMessage}
						dismissible
						ondismiss={() => (errorMessage = '')}
					/>
				</div>
			{/if}

			<form onsubmit={handleSubmit} novalidate class="flex flex-col gap-5">
				<Input
					label="Correo electrónico"
					type="email"
					placeholder="tu@correo.com"
					autocomplete="email"
					required
					bind:value={email}
					error={emailError}
				/>

				<div class="flex flex-col gap-1">
					<Input
						label="Contraseña"
						type="password"
						placeholder="••••••••"
						autocomplete="current-password"
						required
						bind:value={password}
						error={passwordError}
					/>
					<a href="/auth/recuperar" class="text-xs text-teal-600 hover:text-teal-700 self-end mt-1">
						¿Olvidaste tu contraseña?
					</a>
				</div>

				<Button type="submit" variant="primary" {loading} class="w-full mt-2">
					Iniciar sesión
				</Button>
			</form>
		</div>

		<!-- Links a registro -->
		<div class="mt-6 flex flex-col items-center gap-3 text-sm text-navy-300">
			<p>
				¿No tienes cuenta?
				<a href="/auth/registro" class="text-teal-600 hover:text-teal-700 font-medium">
					Regístrate como comprador
				</a>
			</p>
			<p>
				¿Eres agente?
				<a href="/auth/registro-agente" class="text-teal-600 hover:text-teal-700 font-medium">
					Crea tu cuenta de agente
				</a>
			</p>
		</div>
	</div>
</div>
