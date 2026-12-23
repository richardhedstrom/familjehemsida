<script>
	import { CalendarDays, MapPin, Settings, Plane, ChevronRight } from '@lucide/svelte';
	import Avatar from '$lib/components/Avatar.svelte';
	let { data } = $props();

	const dayKey = (e) => (e.allDay ? e.start : new Date(e.start).toLocaleDateString('sv-SE'));
	const groups = $derived.by(() => {
		const m = new Map();
		const today = new Date().toLocaleDateString('sv-SE');
		for (const e of data.events) {
			// Flerdagars heldagshändelser visas från idag om de redan har börjat
			const k = e.allDay && e.start < today ? today : dayKey(e);
			if (!m.has(k)) m.set(k, []);
			m.get(k).push(e);
		}
		return [...m.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
	});
	function dayLabel(k) {
		const d = new Date(k + 'T12:00:00');
		const t = new Date();
		t.setHours(12, 0, 0, 0);
		const diff = Math.round((d - t) / 86400000);
		const name = d.toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' });
		return diff === 0 ? `Idag · ${name}` : diff === 1 ? `Imorgon · ${name}` : name[0].toUpperCase() + name.slice(1);
	}
	const time = (ms) => new Date(ms).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
	const multi = (e) => e.allDay && e.end > e.start && new Date(e.end) - new Date(e.start) > 86400000;
</script>

<svelte:head><title>Kalender · Gundla mosse</title></svelte:head>

<div class="mx-auto max-w-2xl">
	<div class="mb-6 flex items-end justify-between gap-4">
		<div>
			<div class="eyebrow">Gemensamt</div>
			<h1 class="page-title">Kalender</h1>
		</div>
		<div class="flex -space-x-2">
			{#each data.connected.filter((c) => c.on_) as c}<Avatar user={c} size={32} />{/each}
		</div>
	</div>

	{#if data.trips?.length}
		<a href="/resor" class="card mb-6 flex items-center gap-3 px-4 py-3 transition hover:shadow-md">
			<Plane size={18} class="text-sky-600" />
			<div class="min-w-0 flex-1 truncate text-sm"><span class="font-medium">Kommande resor:</span> {data.trips.map((t) => `${t.emoji} ${t.name}`).join(' · ')}</div>
			<ChevronRight size={16} class="text-stone-400" />
		</a>
	{/if}

	{#if !data.connected.some((c) => c.on_)}
		<div class="card p-8 text-center">
			<CalendarDays size={36} class="mx-auto mb-3 text-moss-400" />
			<h2 class="text-lg font-semibold">Koppla era kalendrar</h2>
			<p class="mx-auto mt-1 max-w-md text-sm text-stone-500">Var och en klistrar in sin Google-kalenders hemliga iCal-adress under Familjen → Kalender.</p>
			<a href="/familj#kalender" class="btn mt-4"><Settings size={16} /> Gå till inställningen</a>
		</div>
	{:else}
		{#each data.errors as err}<p class="mb-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">Kunde inte läsa kalender – {err}</p>{/each}
		{#if !groups.length}<div class="card p-8 text-center text-stone-500">Inget inbokat de närmaste {data.days} dagarna.</div>{/if}
		<div class="flex flex-col gap-6">
			{#each groups as [k, evs]}
				<section>
					<h2 class="mb-2 font-sans text-sm font-semibold text-stone-500">{dayLabel(k)}</h2>
					<div class="card divide-y divide-stone-100 dark:divide-white/5">
						{#each evs as e}
							<div class="flex gap-3 px-4 py-3">
								<div class="w-1 shrink-0 rounded-full" style="background:{e.cals[0].color}"></div>
								<div class="w-14 shrink-0 text-sm text-stone-500 tabular-nums">{e.allDay ? 'Heldag' : time(e.start)}</div>
								<div class="min-w-0 flex-1">
									<div class="font-medium">{e.title}</div>
									{#if data.multi}<div class="text-xs text-stone-400">{e.cals.map((c) => c.name).join(' · ')}</div>{/if}
									{#if e.location}<div class="flex items-center gap-1 truncate text-xs text-stone-500"><MapPin size={11} />{e.location}</div>{/if}
									{#if !e.allDay}<div class="text-xs text-stone-400">till {time(e.end)}</div>{:else if multi(e)}<div class="text-xs text-stone-400">till {new Date(new Date(e.end + 'T12:00:00').getTime() - 86400000).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' })}</div>{/if}
								</div>
								<div class="flex -space-x-1.5">{#each e.whos as w}<Avatar user={w} size={24} />{/each}</div>
							</div>
						{/each}
					</div>
				</section>
			{/each}
		</div>
		{#if data.days < 90}<div class="mt-6 text-center"><a href="?dagar=90" class="btn-ghost">Visa 90 dagar</a></div>{/if}
	{/if}
</div>
