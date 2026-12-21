<script>
	import WeatherIcon from './WeatherIcon.svelte';
	import { condText } from '$lib/weather.js';
	let { w, compact = false } = $props();
	const dayName = (dt, i) => (i === 0 ? 'Idag' : new Date(dt).toLocaleDateString('sv-SE', { weekday: 'short' }).replace('.', ''));
	const t = (v) => (v == null ? '–' : `${Math.round(v)}°`);
</script>

<div class="card overflow-hidden">
	<div class="flex items-center gap-4 bg-gradient-to-br from-sky-50 to-sand-100 p-5 dark:from-sky-950/30 dark:to-transparent">
		<WeatherIcon cond={w.state} size={44} class="text-amber-500" />
		<div class="flex-1">
			<div class="text-xs font-semibold tracking-wider text-stone-500 uppercase">Vädret på Gundla</div>
			<div class="flex items-baseline gap-2">
				<span class="font-display text-4xl font-semibold">{t(w.outdoor ?? w.temp)}</span>
				<span class="text-stone-600 dark:text-stone-400">{condText(w.state)}</span>
			</div>
			<div class="text-xs text-stone-500">Vind {w.wind ?? '–'} m/s · Luftfuktighet {w.humidity ?? '–'} %</div>
		</div>
	</div>
	{#if !compact && w.daily.length}
		<div class="grid grid-cols-6 divide-x divide-stone-100 dark:divide-white/5">
			{#each w.daily as d, i}
				<div class="flex flex-col items-center gap-1 py-3 text-sm">
					<span class="text-xs font-medium text-stone-500 capitalize">{dayName(d.dt, i)}</span>
					<WeatherIcon cond={d.cond} size={20} class="text-stone-600 dark:text-stone-300" />
					<span class="font-semibold tabular-nums">{t(d.hi)}</span>
					<span class="text-xs text-stone-400 tabular-nums">{t(d.lo)}</span>
				</div>
			{/each}
		</div>
	{/if}
</div>
