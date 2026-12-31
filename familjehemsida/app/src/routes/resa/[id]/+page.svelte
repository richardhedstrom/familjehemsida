<script>
	import { enhance } from '$app/forms';
	import { Heart, MessageCircle, Images, Camera, Plus, Check, Bell, BellOff, ChevronDown, ChevronRight, Plane, BedDouble, MapPin, Info, CircleDashed, ListChecks, Lock, Users } from '@lucide/svelte';
	import { fmtDay, nights } from '$lib/trips.js';
	let { data, form } = $props();
	let tab = $state(data.resident && data.album.visibility === 'boende' ? 'plan' : 'berattelse');
	const WHO = [['boende', 'Vi två', 'Ingen berättelse, bara plan och packlista. Bilder därifrån läggs i Bilder.'], ['huset', 'Huset', 'Vi två och barnen hemma ser bilderna och rutten.'], ['nara', 'Nära', 'Även släkt och närmaste vänner kan följa resan.'], ['alla', 'Alla', 'Alla vi har bjudit in kan följa resan.']];
	let openStop = $state(null);
	let asking = $state(false);
	let optionCount = $state(3);

	const st = $derived(data.status);
	const range = (a, b) => (!a ? '' : a === b || !b ? fmtDay(a, { day: 'numeric', month: 'long' }) : `${fmtDay(a, { day: 'numeric', month: 'short' })} – ${fmtDay(b, { day: 'numeric', month: 'short' })}`);
	const headline = $derived(
		st.phase === 'pagar'
			? `Dag ${st.day}${data.house ? ` av ${st.total}` : ''}`
			: st.phase === 'fore'
				? data.house ? (st.daysLeft === 1 ? 'Avresa i morgon' : `Om ${st.daysLeft} dagar`) : 'Snart'
				: `${st.total} dagar · ${data.photos} bilder`
	);
	const thumb = (u) => u?.replace('.webp', '_t.webp');
	const TABS = [['berattelse', 'Berättelsen'], ['plan', 'Planen'], ['packa', 'Packa']];
	const icon = (t) => (t === 'flight' ? Plane : t === 'stay' ? BedDouble : MapPin);
</script>

<svelte:head><title>{data.album.title} · Resor</title></svelte:head>

<div class="mx-auto -mt-6 max-w-xl lg:-mt-10">
	<header class="relative -mx-4 h-64 overflow-hidden bg-moss-800 text-white sm:mx-0 sm:rounded-b-3xl">
		{#if data.hero}<img src={data.hero} alt="" class="absolute inset-0 size-full object-cover" />{/if}
		<div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
		<div class="absolute inset-x-5 bottom-5 flex flex-col gap-1">
			<div class="text-xs font-semibold tracking-widest uppercase opacity-90">{data.album.emoji ?? data.trip.emoji} {data.album.title} · {headline}</div>
			<h1 class="font-display text-4xl leading-tight font-semibold">
				{st.phase === 'pagar' && st.now ? st.now : st.phase === 'fore' ? 'Snart åker vi' : 'Hemma igen'}
			</h1>
			<div class="text-sm opacity-90">
				{#if st.phase === 'pagar'}{fmtDay(new Date().toLocaleDateString('sv-SE'), { weekday: 'long', day: 'numeric', month: 'long' })}{:else if data.trip.start}{range(data.trip.start, data.trip.end)}{/if}
			</div>
		</div>
	</header>

	<a href="/resor" class="btn-ghost -ml-3 mt-3"><span aria-hidden="true">‹</span> Alla resor</a>
	{#if data.resident}
		<form method="POST" action="?/visibility" use:enhance class="card mb-4 flex flex-col gap-2.5 p-4">
			<h2 class="font-semibold">Vem ser resan?</h2>
			<div class="grid grid-cols-4 gap-1.5">
				{#each WHO as [v, label]}
					<button name="v" value={v} class="flex min-h-11 items-center justify-center rounded-xl border px-1 text-sm font-medium whitespace-nowrap {data.album.visibility === v ? 'border-moss-600 bg-moss-50 text-moss-900 dark:bg-moss-500/10 dark:text-moss-100' : 'border-stone-200 text-stone-600 dark:border-white/10 dark:text-stone-300'}">{label}</button>
				{/each}
			</div>
			<p class="text-sm text-stone-500">{WHO.find((w) => w[0] === data.album.visibility)?.[2] ?? ''} Hotell och datum framåt ser bara ni två.</p>
		</form>
		<nav class="mb-1 grid grid-cols-3 gap-1 rounded-2xl bg-sand-100 p-1 dark:bg-white/5" aria-label="Delar av resan">
			{#each TABS as [k, label]}<button class="min-h-11 rounded-xl text-sm font-semibold {tab === k ? 'bg-white shadow-sm dark:bg-white/10' : 'text-stone-500'}" onclick={() => (tab = k)}>{label}</button>{/each}
		</nav>
		<p class="mb-3 px-1 text-sm text-stone-500">
			{tab === 'berattelse' ? (data.album.visibility === 'boende' ? 'Resan är ingen berättelse just nu. Välj Huset, Nära eller Alla ovan om ni vill dela den.' : 'Bilderna, rutten och gissningarna från resan.') : tab === 'plan' ? 'Flyg, boende och det som inte är klart. Bara ni två ser planen.' : 'Packlistan och det som ska göras innan ni åker. Bara ni två ser den.'}
		</p>
	{/if}

	{#if tab === 'berattelse'}
		<section class="flex flex-col gap-4 pb-6">
			<div class="flex items-center justify-between gap-2 pt-2">
				<h2 class="text-lg font-semibold">Senaste från resan</h2>
				<a href="/berattelser/dagens?album={data.album.id}" class="btn min-h-11 px-3"><Camera size={17} /> Lägg upp en bild</a>
			</div>
			{#if data.today.length}
				<div class="text-sm text-stone-500">{data.latestDay ? fmtDay(data.latestDay, { weekday: 'long', day: 'numeric', month: 'long' }) : ''}</div>
				{#each data.today as p (p.id)}
					<a href="/berattelser/{p.id}" class="card block overflow-hidden">
						{#if p.cover}<img src={p.cover} alt="" class="aspect-[4/3] w-full object-cover" loading="lazy" />{/if}
						<div class="flex flex-col gap-1 p-4">
							<div class="text-xs font-semibold text-stone-500 uppercase">{p.author?.split(' ')[0]} · {new Date(p.created_at * 1000).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}{#if p.n > 1} · {p.n} bilder{/if}</div>
							<div class="font-semibold">{p.title}</div>
							<div class="flex gap-4 text-sm text-stone-500"><span class="flex items-center gap-1"><Heart size={14} /> {p.likes}</span><span class="flex items-center gap-1"><MessageCircle size={14} /> {p.comments}</span></div>
						</div>
					</a>
				{/each}
			{:else}
				<div class="card p-8 text-center text-stone-500">Inga bilder än. De första dyker upp här så fort något läggs upp i albumet.</div>
			{/if}

			{#each data.polls as q (q.id)}
				<article class="card flex flex-col gap-3 p-4">
					<div class="text-xs font-semibold tracking-wide text-ember-600 uppercase">Gissa · {q.total} {q.total === 1 ? 'har' : 'har'} svarat{#if q.author} · fråga från {q.author}{/if}</div>
					<h2 class="font-display text-xl leading-snug">{q.question}</h2>
					{#each q.options as o, i}
						<form method="POST" action="?/vote" use:enhance={() => async ({ update }) => update({ reset: false, invalidateAll: true })}>
							<input type="hidden" name="poll" value={q.id} /><input type="hidden" name="choice" value={i} />
							<button disabled={q.answer !== null} class="relative flex min-h-11 w-full overflow-hidden rounded-xl border bg-white px-3.5 py-2.5 text-left dark:bg-white/5 {q.answer === i ? 'border-moss-600' : q.mine === i ? 'border-ember-500' : 'border-stone-200 dark:border-white/10'}">
								{#if o.pct !== null}<span class="absolute inset-y-0 left-0 {q.answer === i ? 'bg-moss-100 dark:bg-moss-500/20' : q.mine === i ? 'bg-ember-100 dark:bg-ember-500/20' : 'bg-sand-100 dark:bg-white/5'}" style="width:{o.pct}%"></span>{/if}
								<span class="relative flex w-full items-center justify-between gap-2">
									<span>{o.label}{#if q.mine === i} <Check size={14} class="inline" />{/if}{#if q.answer === i} · rätt svar{/if}</span>
									{#if o.pct !== null}<span class="font-semibold">{o.pct} %</span>{/if}
								</span>
							</button>
						</form>
						{#if q.answer === i && o.who.length}<p class="-mt-1 text-sm text-moss-700 dark:text-moss-300">Rätt gissat: {o.who.join(', ')} 🎉</p>{/if}
					{/each}
					{#if q.canReveal}
						<form method="POST" action="?/reveal" use:enhance class="flex items-center gap-2 border-t border-stone-100 pt-3 text-sm dark:border-white/5">
							<input type="hidden" name="poll" value={q.id} />
							<span class="text-stone-500">Avslöja:</span>
							<select name="answer" class="flex-1 py-1.5">{#each q.options as o, i}<option value={i}>{o.label}</option>{/each}</select>
							<button class="btn-ghost border border-stone-200 dark:border-white/10">Visa svaret</button>
						</form>
					{/if}
				</article>
			{/each}

			{#if data.canAsk}
				{#if asking}
					<form method="POST" action="?/ask" use:enhance={() => async ({ update, result }) => { await update(); if (result.type === 'success') asking = false; }} class="card flex flex-col gap-3 p-4">
						<h2 class="font-semibold">Ny gissning</h2>
						<input name="question" required maxlength="200" placeholder="T.ex. Vad kostade middagen för två?" />
						{#each Array(optionCount) as _, i}<input name="option" maxlength="80" placeholder="Svar {i + 1}" required={i < 2} />{/each}
						{#if optionCount < 4}<button type="button" class="btn-ghost self-start" onclick={() => optionCount++}><Plus size={15} /> Ett svar till</button>{/if}
						{#if form?.askError}<p class="text-sm text-red-600">{form.askError}</p>{/if}
						<div class="flex justify-end gap-2"><button type="button" class="btn-ghost" onclick={() => (asking = false)}>Avbryt</button><button class="btn">Lägg ut</button></div>
					</form>
				{:else}
					<button class="btn-ghost justify-center border border-dashed border-stone-300 dark:border-white/15" onclick={() => (asking = true)}><Plus size={16} /> Ny gissning</button>
				{/if}
			{/if}

			<a href="/berattelser?album={data.album.id}" class="flex items-center justify-between rounded-2xl bg-moss-50 px-4 py-3.5 font-semibold dark:bg-moss-500/10">
				<span class="flex items-center gap-2"><Images size={18} /> Alla bilder från resan ({data.photos})</span><span aria-hidden="true">›</span>
			</a>

			<h2 class="mt-4 text-lg font-semibold">Rutten</h2>
			<p class="-mt-3 text-sm text-stone-500">{data.trip.start && data.trip.end ? range(data.trip.start, data.trip.end) + ' · ' : ''}tryck på ett stopp för att se bilderna därifrån</p>
			<ol>
				{#each data.stops as s, i}
					<li class="flex gap-3.5">
						<div class="flex w-5 flex-col items-center">
							<span class="mt-1 shrink-0 rounded-full border-2 {s.state === 'now' ? 'size-5 border-ember-200 bg-ember-500' : s.state === 'done' ? 'size-3.5 border-moss-700 bg-moss-700' : 'size-3.5 border-moss-700 bg-white dark:bg-transparent'}"></span>
							{#if i < data.stops.length - 1}<span class="w-0.5 flex-1 {s.state === 'next' ? 'bg-sand-300 dark:bg-white/15' : 'bg-moss-700'}"></span>{/if}
						</div>
						<div class="flex-1 pb-5">
							<button class="flex w-full items-start justify-between gap-2 text-left" onclick={() => (openStop = openStop === i ? null : i)} aria-expanded={openStop === i}>
								<span>
									<span class="block font-semibold">{s.place}{#if s.state === 'now'} <span class="ml-1 rounded-full bg-ember-500 px-2 py-0.5 text-[11px] font-bold text-white uppercase">Här nu</span>{/if}</span>
									<span class="text-sm text-stone-500">{s.from ? range(s.from, s.to) : 'Senare'}{#if s.count} · {s.count} {s.count === 1 ? 'bild' : 'bilder'}{/if}</span>
								</span>
								<ChevronDown size={18} class="mt-1 shrink-0 text-stone-400 transition {openStop === i ? 'rotate-180' : ''}" />
							</button>
							{#if openStop === i}
								<div class="mt-2 flex flex-col gap-2">
									{#each s.stays as h}<div class="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-white/5"><b>{h.title}</b>{#if h.detail}<span class="text-stone-500"> · {h.detail}</span>{/if}</div>{/each}
									{#if s.posts.length}
										<div class="grid grid-cols-3 gap-1.5">
											{#each s.posts as p (p.id)}<a href="/berattelser/{p.id}" aria-label={p.title}>{#if p.cover}<img src={thumb(p.cover)} alt="" class="aspect-square w-full rounded-lg object-cover" loading="lazy" />{:else}<span class="flex aspect-square items-center justify-center rounded-lg bg-sand-100 p-2 text-center text-xs">{p.title}</span>{/if}</a>{/each}
										</div>
									{:else}
										<p class="text-sm text-stone-500">{s.state === 'next' ? 'Bilderna dyker upp här när vi är framme.' : 'Inga bilder härifrån.'}</p>
									{/if}
								</div>
							{/if}
						</div>
					</li>
				{/each}
			</ol>

			<div class="card flex flex-col gap-3 p-5">
				<h2 class="font-display text-2xl">Följ resan</h2>
				<p class="text-stone-600 dark:text-stone-400">Få ett mejl på kvällen med dagens bilder, när något har lagts upp. Högst ett om dagen.</p>
				{#if data.hasEmail}
					<form method="POST" action="?/follow" use:enhance>
						{#if data.follows}
							<button class="btn-ghost w-full justify-center border border-stone-200 dark:border-white/10"><BellOff size={17} /> Sluta följa</button>
						{:else}
							<input type="hidden" name="on" value="1" /><button class="btn w-full justify-center"><Bell size={17} /> Följ resan</button>
						{/if}
					</form>
					{#if data.follows}<p class="text-sm text-moss-700 dark:text-moss-300">Du följer resan ✓</p>{/if}
				{:else}
					<p class="text-sm text-stone-500">Ditt konto saknar e-postadress. Logga in med Google en gång så kopplas den.</p>
				{/if}
			</div>
			{#if !data.house}<p class="text-sm text-stone-500">Du ser bilderna, rutten och gissningarna. Var vi bor och datum framåt ser bara familjen.</p>{/if}
		</section>
	{:else if tab === 'plan'}
		<section class="flex flex-col gap-4 pb-6">
			{#if !data.plan}
				<div class="card p-6 text-center text-stone-500">Resan finns inte längre i resplanen från mejlen. Bilderna ligger kvar.</div>
			{:else}
				{#if data.plan.open.length}
					<div class="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
						<div class="mb-1 font-semibold">Inte klart ännu</div>
						{#each data.plan.open as o}<div class="flex items-start gap-2"><CircleDashed size={14} class="mt-0.5 shrink-0" />{o}</div>{/each}
					</div>
				{/if}
				{#if data.plan.items.length}
					<ol class="card relative px-5 py-4">
						<span class="absolute top-6 bottom-6 left-[34px] w-px bg-stone-200 dark:bg-white/10"></span>
						{#each data.plan.items as i}
							{@const Icon = icon(i.type)}
							<li class="relative flex gap-3 py-2">
								<span class="z-10 flex size-7 shrink-0 items-center justify-center rounded-full {i.type === 'flight' ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300' : 'bg-moss-100 text-moss-700 dark:bg-moss-500/20 dark:text-moss-300'}"><Icon size={15} /></span>
								<div class="min-w-0 flex-1">
									<div class="text-xs font-medium text-stone-500">{fmtDay(i.date)}{i.time ? ` · ${i.time}` : ''}{i.type === 'stay' && i.end ? ` – ${fmtDay(i.end)} · ${nights(i.date, i.end)} ${nights(i.date, i.end) === 1 ? 'natt' : 'nätter'}` : ''}</div>
									<div class="font-medium">{i.title}</div>
									{#if i.detail}<div class="text-sm text-stone-500">{i.detail}</div>{/if}
								</div>
							</li>
						{/each}
					</ol>
				{/if}
				{#if data.plan.text}<p class="card p-4 text-sm whitespace-pre-line text-stone-600">{data.plan.text}</p>{/if}
				{#if data.plan.notes.length}
					<div class="flex flex-col gap-1 px-1 text-sm text-stone-500">{#each data.plan.notes as n}<div class="flex items-start gap-2"><Info size={14} class="mt-0.5 shrink-0" />{n}</div>{/each}</div>
				{/if}
				<p class="px-1 text-xs text-stone-400">Planen uppdateras av sig själv från resemejlen, morgon och eftermiddag.</p>
			{/if}
		</section>
	{:else}
		<section class="flex flex-col gap-3 pb-6">
			{#if data.packLists.length}
				{#each data.packLists as l}
					{@const pct = l.total ? Math.round((l.done / l.total) * 100) : 0}
					<a href="/listor/{l.id}" class="card flex items-center gap-3 px-4 py-3.5">
						<span class="text-2xl">{l.emoji}</span>
						<div class="min-w-0 flex-1">
							<div class="font-semibold">{l.title.split(' · ')[0]}</div>
							<div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-white/10"><div class="h-full rounded-full bg-moss-500" style="width:{pct}%"></div></div>
						</div>
						<span class="text-sm text-stone-500 tabular-nums">{l.done} av {l.total}</span>
						<ChevronRight size={18} class="text-stone-300" />
					</a>
				{/each}
				{#if data.missingTemplates.length && data.plan}
					<form method="POST" action="?/lists" use:enhance><button class="btn-ghost w-full justify-center border border-dashed border-stone-300 dark:border-white/15"><Plus size={16} /> Lägg till {data.missingTemplates.join(', ')}</button></form>
				{/if}
			{:else if data.hasTemplates && data.plan}
				<div class="card flex flex-col gap-3 p-5">
					<h2 class="font-semibold">Ingen packlista än</h2>
					<p class="text-sm text-stone-500">Ett tryck skapar en packlista var, en för det gemensamma och en lista med saker att göra innan ni åker, med datum räknade från avresan. Mallarna ändrar du under Listor.</p>
					<form method="POST" action="?/lists" use:enhance><button class="btn w-full justify-center"><ListChecks size={17} /> Skapa packlistor</button></form>
					{#if form?.listError}<p class="text-sm text-red-600">{form.listError}</p>{/if}
				</div>
			{:else}
				<div class="card p-6 text-center text-stone-500">Packlistor går bara att skapa för resor som finns i resplanen.</div>
			{/if}
		</section>
	{/if}
</div>

