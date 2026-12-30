<script>
	// "Nytt sedan sist" + snabbknapp för Dagens bild.
	import { Sparkles, Camera, ArrowRight } from '@lucide/svelte';
	let { news = null } = $props();
	const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
	const parts = $derived(
		news ? [news.posts && plural(news.posts, 'nytt inlägg', 'nya inlägg'), news.comments && plural(news.comments, 'ny kommentar', 'nya kommentarer')].filter(Boolean) : []
	);
</script>

<div class="mb-8 flex flex-col gap-3 sm:flex-row">
	{#if parts.length}
		<a href="/berattelser" class="card flex flex-1 items-center gap-3 border-ember-200 bg-ember-50 px-4 py-3 transition hover:bg-ember-100 dark:border-ember-500/20 dark:bg-ember-500/10">
			<Sparkles size={20} class="shrink-0 text-ember-600" />
			<span class="flex-1 text-sm">
				<span class="font-semibold">Nytt sedan sist:</span> {parts.join(' och ')}{#if news.replies}<span class="text-stone-500"> · {plural(news.replies, 'svar', 'svar')} där du är med</span>{/if}
			</span>
			<ArrowRight size={18} class="shrink-0 text-ember-600" />
		</a>
	{/if}
	<a href="/berattelser/dagens" class="btn justify-center {parts.length ? '' : 'sm:self-start'}"><Camera size={18} /> Lägg upp en bild</a>
</div>
