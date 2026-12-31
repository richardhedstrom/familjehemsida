<script>
	import { MapPin } from '@lucide/svelte';
	import Avatar from './Avatar.svelte';
	import Carousel from './Carousel.svelte';
	import PostActions from './PostActions.svelte';
	import PostMenu from './PostMenu.svelte';
	import { relative, fmtDate } from '$lib/format.js';
	import { page } from '$app/state';
	import { isHouse, audienceLabel } from '$lib/roles.js';
	let { post = $bindable(), ondeleted = null, isNew = false, showAlbum = false } = $props();
	let index = $state(0);
	let actions = $state();
	let expanded = $state(false);
	const author = $derived({ name: post.author_name, color: post.author_color, avatar_url: post.author_avatar });
</script>

<article class="border-b border-stone-200/70 bg-white pb-4 sm:card sm:border sm:pb-5 dark:border-white/5 dark:bg-transparent sm:dark:bg-white/[0.04]">
	<header class="flex items-center gap-3 px-4 py-3">
		<Avatar user={author} size={36} />
		<a href="/berattelser/{post.id}" class="min-w-0 flex-1 leading-tight">
			<div class="flex items-center gap-2 text-sm font-semibold">{post.author_name ?? 'Okänd'}{#if isNew}<span class="rounded-full bg-ember-500 px-1.5 py-px text-[10px] font-bold tracking-wide text-white uppercase">Ny</span>{/if}{#if post.visibility !== 'alla' && isHouse(page.data.user)}<span class="rounded-full bg-sand-100 px-2 py-px text-[11px] font-medium text-stone-600 dark:bg-white/10 dark:text-stone-300">Ser: {audienceLabel(post.visibility)}</span>{/if}</div>
			{#if post.place || (showAlbum && post.album_id !== 1)}<div class="flex items-center gap-1 truncate text-xs text-stone-500">{#if showAlbum && post.album_id !== 1}<span class="truncate">{post.album_emoji ?? '📁'} {post.album_title}</span>{#if post.place}<span>·</span>{/if}{/if}{#if post.place}<MapPin size={11} />{post.place}{/if}</div>{/if}
		</a>
		<time class="text-xs text-stone-400" title={fmtDate(post.created_at)}>{post.trip_date ? fmtDate(post.trip_date) : relative(post.created_at)}</time>
		<div class="-mr-2"><PostMenu bind:post {index} {ondeleted} /></div>
	</header>

	<Carousel images={post.images} bind:index ondoubletap={() => actions.toggleLike(true)} />

	<PostActions bind:this={actions} bind:post />

	<div class="px-4 pt-1.5">
		<a href="/berattelser/{post.id}" class="font-display text-lg leading-snug font-semibold text-moss-900 hover:underline dark:text-moss-100">{post.title}</a>
		{#if post.text}
			<p class="mt-1 text-[15px] leading-relaxed whitespace-pre-line text-stone-700 dark:text-stone-300 {expanded ? '' : 'line-clamp-3'}">{post.text}</p>
			{#if !expanded && (post.text.length > 160 || post.long)}
				<button class="text-sm text-stone-500" onclick={() => (post.long ? (location.href = `/berattelser/${post.id}`) : (expanded = true))}>mer</button>
			{/if}
		{/if}
		{#if post.comment_count > 2}
			<a href="/berattelser/{post.id}#kommentarer" class="mt-2 block text-sm text-stone-500">Visa alla {post.comment_count} kommentarer</a>
		{/if}
		{#each post.comments as c (c.id)}
			<p class="mt-1 text-sm"><span class="font-semibold">{c.name?.split(' ')[0]}</span> {c.body}</p>
		{/each}
		{#if !post.comment_count}
			<a href="/berattelser/{post.id}#kommentarer" class="mt-2 block text-sm text-stone-400">Skriv en kommentar…</a>
		{/if}
	</div>
</article>
