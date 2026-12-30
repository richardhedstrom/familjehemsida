<script>
	import { Plus, Loader2, Camera, ArrowLeft } from '@lucide/svelte';
	import { isHouse } from '$lib/roles.js';
	import PostCard from '$lib/components/PostCard.svelte';
	import PushPrompt from '$lib/components/PushPrompt.svelte';

	let { data } = $props();
	const q = $derived(`?album=${data.album?.id ?? 1}`);
	let posts = $state(data.posts);
	let more = $state(data.more);
	let loading = $state(false);
	let sentinel = $state();

	$effect(() => {
		posts = data.posts;
		more = data.more;
	});

	async function loadMore() {
		if (loading || !more) return;
		loading = true;
		const r = await fetch(`/api/feed?before=${posts.at(-1).id}${data.album ? `&album=${data.album.id}` : ''}`);
		const d = await r.json();
		posts.push(...d.posts);
		more = d.more;
		loading = false;
	}
	$effect(() => {
		if (!sentinel) return;
		const io = new IntersectionObserver((e) => e[0].isIntersecting && loadMore(), { rootMargin: '600px' });
		io.observe(sentinel);
		return () => io.disconnect();
	});
</script>

<svelte:head><title>Bilder · Gundla mosse</title></svelte:head>

<div class="mx-auto max-w-xl">
	{#if data.album}
		<a href={data.album.isTrip ? `/resa/${data.album.id}` : '/berattelser'} class="btn-ghost -ml-3 mb-3"><ArrowLeft size={18} /> {data.album.isTrip ? 'Tillbaka till resan' : 'Alla bilder'}</a>
	{/if}
	<div class="mb-2">
		<div class="eyebrow">{data.album?.isTrip ? 'Resa' : 'Bilder'}</div>
		<h1 class="page-title">{data.album ? `${data.album.emoji ?? ''} ${data.album.title}` : 'Bilder'}</h1>
		<p class="lead">
			{#if data.album?.isTrip}Alla bilder från resan, nyast först.{:else if isHouse(data.user)}Bilder från vardagen, nyast först. För varje bild väljer ni vem som får se den: alla ni har bjudit in, eller bara familjen.{:else}Bilder från vardagen som Richard och Jeanette delar med dig. Gilla med ♥ och skriv gärna en kommentar.{/if}
		</p>
	</div>
	<div class="mb-5 flex gap-2">
		<a href="/berattelser/dagens{q}" class="btn"><Camera size={18} /> Lägg upp en bild</a>
		<a href="/berattelser/ny{q}" class="btn-ghost border border-stone-200 dark:border-white/10"><Plus size={18} /> Skriv ett längre inlägg</a>
	</div>

	<PushPrompt />

	{#if posts.length === 0}
		<div class="card flex flex-col items-center p-12 text-center">
			<div class="mb-3 text-5xl">📸</div>
			<h2 class="text-xl font-semibold">Inga bilder än</h2>
			<p class="mt-1 max-w-sm text-stone-500">Tryck på "Lägg upp en bild" för att dela den första.</p>
		</div>
	{:else}
		<div class="-mx-4 flex flex-col sm:mx-0 sm:gap-6">
			{#each posts as post, i (post.id)}
				<PostCard bind:post={posts[i]} showAlbum={false} isNew={post.created_at > data.since && post.author_id !== data.user?.id} ondeleted={() => posts.splice(i, 1)} />
			{/each}
		</div>
		<div bind:this={sentinel} class="flex justify-center py-8 text-stone-400">
			{#if loading}<Loader2 class="animate-spin" />{:else if !more}<span class="text-sm">Det var allt 🌿</span>{/if}
		</div>
	{/if}
</div>
