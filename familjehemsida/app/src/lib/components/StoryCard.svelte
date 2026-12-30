<script>
	import { MapPin } from '@lucide/svelte';
	import { fmtDate } from '$lib/format.js';
	import { excerpt } from '$lib/excerpt.js';
	let { s, big = false } = $props();
</script>

<a href="/berattelser/{s.id}" class="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg {big ? 'sm:col-span-2 sm:flex-row' : ''}">
	<div class="relative overflow-hidden bg-gradient-to-br from-moss-200 to-sand-200 dark:from-moss-800 dark:to-moss-900 {big ? 'aspect-[16/10] sm:aspect-auto sm:w-3/5' : 'aspect-[16/10]'}">
		{#if s.cover}
			<img src={s.cover.replace('.webp', big ? '.webp' : '_t.webp')} alt="" loading="lazy" class="size-full object-cover transition duration-500 group-hover:scale-[1.03]" />
		{:else}
			<div class="flex size-full items-center justify-center font-display text-5xl text-moss-700/30 dark:text-moss-300/30">{s.title[0]}</div>
		{/if}
		{#if s.place}
			<span class="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-xs font-medium text-white backdrop-blur"><MapPin size={12} />{s.place}</span>
		{/if}
	</div>
	<div class="flex flex-1 flex-col p-5 {big ? 'sm:justify-center sm:p-8' : ''}">
		<div class="text-xs text-stone-500">{fmtDate(s.trip_date ?? s.created_at)} · {s.author_name ?? 'Okänd'}{#if s.trip_title} · ✈️ {s.trip_title}{/if}</div>
		<h2 class="mt-1.5 font-semibold text-moss-900 dark:text-moss-100 {big ? 'text-2xl sm:text-3xl' : 'text-xl'}">{s.title}</h2>
		<p class="mt-2 line-clamp-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{excerpt(s.excerpt, big ? 260 : 140)}</p>
	</div>
</a>
