<script lang="ts">
	import { page } from '$app/stores';
	import { getFriendlyError, ApiException } from '$lib/api';
	import { forgotPassword, resetPassword } from '$lib/api/auth';
	import Button from '$lib/components/ui/Button.svelte';
	import Input from '$lib/components/ui/Input.svelte';
	import Alert from '$lib/components/ui/Alert.svelte';
	import { MailCheck, KeyRound } from 'lucide-svelte';

	// --- URL params (present when coming from reset email link) ---
	const resetToken = $derived($page.url.searchParams.get('token') ?? '');
	const resetEmail = $derived($page.url.searchParams.get('email') ?? '');
	const isResetMode = $derived(!!resetToken && !!resetEmail);

	// ============================================================
	// FORGOT PASSWORD FLOW (no token in URL)
	// ============================================================
	let forgotEmail = $state('');
	let forgotEmailError = $state('');
	let forgotLoading = $state(false);
	let forgotError = $state('');
	let forgotSent = $state(false);

	function validateForgot(): boolean {
		forgotEmailError = '';
		if (!forgotEmail.trim()) {
			forgotEmailError = 'El correo es obligatorio.';
			return false;
		}
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail)) {
			forgotEmailError = 'Ingresa un correo válido.';
			return false;
		}
		return true;
	}

	async function handleForgotSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (!validateForgot()) return;
		forgotLoading = true;
		forgotError = '';
		try {
			await forgotPassword(forgotEmail.trim());
			forgotSent = true;
		} catch (err) {
			forgotError = getFriendlyError(err);
		} finally {
			forgotLoading = false;
		}
	}

	// ============================================================
	// RESET PASSWORD FLOW (token + email present in URL)
	// ============================================================
	let newPassword = $state('');
	let confirmPassword = $state('');
	let newPasswordError = $state('');
	let confirmPasswordError = $state('');
	let resetLoading = $state(false);
	let resetError = $state('');
	let resetDone = $state(false);

	function validateReset(): boolean {
		newPasswordError = '';
		confirmPasswordError = '';
		let valid = true;

		if (!newPassword) {
			newPasswordError = 'La contraseña es obligatoria.';
			valid = false;
		} else if (newPassword.length < 6) {
			newPasswordError = 'La contraseña debe tener al menos 6 caracteres.';
			valid = false;
		}

		if (!confirmPassword) {
			confirmPasswordError = 'Debes confirmar tu contraseña.';
			valid = false;
		} else if (newPassword && confirmPassword !== newPassword) {
			confirmPasswordError = 'Las contraseñas no coinciden.';
			valid = false;
		}

		return valid;
	}

	function getResetFriendlyError(err: unknown): string {
		if (err instanceof ApiException) {
			const msg = err.message.toLowerCase();
			if (msg.includes('expired') || msg.includes('expirado')) {
				return 'El link ha expirado. Solicita uno nuevo.';
			}
			if (msg.includes('invalid') || msg.includes('inválido') || msg.includes('not found')) {
				return 'El link no es válido. Solicita uno nuevo.';
			}
		}
		return getFriendlyError(err);
	}

	async function handleResetSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (!validateReset()) return;
		resetLoading = true;
		resetError = '';
		try {
			await resetPassword(resetEmail, resetToken, newPassword);
			resetDone = true;
		} catch (err) {
			resetError = getResetFriendlyError(err);
		} finally {
			resetLoading = false;
		}
	}
</script>

<svelte:head>
	<title>Recuperar contraseña | Visitalo</title>
</svelte:head>

<div class="min-h-screen bg-soft-gray flex items-center justify-center px-4 py-12">
	<div class="w-full max-w-md">
		<a href="/" class="flex justify-center mb-8">
			<span class="text-2xl font-bold tracking-tight text-navy-700">
				visitalo<span class="text-teal-600">.app</span>
			</span>
		</a>

		<div class="bg-white rounded-2xl shadow-md border border-gray-100 px-8 py-10">
			{#if isResetMode}
				<!-- ===================== RESET PASSWORD VIEW ===================== -->
				{#if resetDone}
					<div class="text-center">
						<div
							class="w-16 h-16 rounded-full bg-teal-100 flex items-center justify-center mx-auto mb-5"
						>
							<KeyRound size={30} class="text-teal-600" />
						</div>
						<h1 class="text-2xl font-bold text-navy-700 mb-2">Contraseña actualizada</h1>
						<p class="text-navy-400 text-sm leading-relaxed">
							Tu contraseña fue cambiada exitosamente. Ya puedes iniciar sesión.
						</p>
						<a href="/auth/login" class="mt-6 block text-sm text-teal-600 hover:underline">
							Ir al inicio de sesión
						</a>
					</div>
				{:else}
					<h1 class="text-2xl font-bold text-navy-700 mb-1">Nueva contraseña</h1>
					<p class="text-sm text-navy-300 mb-8">Crea una nueva contraseña para tu cuenta.</p>

					{#if resetError}
						<div class="mb-5">
							<Alert
								variant="error"
								message={resetError}
								dismissible
								ondismiss={() => (resetError = '')}
							/>
						</div>
					{/if}

					<form onsubmit={handleResetSubmit} novalidate class="flex flex-col gap-5">
						<Input
							label="Nueva contraseña"
							type="password"
							placeholder="Mínimo 6 caracteres"
							autocomplete="new-password"
							required
							bind:value={newPassword}
							error={newPasswordError}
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
						<Button type="submit" variant="primary" loading={resetLoading} class="w-full mt-2">
							Cambiar contraseña
						</Button>
					</form>

					<div class="mt-6 text-center">
						<a href="/auth/login" class="text-sm text-teal-600 hover:text-teal-700">
							Volver al inicio de sesión
						</a>
					</div>
				{/if}
			{:else}
				<!-- ===================== FORGOT PASSWORD VIEW ===================== -->
				{#if forgotSent}
					<div class="text-center">
						<div
							class="w-16 h-16 rounded-full bg-teal-100 flex items-center justify-center mx-auto mb-5"
						>
							<MailCheck size={30} class="text-teal-600" />
						</div>
						<h1 class="text-2xl font-bold text-navy-700 mb-2">Revisa tu correo</h1>
						<p class="text-navy-400 text-sm leading-relaxed">
							Si existe una cuenta con <strong>{forgotEmail}</strong>, recibirás las instrucciones
							para restablecer tu contraseña.
						</p>
						<a href="/auth/login" class="mt-6 block text-sm text-teal-600 hover:underline">
							Volver al inicio de sesión
						</a>
					</div>
				{:else}
					<h1 class="text-2xl font-bold text-navy-700 mb-1">Recuperar contraseña</h1>
					<p class="text-sm text-navy-300 mb-8">
						Ingresa tu correo y te enviaremos un link para restablecer tu contraseña.
					</p>

					{#if forgotError}
						<div class="mb-5">
							<Alert
								variant="error"
								message={forgotError}
								dismissible
								ondismiss={() => (forgotError = '')}
							/>
						</div>
					{/if}

					<form onsubmit={handleForgotSubmit} novalidate class="flex flex-col gap-5">
						<Input
							label="Correo electrónico"
							type="email"
							placeholder="tu@correo.com"
							autocomplete="email"
							required
							bind:value={forgotEmail}
							error={forgotEmailError}
						/>
						<Button type="submit" variant="primary" loading={forgotLoading} class="w-full">
							Enviar instrucciones
						</Button>
					</form>

					<div class="mt-6 text-center">
						<a href="/auth/login" class="text-sm text-teal-600 hover:text-teal-700">
							Volver al inicio de sesión
						</a>
					</div>
				{/if}
			{/if}
		</div>
	</div>
</div>
