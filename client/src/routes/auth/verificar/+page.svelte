<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { MailCheck, CheckCircle2, Loader2 } from 'lucide-svelte';
	import { getFriendlyError } from '$lib/api';
	import {
		verifyEmail as verifyEmailApi,
		resendVerification as resendVerificationApi
	} from '$lib/api/auth';
	import { authStore } from '$lib/stores/auth';
	import Alert from '$lib/components/ui/Alert.svelte';
	import Button from '$lib/components/ui/Button.svelte';

	// URL params
	const token = $derived($page.url.searchParams.get('token') ?? '');
	const emailParam = $derived($page.url.searchParams.get('email') ?? '');
	const hasParams = $derived(Boolean(token && emailParam));

	// Current user from the auth store
	const user = $derived($authStore.user);

	// State for the auto-verification flow (when URL has params)
	type VerifyStatus = 'idle' | 'loading' | 'success' | 'error';
	let verifyStatus = $state<VerifyStatus>('idle');
	let errorMessage = $state('');

	// State for the resend flow
	let resendStatus = $state<'idle' | 'loading' | 'success' | 'error'>('idle');
	let resendMessage = $state('');

	onMount(() => {
		if (hasParams) {
			verifyEmail();
		}
	});

	async function verifyEmail() {
		verifyStatus = 'loading';
		errorMessage = '';

		try {
			await verifyEmailApi(emailParam, token);
			verifyStatus = 'success';

			// Refresh the auth session so the user state reflects the verified email
			await authStore.loadUser();
		} catch (err) {
			verifyStatus = 'error';
			errorMessage = getFriendlyError(err);
		}
	}

	async function resendVerification() {
		resendStatus = 'loading';
		resendMessage = '';

		try {
			await resendVerificationApi();
			resendStatus = 'success';
			resendMessage = 'Te enviamos un nuevo link. Revisa tu bandeja de entrada.';
		} catch (err) {
			resendStatus = 'error';
			resendMessage = getFriendlyError(err);
		}
	}
</script>

<svelte:head>
	<title>Verificar tu correo | Visitalo</title>
</svelte:head>

<div class="min-h-screen bg-soft-gray flex items-center justify-center px-4 py-12">
	<div class="w-full max-w-md text-center">
		<!-- Logo -->
		<a href="/" class="flex justify-center mb-8">
			<span class="text-2xl font-bold tracking-tight text-navy-700">
				visitalo<span class="text-teal-600">.app</span>
			</span>
		</a>

		<div class="bg-white rounded-2xl shadow-md border border-gray-100 px-8 py-10">
			<!-- ── Branch A: URL has token + email ── -->
			{#if hasParams}
				{#if verifyStatus === 'loading' || verifyStatus === 'idle'}
					<!-- Spinner while verifying -->
					<div class="flex flex-col items-center gap-4">
						<div class="w-16 h-16 rounded-full bg-teal-50 flex items-center justify-center">
							<Loader2 size={30} class="text-teal-600 animate-spin" />
						</div>
						<h1 class="text-xl font-semibold text-navy-700">Verificando tu email...</h1>
						<p class="text-sm text-navy-400">Esto solo tomará un momento.</p>
					</div>
				{:else if verifyStatus === 'success'}
					<!-- Success state -->
					<div class="flex flex-col items-center gap-4">
						<div class="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
							<CheckCircle2 size={30} class="text-green-500" />
						</div>
						<h1 class="text-xl font-semibold text-navy-700">¡Email verificado!</h1>
						<Alert variant="success" message="Tu cuenta ha sido activada exitosamente." />
						<div class="flex flex-col gap-2 w-full mt-2">
							{#if user}
								<Button
									variant="primary"
									class="w-full"
									onclick={() => (window.location.href = '/dashboard')}
								>
									Ir al dashboard
								</Button>
							{:else}
								<Button
									variant="primary"
									class="w-full"
									onclick={() => (window.location.href = '/auth/login')}
								>
									Iniciar sesión
								</Button>
							{/if}
						</div>
					</div>
				{:else if verifyStatus === 'error'}
					<!-- Error state -->
					<div class="flex flex-col items-center gap-4">
						<div class="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
							<MailCheck size={30} class="text-red-400" />
						</div>
						<h1 class="text-xl font-semibold text-navy-700">No pudimos verificar tu email</h1>
						<Alert variant="error" message={errorMessage} />

						{#if user}
							<!-- Only logged-in users can request a resend -->
							<div class="w-full">
								{#if resendStatus === 'success'}
									<Alert variant="success" message={resendMessage} />
								{:else if resendStatus === 'error'}
									<Alert variant="error" message={resendMessage} />
								{/if}
								<Button
									variant="secondary"
									class="w-full mt-3"
									loading={resendStatus === 'loading'}
									onclick={resendVerification}
								>
									Reenviar verificación
								</Button>
							</div>
						{/if}

						<a href="/auth/login" class="text-sm text-teal-600 hover:underline">
							Volver al inicio de sesión
						</a>
					</div>
				{/if}

				<!-- ── Branch B: acceso directo sin params ── -->
			{:else if user}
				<!-- User is logged in: offer resend -->
				<div class="flex flex-col items-center gap-4">
					<div class="w-16 h-16 rounded-full bg-teal-100 flex items-center justify-center">
						<MailCheck size={30} class="text-teal-600" />
					</div>
					<h1 class="text-2xl font-bold text-navy-700 mb-1">Verifica tu cuenta</h1>
					<p class="text-navy-400 text-sm leading-relaxed">
						Revisa tu bandeja de entrada en <strong class="text-navy-700">{user.email}</strong> y haz
						clic en el link de verificación que te enviamos.
					</p>

					{#if resendStatus === 'success'}
						<Alert variant="success" message={resendMessage} />
					{:else if resendStatus === 'error'}
						<Alert variant="error" message={resendMessage} />
					{:else}
						<p class="text-xs text-navy-300">
							¿No lo recibiste? Revisa tu carpeta de spam o reenvíalo.
						</p>
					{/if}

					{#if resendStatus !== 'success'}
						<Button
							variant="primary"
							class="w-full"
							loading={resendStatus === 'loading'}
							onclick={resendVerification}
						>
							Reenviar email de verificación
						</Button>
					{/if}
				</div>
			{:else}
				<!-- Guest: generic informational message -->
				<div class="flex flex-col items-center gap-4">
					<div class="w-16 h-16 rounded-full bg-teal-100 flex items-center justify-center">
						<MailCheck size={30} class="text-teal-600" />
					</div>
					<h1 class="text-2xl font-bold text-navy-700 mb-1">Revisa tu correo</h1>
					<p class="text-navy-400 text-sm leading-relaxed">
						Te enviamos un link de verificación. Haz clic en ese link para activar tu cuenta.
					</p>
					<p class="text-xs text-navy-300">
						¿No lo recibiste? Revisa tu carpeta de spam. Si el problema persiste,
						<a href="/auth/login" class="text-teal-600 hover:underline"
							>vuelve al inicio de sesión</a
						>.
					</p>
				</div>
			{/if}
		</div>

		<!-- Footer link -->
		{#if verifyStatus !== 'success'}
			<p class="mt-6 text-sm text-navy-300">
				¿Ya verificaste?
				<a href="/auth/login" class="text-teal-600 hover:text-teal-700 font-medium">Inicia sesión</a
				>
			</p>
		{/if}
	</div>
</div>
