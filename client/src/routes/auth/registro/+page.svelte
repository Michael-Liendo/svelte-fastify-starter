<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFriendlyError } from '$lib/api';
	import { register } from '$lib/api/auth';
	import { authStore } from '$lib/stores/auth';
	import Input from '$lib/components/ui/Input.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Alert from '$lib/components/ui/Alert.svelte';
	import GoogleButton from '$lib/components/ui/GoogleButton.svelte';
	

	// --- Form state ---
	let name = $state('');
	let email = $state('');
	let phone = $state('');
	let password = $state('');
	let confirmPassword = $state('');

	// --- UI state ---
	let loading = $state(false);
	let errorMessage = $state('');

	// --- Validation errors ---
	let nameError = $state('');
	let emailError = $state('');
	let passwordError = $state('');
	let confirmPasswordError = $state('');

	function validate(): boolean {
		nameError = '';
		emailError = '';
		passwordError = '';
		confirmPasswordError = '';
		let valid = true;

		if (!name.trim()) {
			nameError = 'El nombre es obligatorio.';
			valid = false;
		}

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
		} else if (password.length < 6) {
			passwordError = 'La contraseña debe tener al menos 6 caracteres.';
			valid = false;
		}

		if (!confirmPassword) {
			confirmPasswordError = 'Confirma tu contraseña.';
			valid = false;
		} else if (password !== confirmPassword) {
			confirmPasswordError = 'Las contraseñas no coinciden.';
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
			const data = await register({
				name: name.trim(),
				email: email.trim(),
				password,
				...(phone.trim() ? { phone: phone.trim() } : {}),
			});

			authStore.setUser(data.user);
			
			goto('/dashboard/comprador');
		} catch (err) {
			errorMessage = getFriendlyError(err);
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head>
	<title>Crear cuenta | Visitalo</title>
	<meta
		name="description"
		content="Regístrate en Visitalo y empieza a recorrer propiedades en 3D."
	/>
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
			<h1 class="text-2xl font-bold text-navy-700 mb-1">Crea tu cuenta</h1>
			<p class="text-sm text-navy-300 mb-8">Recorre propiedades en 3D antes de visitarlas.</p>

			<!-- Google OAuth -->
			<GoogleButton label="Registrarse con Google" />

			<!-- Separator -->
			<div class="my-6 flex items-center gap-3">
				<div class="h-px flex-1 bg-gray-200"></div>
				<span class="text-xs text-navy-300">o continúa con email</span>
				<div class="h-px flex-1 bg-gray-200"></div>
			</div>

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
					label="Nombre completo"
					type="text"
					placeholder="Ana García"
					autocomplete="name"
					required
					bind:value={name}
					error={nameError}
				/>

				<Input
					label="Correo electrónico"
					type="email"
					placeholder="tu@correo.com"
					autocomplete="email"
					required
					bind:value={email}
					error={emailError}
				/>

				<Input
					label="Teléfono"
					type="tel"
					placeholder="+58 412 000 0000"
					autocomplete="tel"
					bind:value={phone}
					hint="Opcional. Te contactaremos solo si lo necesitas."
				/>

				<Input
					label="Contraseña"
					type="password"
					placeholder="Mínimo 6 caracteres"
					autocomplete="new-password"
					required
					bind:value={password}
					error={passwordError}
				/>

				<Input
					label="Confirmar contraseña"
					type="password"
					placeholder="Repite tu contraseña"
					autocomplete="new-password"
					required
					bind:value={confirmPassword}
					error={confirmPasswordError}
				/>

				<Button type="submit" variant="primary" {loading} class="w-full mt-2">Crear cuenta</Button>
			</form>

			<p class="text-xs text-navy-300 text-center mt-6">
				Al registrarte aceptas nuestros
				<a href="/terminos" class="text-teal-600 hover:underline">términos de uso</a>.
			</p>
		</div>

		<!-- Links -->
		<div class="mt-6 text-center text-sm text-navy-300">
			<p>
				¿Ya tienes cuenta?
				<a href="/auth/login" class="text-teal-600 hover:text-teal-700 font-medium">
					Inicia sesión
				</a>
			</p>
			<p class="mt-2">
				¿Eres agente inmobiliario?
				<a href="/auth/registro-agente" class="text-teal-600 hover:text-teal-700 font-medium">
					Regístrate aquí
				</a>
			</p>
		</div>
	</div>
</div>
