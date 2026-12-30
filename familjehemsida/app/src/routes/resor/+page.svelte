<script>
	import { Luggage, ChevronRight, Lock, CircleDashed } from '@lucide/svelte';
	import { fmtRange } from '$lib/trips.js';
	let { data } = $props();
	const when = (t) =>
		t.phase === 'pagar'
			? `Dag ${t.day}${data.resident ? ` av ${t.total}` : ''}${t.now ? ` · ${t.now}` : ''}`
			: t.phase === 'fore'
				? t.start ? `${fmtRange(t.start, t.end)} · om ${t.daysLeft} ${t.daysLeft === 1 ? 'dag' : 'dagar'}` : 'Snart'
				: t.start ? fmtRange(t.start, t.end) : '';
	const groups = $derived([
		['Pågår nu', data.now],
		['Kommande', data.coming],
		['Tidigare resor', data.past]
	]);
</script>

<svelte:head><title>Resor · Gundla mosse</title></svelte:head>

<div class="mx-auto max-w-2xl">
	<div class="mb-6">
		<div class="eyebrow">Resor</div>
		<h1 class="page-title">Våra resor</h1>
		<p class="lead">
			{#if data.resident}Varje resa har en berättelse med bilder som ni delar, en plan med flyg och boende, och en packlista. Planen och packlistan ser bara ni två. Ni väljer själva vilka resor som blir berättelser.{:else}Följ med på våra resor. Tryck på en resa för att se bilderna, var vi är och för att gissa med i frågorna.{/if}
		</p>
	</div>

	{#if data.error}<p class="mb-4 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">Kunde inte läsa resplanen från Home Assistant: {data.error}</p>{/if}

	{#if !data.now.length && !data.coming.length && !data.past.length}
		<div class="card p-8 text-center text-stone-500">
			<Luggage size={36} class="mx-auto mb-3 text-moss-400" />
			Inga resor än.
		</div>
	{/if}

	{#each groups as [label, list]}
		{#if list.length}
			<section class="mb-8">
				<h2 class="mb-3 text-sm font-semibold tracking-wide text-stone-500 uppercase">{label}</h2>
				<div class="flex flex-col gap-3">
					{#each list as t (t.id)}
						<a href="/resa/{t.id}" class="card flex items-stretch overflow-hidden transition hover:shadow-md">
							<div class="relative w-28 shrink-0 bg-sand-100 sm:w-36 dark:bg-white/5">
								{#if t.cover}<img src={t.cover.replace('.webp', '_t.webp')} alt="" class="absolute inset-0 size-full object-cover" loading="lazy" />{:else}<span class="absolute inset-0 flex items-center justify-center text-4xl">{t.emoji}</span>{/if}
								{#if t.phase === 'pagar'}<span class="absolute top-2 left-2 rounded-full bg-ember-500 px-2 py-0.5 text-[11px] font-bold text-white uppercase">Nu</span>{/if}
							</div>
							<div class="flex min-w-0 flex-1 flex-col gap-1 p-4">
								<div class="flex items-center gap-2">
									<h3 class="truncate text-lg font-semibold">{t.emoji} {t.title}</h3>
								</div>
								<div class="text-sm text-stone-500">{when(t)}</div>
								<div class="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-stone-500">
									{#if t.visibility !== 'boende' || t.posts}<span>{t.posts ? `${t.posts} inlägg` : 'Inga bilder än'}</span>{/if}
									{#if data.resident}<span class="flex items-center gap-1">{#if t.visibility === 'boende'}<Lock size={12} /> Ingen berättelse{:else if t.visibility === 'huset'}<Lock size={12} /> Familjen ser den{:else}Alla ser den{/if}</span>{/if}
									{#if t.open}<span class="flex items-center gap-1 text-amber-700 dark:text-amber-300"><CircleDashed size={12} /> {t.open} inte klart</span>{/if}
									{#each t.lists as l}<span>{l.emoji} {l.done}/{l.total}</span>{/each}
								</div>
							</div>
							<span class="flex items-center pr-3 text-stone-300"><ChevronRight size={20} /></span>
						</a>
					{/each}
				</div>
			</section>
		{/if}
	{/each}
	{#if data.resident}<p class="mt-2 text-center text-xs text-stone-400">Nya resor dyker upp här av sig själva när bokningarna kommer i mejlen.</p>{/if}
</div>
