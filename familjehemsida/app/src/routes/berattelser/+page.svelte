<script>
	import { Plus, Loader2, Camera } from '@lucide/svelte';
	import PostCard from '$lib/components/PostCard.svelte';
	import PushPrompt from '$lib/components/PushPrompt.svelte';

	let { data } = $props();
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
		const r = await fetch(`/api/feed?before=${posts.at(-1).id}`);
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

<svelte:head><title>Berättelser · Gundla mosse</title></svelte:head>

<div class="mx-auto max-w-xl">
	<div class="mb-6 flex items-end justify-between gap-4">
		<div>
			<div class="eyebrow">Resor & vardag</div>
			<h1 class="page-title">Berättelser</h1>
		</div>
		<div class="flex gap-2">
			<a href="/berattelser/dagens" class="btn"><Camera size={18} /> <span class="hidden sm:inline">Dagens bild</span><span class="sm:hidden">Bild</span></a>
			<a href="/berattelser/ny" class="btn-ghost border border-stone-200 dark:border-white/10"><Plus size={18} /> <span class="hidden sm:inline">Nytt inlägg</span><span class="sm:hidden">Inlägg</span></a>
		</div>
	</div>

	<PushPrompt />

	{#if posts.length === 0}
		<div class="card flex flex-col items-center p-12 text-center">
			<div class="mb-3 text-5xl">📸</div>
			<h2 class="text-xl font-semibold">Inga inlägg än</h2>
			<p class="mt-1 max-w-sm text-stone-500">Lägg upp bilder från resan eller vardagen. Bilderna krymps automatiskt.</p>
			<a href="/berattelser/ny" class="btn mt-5">Lägg upp det första</a>
		</div>
	{:else}
		<div class="-mx-4 flex flex-col sm:mx-0 sm:gap-6">
			{#each posts as post, i (post.id)}
				<PostCard bind:post={posts[i]} isNew={post.created_at > data.since && post.author_id !== data.user?.id} ondeleted={() => posts.splice(i, 1)} />
			{/each}
		</div>
		<div bind:this={sentinel} class="flex justify-center py-8 text-stone-400">
			{#if loading}<Loader2 class="animate-spin" />{:else if !more}<span class="text-sm">Det var allt 🌿</span>{/if}
		</div>
	{/if}
</div>
