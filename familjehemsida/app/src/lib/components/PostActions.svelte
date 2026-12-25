<script>
	import { Heart, MessageCircle, Share2, SmilePlus } from '@lucide/svelte';
	import { REACTIONS } from '$lib/reactions.js';
	let { post = $bindable() } = $props();
	let picker = $state(false);
	let showWho = $state(false);
	let pressTimer;
	let longPressed = false;

	async function send(emoji, keep = false) {
		// Optimistiskt: uppdatera direkt, rätta med serverns svar
		const before = post.my;
		const next = emoji === null || (before === emoji && !keep) ? null : emoji;
		post.my = next;
		post.likes += (next ? 1 : 0) - (before ? 1 : 0);
		const r = await fetch(`/api/like/${post.id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ emoji, keep }) });
		if (r.ok) Object.assign(post, await r.json());
	}

	/** Dubbeltryck på bilden: ge ett hjärta om jag inte redan reagerat. */
	export function toggleLike(force = null) {
		if (force === true && post.my) return;
		send(REACTIONS[0], force === true);
	}

	function mainClick() {
		if (longPressed) return (longPressed = false);
		send(post.my ? null : REACTIONS[0]);
	}
	function down() {
		longPressed = false;
		pressTimer = setTimeout(() => {
			longPressed = true;
			picker = true;
			navigator.vibrate?.(10);
		}, 450);
	}
	const up = () => clearTimeout(pressTimer);
	function pick(e) {
		picker = false;
		send(e, true);
	}
	function share() {
		const url = `${location.origin}/berattelser/${post.id}`;
		if (navigator.share) navigator.share({ title: post.title, url });
		else navigator.clipboard.writeText(url);
	}
	const names = $derived.by(() => {
		const r = post.reactors ?? [];
		const o = post.others ?? 0;
		if (!r.length) return o ? `${o} ${o === 1 ? 'person' : 'personer'}` : '';
		if (r.length === 1 && !o) return r[0].name;
		if (r.length === 2 && !o) return `${r[0].name} och ${r[1].name}`;
		return `${r[0].name} och ${r.length - 1 + o} till`;
	});
</script>

<svelte:window onclick={(e) => picker && !e.target.closest?.('[data-picker]') && (picker = false)} />

<div class="relative flex items-center gap-1 px-2 pt-2" data-picker>
	<button
		onclick={mainClick}
		onpointerdown={down}
		onpointerup={up}
		onpointerleave={up}
		oncontextmenu={(e) => { e.preventDefault(); picker = true; }}
		aria-label={post.my ? 'Ta bort reaktion' : 'Gilla'}
		class="flex size-10 items-center justify-center rounded-full transition select-none active:scale-90 [-webkit-touch-callout:none] {post.my ? '' : 'text-stone-700 hover:text-stone-900 dark:text-stone-300'}"
	>
		{#if post.my === '❤️'}<Heart size={25} class="fill-red-500 text-red-500" strokeWidth={1.9} />
		{:else if post.my}<span class="text-[24px] leading-none">{post.my}</span>
		{:else}<Heart size={25} strokeWidth={1.9} />{/if}
	</button>
	<button onclick={() => (picker = !picker)} aria-label="Välj reaktion" class="-ml-1 rounded-full p-1.5 text-stone-500 transition hover:text-stone-800 dark:text-stone-400"><SmilePlus size={20} strokeWidth={1.9} /></button>
	<a href="/berattelser/{post.id}#kommentarer" aria-label="Kommentera" class="rounded-full p-2 text-stone-700 transition hover:text-stone-900 dark:text-stone-300"><MessageCircle size={24} strokeWidth={1.9} /></a>
	<button onclick={share} aria-label="Dela" class="rounded-full p-2 text-stone-700 transition hover:text-stone-900 dark:text-stone-300"><Share2 size={22} strokeWidth={1.9} /></button>

	{#if picker}
		<div role="menu" class="absolute bottom-full left-2 z-20 mb-1 grid animate-[pop_.18s_ease-out] grid-cols-6 gap-0.5 rounded-2xl border border-stone-200 bg-white px-1.5 py-1 shadow-lg dark:border-white/10 dark:bg-moss-950">
			{#each REACTIONS as e}
				<button role="menuitem" onclick={() => pick(e)} aria-label="Reagera med {e}" class="flex size-11 items-center justify-center rounded-full text-[26px] transition hover:scale-125 hover:bg-stone-100 dark:hover:bg-white/10 {post.my === e ? 'bg-moss-50 dark:bg-white/10' : ''}">{e}</button>
			{/each}
		</div>
	{/if}
</div>
{#if post.likes}
	<button onclick={() => (showWho = !showWho)} class="flex items-center gap-1.5 px-4 text-left text-sm">
		<span class="flex -space-x-1">{#each (post.reactions ?? []).slice(0, 3) as r}<span class="text-base leading-none">{r.emoji}</span>{/each}</span>
		<span class="font-semibold">{names}</span>
	</button>
	{#if showWho}
		<div class="mt-1 flex flex-wrap gap-1.5 px-4">
			{#each post.reactors as r}<span class="rounded-full bg-stone-100 px-2 py-0.5 text-xs dark:bg-white/10">{r.emoji} {r.name}</span>{/each}
			{#if post.others}<span class="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-500 dark:bg-white/10">+{post.others} till</span>{/if}
		</div>
	{/if}
{/if}
