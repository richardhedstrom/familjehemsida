<script>
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import AuthShell from '../AuthShell.svelte';
	import GoogleButton from '../GoogleButton.svelte';
	let { data, form } = $props();
	let username = $state(form?.username ?? '');
	let showPassword = $state(!data.google);
	let pw = $state();
	const next = page.url.searchParams.get('next') ?? '';
	onMount(() => {
		if (!username) username = localStorage.getItem('familj_user') ?? '';
		if (form?.error) showPassword = true;
	});
</script>

<svelte:head><title>Logga in · Gundla mosse</title></svelte:head>

<AuthShell title="Välkommen hem" subtitle="Logga in för att fortsätta" photo={data.photo}>
	{#if data.error}<p class="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{data.error}</p>{/if}
	{#if data.google}
		<GoogleButton href="/auth/google{next ? `?next=${encodeURIComponent(next)}` : ''}" />
		{#if !showPassword}
			<button class="mt-4 w-full text-center text-sm text-stone-500 hover:text-stone-700" onclick={() => (showPassword = true)}>Logga in med lösenord</button>
		{/if}
	{/if}
	{#if showPassword}
		{#if data.google}<div class="my-5 flex items-center gap-3 text-xs text-stone-400"><span class="h-px flex-1 bg-stone-200"></span>eller<span class="h-px flex-1 bg-stone-200"></span></div>{/if}
		<form method="POST" use:enhance={() => { localStorage.setItem('familj_user', username); }} class="flex flex-col gap-4">
			<div class="flex flex-col gap-1.5">
				<label for="username">Användarnamn</label>
				<input id="username" name="username" bind:value={username} autocomplete="username" autocapitalize="none" required />
			</div>
			<div class="flex flex-col gap-1.5">
				<label for="password">Lösenord</label>
				<input id="password" name="password" type="password" bind:this={pw} autocomplete="current-password" required />
			</div>
			{#if form?.error}<p class="text-sm text-red-600">{form.error}</p>{/if}
			<button class="btn mt-2 py-3">Logga in</button>
		</form>
	{/if}
</AuthShell>
