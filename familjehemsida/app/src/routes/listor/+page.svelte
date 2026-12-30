<script>
	import { enhance } from '$app/forms';
	import { Plus, ChevronRight } from '@lucide/svelte';
	let { data, form } = $props();
	let open = $state(false);
	const emojis = ['📝', '🏡', '🛒', '🧳', '🔧', '🌱', '🎄', '🎁', '🚗', '⛵', '🍽️', '📚'];
	let emoji = $state('📝');
	let kind = $state('todo');
</script>

<svelte:head><title>Listor · Gundla mosse</title></svelte:head>

<div class="mb-8 flex items-end justify-between gap-4">
	<div>
		<div class="eyebrow">Gemensamt</div>
		<h1 class="page-title">Listor</h1>
	<p class="lead">Att göra-listor och inköpslistor som ni delar. Bocka av när något är klart. Längst ner finns mallarna för packlistor.</p>
	</div>
	<button class="btn" onclick={() => (open = !open)}><Plus size={18} /> Ny lista</button>
</div>

{#if open}
	<form method="POST" action="?/create" use:enhance class="card mb-6 flex flex-col gap-4 p-5">
		<div class="flex flex-wrap gap-1.5">
			{#each emojis as e}
				<button type="button" onclick={() => (emoji = e)} class="flex size-10 items-center justify-center rounded-xl text-xl transition {emoji === e ? 'bg-moss-100 ring-2 ring-moss-400 dark:bg-moss-800' : 'hover:bg-stone-100 dark:hover:bg-white/5'}">{e}</button>
			{/each}
		</div>
		<input type="hidden" name="emoji" value={emoji} />
		<input type="hidden" name="kind" value={kind} />
		<div class="inline-flex self-start rounded-xl bg-stone-100 p-1 dark:bg-white/5">
			<button type="button" onclick={() => (kind = 'todo')} class="rounded-lg px-3 py-1.5 text-sm font-medium transition {kind === 'todo' ? 'bg-white shadow-sm dark:bg-white/10' : 'text-stone-500'}">Att göra</button>
			<button type="button" onclick={() => { kind = 'shopping'; if (emoji === '📝') emoji = '🛒'; }} class="rounded-lg px-3 py-1.5 text-sm font-medium transition {kind === 'shopping' ? 'bg-white shadow-sm dark:bg-white/10' : 'text-stone-500'}">Inköpslista</button>
			<button type="button" onclick={() => { kind = 'pack'; if (emoji === '📝') emoji = '🧳'; }} class="rounded-lg px-3 py-1.5 text-sm font-medium transition {kind === 'pack' ? 'bg-white shadow-sm dark:bg-white/10' : 'text-stone-500'}">Packlista</button>
		</div>
		<label class="flex items-center gap-2 text-sm text-stone-600"><input type="checkbox" name="template" value="1" class="size-4" /> Mall som kopieras till varje resa</label>
		<div class="flex gap-2">
			<input name="title" placeholder="T.ex. Packlista Fjällen" class="flex-1" required autofocus />
			<button class="btn">Skapa</button>
		</div>
		{#if form?.error}<p class="text-sm text-red-600">{form.error}</p>{/if}
	</form>
{/if}

{#if data.lists.length === 0}
	<div class="card p-10 text-center text-stone-500">Inga listor än. Skapa den första!</div>
{:else}
	<div class="grid gap-3 sm:grid-cols-2">
		{#each data.lists as l}
			{@const pct = l.total ? Math.round((l.done / l.total) * 100) : 0}
			<a href="/listor/{l.id}" class="card group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
				<div class="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-sand-100 text-2xl dark:bg-white/5">{l.emoji}</div>
				<div class="min-w-0 flex-1">
					<div class="truncate font-semibold">{l.title}</div>
					<div class="mt-1.5 flex items-center gap-2.5">
						<div class="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-100 dark:bg-white/10">
							<div class="h-full rounded-full bg-moss-500 transition-all" style="width:{pct}%"></div>
						</div>
						<span class="text-xs whitespace-nowrap text-stone-500 tabular-nums">{l.done}/{l.total}</span>
					</div>
				</div>
				<ChevronRight size={18} class="text-stone-300 transition group-hover:translate-x-0.5" />
			</a>
		{/each}
	</div>
{/if}

{#if data.templates.length}
	<h2 class="mt-10 mb-1 font-sans text-sm font-semibold text-stone-500">Mallar för resor</h2>
	<p class="mb-3 text-sm text-stone-400">Kopieras till en resa när ni trycker på "Skapa listor" under Resor.</p>
	<div class="grid gap-3 sm:grid-cols-2">
		{#each data.templates as l}
			<a href="/listor/{l.id}" class="card group flex items-center gap-4 border-dashed p-4 transition hover:shadow-md">
				<div class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sand-100 text-xl dark:bg-white/5">{l.emoji}</div>
				<div class="min-w-0 flex-1"><div class="truncate font-medium">{l.title}</div><div class="text-xs text-stone-500">{l.total} saker</div></div>
				<ChevronRight size={18} class="text-stone-300" />
			</a>
		{/each}
	</div>
{/if}
