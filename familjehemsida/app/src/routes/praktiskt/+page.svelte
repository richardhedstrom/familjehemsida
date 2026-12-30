<script>
	import { enhance } from '$app/forms';
	import { Plus, Pin, ExternalLink, Trash2, Link2, StickyNote } from '@lucide/svelte';
	import { relative } from '$lib/format.js';
	let { data, form } = $props();
	let addingLink = $state(false);
	const favicon = (url) => {
		try { return new URL(url).hostname; } catch { return ''; }
	};
</script>

<svelte:head><title>Praktiskt · Gundla mosse</title></svelte:head>

<div class="mb-8">
	<div class="eyebrow">Bra att ha</div>
	<h1 class="page-title">Praktiskt</h1>
	<p class="lead">Anteckningar och länkar som är bra att ha, till exempel wifi, sopschema och manualer. Fäst det viktigaste så syns det på startsidan.</p>
</div>

<section class="mb-12">
	<div class="mb-4 flex items-center justify-between">
		<h2 class="flex items-center gap-2 text-xl font-semibold"><StickyNote size={20} class="text-moss-500" /> Anteckningar</h2>
		<form method="POST" action="?/newNote"><button class="btn"><Plus size={17} /> Ny</button></form>
	</div>
	{#if data.notes.length === 0}
		<div class="card p-8 text-center text-stone-500">Wifi-lösenord, larmkod till stugan, sopschema… Samla det här.</div>
	{:else}
		<div class="columns-1 gap-4 sm:columns-2 lg:columns-3">
			{#each data.notes as n (n.id)}
				<div class="card group relative mb-4 break-inside-avoid p-5 {n.pinned ? 'bg-amber-50/70 dark:bg-amber-950/20' : ''}">
					<form method="POST" action="?/pin" use:enhance class="absolute top-3 right-3">
						<input type="hidden" name="id" value={n.id} />
						<button aria-label="Fäst" class="rounded-lg p-1.5 transition {n.pinned ? 'text-amber-600' : 'text-stone-300 opacity-0 group-hover:opacity-100 hover:text-stone-500 max-sm:opacity-100'}"><Pin size={16} class={n.pinned ? 'fill-current' : ''} /></button>
					</form>
					<a href="/praktiskt/anteckning/{n.id}" class="block">
						<h3 class="pr-8 font-sans text-base font-semibold">{n.title || 'Namnlös'}</h3>
						<div class="prose-story mt-2 line-clamp-[8] text-sm! [&_p]:my-1.5">{@html n.html}</div>
						<div class="mt-3 text-xs text-stone-400">{n.author_name ?? ''} · {relative(n.updated_at)}</div>
					</a>
				</div>
			{/each}
		</div>
	{/if}
</section>

<section>
	<div class="mb-4 flex items-center justify-between">
		<h2 class="flex items-center gap-2 text-xl font-semibold"><Link2 size={20} class="text-moss-500" /> Länkar</h2>
		<button class="btn-ghost" onclick={() => (addingLink = !addingLink)}><Plus size={17} /> Lägg till</button>
	</div>
	{#if addingLink}
		<form method="POST" action="?/addLink" use:enhance={() => async ({ update, result }) => { await update(); if (result.type === 'success') addingLink = false; }} class="card mb-5 grid gap-3 p-5 sm:grid-cols-2">
			<input name="url" placeholder="Adress, t.ex. skolan.se" required class="sm:col-span-2" autofocus />
			<input name="title" placeholder="Namn (valfritt)" />
			<input name="category" placeholder="Kategori, t.ex. Skola" list="cats" />
			<datalist id="cats">{#each data.categories as c}<option value={c}></option>{/each}</datalist>
			<input name="description" placeholder="Kort beskrivning (valfritt)" class="sm:col-span-2" />
			{#if form?.linkError}<p class="text-sm text-red-600">{form.linkError}</p>{/if}
			<div class="flex justify-end sm:col-span-2"><button class="btn">Spara länk</button></div>
		</form>
	{/if}
	{#if data.links.length === 0}
		<div class="card p-8 text-center text-stone-500">Inga länkar än.</div>
	{:else}
		<div class="grid gap-6 sm:grid-cols-2">
			{#each data.categories as cat}
				<div>
					<div class="mb-2 text-xs font-semibold tracking-wider text-stone-400 uppercase">{cat}</div>
					<div class="card divide-y divide-stone-100 dark:divide-white/5">
						{#each data.links.filter((l) => l.category === cat) as l (l.id)}
							<div class="group flex items-center gap-3 px-4 py-3">
								<div class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sand-100 text-sm font-bold text-moss-700 uppercase dark:bg-white/5 dark:text-moss-300">{favicon(l.url)[0] ?? '?'}</div>
								<a href={l.url} target="_blank" rel="noopener noreferrer" class="min-w-0 flex-1">
									<div class="flex items-center gap-1.5 truncate font-medium">{l.title}<ExternalLink size={13} class="shrink-0 text-stone-400" /></div>
									<div class="truncate text-xs text-stone-500">{l.description ?? favicon(l.url)}</div>
								</a>
								<form method="POST" action="?/removeLink" use:enhance class="opacity-0 transition group-hover:opacity-100 max-sm:opacity-50" onsubmit={(e) => { if (!confirm('Ta bort länken?')) e.preventDefault(); }}>
									<input type="hidden" name="id" value={l.id} />
									<button class="rounded-lg p-1.5 text-stone-400 hover:text-red-600" aria-label="Ta bort"><Trash2 size={15} /></button>
								</form>
							</div>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	{/if}
</section>
