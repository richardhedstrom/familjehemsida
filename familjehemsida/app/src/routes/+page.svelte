<script>
	import { ArrowRight, Pin, Zap, Lightbulb, CalendarDays, Plane, Mail, ChevronDown } from '@lucide/svelte';
	import { countdown, fmtRange } from '$lib/trips.js';
	import WeatherCard from '$lib/components/WeatherCard.svelte';
	import Avatar from '$lib/components/Avatar.svelte';
	import Hero from '$lib/components/Hero.svelte';
	import StoryCard from '$lib/components/StoryCard.svelte';
	import NewsBar from '$lib/components/NewsBar.svelte';
	import { dueLabel, greeting } from '$lib/format.js';
	let { data } = $props();
	let letterOpen = $state(false);
	const userById = $derived(Object.fromEntries(data.users.map((u) => [u.id, u])));
	const residents = $derived(data.users.filter((u) => u.role !== 'gast'));
	const t = new Date().toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' });
	const today = t[0].toUpperCase() + t.slice(1);
	const tone = { late: 'text-red-600', soon: 'text-amber-600', normal: 'text-stone-500' };
	const first = $derived(data.user.name.split(' ')[0]);
</script>

<svelte:head><title>Hem · Gundla mosse</title></svelte:head>

<Hero photo={data.photo}>
	<div class="text-sm font-medium text-white/80">{today}</div>
	{#if data.guest}
		<h1 class="mt-1 text-4xl font-semibold drop-shadow-sm sm:text-5xl">Välkommen till Gundla mosse</h1>
		<p class="mt-2 max-w-md text-white/85">Kul att du tittar in, {first}! Här delar vi resor, vardag och livet på mossen.</p>
	{:else}
		<h1 class="mt-1 text-4xl font-semibold drop-shadow-sm sm:text-5xl">{greeting()}, {first}</h1>
		<p class="mt-2 max-w-md text-white/85">
			{#if data.mine.length}{data.mine.length} {data.mine.length === 1 ? 'sak' : 'saker'} på gång den närmaste veckan.{:else}Inget akut på listorna. Skönt!{/if}
		</p>
	{/if}
	<div class="mt-5 flex -space-x-2">
		{#each data.users.slice(0, 10) as u}<Avatar user={u} size={34} />{/each}
	</div>
</Hero>

{#each data.live ?? [] as t (t.id)}
	<a href="/resa/{t.id}" class="mb-4 flex items-center gap-3 rounded-2xl bg-moss-700 px-4 py-3.5 text-white shadow-sm transition hover:bg-moss-800">
		<span class="text-2xl">{t.emoji ?? '✈️'}</span>
		<span class="flex-1"><span class="block font-semibold">Resan live · {t.title}</span><span class="text-sm text-white/80">{t.line}</span></span>
		<span aria-hidden="true" class="text-xl">›</span>
	</a>
{/each}
<NewsBar news={data.news} />

{#if data.guest}
	{#if data.weather}<div class="mb-10"><WeatherCard w={data.weather} /></div>{/if}
	<section class="mb-10">
		<div class="mb-3 flex items-center justify-between">
			<h2 class="text-2xl font-semibold">Senaste från oss</h2>
			<a href="/berattelser" class="btn-ghost text-moss-600">Alla <ArrowRight size={16} /></a>
		</div>
		{#if data.stories.length}
			<div class="grid gap-5 sm:grid-cols-2">
				{#each data.stories as s, i (s.id)}<StoryCard {s} big={i === 0} />{/each}
			</div>
		{:else}
			<div class="card p-8 text-center text-stone-500">Snart kommer de första berättelserna här. 🌿</div>
		{/if}
	</section>

	{#if data.house.length > 1}
		<section class="mb-10">
			<h2 class="mb-3 text-2xl font-semibold">Huset</h2>
			<div class="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
				{#each data.house as h}
					<a href={h.url} target="_blank" class="aspect-[4/3] w-64 shrink-0 snap-start overflow-hidden rounded-2xl sm:w-72">
						<img src={h.url.replace('.webp', '_t.webp')} alt={h.caption ?? ''} loading="lazy" class="size-full object-cover transition duration-500 hover:scale-105" />
					</a>
				{/each}
			</div>
		</section>
	{/if}

	<section>
		<h2 class="mb-3 text-2xl font-semibold">Vi i huset</h2>
		<div class="flex flex-wrap gap-4">
			{#each residents as u}
				<div class="flex flex-col items-center gap-1.5">
					<Avatar user={u} size={60} />
					<span class="text-sm font-medium">{u.name.split(' ')[0]}</span>
				</div>
			{/each}
		</div>
	</section>
{:else}
	{#if data.home}
		<a href="/hemma" class="card mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 transition hover:shadow-md">
			{#if data.weather}<div><div class="text-xs text-stone-500">Ute</div><div class="text-lg font-semibold">{Math.round(data.weather.outdoor ?? data.weather.temp)}°</div></div>{/if}
			<div><div class="text-xs text-stone-500">Elpris nu</div><div class="text-lg font-semibold">{data.home.priceNow != null ? Math.round(data.home.priceNow * 100) + ' öre' : '–'}</div></div>
			{#if data.home.netDown?.length}<div class="flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-sm font-medium text-red-700 dark:bg-red-500/10 dark:text-red-300"><span class="size-2 animate-pulse rounded-full bg-red-500"></span>{data.home.netDown.length === 1 ? `${data.home.netDown[0]} nere` : `${data.home.netDown.length} nätverksenheter nere`}</div>{/if}
			{#if data.home.todayKr != null}<div><div class="text-xs text-stone-500">El idag</div><div class="text-lg font-semibold">{Math.round(data.home.todayKr)} kr</div></div>{/if}
			<div class="flex items-center gap-2">
				{#each data.home.persons as p}
					<span class="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm {p.state === 'home' ? 'bg-moss-50 text-moss-800 dark:bg-moss-900/40 dark:text-moss-200' : 'bg-stone-100 text-stone-500 dark:bg-white/5'}"><span class="size-2 rounded-full {p.state === 'home' ? 'bg-moss-500' : 'bg-stone-300'}"></span>{p.name.split(' ')[0]}</span>
				{/each}
			</div>
			<ArrowRight size={16} class="ml-auto text-stone-400" />
		</a>
	{/if}
	<div class="grid gap-8 lg:grid-cols-[1fr_320px]">
		<div class="flex flex-col gap-8">
			{#if data.weekly}
				<section class="card overflow-hidden">
					<div class="flex items-center gap-3 bg-gradient-to-r from-sand-100 to-transparent px-5 py-4 dark:from-white/5">
						<Mail size={20} class="text-ember-600" />
						<div class="min-w-0 flex-1">
							<h2 class="text-xl font-semibold">{data.weekly.title}</h2>
							{#if data.weekly.week}<div class="text-xs text-stone-500">{data.weekly.week}</div>{/if}
						</div>
					</div>
					<div class="prose-story relative px-5 pb-4 text-[15px] {letterOpen ? '' : 'max-h-44 overflow-hidden'}">
						{@html data.weekly.html}
						{#if !letterOpen}<div class="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white dark:from-stone-900"></div>{/if}
					</div>
					<button class="flex w-full items-center justify-center gap-1 border-t border-stone-100 py-2.5 text-sm font-medium text-moss-700 dark:border-white/5" onclick={() => (letterOpen = !letterOpen)}>
						{letterOpen ? 'Visa mindre' : 'Läs hela brevet'} <ChevronDown size={16} class="transition {letterOpen ? 'rotate-180' : ''}" />
					</button>
				</section>
			{/if}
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

		<aside class="flex flex-col gap-8">
			{#if data.trips?.length}
				<section>
					<div class="mb-3 flex items-center justify-between">
						<h2 class="text-xl font-semibold">Kommande resor</h2>
						<a href="/resor" class="btn-ghost text-moss-600" aria-label="Alla resor"><Plane size={17} /></a>
					</div>
					<div class="flex flex-col gap-2">
						{#each data.trips as t (t.id)}
							<a href="/resor" class="card flex items-center gap-3 px-4 py-3 transition hover:shadow-md">
								<span class="text-2xl leading-none">{t.emoji}</span>
								<div class="min-w-0 flex-1">
									<div class="truncate font-medium">{t.name}</div>
									<div class="text-xs text-stone-500">{t.start ? fmtRange(t.start, t.end) : ''}{#if t.open?.length}<span class="text-amber-700 dark:text-amber-300"> · {t.open.length} inte klart</span>{/if}</div>
								</div>
								{#if t.start}<span class="shrink-0 text-xs font-medium text-moss-700 dark:text-moss-300">{countdown(t)}</span>{/if}
							</a>
						{/each}
					</div>
				</section>
			{/if}
			<section>
				<div class="mb-3 flex items-center justify-between">
					<h2 class="text-xl font-semibold">Närmaste dagarna</h2>
					<a href="/kalender" class="btn-ghost text-moss-600" aria-label="Kalender"><CalendarDays size={17} /></a>
				</div>
				{#if data.upcoming.length}
					<div class="card divide-y divide-stone-100 dark:divide-white/5">
						{#each data.upcoming as e}
							<div class="flex items-center gap-3 px-4 py-2.5">
								<span class="h-8 w-1 rounded-full" style="background:{e.cals[0].color}"></span>
								<div class="min-w-0 flex-1">
									<div class="truncate text-sm font-medium">{e.title}</div>
									<div class="text-xs text-stone-500">{e.allDay ? new Date(e.start + 'T12:00:00').toLocaleDateString('sv-SE', { weekday: 'short' }) + ' · heldag' : new Date(e.start).toLocaleString('sv-SE', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</div>
								</div>
							</div>
						{/each}
					</div>
				{:else}
					<a href="/kalender" class="card block p-5 text-sm text-stone-500">Inget i kalendern idag eller imorgon.</a>
				{/if}
			</section>
			<section>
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
			<a href="/praktiskt" class="btn-ghost mt-2 justify-start text-moss-600 lg:hidden"><Lightbulb size={16} /> Allt under Praktiskt</a>
			</section>
		</aside>
	</div>
{/if}
