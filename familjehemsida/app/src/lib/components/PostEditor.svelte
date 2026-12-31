<script>
	import { uploadStarted, uploadDone } from '$lib/autorefresh.js';
	import { uploadFile, UploadRejected } from '$lib/upload.js';
	import { enqueue, processOutbox } from '$lib/outbox.svelte.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { isHouse, AUDIENCE, levels, audienceLabel } from '$lib/roles.js';
	import { enhance } from '$app/forms';
	import { ImagePlus, Loader2, MapPin, CalendarDays, X, ChevronLeft, ChevronRight, Play, Camera, BellRing } from '@lucide/svelte';

	// quick = Dagens bild: en bild och en rad, dagens datum.
	let { story = {}, form, submitLabel = 'Publicera', quick = false, action = undefined, albums = [], albumId = 1 } = $props();
	let album = $state(albumId);
	// Var bilden hör hemma: vardagens Bilder eller en resa. Inga andra album att välja bland.
	const places = $derived(albums.filter((a) => a.id === 1 || (a.isTrip && a.visibility !== 'boende') || a.id === albumId));
	const placeLabel = (a) => (a.isTrip ? `Resan ${a.title}` : a.id === 1 ? 'Bilder från vardagen' : a.title);
	const house = $derived(isHouse(page.data.user));
	const isTripAlbum = (id) => !!albums.find((a) => a.id === Number(id))?.isTrip;
	let visTouched = $state(!!story.id);
	// Vem ser det här? Bara ringar man själv ser. Vardagsbilder: Nära är förvalt. I en resa styr resans val.
	const choices = $derived(AUDIENCE.filter((a) => levels(page.data.user).includes(a.v)));
	const defaultVis = () => (levels(page.data.user).includes('nara') ? 'nara' : 'alla');
	let vis = $state(story.visibility ?? (isTripAlbum(albumId) ? 'alla' : defaultVis()));
	const tripAlbum = $derived(albums.find((a) => a.id === Number(album) && a.isTrip));
	$effect(() => {
		const t = isTripAlbum(album);
		if (!visTouched) vis = t ? 'alla' : defaultVis();
	});
	let notifyAll = $state(false);
	const todayStr = new Date().toLocaleDateString('sv-SE');

	let title = $state(story.title ?? '');
	let place = $state(story.place ?? '');
	let tripDate = $state(story.trip_date ?? (quick ? todayStr : ''));
	let body = $state(story.body ?? '');
	// { url, thumb } – thumb är null för film utan förhandsbild
	let images = $state((story.images ?? []).map((i) => ({ url: i.url, thumb: thumbOf(i.url, i.poster), state: 'done', key: i.url })));
	function thumbOf(url, poster) {
		if (/\.(mp4|mov|webm)$/.test(url)) return poster ? poster.replace('.webp', '_t.webp') : null;
		return url.replace('.webp', '_t.webp');
	}
	let uploading = $state(0);
	let uploadError = $state('');
	let saving = $state(false);
	let fileInput;
	let queued = $state(false);
	let waiting = $derived(images.filter((i) => i.state === 'waiting').length);

	/** Laddar upp i bakgrunden. Utan nät ligger bilden kvar i telefonen (state 'waiting') och följer med till utkorgen. */
	async function upload(files) {
		uploadError = '';
		queued = false;
		const added = files.map((file) => ({ url: null, thumb: file.type.startsWith('image/') ? URL.createObjectURL(file) : null, file, state: 'uploading', key: crypto.randomUUID() }));
		images.push(...added);
		const queue = [...added];
		uploading += added.length;
		for (const _ of added) uploadStarted();
		const worker = async () => {
			while (queue.length) {
				const item = queue.shift();
				const it = () => images.find((x) => x.key === item.key);
				try {
					const j = await uploadFile(item.file);
					const cur = it();
					if (cur) Object.assign(cur, { url: j.url, thumb: thumbOf(j.url, j.poster), state: 'done', file: null });
				} catch (e) {
					if (e instanceof UploadRejected) {
						uploadError = e.message;
						const i = images.findIndex((x) => x.key === item.key);
						if (i >= 0) images.splice(i, 1);
					} else {
						const cur = it();
						if (cur) cur.state = 'waiting';
					}
				} finally {
					uploading--;
					uploadDone();
				}
			}
		};
		await Promise.all([worker(), worker()]);
	}

	/** Nya inlägg går via utkorgen: kommer de inte fram nu skickas de när nätet finns. */
	async function submitNew(f) {
		saving = true;
		const fields = {
			title: f.get('title') ?? '', body: f.get('body') ?? '', place: f.get('place') ?? '', trip_date: f.get('trip_date') ?? '',
			album_id: f.get('album_id'), notify: f.get('notify') === 'on', visibility: f.get('visibility') ?? 'alla'
		};
		const items = images.map((i) => (i.url ? { url: i.url } : { blob: i.file, name: i.file.name, type: i.file.type }));
		const id = await enqueue(fields, items);
		const sent = navigator.onLine ? await Promise.race([processOutbox(), new Promise((r) => setTimeout(() => r({}), 20000))]) : {};
		saving = false;
		if (sent[id]) return goto(quick ? (isTripAlbum(fields.album_id) ? `/resa/${fields.album_id}` : '/berattelser') : `/berattelser/${sent[id]}`);
		// Kom inte fram: ligger i telefonen. Töm formuläret så att man kan lägga upp nästa.
		queued = true;
		images = [];
		title = body = '';
		notifyAll = false;
	}
	const move = (i, d) => {
		const j = i + d;
		if (j < 0 || j >= images.length) return;
		[images[i], images[j]] = [images[j], images[i]];
	};
</script>

<form method="POST" {action} use:enhance={({ formData, cancel }) => { if (!story.id) { cancel(); submitNew(formData); return; } saving = true; return async ({ update }) => { await update(); saving = false; }; }} class="flex flex-col gap-5">
	<!-- Bilder -->
	<div>
		{#if images.length}
			<div class="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
				{#each images as img, i (img.key)}
					<div class="group relative aspect-square w-28 shrink-0 snap-start overflow-hidden rounded-xl sm:w-32">
						{#if img.thumb}<img src={img.thumb} alt="" class="size-full object-cover" />{:else}<div class="size-full bg-stone-800"></div>{/if}
						{#if img.state === 'uploading'}<span class="absolute inset-0 flex items-center justify-center bg-black/30 text-white"><Loader2 size={20} class="animate-spin" /></span>{:else if img.state === 'waiting'}<span class="absolute inset-x-0 top-0 bg-ember-500/90 px-1 py-0.5 text-center text-[10px] font-semibold text-white">Väntar på nät</span>{/if}
						{#if img.url && !img.url.endsWith('.webp')}<span class="pointer-events-none absolute inset-0 flex items-center justify-center"><span class="flex size-9 items-center justify-center rounded-full bg-black/55 text-white"><Play size={16} class="fill-current" /></span></span>{/if}
						{#if i === 0}<span class="absolute bottom-1.5 left-1.5 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white">Omslag</span>{/if}
						<button type="button" aria-label="Ta bort" onclick={() => { if (confirm('Ta bort den här ur inlägget? Det sparas när du trycker Spara.')) images.splice(i, 1); }} class="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-black/55 text-white"><X size={14} /></button>
						<div class="absolute right-1.5 bottom-1.5 flex gap-1">
							{#if i > 0}<button type="button" aria-label="Flytta vänster" onclick={() => move(i, -1)} class="flex size-6 items-center justify-center rounded-full bg-black/55 text-white"><ChevronLeft size={14} /></button>{/if}
							{#if i < images.length - 1}<button type="button" aria-label="Flytta höger" onclick={() => move(i, 1)} class="flex size-6 items-center justify-center rounded-full bg-black/55 text-white"><ChevronRight size={14} /></button>{/if}
						</div>
						{#if img.url}<input type="hidden" name="images" value={img.url} />{/if}
					</div>
				{/each}
				<button type="button" onclick={() => fileInput.click()} class="flex aspect-square w-28 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-stone-300 text-stone-500 transition hover:border-moss-400 hover:text-moss-600 sm:w-32 dark:border-white/15">
					{#if uploading}<Loader2 size={22} class="animate-spin" /><span class="text-xs">{uploading} kvar</span>{:else}<ImagePlus size={22} /><span class="text-xs">Fler</span>{/if}
				</button>
			</div>
		{:else}
			<button type="button" onclick={() => fileInput.click()} class="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-stone-300 bg-white text-stone-500 transition hover:border-moss-400 hover:text-moss-600 dark:border-white/15 dark:bg-white/[0.03]">
				{#if uploading}<Loader2 size={32} class="animate-spin" /><span class="text-sm font-medium">Laddar upp {uploading} st…</span>
				{:else if quick}<Camera size={40} /><span class="text-base font-medium">Ta eller välj en bild</span><span class="text-xs">Film går också bra.</span>
				{:else}<ImagePlus size={32} /><span class="text-sm font-medium">Välj bilder eller film</span><span class="text-xs">Du kan välja flera på en gång. Film max 100 MB.</span>{/if}
			</button>
		{/if}
		<input bind:this={fileInput} type="file" accept="image/*,video/mp4,video/quicktime,video/webm" multiple class="hidden" onchange={(e) => { upload([...e.currentTarget.files]); e.currentTarget.value = ''; }} />
		{#if uploadError}<p class="mt-2 text-sm text-red-600">{uploadError}</p>{/if}
	</div>

	{#if quick}
		<input name="title" bind:value={title} maxlength="200" placeholder="En rad om bilden (valfritt)" class="text-lg" />
		<input type="hidden" name="trip_date" value={tripDate} />
		<div class="relative">
			<MapPin size={16} class="absolute top-1/2 left-3.5 -translate-y-1/2 text-stone-400" />
			<input name="place" bind:value={place} placeholder="Plats (valfritt)" class="w-full pl-10" />
		</div>
	{:else}
		<input name="title" bind:value={title} placeholder="Rubrik" class="border-0 border-b border-stone-200 bg-transparent px-0 font-display text-2xl font-semibold shadow-none rounded-none focus:ring-0 dark:bg-transparent" />
		<textarea name="body" bind:value={body} rows="5" placeholder="Berätta något… (valfritt)" class="resize-y leading-relaxed"></textarea>

		<div class="grid gap-3 sm:grid-cols-2">
			<div class="relative">
				<MapPin size={16} class="absolute top-1/2 left-3.5 -translate-y-1/2 text-stone-400" />
				<input name="place" bind:value={place} placeholder="Plats, t.ex. Lofoten" class="w-full pl-10" />
			</div>
			<div class="relative">
				<CalendarDays size={16} class="absolute top-1/2 left-3.5 -translate-y-1/2 text-stone-400" />
				<input type="date" name="trip_date" bind:value={tripDate} class="w-full pl-10" />
			</div>
		</div>
	{/if}

	{#if places.length > 1}
		<label class="flex flex-col gap-1.5">
			<span class="text-sm font-semibold">Var hör det hemma?</span>
			<select name="album_id" bind:value={album}>
				{#each places as a (a.id)}<option value={a.id}>{a.emoji ?? '📁'} {placeLabel(a)}</option>{/each}
			</select>
		</label>
	{:else}
		<input type="hidden" name="album_id" value={album} />
	{/if}
	{#if tripAlbum}
		<input type="hidden" name="visibility" value="alla" />
		<p class="rounded-xl bg-sand-100 px-4 py-3 text-sm text-stone-600 dark:bg-white/5 dark:text-stone-300"><b>Vem ser det här?</b> Samma som resan: {audienceLabel(tripAlbum.visibility)}.</p>
	{:else if choices.length > 1}
		<fieldset class="flex flex-col gap-2">
			<legend class="mb-1.5 text-sm font-semibold">Vem ser det här?</legend>
			<div class="grid gap-1.5" style="grid-template-columns:repeat({choices.length},minmax(0,1fr))">
				{#each choices as c}
					<label class="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-1 text-sm font-medium whitespace-nowrap {vis === c.v ? 'border-moss-600 bg-moss-50 text-moss-900 dark:bg-moss-500/10 dark:text-moss-100' : 'border-stone-200 bg-white text-stone-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-stone-300'}">
						<input type="radio" name="visibility" value={c.v} bind:group={vis} onchange={() => (visTouched = true)} class="sr-only" />{c.label}
					</label>
				{/each}
			</div>
			<p class="text-sm text-stone-500">{choices.find((c) => c.v === vis)?.hint}.</p>
		</fieldset>
	{:else}
		<input type="hidden" name="visibility" value="alla" />
	{/if}
	{#if quick}<input type="hidden" name="quick" value="1" />{/if}

	{#if !story.id}
		<label class="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
			<input type="checkbox" name="notify" bind:checked={notifyAll} class="mt-0.5 size-5 shrink-0" />
			<span class="text-sm"><span class="flex items-center gap-1.5 font-medium"><BellRing size={15} /> Meddela dem som ser det</span><span class="text-stone-500">De som ser bilden får en notis och ett mejl. Går också att göra senare, via ⋯ på inlägget.</span></span>
		</label>
	{/if}

	{#if queued}<p class="rounded-xl bg-moss-50 px-3 py-2 text-sm text-moss-800 dark:bg-moss-500/10 dark:text-moss-200">Sparat i telefonen ✓ Det skickas av sig självt när nätet är bättre. Du kan lägga upp nästa under tiden.</p>{/if}
	{#if waiting && !story.id}<p class="rounded-xl bg-ember-50 px-3 py-2 text-sm text-ember-600">Nätet är svagt. {waiting} {waiting === 1 ? 'fil väntar' : 'filer väntar'} i telefonen och skickas automatiskt när nätet finns. Du kan lägga upp ändå.</p>{/if}
	{#if form?.error}<p class="text-sm text-red-600">{form.error}</p>{/if}
	<div class="flex justify-end gap-2">
		<a href={story.id ? `/berattelser/${story.id}` : '/berattelser'} class="btn-ghost">Avbryt</a>
		<button class="btn px-6" disabled={uploading > 0 || saving || (story.id && waiting > 0) || (quick ? !images.length : !images.length && !title.trim() && !body.trim())}>{saving ? 'Sparar…' : notifyAll ? `${submitLabel} och meddela` : submitLabel}</button>
	</div>
</form>
