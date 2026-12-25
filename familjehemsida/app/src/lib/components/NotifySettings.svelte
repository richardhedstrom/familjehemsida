<script>
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { Bell, BellOff } from '@lucide/svelte';
	import { currentSubscription, isIos, isStandalone, pushSupported, subscribe, unsubscribe } from '$lib/push-client.js';

	let { prefs } = $props();
	let state = $state('laddar');
	let error = $state('');

	onMount(async () => {
		if (isIos() && !isStandalone()) state = 'ios';
		else if (!pushSupported()) state = 'stöds-ej';
		else if (Notification.permission === 'denied') state = 'blockerad';
		else state = (await currentSubscription()) ? 'på' : 'av';
	});
	async function toggle() {
		error = '';
		try {
			if (state === 'på') {
				await unsubscribe();
				state = 'av';
			} else {
				await subscribe();
				state = 'på';
			}
		} catch (e) {
			error = e.message;
		}
	}
</script>

<div class="card flex flex-col gap-3 p-5">
	<h2 class="text-lg font-semibold">Notiser</h2>
	{#if state === 'ios'}
		<p class="text-sm text-stone-600 dark:text-stone-400">På iPhone fungerar notiser när sidan ligger på hemskärmen. Tryck <b>Dela</b> i Safari → <b>Lägg till på hemskärmen</b>, öppna appen därifrån och kom tillbaka hit.</p>
	{:else if state === 'stöds-ej'}
		<p class="text-sm text-stone-500">Den här webbläsaren stöder inte notiser.</p>
	{:else if state === 'blockerad'}
		<p class="text-sm text-stone-500">Notiser är blockerade för sidan i webbläsarens inställningar.</p>
	{:else if state !== 'laddar'}
		<button class="{state === 'på' ? 'btn-ghost border border-stone-200 dark:border-white/10' : 'btn'} justify-start" onclick={toggle}>
			{#if state === 'på'}<BellOff size={17} /> Stäng av på den här enheten{:else}<Bell size={17} /> Slå på för den här enheten{/if}
		</button>
	{/if}
	{#if error}<p class="text-sm text-red-600">{error}</p>{/if}
	<form method="POST" action="?/notify" use:enhance={() => async ({ update }) => update({ reset: false })} class="flex flex-col gap-2 border-t border-stone-100 pt-3 dark:border-white/5">
		<label class="flex items-center gap-2 font-normal"><input type="checkbox" name="posts" checked={prefs.notify_posts} class="size-4" onchange={(e) => e.currentTarget.form.requestSubmit()} /> Nya inlägg</label>
		<label class="flex items-center gap-2 font-normal"><input type="checkbox" name="comments" checked={prefs.notify_comments} class="size-4" onchange={(e) => e.currentTarget.form.requestSubmit()} /> Kommentarer och svar där jag är med</label>
		<label class="flex items-center gap-2 font-normal"><input type="checkbox" name="email" checked={prefs.notify_email} class="size-4" onchange={(e) => e.currentTarget.form.requestSubmit()} /> Mejl när något nytt läggs upp</label>
	</form>
</div>
