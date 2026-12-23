<script>
	import { Heart } from '@lucide/svelte';
	let { images, ondoubletap = null, rounded = false, index = $bindable(0) } = $props();
	let el = $state();
	// Om en bild tas bort: håll index inom gränserna
	$effect(() => {
		if (index > images.length - 1) index = Math.max(0, images.length - 1);
	});
	let burst = $state(false);
	let lastTap = 0;

	const isVideo = (u) => /\.(mp4|mov|webm)$/.test(u ?? '');
	const onscroll = () => {
		const i = Math.round(el.scrollLeft / el.clientWidth);
		if (i !== index) el.querySelectorAll('video').forEach((v) => v.pause());
		index = i;
	};
	const go = (i) => el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });

	function tap(e) {
		if (e.target.tagName === 'VIDEO') return;
		const now = Date.now();
		if (ondoubletap && now - lastTap < 300) {
			ondoubletap();
			burst = true;
			setTimeout(() => (burst = false), 800);
		}
		lastTap = now;
	}
	// Bildformat styrs av första bilden, inom 4:5 (stående) och 16:9 (liggande)
	const ratio = $derived.by(() => {
		const f = images[0];
		if (!f?.width || !f?.height) return 4 / 3;
		return Math.min(16 / 9, Math.max(4 / 5, f.width / f.height));
	});
</script>

{#if images.length}
	<div class="group relative overflow-hidden bg-stone-100 dark:bg-white/5 {rounded ? 'sm:rounded-2xl' : ''}" style="aspect-ratio:{ratio}">
		<div bind:this={el} {onscroll} onclick={tap} role="presentation" class="flex size-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
			{#each images as img, i}
				{#if isVideo(img.url)}
					<!-- svelte-ignore a11y_media_has_caption -->
					<video src={img.url} poster={img.poster} controls playsinline preload="metadata" class="size-full shrink-0 snap-center bg-black object-contain"></video>
				{:else}
					<img
						src={img.url}
						alt=""
						loading={i === 0 ? 'eager' : 'lazy'}
						draggable="false"
						class="size-full shrink-0 snap-center object-cover select-none"
					/>
				{/if}
			{/each}
		</div>
		{#if burst}
			<div class="pointer-events-none absolute inset-0 flex items-center justify-center">
				<Heart size={96} class="animate-[pop_.8s_ease-out] fill-white text-white drop-shadow-lg" />
			</div>
		{/if}
		{#if images.length > 1}
			<div class="absolute top-3 right-3 rounded-full bg-black/50 px-2 py-0.5 text-xs font-medium text-white backdrop-blur">{index + 1}/{images.length}</div>
			<button aria-label="Föregående" onclick={() => go(index - 1)} class="absolute top-1/2 left-2 hidden size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-stone-700 shadow transition hover:bg-white sm:group-hover:flex {index === 0 ? 'sm:group-hover:hidden' : ''}">‹</button>
			<button aria-label="Nästa" onclick={() => go(index + 1)} class="absolute top-1/2 right-2 hidden size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-stone-700 shadow transition hover:bg-white sm:group-hover:flex {index === images.length - 1 ? 'sm:group-hover:hidden' : ''}">›</button>
			<div class="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5 {isVideo(images[index]?.url) ? 'hidden' : ''}">
				{#each images as _, i}<span class="size-1.5 rounded-full transition {i === index ? 'bg-white' : 'bg-white/50'}"></span>{/each}
			</div>
		{/if}
	</div>
{/if}
