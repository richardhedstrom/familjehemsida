<script>
	import { enhance } from '$app/forms';
	import AuthShell from '../AuthShell.svelte';
	let { form } = $props();
</script>

<svelte:head><title>Kom igång · Gundla mosse</title></svelte:head>

<AuthShell title="Kom igång" subtitle="Skapa det första kontot. Det blir administratör.">
	<form method="POST" use:enhance class="flex flex-col gap-4">
		<div class="flex flex-col gap-1.5">
			<label for="name">Ditt namn</label>
			<input id="name" name="name" placeholder="Richard" required />
		</div>
		<div class="flex flex-col gap-1.5">
			<label for="username">Användarnamn</label>
			<input id="username" name="username" autocapitalize="none" placeholder="richard" required />
		</div>
		<div class="flex flex-col gap-1.5">
			<label for="password">Lösenord (minst 8 tecken)</label>
			<input id="password" name="password" type="password" autocomplete="new-password" minlength="8" required />
		</div>
		{#if form?.error}<p class="text-sm text-red-600">{form.error}</p>{/if}
		<button class="btn mt-2 py-3">Skapa konto</button>
	</form>
</AuthShell>
