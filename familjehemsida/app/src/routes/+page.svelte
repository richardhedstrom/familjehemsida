<script>
	import { ArrowRight, Pin } from '@lucide/svelte';
	import Avatar from '$lib/components/Avatar.svelte';
	import StoryCard from '$lib/components/StoryCard.svelte';
	import { dueLabel, greeting } from '$lib/format.js';
	let { data } = $props();
	const userById = $derived(Object.fromEntries(data.users.map((u) => [u.id, u])));
	const t = new Date().toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' });
	const today = t[0].toUpperCase() + t.slice(1);
	const tone = { late: 'text-red-600', soon: 'text-amber-600', normal: 'text-stone-500' };
</script>

<svelte:head><title>Hem · Gundla mosse</title></svelte:head>

<section class="relative mb-10 overflow-hidden rounded-3xl bg-moss-800 px-6 py-8 text-white sm:px-10 sm:py-12 dark:bg-moss-900">
	<div class="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-moss-500/40 blur-3xl"></div>
	<div class="pointer-events-none absolute -bottom-32 left-1/3 size-72 rounded-full bg-ember-400/25 blur-3xl"></div>
	<div class="relative">
		<div class="text-sm font-medium text-moss-200">{today}</div>
		<h1 class="mt-1 text-4xl font-semibold sm:text-5xl">{greeting()}, {data.user.name.split(' ')[0]}</h1>
		<p class="mt-2 max-w-md text-moss-100/80">
			{#if data.mine.length}{data.mine.length} {data.mine.length === 1 ? 'sak' : 'saker'} på gång den närmaste veckan.{:else}Inget akut på listorna. Skönt!{/if}
		</p>
		<div class="mt-6 flex -space-x-2">
			{#each data.users as u}<Avatar user={u} size={36} />{/each}
		</div>
	</div>
</section>

<div class="grid gap-8 lg:grid-cols-[1fr_320px]">
	<div class="flex flex-col gap-8">
		<section>
			<div class="mb-3 flex items-center justify-between">
				<h2 class="text-xl font-semibold">På gång</h2>
				<a href="/listor" class="btn-ghost text-moss-600">Alla listor <ArrowRight size={16} /></a>
			</div>
			{#if data.mine.length}
				<div class="card divide-y divide-stone-100 dark:divide-white/5">
					{#each data.mine as i}
						{@const due = dueLabel(i.due_date)}
						<a href="/listor/{i.list_id}" class="flex items-center gap-3 px-4 py-3 transition hover:bg-stone-50 dark:hover:bg-white/[0.03]">
							<span class="text-xl">{i.emoji}</span>
							<div class="min-w-0 flex-1">
								<div class="truncate">{i.text}</div>
								<div class="text-xs text-stone-500">{i.list_title}{#if due}{' · '}<span class="font-medium {tone[due.tone]}">{due.text}</span>{/if}</div>
							</div>
							{#if i.assigned_to && userById[i.assigned_to]}<Avatar user={userById[i.assigned_to]} size={26} />{/if}
						</a>
					{/each}
				</div>
			{:else}
				<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
					{#each data.lists as l}
						<a href="/listor/{l.id}" class="card p-4 transition hover:-translate-y-0.5">
							<div class="text-2xl">{l.emoji}</div>
							<div class="mt-2 truncate font-medium">{l.title}</div>
							<div class="text-xs text-stone-500">{l.open} kvar</div>
						</a>
					{/each}
				</div>
			{/if}
		</section>

		<section>
			<div class="mb-3 flex items-center justify-between">
				<h2 class="text-xl font-semibold">Senaste berättelser</h2>
				<a href="/berattelser" class="btn-ghost text-moss-600">Alla <ArrowRight size={16} /></a>
			</div>
			{#if data.stories.length}
				<div class="grid gap-5 sm:grid-cols-2">
					{#each data.stories as s, i (s.id)}<StoryCard {s} big={i === 0} />{/each}
				</div>
			{:else}
				<a href="/berattelser/ny" class="card block p-8 text-center text-stone-500 transition hover:text-moss-700">✍️ Skriv den första reseberättelsen</a>
			{/if}
		</section>
	</div>

	<aside>
		<h2 class="mb-3 text-xl font-semibold">Fäst</h2>
		{#if data.pinned.length}
			<div class="flex flex-col gap-2">
				{#each data.pinned as n}
					<a href="/praktiskt/anteckning/{n.id}" class="card flex items-center gap-3 bg-amber-50/70 px-4 py-3 transition hover:-translate-y-0.5 dark:bg-amber-950/20">
						<Pin size={15} class="fill-amber-500 text-amber-500" />
						<span class="truncate font-medium">{n.title}</span>
					</a>
				{/each}
			</div>
		{:else}
			<a href="/praktiskt" class="card block p-5 text-sm text-stone-500">Fäst viktiga anteckningar (wifi, larmkoder, sopschema) under Praktiskt så syns de här.</a>
		{/if}
	</aside>
</div>
