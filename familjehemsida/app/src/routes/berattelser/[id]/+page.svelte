<script>
	import { enhance } from '$app/forms';
	import { ArrowLeft, MapPin, Pencil, Trash2 } from '@lucide/svelte';
	import Avatar from '$lib/components/Avatar.svelte';
	import { fmtDate } from '$lib/format.js';
	let { data } = $props();
	const s = $derived(data.story);
	const canEdit = $derived(s.author_id === data.user.id || data.user.isAdmin);
</script>

<svelte:head><title>{s.title} · Gundla mosse</title></svelte:head>

<article class="mx-auto max-w-3xl">
	<div class="mb-4 flex items-center justify-between">
		<a href="/berattelser" class="btn-ghost -ml-3"><ArrowLeft size={18} /> Berättelser</a>
		{#if canEdit}
			<div class="flex gap-1">
				<a href="/berattelser/{s.id}/redigera" class="btn-ghost"><Pencil size={16} /> Redigera</a>
				<form method="POST" action="?/delete" use:enhance onsubmit={(e) => { if (!confirm('Ta bort berättelsen?')) e.preventDefault(); }}>
					<button class="btn-danger" aria-label="Ta bort"><Trash2 size={16} /></button>
				</form>
			</div>
		{/if}
	</div>

	{#if s.cover}
		<div class="-mx-4 mb-8 overflow-hidden sm:mx-0 sm:rounded-3xl">
			<img src={s.cover} alt="" class="max-h-[70vh] w-full object-cover" />
		</div>
	{/if}

	<header class="mb-8">
		{#if s.place}<div class="eyebrow mb-2 flex items-center gap-1"><MapPin size={13} />{s.place}</div>{/if}
		<h1 class="text-4xl leading-[1.1] font-semibold text-moss-900 sm:text-5xl dark:text-moss-100">{s.title}</h1>
		<div class="mt-5 flex items-center gap-3 text-sm text-stone-500">
			<Avatar user={{ name: s.author_name, color: s.author_color }} size={32} />
			<span><span class="font-medium text-stone-700 dark:text-stone-300">{s.author_name ?? 'Okänd'}</span> · {fmtDate(s.trip_date ?? s.created_at)}</span>
		</div>
	</header>

	<div class="prose-story">{@html data.html}</div>
</article>
