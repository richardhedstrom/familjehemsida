<script>
	import { PenLine } from '@lucide/svelte';
	import StoryCard from '$lib/components/StoryCard.svelte';
	import { isResident } from '$lib/roles.js';
	let { data } = $props();
</script>

<svelte:head><title>Berättelser · Gundla mosse</title></svelte:head>

<div class="mb-8 flex items-end justify-between gap-4">
	<div>
		<div class="eyebrow">Resor & minnen</div>
		<h1 class="page-title">Berättelser</h1>
	</div>
	{#if isResident(data.user)}<a href="/berattelser/ny" class="btn"><PenLine size={17} /> Skriv</a>{/if}
</div>

{#if data.stories.length === 0}
	<div class="card flex flex-col items-center p-12 text-center">
		<div class="mb-3 text-5xl">🧭</div>
		<h2 class="text-xl font-semibold">Inga berättelser än</h2>
		<p class="mt-1 max-w-sm text-stone-500">Skriv om senaste resan, lägg in bilder från mobilen. Bilderna krymps automatiskt.</p>
		{#if isResident(data.user)}<a href="/berattelser/ny" class="btn mt-5">Skriv den första</a>{/if}
	</div>
{:else}
	<div class="grid gap-5 sm:grid-cols-2">
		{#each data.stories as s, i (s.id)}
			<StoryCard {s} big={i === 0} />
		{/each}
	</div>
{/if}
