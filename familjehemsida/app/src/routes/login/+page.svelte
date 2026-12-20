<script>
	import { enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import AuthShell from '../AuthShell.svelte';
	let { form } = $props();
	let username = $state(form?.username ?? '');
	let pw;
	onMount(() => {
		if (!username) username = localStorage.getItem('familj_user') ?? '';
		if (username) pw?.focus();
	});
</script>

<svelte:head><title>Logga in · Gundla mosse</title></svelte:head>

<AuthShell title="Välkommen hem" subtitle="Logga in för att fortsätta">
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
</AuthShell>
