<script>
	import { Plus, Loader2, Camera, Lock, House, Pencil, FolderPlus } from '@lucide/svelte';
	import { isResident } from '$lib/roles.js';
	import PostCard from '$lib/components/PostCard.svelte';
	import PushPrompt from '$lib/components/PushPrompt.svelte';

	let { data } = $props();
	const q = $derived(data.album ? `?album=${data.album.id}` : '');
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

<svelte:head><title>Berättelser · Gundla mosse</title></svelte:head>

<div class="mx-auto max-w-xl">
	<div class="mb-4 flex items-end justify-between gap-4">
		<div class="min-w-0">
			<div class="eyebrow">Resor & vardag</div>
			<h1 class="page-title truncate">{data.album ? `${data.album.emoji ?? ''} ${data.album.title}` : 'Berättelser'}</h1>
		</div>
		<div class="flex shrink-0 gap-2">
			<a href="/berattelser/dagens{q}" class="btn"><Camera size={18} /> <span class="hidden sm:inline">Dagens bild</span><span class="sm:hidden">Bild</span></a>
			<a href="/berattelser/ny{q}" class="btn-ghost border border-stone-200 dark:border-white/10"><Plus size={18} /> <span class="hidden sm:inline">Nytt inlägg</span><span class="sm:hidden">Inlägg</span></a>
		</div>
	</div>

	<!-- Album -->
	<nav class="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Album">
		<a href="/berattelser" class="chip {data.album ? '' : 'chip-on'}">Allt</a>
		{#each data.albums as a (a.id)}
			<a href="/berattelser?album={a.id}" class="chip {data.album?.id === a.id ? 'chip-on' : ''}">
				<span>{a.emoji ?? '📁'}</span><span class="whitespace-nowrap">{a.title}</span>
				{#if a.visibility === 'boende'}<Lock size={12} class="opacity-60" />{:else if a.visibility === 'huset'}<House size={12} class="opacity-60" />{/if}
			</a>
		{/each}
		{#if isResident(data.user)}<a href="/berattelser/album/ny" class="chip border-dashed"><FolderPlus size={14} /> Nytt album</a>{/if}
	</nav>

	{#if data.album?.isTrip}
		<a href="/resa/{data.album.id}" class="mb-4 flex items-center gap-3 rounded-2xl bg-moss-700 px-4 py-3.5 text-white shadow-sm transition hover:bg-moss-800">
			<span class="text-2xl">{data.album.emoji ?? '✈️'}</span>
			<span class="flex-1"><span class="block font-semibold">Resan live</span><span class="text-sm text-white/80">Var vi är, rutten och gissningar</span></span>
			<span aria-hidden="true" class="text-xl">›</span>
		</a>
	{/if}
	{#if data.album}
		<div class="mb-5 flex items-start gap-3 text-sm text-stone-500">
			<p class="flex-1">
				{data.album.description ?? ''}
				{#if data.album.visibility !== 'alla'}<span class="mt-1 flex items-center gap-1 text-xs">{#if data.album.visibility === 'boende'}<Lock size={12} /> Bara ni som bor här ser albumet{:else}<House size={12} /> Bara huset ser albumet, inte vänner{/if}</span>{/if}
			</p>
			{#if isResident(data.user)}<a href="/berattelser/album/{data.album.id}" class="btn-ghost shrink-0 px-2.5 py-1.5 text-sm"><Pencil size={14} /> Ändra</a>{/if}
		</div>
	{/if}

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
				<PostCard bind:post={posts[i]} showAlbum={!data.album} isNew={post.created_at > data.since && post.author_id !== data.user?.id} ondeleted={() => posts.splice(i, 1)} />
			{/each}
		</div>
		<div bind:this={sentinel} class="flex justify-center py-8 text-stone-400">
			{#if loading}<Loader2 class="animate-spin" />{:else if !more}<span class="text-sm">Det var allt 🌿</span>{/if}
		</div>
	{/if}
</div>
