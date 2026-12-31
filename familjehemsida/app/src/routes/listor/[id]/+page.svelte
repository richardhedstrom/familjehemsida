<script>
	import { enhance } from '$app/forms';
	import { ArrowLeft, Check, Trash2, CalendarDays, UserRound, MoreHorizontal, X, Pencil } from '@lucide/svelte';
	import Avatar from '$lib/components/Avatar.svelte';
	import { dueLabel } from '$lib/format.js';
	import { sectionsFor, emojiFor, offsetLabel } from '$lib/sections.js';

	let { data } = $props();
	const userById = $derived(Object.fromEntries(data.users.map((u) => [u.id, u])));
	const open = $derived(data.items.filter((i) => !i.done));
	const done = $derived(data.items.filter((i) => i.done));

	const SECTIONS = $derived(sectionsFor(data.list.kind) ?? []);
	const SECTION_EMOJI = $derived(emojiFor(data.list.kind));
	const shopping = $derived(SECTIONS.length > 0);
	const template = $derived(!!data.list.template);
	let section = $state(data.list.kind === 'pack' ? 'Kläder' : 'Mataffär');
	const grouped = $derived(
		SECTIONS.map((s) => [s, open.filter((i) => (i.section ?? 'Övrigt') === s)]).filter(([, items]) => items.length)
	);
	let showDetails = $state(false);
	let showDone = $state(false);
	let editing = $state(null);
	let menu = $state(false);
	let renaming = $state(false);
	let input;

	const addEnhance = ({ formElement }) => {
		return async ({ update }) => {
			await update();
			formElement.reset();
			input?.focus();
		};
	};
	const tone = { late: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300', soon: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300', normal: 'bg-stone-100 text-stone-600 dark:bg-white/5 dark:text-stone-400' };
</script>

<svelte:head><title>{data.list.title} · Gundla mosse</title></svelte:head>

<a href="/listor" class="btn-ghost -ml-3 mb-4"><ArrowLeft size={18} /> Listor</a>

<div class="mb-6 flex items-start justify-between gap-3">
	{#if renaming}
		<form method="POST" action="?/rename" use:enhance={() => async ({ update }) => { await update(); renaming = false; }} class="flex flex-1 gap-2">
			<input name="title" value={data.list.title} class="flex-1 text-xl" autofocus />
			<button class="btn">Spara</button>
		</form>
	{:else}
		<h1 class="page-title flex items-center gap-3"><span>{data.list.emoji}</span>{data.list.title}</h1>
	{/if}
	<div class="relative">
		<button class="btn-ghost" aria-label="Fler val" onclick={() => (menu = !menu)}><MoreHorizontal size={20} /></button>
		{#if menu}
			<div class="card absolute right-0 z-20 mt-1 w-48 p-1.5">
				<button class="btn-ghost w-full justify-start" onclick={() => { renaming = true; menu = false; }}><Pencil size={16} /> Byt namn</button>
				{#if data.list.kind !== 'pack'}
				<form method="POST" action="?/setKind" use:enhance={() => async ({ update }) => { await update(); menu = false; }}>
					<input type="hidden" name="kind" value={shopping ? 'todo' : 'shopping'} />
					<button class="btn-ghost w-full justify-start">{shopping ? '📝 Gör till att göra-lista' : '🛒 Gör till inköpslista'}</button>
				</form>
				{/if}
				{#if data.canDelete}
				<form method="POST" action="?/deleteList" use:enhance onsubmit={(e) => { if (!confirm('Ta bort hela listan?')) e.preventDefault(); }}>
					<button class="btn-danger w-full justify-start"><Trash2 size={16} /> Ta bort listan</button>
				</form>
				{/if}
			</div>
		{/if}
	</div>
</div>

{#if data.resident && !template && !data.list.trip_uid}
	<form method="POST" action="?/share" use:enhance class="mb-4 flex flex-wrap items-center gap-2 text-sm">
		<span class="font-semibold">Vem ser listan?</span>
		<div class="grid grid-cols-2 gap-1 rounded-xl bg-sand-100 p-1 dark:bg-white/5">
			<button name="v" value="boende" class="min-h-9 rounded-lg px-3 font-medium {data.list.visibility !== 'huset' ? 'bg-white shadow-sm dark:bg-white/10' : 'text-stone-500'}">Vi två</button>
			<button name="v" value="huset" class="min-h-9 rounded-lg px-3 font-medium {data.list.visibility === 'huset' ? 'bg-white shadow-sm dark:bg-white/10' : 'text-stone-500'}">Huset</button>
		</div>
		<span class="text-stone-500">{data.list.visibility === 'huset' ? 'Barnen hemma ser och kan skriva på listan.' : 'Bara ni två.'}</span>
	</form>
{/if}
{#if template}
	<p class="mb-4 rounded-xl bg-sand-100 px-4 py-3 text-sm text-stone-600 dark:bg-white/5 dark:text-stone-300">Det här är en <strong>mall</strong>. Den kopieras till varje resa när ni trycker på "Skapa listor" under Resor. Ändringar här gäller kommande resor, inte listor som redan är skapade.{#if data.list.kind === 'todo'} Ange hur många dagar före avresan varje sak ska vara klar, så får den ett datum.{/if}</p>
{:else if data.list.trip_uid}
	<a href="/resor" class="mb-4 inline-flex text-sm text-moss-700 underline-offset-2 hover:underline dark:text-moss-300">Hör till en resa · se alla resor</a>
{/if}

<!-- Lägg till -->
<form method="POST" action="?/add" use:enhance={addEnhance} class="card mb-6 p-2">
	<div class="flex items-center gap-2">
		<input bind:this={input} name="text" placeholder="Lägg till…" autocomplete="off" required class="flex-1 border-0 bg-transparent shadow-none focus:ring-0 dark:bg-transparent" />
		<button type="button" class="btn-ghost px-2.5 {showDetails ? 'text-moss-600' : ''}" aria-label="Datum och ansvarig" onclick={() => (showDetails = !showDetails)}><CalendarDays size={18} /></button>
		<button class="btn px-3.5">Lägg till</button>
	</div>
	{#if shopping}
		<input type="hidden" name="section" value={section} />
		<div class="flex gap-1.5 overflow-x-auto border-t border-stone-100 px-2 pt-2.5 pb-1 dark:border-white/5">
			{#each SECTIONS as s}
				<button type="button" onclick={() => (section = s)} class="shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition {section === s ? 'bg-moss-700 text-white' : 'bg-stone-100 text-stone-600 dark:bg-white/5 dark:text-stone-300'}">{SECTION_EMOJI[s]} {s}</button>
			{/each}
		</div>
	{/if}
	{#if showDetails}
		<div class="flex flex-wrap gap-2 border-t border-stone-100 px-2 pt-3 pb-1 dark:border-white/5">
			{#if template}
				<label class="flex items-center gap-2 text-sm text-stone-500"><input type="number" name="days_before" min="-365" max="365" class="w-20 py-2 text-sm" /> dagar före avresan</label>
			{:else}
			<select name="assigned_to" class="py-2 text-sm">
				<option value="">Ingen ansvarig</option>
				{#each data.users as u}<option value={u.id}>{u.name}</option>{/each}
			</select>
			<input type="date" name="due_date" class="py-2 text-sm" />
			{/if}
		</div>
	{/if}
</form>

{#snippet item(i)}
	{@const due = dueLabel(i.due_date)}
	{#if editing === i.id}
		<form method="POST" action="?/edit" use:enhance={() => async ({ update }) => { await update(); editing = null; }} class="flex flex-col gap-2 p-3">
			<input type="hidden" name="id" value={i.id} />
			<input name="text" value={i.text} required autofocus />
			<div class="flex flex-wrap gap-2">
				<select name="assigned_to" class="py-2 text-sm">
					<option value="">Ingen ansvarig</option>
					{#each data.users as u}<option value={u.id} selected={u.id === i.assigned_to}>{u.name}</option>{/each}
				</select>
				{#if template}
					<label class="flex items-center gap-2 text-sm text-stone-500"><input type="number" name="days_before" min="-365" max="365" value={i.due_offset == null ? '' : -i.due_offset} class="w-20 py-2 text-sm" /> dagar före</label>
				{:else}
				<input type="date" name="due_date" value={i.due_date ?? ''} class="py-2 text-sm" />
				{/if}
				{#if shopping}
					<select name="section" class="py-2 text-sm">{#each SECTIONS as s}<option selected={(i.section ?? 'Övrigt') === s}>{s}</option>{/each}</select>
				{/if}
				<div class="ml-auto flex gap-1">
					<button type="button" class="btn-ghost" onclick={() => (editing = null)}><X size={16} /></button>
					<button class="btn">Spara</button>
				</div>
			</div>
		</form>
	{:else}
		<div class="group flex items-center gap-3 px-3 py-2.5">
			<form method="POST" action="?/toggle" use:enhance>
				<input type="hidden" name="id" value={i.id} />
				<button
					aria-label={i.done ? 'Markera som ej klar' : 'Markera som klar'}
					class="flex size-6 items-center justify-center rounded-full border-2 transition {i.done ? 'border-moss-500 bg-moss-500 text-white' : 'border-stone-300 hover:border-moss-400 dark:border-stone-600'}"
				>
					{#if i.done}<Check size={14} strokeWidth={3} />{/if}
				</button>
			</form>
			<button class="min-w-0 flex-1 text-left" onclick={() => (editing = i.id)}>
				<span class="block text-[15px] {i.done ? 'text-stone-400 line-through' : ''}">{i.text}</span>
				{#if template && i.due_offset != null}
					<span class="mt-1 flex"><span class="rounded-md bg-stone-100 px-1.5 py-0.5 text-xs font-medium text-stone-600 dark:bg-white/5 dark:text-stone-400">{offsetLabel(i.due_offset)}</span></span>
				{/if}
				{#if !i.done && (due || i.assigned_to)}
					<span class="mt-1 flex items-center gap-2">
						{#if due}<span class="rounded-md px-1.5 py-0.5 text-xs font-medium {tone[due.tone]}">{due.text}</span>{/if}
						{#if i.assigned_to && userById[i.assigned_to]}<span class="flex items-center gap-1 text-xs text-stone-500"><UserRound size={12} />{userById[i.assigned_to].name}</span>{/if}
					</span>
				{/if}
			</button>
			{#if i.done && i.done_by && userById[i.done_by]}<Avatar user={userById[i.done_by]} size={22} />{/if}
			{#if !i.done && i.assigned_to && userById[i.assigned_to]}<Avatar user={userById[i.assigned_to]} size={26} />{/if}
			<form method="POST" action="?/remove" use:enhance class="opacity-0 transition group-hover:opacity-100 max-sm:opacity-60">
				<input type="hidden" name="id" value={i.id} />
				<button class="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600" aria-label="Ta bort"><Trash2 size={16} /></button>
			</form>
		</div>
	{/if}
{/snippet}

{#if open.length && shopping}
	<div class="flex flex-col gap-5">
		{#each grouped as [name, items] (name)}
			<section>
				<h2 class="mb-2 flex items-center gap-2 font-sans text-sm font-semibold text-stone-500">{SECTION_EMOJI[name]} {name} <span class="text-stone-400">{items.length}</span></h2>
				<div class="card divide-y divide-stone-100 dark:divide-white/5">
					{#each items as i (i.id)}{@render item(i)}{/each}
				</div>
			</section>
		{/each}
	</div>
{:else if open.length}
	<div class="card divide-y divide-stone-100 dark:divide-white/5">
		{#each open as i (i.id)}{@render item(i)}{/each}
	</div>
{:else}
	<div class="card p-8 text-center text-stone-500">🎉 Allt är klart!</div>
{/if}

{#if done.length}
	<div class="mt-6 flex items-center justify-between">
		<button class="btn-ghost -ml-3" onclick={() => (showDone = !showDone)}>{showDone ? 'Dölj' : 'Visa'} klara ({done.length})</button>
		{#if showDone}
			<form method="POST" action="?/clearDone" use:enhance>
				<button class="btn-danger text-xs">Rensa klara</button>
			</form>
		{/if}
	</div>
	{#if showDone}
		<div class="card mt-2 divide-y divide-stone-100 opacity-80 dark:divide-white/5">
			{#each done as i (i.id)}{@render item(i)}{/each}
		</div>
	{/if}
{/if}
