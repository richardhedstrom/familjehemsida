<script>
	import { enhance } from '$app/forms';
	import { ImagePlus, Loader2, MapPin, CalendarDays, Star } from '@lucide/svelte';

	let { story = {}, form, submitLabel = 'Publicera' } = $props();

	let title = $state(story.title ?? '');
	let place = $state(story.place ?? '');
	let tripDate = $state(story.trip_date ?? '');
	let body = $state(story.body ?? '');
	let cover = $state(story.cover ?? '');
	let images = $state(
		[...(story.body ?? '').matchAll(/\/media\/([a-f0-9]{24})\.webp/g)].map((m) => `/media/${m[1]}.webp`)
	);
	let uploading = $state(0);
	let uploadError = $state('');
	let textarea;
	let fileInput;

	async function upload(files) {
		uploadError = '';
		for (const file of files) {
			uploading++;
			try {
				const fd = new FormData();
				fd.append('file', file);
				const res = await fetch('/api/upload', { method: 'POST', body: fd });
				if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message ?? 'Uppladdningen misslyckades');
				const img = await res.json();
				images.push(img.url);
				if (!cover) cover = img.url;
				insert(`\n\n![](${img.url})\n\n`);
			} catch (e) {
				uploadError = e.message;
			} finally {
				uploading--;
			}
		}
	}

	function insert(text) {
		const pos = textarea?.selectionStart ?? body.length;
		body = body.slice(0, pos) + text + body.slice(pos);
		requestAnimationFrame(() => {
			textarea.selectionStart = textarea.selectionEnd = pos + text.length;
		});
	}
</script>

<form method="POST" use:enhance class="flex flex-col gap-5">
	<input
		name="title"
		bind:value={title}
		placeholder="Rubrik"
		required
		class="border-0 bg-transparent px-0 font-display text-3xl font-semibold shadow-none focus:ring-0 sm:text-4xl dark:bg-transparent"
	/>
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

	<div class="card overflow-hidden">
		<div class="flex items-center gap-2 border-b border-stone-100 px-3 py-2 dark:border-white/5">
			<button type="button" class="btn-ghost" onclick={() => fileInput.click()} disabled={uploading > 0}>
				{#if uploading}<Loader2 size={17} class="animate-spin" /> Laddar upp ({uploading})…{:else}<ImagePlus size={17} /> Lägg till bilder{/if}
			</button>
			<span class="ml-auto hidden text-xs text-stone-400 sm:block">**fet**, *kursiv*, ## rubrik</span>
			<input bind:this={fileInput} type="file" accept="image/*" multiple class="hidden" onchange={(e) => { upload([...e.currentTarget.files]); e.currentTarget.value = ''; }} />
		</div>
		<textarea
			bind:this={textarea}
			name="body"
			bind:value={body}
			rows="16"
			placeholder="Berätta om resan…"
			class="w-full resize-y rounded-none border-0 font-[inherit] leading-relaxed shadow-none focus:ring-0 dark:bg-transparent"
		></textarea>
	</div>
	{#if uploadError}<p class="text-sm text-red-600">{uploadError}</p>{/if}

	{#if images.length}
		<div>
			<div class="mb-2 text-sm font-medium text-stone-600 dark:text-stone-400">Omslagsbild</div>
			<div class="flex flex-wrap gap-2">
				{#each images as img}
					<button type="button" onclick={() => (cover = img)} class="relative size-20 overflow-hidden rounded-xl ring-offset-2 transition {cover === img ? 'ring-3 ring-moss-500' : 'opacity-70 hover:opacity-100'}">
						<img src={img.replace('.webp', '_t.webp')} alt="" class="size-full object-cover" />
						{#if cover === img}<Star size={14} class="absolute top-1 right-1 fill-white text-white drop-shadow" />{/if}
					</button>
				{/each}
			</div>
		</div>
	{/if}
	<input type="hidden" name="cover" value={cover} />

	{#if form?.error}<p class="text-sm text-red-600">{form.error}</p>{/if}
	<div class="flex justify-end gap-2">
		<a href={story.id ? `/berattelser/${story.id}` : '/berattelser'} class="btn-ghost">Avbryt</a>
		<button class="btn" disabled={uploading > 0}>{submitLabel}</button>
	</div>
</form>
