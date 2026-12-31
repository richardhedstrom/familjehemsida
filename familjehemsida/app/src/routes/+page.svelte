<script>
	import { Pin, Mail, ChevronDown } from '@lucide/svelte';
	import { countdown, fmtRange } from '$lib/trips.js';
	import WeatherCard from '$lib/components/WeatherCard.svelte';
	import Avatar from '$lib/components/Avatar.svelte';
	import Hero from '$lib/components/Hero.svelte';
	import NewsBar from '$lib/components/NewsBar.svelte';
	import { dueLabel, greeting } from '$lib/format.js';
	let { data } = $props();
	let letterOpen = $state(false);
	const userById = $derived(Object.fromEntries(data.users.map((u) => [u.id, u])));
	const residents = $derived(data.users.filter((u) => ['admin', 'boende', 'familj'].includes(u.role)));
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

{#snippet head(title, href, label)}
	<div class="mb-3 flex items-end justify-between gap-3">
		<h2 class="text-xl font-semibold">{title}</h2>
		{#if href}<a href={href} class="shrink-0 text-sm font-medium text-moss-700 hover:underline dark:text-moss-300">{label} ›</a>{/if}
	</div>
{/snippet}

{#snippet tiles(list)}
	<div class="grid grid-cols-2 gap-3">
		{#each list as s (s.id)}
			<a href="/berattelser/{s.id}" class="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
				<div class="aspect-square overflow-hidden bg-gradient-to-br from-moss-200 to-sand-200 dark:from-moss-800 dark:to-moss-900">
					{#if s.cover}<img src={s.cover.replace('.webp', '_t.webp')} alt="" loading="lazy" class="size-full object-cover transition duration-500 group-hover:scale-[1.03]" />{:else}<div class="flex size-full items-center justify-center p-3 text-center font-display text-lg text-moss-800/60 dark:text-moss-200/60">{s.title}</div>{/if}
				</div>
				<div class="p-3">
					<div class="truncate text-sm font-semibold">{s.title}</div>
					<div class="truncate text-xs text-stone-500">{s.author_name?.split(' ')[0] ?? ''}{#if s.trip_title} · ✈️ {s.trip_title}{/if}</div>
				</div>
			</a>
		{/each}
	</div>
{/snippet}

{#if data.live?.length}
	<section class="mb-8">
		{@render head('Just nu', null)}
		<div class="flex flex-col gap-2">
			{#each data.live as t (t.id)}
				<a href="/resa/{t.id}" class="flex items-center gap-3 rounded-2xl bg-moss-700 px-4 py-3.5 text-white shadow-sm transition hover:bg-moss-800">
					<span class="text-2xl">{t.emoji ?? '✈️'}</span>
					<span class="flex-1"><span class="block font-semibold">{t.title}</span><span class="text-sm text-white/80">{t.line}</span></span>
					<span class="text-sm font-medium text-white/90">Följ resan ›</span>
				</a>
			{/each}
		</div>
	</section>
{/if}
<NewsBar news={data.news} />

{#if data.guest}
	<section class="card mb-10 p-5">
		<h2 class="text-xl font-semibold">Så här fungerar sidan</h2>
		<ul class="mt-3 flex flex-col gap-2.5 text-[15px] text-stone-700 dark:text-stone-300">
			<li class="flex gap-3"><span class="text-xl">✈️</span><span><b>Resor:</b> följ med när vi reser. Där ser du bilderna, var vi är och kan gissa med i våra frågor.</span></li>
			<li class="flex gap-3"><span class="text-xl">📷</span><span><b>Bilder:</b> vardagen hemma på Gundla mosse.</span></li>
			<li class="flex gap-3"><span class="text-xl">♥</span><span>Tryck på <b>hjärtat</b> under en bild för att gilla, eller skriv en <b>kommentar</b>. Det blir vi glada av!</span></li>
			<li class="flex gap-3"><span class="text-xl">🔔</span><span>Vill du ha ett mejl när det händer något på en resa? Öppna resan och tryck <b>Följ resan</b>.</span></li>
		</ul>
	</section>

	<section class="mb-10">
		{@render head('Senaste bilderna', '/berattelser', 'Visa alla bilder')}
		{#if data.stories.length}
{@render tiles(data.stories)}
		{:else}
			<div class="card p-8 text-center text-stone-500">Snart kommer de första bilderna här. 🌿</div>
		{/if}
	</section>

	{#if data.weather}<section class="mb-10">{@render head('Vädret på mossen', null)}<WeatherCard w={data.weather} /></section>{/if}

	{#if data.house.length > 1}
		<section class="mb-10">
			{@render head('Huset', null)}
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
		{@render head('Vi i huset', null)}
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
	<div class="grid gap-10 lg:grid-cols-[1fr_320px]">
		<div class="flex flex-col gap-10">
			<section>
				{@render head('Senaste bilderna', '/berattelser', 'Visa alla bilder')}
				{#if data.stories.length}
{@render tiles(data.stories)}
				{:else}
					<a href="/berattelser/dagens" class="card block p-8 text-center text-stone-500 transition hover:text-moss-700">📷 Lägg upp den första bilden</a>
				{/if}
			</section>

			<section>
				{@render head('Att göra och handla', '/listor', 'Visa alla listor')}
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
					<p class="mb-3 text-sm text-stone-500">Inget bråttom den närmaste veckan. Så här ser listorna ut:</p>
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

			{#if data.weekly}
				<section>
					{@render head('Veckobrevet', null)}
					<div class="card overflow-hidden">
						<div class="flex items-center gap-3 bg-gradient-to-r from-sand-100 to-transparent px-5 py-4 dark:from-white/5">
							<Mail size={20} class="text-ember-600" />
							<div class="min-w-0 flex-1">
								<h3 class="text-lg font-semibold">{data.weekly.title}</h3>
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
					</div>
				</section>
			{/if}
		</div>

		<aside class="flex flex-col gap-10">
			<section>
				{@render head('Den här veckan', '/kalender', 'Kalendern')}
				{#if data.upcoming.length}
					<div class="card divide-y divide-stone-100 dark:divide-white/5">
						{#each data.upcoming as e}
							<div class="flex items-center gap-3 px-4 py-2.5">
								<span class="h-8 w-1 rounded-full" style="background:{e.cals[0].color}"></span>
								<div class="min-w-0 flex-1">
									<div class="truncate text-sm font-medium">{e.title}</div>
									<div class="text-xs text-stone-500">{e.allDay ? new Date(e.start + 'T12:00:00').toLocaleDateString('sv-SE', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · heldag' : new Date(e.start).toLocaleString('sv-SE', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
								</div>
							</div>
						{/each}
					</div>
				{:else}
					<a href="/kalender" class="card block p-5 text-sm text-stone-500">Inget i kalendern den närmaste veckan.</a>
				{/if}
			</section>

			{#if data.trips?.length}
				<section>
					{@render head('Kommande resor', '/resor', 'Alla resor')}
					<div class="flex flex-col gap-2">
						{#each data.trips as t (t.id)}
							<a href={t.albumId ? `/resa/${t.albumId}` : '/resor'} class="card flex items-center gap-3 px-4 py-3 transition hover:shadow-md">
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

			{#if data.home}
				<section>
					{@render head('Huset just nu', '/hemma', 'Allt om huset')}
					<a href="/hemma" class="card flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 transition hover:shadow-md">
						{#if data.weather}<div><div class="text-xs text-stone-500">Ute</div><div class="text-lg font-semibold">{Math.round(data.weather.outdoor ?? data.weather.temp)}°</div></div>{/if}
						<div><div class="text-xs text-stone-500">Elpris nu</div><div class="text-lg font-semibold">{data.home.priceNow != null ? Math.round(data.home.priceNow * 100) + ' öre' : '–'}</div></div>
						{#if data.home.todayKr != null}<div><div class="text-xs text-stone-500">El idag</div><div class="text-lg font-semibold">{Math.round(data.home.todayKr)} kr</div></div>{/if}
						{#if data.home.netDown?.length}<div class="flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-sm font-medium text-red-700 dark:bg-red-500/10 dark:text-red-300"><span class="size-2 animate-pulse rounded-full bg-red-500"></span>{data.home.netDown.length === 1 ? `${data.home.netDown[0]} nere` : `${data.home.netDown.length} nätverksenheter nere`}</div>{/if}
						<div class="flex w-full flex-wrap items-center gap-2">
							{#each data.home.persons as p}
								<span class="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm {p.state === 'home' ? 'bg-moss-50 text-moss-800 dark:bg-moss-900/40 dark:text-moss-200' : 'bg-stone-100 text-stone-500 dark:bg-white/5'}"><span class="size-2 rounded-full {p.state === 'home' ? 'bg-moss-500' : 'bg-stone-300'}"></span>{p.name.split(' ')[0]} {p.state === 'home' ? 'hemma' : 'borta'}</span>
							{/each}
						</div>
					</a>
				</section>
			{/if}

			<section>
				{@render head('Fäst från Praktiskt', '/praktiskt', 'Praktiskt')}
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
			</section>
		</aside>
	</div>
{/if}
