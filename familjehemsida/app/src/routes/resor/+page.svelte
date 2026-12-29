<script>
	import { enhance } from '$app/forms';
	import { Plane, BedDouble, MapPin, Info, Luggage, CircleDashed, ChevronRight, ListChecks } from '@lucide/svelte';
	import { countdown, fmtDay, fmtRange, nights, daysUntil } from '$lib/trips.js';
	let { data } = $props();
	const icon = (t) => (t === 'flight' ? Plane : t === 'stay' ? BedDouble : MapPin);
</script>

<svelte:head><title>Resor · Gundla mosse</title></svelte:head>

<div class="mx-auto max-w-2xl">
	<div class="mb-6">
		<div class="eyebrow">På väg</div>
		<h1 class="page-title">Kommande resor</h1>
	</div>

	{#if data.error}<p class="mb-4 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">Kunde inte läsa resorna: {data.error}</p>{/if}

	{#if !data.trips.length}
		<div class="card p-8 text-center text-stone-500">
			<Luggage size={36} class="mx-auto mb-3 text-moss-400" />
			Inga planerade resor just nu.
		</div>
	{/if}

	<div class="flex flex-col gap-6">
		{#each data.trips as t (t.id)}
			<section class="card overflow-hidden">
				<header class="flex items-start gap-4 bg-gradient-to-br from-sand-100 to-white px-5 py-4 dark:from-white/5 dark:to-transparent">
					<div class="text-4xl leading-none">{t.emoji}</div>
					<div class="min-w-0 flex-1">
						<h2 class="text-xl font-semibold">{t.name}</h2>
						<div class="text-sm text-stone-500">{t.start ? fmtRange(t.start, t.end) : 'Datum saknas'}{t.place ? ` · ${t.place}` : ''}</div>
					</div>
					{#if t.start}
						<div class="shrink-0 rounded-full px-3 py-1 text-sm font-medium {daysUntil(t.start) <= 0 ? 'bg-ember-500 text-white' : 'bg-moss-50 text-moss-800 dark:bg-moss-900/40 dark:text-moss-200'}">{countdown(t)}</div>
					{/if}
				</header>
				{#if t.items.length}
					<ol class="relative px-5 py-4">
						<span class="absolute top-6 bottom-6 left-[34px] w-px bg-stone-200 dark:bg-white/10"></span>
						{#each t.items as i}
							{@const Icon = icon(i.type)}
							<li class="relative flex gap-3 py-2">
								<span class="z-10 flex size-7 shrink-0 items-center justify-center rounded-full {i.type === 'flight' ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300' : 'bg-moss-100 text-moss-700 dark:bg-moss-500/20 dark:text-moss-300'}"><Icon size={15} /></span>
								<div class="min-w-0 flex-1">
									<div class="text-xs font-medium text-stone-500">
										{fmtDay(i.date)}{i.time ? ` · ${i.time}` : ''}{i.type === 'stay' && i.end ? ` – ${fmtDay(i.end)} · ${nights(i.date, i.end)} ${nights(i.date, i.end) === 1 ? "natt" : "nätter"}` : ''}
									</div>
									<div class="font-medium">{i.title}</div>
									{#if i.detail}<div class="text-sm text-stone-500">{i.detail}</div>{/if}
								</div>
							</li>
						{/each}
					</ol>
				{/if}
				{#if t.open.length}
					<div class="mx-5 mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
						<div class="mb-1 font-medium">Inte klart ännu</div>
						{#each t.open as o}<div class="flex items-start gap-2"><CircleDashed size={14} class="mt-0.5 shrink-0" />{o}</div>{/each}
					</div>
				{/if}
				{#if t.lists.length}
					<div class="grid gap-2 px-5 pb-4 sm:grid-cols-2">
						{#each t.lists as l}
							{@const pct = l.total ? Math.round((l.done / l.total) * 100) : 0}
							<a href="/listor/{l.id}" class="flex items-center gap-3 rounded-xl bg-stone-50 px-3 py-2.5 transition hover:bg-stone-100 dark:bg-white/5">
								<span class="text-xl">{l.emoji}</span>
								<div class="min-w-0 flex-1">
									<div class="truncate text-sm font-medium">{l.title.split(' · ')[0]}</div>
									<div class="mt-1 h-1 overflow-hidden rounded-full bg-stone-200 dark:bg-white/10"><div class="h-full rounded-full bg-moss-500" style="width:{pct}%"></div></div>
								</div>
								<span class="text-xs text-stone-500 tabular-nums">{l.done}/{l.total}</span>
								<ChevronRight size={16} class="text-stone-300" />
							</a>
						{/each}
					</div>
				{:else if data.hasTemplates && t.start && daysUntil(t.start) > 0}
					<form method="POST" action="?/lists" use:enhance class="px-5 pb-4">
						<input type="hidden" name="uid" value={t.id} />
						<button class="btn w-full"><ListChecks size={17} /> Skapa packlista och "innan vi åker"</button>
					</form>
				{/if}
				{#if t.text}<p class="px-5 py-4 text-sm whitespace-pre-line text-stone-600">{t.text}</p>{/if}
				{#if t.notes.length}
					<div class="flex flex-col gap-1 border-t border-stone-100 px-5 py-3 text-sm text-stone-500 dark:border-white/5">
						{#each t.notes as n}<div class="flex items-start gap-2"><Info size={14} class="mt-0.5 shrink-0" />{n}</div>{/each}
					</div>
				{/if}
			</section>
		{/each}
	</div>
	<p class="mt-6 text-center text-xs text-stone-400">Uppdateras varje morgon från resemejlen. Bara ni som bor här ser resorna.</p>
</div>
