<script>
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { Zap, Thermometer, Flame, Droplets, House, Video, X, Plug } from '@lucide/svelte';
	import WeatherCard from '$lib/components/WeatherCard.svelte';
	import PriceChart from '$lib/components/PriceChart.svelte';

	let { data } = $props();
	const h = $derived(data.house);
	let live = $state(null);
	let tick = $state(Date.now());

	onMount(() => {
		const i = setInterval(() => {
			tick = Date.now();
			if (document.visibilityState === 'visible') invalidateAll();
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
	const kw = (w) => (w == null ? '–' : `${(w / 1000).toLocaleString('sv-SE', { maximumFractionDigits: 1 })} kW`);
	const present = (s) => (s === 'home' ? 'Hemma' : s === 'not_home' ? 'Borta' : s === 'unknown' ? 'Okänt' : s);
</script>

<svelte:head><title>Hemma · Gundla mosse</title></svelte:head>

<div class="mb-8">
	<div class="eyebrow">Gundla mosse</div>
	<h1 class="page-title">Hemma</h1>
</div>

{#if !h.available}
	<div class="card p-8 text-center text-stone-500">Kunde inte nå Home Assistant{h.error ? `: ${h.error}` : ''}.</div>
{:else}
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

		<!-- Kameror -->
		{#each h.cameras as c}
			<div class="card overflow-hidden lg:col-span-2">
				<div class="flex items-center justify-between px-5 py-3">
					<h2 class="flex items-center gap-2 text-lg font-semibold"><Video size={19} class="text-moss-500" /> {c.name}</h2>
					<button class="btn-ghost" onclick={() => (live = live === c.id ? null : c.id)}>{live === c.id ? 'Stoppa' : 'Live'}</button>
				</div>
				{#if live === c.id}
					<img src="/api/ha/camera/{c.id}?live=1" alt={c.name} class="aspect-video w-full bg-black object-contain" />
				{:else}
					<button class="block w-full" onclick={() => (live = c.id)} aria-label="Visa live">
						<img src="/api/ha/camera/{c.id}?t={tick}" alt={c.name} class="aspect-video w-full bg-stone-200 object-cover dark:bg-white/5" loading="lazy" />
					</button>
				{/if}
			</div>
		{/each}
	</div>
{/if}
