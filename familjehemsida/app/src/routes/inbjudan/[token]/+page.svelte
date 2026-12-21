<script>
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import AuthShell from '../../AuthShell.svelte';
	import GoogleButton from '../../GoogleButton.svelte';
	let { data, form } = $props();
	let showPassword = $state(!data.google);
	const first = data.invite?.name?.split(' ')[0];
</script>

<svelte:head><title>Inbjudan · Gundla mosse</title></svelte:head>

{#if !data.invite}
	<AuthShell title="Inbjudan har gått ut" subtitle="Länken är redan använd eller för gammal. Be om en ny.">
		<a href="/login" class="btn w-full">Till inloggningen</a>
	</AuthShell>
{:else}
	<AuthShell
		title={first ? `Välkommen, ${first}!` : 'Du är inbjuden!'}
		subtitle="{data.invite.inviter ?? 'Familjen'} bjuder in dig till Gundla mosse"
		photo={data.photo}
	>
		{#if data.google}
			<GoogleButton href="/auth/google?invite={page.params.token}" label="Gå med via Google" />
			<p class="mt-3 text-center text-xs text-stone-500">Snabbast – inget nytt lösenord att komma ihåg.</p>
			{#if !showPassword}
				<button class="mt-4 w-full text-center text-sm text-stone-500 hover:text-stone-700" onclick={() => (showPassword = true)}>Har du inget Google-konto?</button>
			{/if}
		{/if}
		{#if showPassword}
			{#if data.google}<div class="my-5 flex items-center gap-3 text-xs text-stone-400"><span class="h-px flex-1 bg-stone-200"></span>eller skapa konto<span class="h-px flex-1 bg-stone-200"></span></div>{/if}
			<form method="POST" use:enhance class="flex flex-col gap-3">
				<input name="name" placeholder="Ditt namn" value={data.invite.name ?? ''} required />
				<input name="username" placeholder="Användarnamn" autocapitalize="none" autocomplete="username" required />
				<input name="password" type="password" placeholder="Lösenord (minst 8 tecken)" autocomplete="new-password" minlength="8" required />
				{#if form?.error}<p class="text-sm text-red-600">{form.error}</p>{/if}
				<button class="btn mt-1 py-3">Gå med</button>
			</form>
		{/if}
	</AuthShell>
{/if}
