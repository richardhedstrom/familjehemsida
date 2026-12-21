<script>
	// Elpris per tidsintervall som staplar. En serie, en färg; aktuellt intervall markeras.
	let { prices } = $props();
	let hover = $state(null);
	const now = Date.now() / 1000;
	// Slå ihop kvartspriser till timmar för läsbarhet
	const hours = $derived.by(() => {
		const m = new Map();
		for (const p of prices) {
			const h = Math.floor(p.ts / 3600) * 3600;
			const e = m.get(h) ?? { ts: h, sum: 0, n: 0 };
			e.sum += p.kr;
			e.n++;
			m.set(h, e);
		}
		return [...m.values()].map((e) => ({ ts: e.ts, kr: e.sum / e.n }));
	});
	const max = $derived(Math.max(0.5, ...hours.map((h) => h.kr)));
	const W = 600, H = 140, PAD = 18;
	const bw = $derived(hours.length ? W / hours.length : W);
	const y = (v) => H - PAD - (Math.max(0, v) / max) * (H - PAD - 6);
	const label = (ts) => new Date(ts * 1000).toLocaleString('sv-SE', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
	const isNow = (h) => h.ts <= now && h.ts + 3600 > now;
	const ticks = $derived(hours.filter((h) => new Date(h.ts * 1000).getHours() % 6 === 0));
</script>

{#if hours.length}
	<div class="relative">
		<svg viewBox="0 0 {W} {H}" class="w-full" role="img" aria-label="Elpris per timme">
			<line x1="0" x2={W} y1={H - PAD} y2={H - PAD} class="stroke-stone-200 dark:stroke-white/10" stroke-width="1" />
			{#each hours as h, i}
				{@const top = y(h.kr)}
				<rect
					x={i * bw + 1}
					y={top}
					width={Math.max(1, bw - 2)}
					height={Math.max(1, H - PAD - top)}
					rx="2"
					class={isNow(h) ? 'fill-ember-500' : hover === i ? 'fill-moss-500' : 'fill-moss-300 dark:fill-moss-600'}
				/>
				<rect x={i * bw} y="0" width={bw} height={H} fill="transparent" onmouseenter={() => (hover = i)} onmouseleave={() => (hover = null)} ontouchstart={() => (hover = i)} role="presentation" />
			{/each}
			{#each ticks as t}
				{@const i = hours.indexOf(t)}
				<text x={i * bw + 2} y={H - 4} class="fill-stone-400 text-[11px]">{String(new Date(t.ts * 1000).getHours()).padStart(2, '0')}</text>
			{/each}
		</svg>
		{#if hover != null}
			{@const h = hours[hover]}
			<div class="pointer-events-none absolute -top-2 rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs text-white shadow-lg" style="left:min(calc(100% - 9rem), {(hover / hours.length) * 100}%)">
				<div class="capitalize opacity-70">{label(h.ts)}</div>
				<div class="font-semibold">{(h.kr * 100).toFixed(0)} öre/kWh</div>
			</div>
		{/if}
	</div>
{/if}
