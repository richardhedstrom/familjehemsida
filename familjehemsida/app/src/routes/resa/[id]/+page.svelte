<script>
	import { enhance } from '$app/forms';
	import { Heart, MessageCircle, Images, Camera, Plus, Check, Bell, BellOff, ChevronDown } from '@lucide/svelte';
	import { fmtDay } from '$lib/trips.js';
	let { data, form } = $props();
	let tab = $state('idag');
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
	const TABS = [['idag', 'Senaste'], ['rutt', 'Rutten'], ['folj', 'Följ']];
</script>

<svelte:head><title>{data.album.title} · Resan live</title></svelte:head>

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

	<nav class="flex gap-2 py-3" aria-label="Vyer">
		{#each TABS as [k, label]}<button class="chip min-h-11 {tab === k ? 'chip-on' : ''}" onclick={() => (tab = k)}>{label}</button>{/each}
		<a href="/berattelser/dagens?album={data.album.id}" class="btn ml-auto min-h-11 px-3"><Camera size={17} /> Bild</a>
	</nav>

	{#if data.packLists?.length && st.phase === 'fore'}
		<div class="mb-4 flex flex-wrap gap-2">
			{#each data.packLists as l}
				<a href="/listor/{l.id}" class="inline-flex items-center gap-2 rounded-full bg-sand-100 px-3 py-1.5 text-sm font-medium dark:bg-white/5">{l.emoji} {l.title.split(' · ')[0]} <span class="text-stone-500 tabular-nums">{l.done}/{l.total}</span></a>
			{/each}
		</div>
	{/if}

	{#if tab === 'idag'}
		<section class="flex flex-col gap-4 pb-6">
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
				<span class="flex items-center gap-2"><Images size={18} /> Albumet {data.album.title} · {data.photos} bilder</span><span aria-hidden="true">›</span>
			</a>
		</section>
	{:else if tab === 'rutt'}
		<section class="pb-6">
			<p class="mb-4 text-sm text-stone-500">{data.trip.start && data.trip.end ? range(data.trip.start, data.trip.end) + ' · ' : ''}tryck på ett stopp</p>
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
		</section>
	{:else}
		<section class="flex flex-col gap-4 pb-6">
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
	{/if}
</div>
