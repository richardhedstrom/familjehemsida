<script>
	import { onMount } from 'svelte';
	import { BellRing, X, Share } from '@lucide/svelte';
	import { currentSubscription, isIos, isStandalone, pushSupported, subscribe } from '$lib/push-client.js';

	let show = $state(false);
	let iosHint = $state(false);
	let error = $state('');
	let busy = $state(false);

	onMount(async () => {
		if (localStorage.getItem('push_prompt_dismissed')) return;
		if (isIos() && !isStandalone()) {
			iosHint = true;
			show = true;
			return;
		}
		if (!pushSupported() || Notification.permission === 'denied') return;
		show = !(await currentSubscription());
	});
	const dismiss = () => {
		localStorage.setItem('push_prompt_dismissed', '1');
		show = false;
	};
	async function enable() {
		busy = true;
		try {
			await subscribe();
			show = false;
		} catch (e) {
			error = e.message;
		}
		busy = false;
	}
</script>

{#if show}
	<div class="card relative mb-5 flex gap-3 border-ember-300/60 bg-ember-300/10 p-4">
		<BellRing size={22} class="mt-0.5 shrink-0 text-ember-500" />
		<div class="flex-1 text-sm">
			{#if iosHint}
				<div class="font-semibold">Vill du få notis om nya inlägg?</div>
				<p class="mt-1 text-stone-600 dark:text-stone-400">Lägg sidan på hemskärmen först: tryck på <Share size={14} class="inline" /> <b>Dela</b> i Safari → <b>Lägg till på hemskärmen</b>. Öppna sedan appen därifrån.</p>
			{:else}
				<div class="font-semibold">Få en notis när det kommer nya inlägg</div>
				<button class="btn mt-2.5 px-3.5 py-2" onclick={enable} disabled={busy}>Slå på notiser</button>
				{#if error}<p class="mt-2 text-red-600">{error}</p>{/if}
			{/if}
		</div>
		<button class="absolute top-2 right-2 rounded-lg p-1.5 text-stone-400 hover:text-stone-600" aria-label="Stäng" onclick={dismiss}><X size={16} /></button>
	</div>
{/if}
