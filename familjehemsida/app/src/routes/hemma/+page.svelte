<script>
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { isBusy } from '$lib/autorefresh.js';
	import { Zap, Thermometer, Flame, Droplets, House, Video, X, Plug, Wifi, WifiOff, TriangleAlert, ShieldCheck, ShieldAlert, Bell } from '@lucide/svelte';
	import WeatherCard from '$lib/components/WeatherCard.svelte';
	import PriceChart from '$lib/components/PriceChart.svelte';

	let { data, form } = $props();
	const aw = $derived(data.away);
	const MODE_LABEL = { auto: 'Automatiskt', on: 'På', off: 'Av' };
	const h = $derived(data.house);
	let live = $state(null);
	let frame = $state(null);
	// "Live" = ny stillbild varje sekund. Nästa bild laddas klart innan den byts in, så rutan blir aldrig svart.
	// (MJPEG-strömmen fastnade bakom Cloudflare.)
	$effect(() => {
		const id = live;
		frame = null;
		if (!id) return;
		let stop = false, url = null;
		const next = () => {
			if (stop) return;
			const img = new Image();
			const started = Date.now();
			img.onload = img.onerror = () => {
				if (stop) return;
				if (img.complete && img.naturalWidth) frame = img.src;
				setTimeout(next, Math.max(0, 1000 - (Date.now() - started)));
			};
			img.src = `/api/ha/camera/${id}?t=${Date.now()}`;
		};
		next();
		return () => (stop = true);
	});
	let tick = $state(Date.now());

	onMount(() => {
		const i = setInterval(() => {
			tick = Date.now();
			if (document.visibilityState === 'visible' && !isBusy()) invalidateAll();
		}, 30000);
		return () => clearInterval(i);
	});
	const kr = (v) => (v == null ? '–' : v.toLocaleString('sv-SE', { maximumFractionDigits: 0 }) + ' kr');
	const ore = (v) => (v == null ? '–' : Math.round(v * 100) + ' öre');
	const deg = (v) => (v == null ? '–' : `${v.toLocaleString('sv-SE', { maximumFractionDigits: 1 })}°`);
	// IVT:s hvac_action säger ofta "idle" fast kompressorn går, så lita först på HA:s egen driftsensor och kompressorns varvtal
	const MODES = { heat: 'Värme', auto: 'Auto', off: 'Av', cool: 'Kyla' };
	function pumpMode(p) {
		if (p.drift) return p.drift;
		if (p.modulation != null) return p.modulation > 0 ? 'Värmer' : 'Vilar';
		if (p.action === 'heating') return 'Värmer';
		return MODES[p.mode] ?? p.mode;
	}
	const NET_STATE = { connected: 'Uppe', disconnected: 'Nere', heartbeat_missed: 'Svarar inte', upgrading: 'Uppdateras', provisioning: 'Konfigureras', pending: 'Ansluter', adopting: 'Ansluter', isolated: 'Isolerad', inform_error: 'Fel', adoption_failed: 'Fel', firmware_mismatch: 'Fel firmware', unavailable: 'Okänd', unknown: 'Okänd' };
	const netDown = $derived(h.network?.devices.filter((d) => !d.up) ?? []);
	const since = (t) => {
		if (!t || isNaN(t)) return '';
		const d = new Date(t), today = new Date().toDateString() === d.toDateString();
		return today ? `sedan ${d.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}` : `sedan ${d.toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' })}`;
	};
	const kw = (w) => (w == null ? '–' : `${(w / 1000).toLocaleString('sv-SE', { maximumFractionDigits: 1 })} kW`);
	const present = (s) => (s === 'home' ? 'Hemma' : s === 'not_home' ? 'Borta' : s === 'unknown' ? 'Okänt' : s);
</script>

<svelte:head><title>Hemma · Gundla mosse</title></svelte:head>

<div class="mb-8">
	<div class="eyebrow">Gundla mosse</div>
	<h1 class="page-title">Hemma</h1>
	<p class="lead">Hur huset mår just nu: vem som är hemma, värmen, elpriset, kameran och nätverket.</p>
</div>


<section class="card mb-6 p-5">
	<div class="flex items-start gap-3">
		<span class="flex size-10 shrink-0 items-center justify-center rounded-full {aw.active.length ? 'bg-red-100 text-red-600 dark:bg-red-500/20' : aw.on ? 'bg-moss-100 text-moss-700 dark:bg-moss-500/20 dark:text-moss-300' : 'bg-stone-100 text-stone-500 dark:bg-white/5'}">
			{#if aw.active.length}<ShieldAlert size={20} />{:else}<ShieldCheck size={20} />{/if}
		</span>
		<div class="min-w-0 flex-1">
			<div class="font-semibold">Borta-läge {aw.on ? 'är på' : 'är av'}</div>
			<div class="text-sm text-stone-500">{aw.reason}</div>
		</div>
	</div>
	{#if aw.active.length}
		<div class="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-500/10 dark:text-red-200">
			{#each aw.active as a}<div>{a.text}</div>{/each}
		</div>
	{:else if aw.on}
		<p class="mt-3 text-sm text-stone-600 dark:text-stone-300">Allt ser bra ut. Ni får push och mejl om värmepumpen får problem, nätverket strular eller det blir kallare än {aw.cold}° inne.</p>
	{/if}
	<form method="POST" action="?/away" use:enhance={() => async ({ update }) => update({ reset: false })} class="mt-4 flex flex-wrap items-center gap-3">
		<div class="inline-flex rounded-xl bg-stone-100 p-1 dark:bg-white/5">
			{#each ['auto', 'on', 'off'] as m}
				<button name="mode" value={m} class="rounded-lg px-3 py-1.5 text-sm font-medium transition {aw.mode === m ? 'bg-white shadow-sm dark:bg-white/10' : 'text-stone-500'}">{MODE_LABEL[m]}</button>
			{/each}
		</div>
		<label class="flex items-center gap-2 text-sm text-stone-500">Larma under <input type="number" name="cold" value={aw.cold} min="5" max="22" class="w-16 py-1.5 text-sm" onchange={(e) => e.currentTarget.form.requestSubmit()} /> °</label>
		<input type="hidden" name="mode" value={aw.mode} />
	</form>
	<form method="POST" action="?/test" use:enhance class="mt-3">
		<button class="btn-ghost -ml-3 text-sm"><Bell size={16} /> {form?.tested ? 'Testlarm skickat' : 'Skicka testlarm till oss'}</button>
	</form>
	{#if aw.mode === 'auto'}<p class="mt-1 text-xs text-stone-400">Automatiskt: på under resorna och när ingen av er har varit hemma på 12 timmar.</p>{/if}
</section>

{#if !h.available}
	<div class="card p-8 text-center text-stone-500">Kunde inte nå Home Assistant{h.error ? `: ${h.error}` : ''}.</div>
{:else}
	{#if netDown.length}
		<a href="#natverk" class="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
			<TriangleAlert size={20} class="mt-0.5 shrink-0" />
			<div>
				<div class="font-semibold">{netDown.length === 1 ? `${netDown[0].name} är nere` : `${netDown.length} nätverksenheter är nere`}</div>
				<div class="text-sm opacity-80">{netDown.map((d) => `${d.name}: ${(NET_STATE[d.state] ?? d.state).toLowerCase()} ${since(d.since)}`.trim()).join(' · ')}</div>
			</div>
		</a>
	{/if}
	<div class="grid gap-5 lg:grid-cols-2">
		{#if data.weather}<WeatherCard w={data.weather} />{/if}

		<!-- Närvaro -->
		<div class="card p-5">
			<h2 class="mb-4 flex items-center gap-2 text-lg font-semibold"><House size={19} class="text-moss-500" /> Vem är hemma?</h2>
			<div class="grid grid-cols-2 gap-3">
				{#each h.persons as p}
					<div class="flex items-center gap-3 rounded-xl px-3 py-2.5 {p.state === 'home' ? 'bg-moss-50 dark:bg-moss-900/40' : 'bg-stone-50 dark:bg-white/[0.03]'}">
						<span class="size-2.5 rounded-full {p.state === 'home' ? 'bg-moss-500' : 'bg-stone-300'}"></span>
						<div class="leading-tight">
							<div class="font-medium">{p.name.split(' ')[0]}</div>
							<div class="text-xs text-stone-500">{present(p.state)}</div>
						</div>
					</div>
				{/each}
			</div>
		</div>

		<!-- El -->
		<div class="card p-5 lg:col-span-2">
			<h2 class="mb-4 flex items-center gap-2 text-lg font-semibold"><Zap size={19} class="text-ember-500" /> El</h2>
			{#if h.energy.hasMeter}
				<div class="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
					{#if h.power != null}<div><div class="text-xs text-stone-500">Effekt just nu</div><div class="font-display text-2xl font-semibold">{kw(h.power)}</div></div>{/if}
					<div><div class="text-xs text-stone-500">Pris just nu</div><div class="font-display text-2xl font-semibold">{ore(h.energy.priceNow)}</div></div>
					<div><div class="text-xs text-stone-500">Idag</div><div class="font-display text-2xl font-semibold">{kr(h.energy.today.kr)}</div><div class="text-xs text-stone-500">{(h.todayKwh ?? h.energy.today.kwh)?.toFixed(1)} kWh</div></div>
					<div><div class="text-xs text-stone-500">Hittills i månaden</div><div class="font-display text-2xl font-semibold">{kr(h.energy.month.kr)}</div><div class="text-xs text-stone-500">{h.energy.month.kwh.toFixed(0)} kWh{h.energy.month.complete ? '' : ' (ofullständig)'}</div></div>
				</div>
			{:else}
				<div class="mb-5"><div class="text-xs text-stone-500">Pris just nu</div><div class="font-display text-2xl font-semibold">{ore(h.energy.priceNow)}</div></div>
			{/if}
			<PriceChart prices={h.energy.prices} />
			<p class="mt-2 text-xs text-stone-400">
				Spotpris {h.energy.area} inkl. moms{h.energy.extra ? ` + ${h.energy.extra} öre/kWh i avgifter` : ''}. Orange stapel = nu.{h.energy.hasMeter ? ' Kostnaden räknas från mätaren × pris per kvart.' : ''}
			</p>
		</div>

		<!-- Värme -->
		{#if h.pump}
			<div class="card p-5">
				<h2 class="mb-4 flex items-center gap-2 text-lg font-semibold"><Flame size={19} class="text-ember-500" /> Värmepump</h2>
				<div class="grid grid-cols-2 gap-4">
					<div><div class="text-xs text-stone-500">Ute</div><div class="font-display text-2xl font-semibold">{deg(h.pump.outdoor)}</div></div>
					<div><div class="text-xs text-stone-500">Läge</div><div class="text-lg font-semibold">{pumpMode(h.pump)}</div>{#if h.pump.modulation != null}<div class="text-xs text-stone-500">Kompressor {h.pump.modulation > 0 ? `${Math.round(h.pump.modulation)} %` : 'av'}</div>{:else if h.pump.setpoint}<div class="text-xs text-stone-500">Börvärde {deg(h.pump.setpoint)}</div>{/if}</div>
					<div><div class="text-xs text-stone-500">Framledning</div><div class="text-lg font-semibold">{deg(h.pump.supply)}</div></div>
					<div><div class="flex items-center gap-1 text-xs text-stone-500"><Droplets size={12} /> Varmvatten</div><div class="text-lg font-semibold">{deg(h.pump.hotWater)}</div></div>
				</div>
			</div>
		{/if}

		{#if h.indoor.length}
			<div class="card p-5">
				<h2 class="mb-4 flex items-center gap-2 text-lg font-semibold"><Thermometer size={19} class="text-moss-500" /> Inomhus</h2>
				<div class="flex flex-col gap-2">
					{#each h.indoor as s}
						<div class="flex items-center justify-between"><span class="text-stone-600 dark:text-stone-400">{s.name}</span><span class="font-semibold tabular-nums">{deg(s.t)}</span></div>
					{/each}
				</div>
			</div>
		{/if}

		{#if h.network}
			<div id="natverk" class="card p-5">
				<h2 class="mb-4 flex items-center gap-2 text-lg font-semibold">
					{#if netDown.length}<WifiOff size={19} class="text-red-500" />{:else}<Wifi size={19} class="text-moss-500" />{/if} Nätverk
				</h2>
				<div class="mb-4 flex items-baseline gap-3">
					<div class="font-display text-2xl font-semibold {netDown.length ? 'text-red-600 dark:text-red-400' : ''}">{h.network.up} av {h.network.devices.length}</div>
					<div class="text-sm text-stone-500">{netDown.length ? 'enheter uppe' : 'enheter uppe, allt fungerar'}</div>
				</div>
				<div class="grid grid-flow-col grid-cols-2 gap-x-4 gap-y-1.5 text-sm" style="grid-template-rows: repeat({Math.ceil(h.network.devices.length / 2)}, auto)">
					{#each h.network.devices as d}
						<div class="flex items-center gap-2 {d.up ? 'text-stone-600 dark:text-stone-400' : 'font-semibold text-red-700 dark:text-red-300'}" title={NET_STATE[d.state] ?? d.state}>
							<span class="size-2 shrink-0 rounded-full {d.up ? 'bg-moss-500' : 'animate-pulse bg-red-500'}"></span><span class="truncate">{d.name}</span>
						</div>
					{/each}
				</div>
				{#if h.network.clients != null}<div class="mt-4 text-xs text-stone-500">{h.network.clients} enheter anslutna till wifi</div>{/if}
			</div>
		{/if}

		<!-- Kameror -->
		{#each h.cameras as c}
			<div class="card overflow-hidden lg:col-span-2">
				<div class="flex items-center justify-between px-5 py-3">
					<h2 class="flex items-center gap-2 text-lg font-semibold"><Video size={19} class="text-moss-500" /> {c.name}</h2>
					<button class="btn-ghost" onclick={() => (live = live === c.id ? null : c.id)}>{live === c.id ? 'Stoppa' : 'Live'}</button>
				</div>
				{#if live === c.id}
					<div class="relative">
						<img src={frame ?? `/api/ha/camera/${c.id}?t=${tick}`} alt={c.name} class="aspect-video w-full bg-stone-200 object-cover dark:bg-white/5" />
						<span class="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white"><span class="size-2 animate-pulse rounded-full bg-red-500"></span>Live · ny bild varje sekund</span>
					</div>
				{:else}
					<button class="block w-full" onclick={() => (live = c.id)} aria-label="Visa live">
						<img src="/api/ha/camera/{c.id}?t={tick}" alt={c.name} class="aspect-video w-full bg-stone-200 object-cover dark:bg-white/5" loading="lazy" />
					</button>
				{/if}
			</div>
		{/each}
	</div>
{/if}
