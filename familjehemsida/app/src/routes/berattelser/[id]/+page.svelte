<script>
	import { enhance } from '$app/forms';
	import { ArrowLeft, MapPin, Pencil, Trash2, Send } from '@lucide/svelte';
	import Avatar from '$lib/components/Avatar.svelte';
	import Carousel from '$lib/components/Carousel.svelte';
	import PostActions from '$lib/components/PostActions.svelte';
	import { fmtDate, relative } from '$lib/format.js';
	import { isResident } from '$lib/roles.js';

	let { data } = $props();
	let p = $state(data.post);
	$effect(() => {
		p = data.post;
	});
	let actions = $state();
	const canEdit = $derived(p.author_id === data.user.id || isResident(data.user));
	const author = $derived({ name: p.author_name, color: p.author_color, avatar_url: p.author_avatar });
</script>

<svelte:head><title>{p.title} · Gundla mosse</title></svelte:head>

<article class="mx-auto max-w-2xl">
	<div class="mb-3 flex items-center justify-between">
		<a href="/berattelser" class="btn-ghost -ml-3"><ArrowLeft size={18} /> Berättelser</a>
		{#if canEdit}
			<div class="flex gap-1">
				<a href="/berattelser/{p.id}/redigera" class="btn-ghost" title="Ändra text, eller ta bort enskilda bilder och filmer"><Pencil size={16} /> Redigera</a>
				<form method="POST" action="?/delete" use:enhance onsubmit={(e) => { if (!confirm('Ta bort hela inlägget med alla bilder, filmer och kommentarer?')) e.preventDefault(); }}>
					<button class="btn-danger" aria-label="Ta bort"><Trash2 size={16} /></button>
				</form>
			</div>
		{/if}
	</div>

	<header class="mb-4 flex items-center gap-3">
		<Avatar user={author} size={40} />
		<div class="leading-tight">
			<div class="font-semibold">{p.author_name ?? 'Okänd'}</div>
			<div class="flex items-center gap-1 text-sm text-stone-500">
				{#if p.place}<MapPin size={13} />{p.place} ·{/if}
				{fmtDate(p.trip_date ?? p.created_at)}
			</div>
		</div>
	</header>

	{#if p.images.length}
		<div class="-mx-4 sm:mx-0"><Carousel images={p.images} rounded ondoubletap={() => actions.toggleLike(true)} /></div>
	{/if}

	<div class="-mx-2"><PostActions bind:this={actions} bind:post={p} /></div>

	<h1 class="mt-4 text-3xl leading-tight font-semibold text-moss-900 sm:text-4xl dark:text-moss-100">{p.title}</h1>
	<div class="prose-story mt-3">{@html p.html}</div>

	<section id="kommentarer" class="mt-10 scroll-mt-20 border-t border-stone-200 pt-6 dark:border-white/10">
		<h2 class="mb-4 text-xl font-semibold">Kommentarer {#if p.comments.length}<span class="text-stone-400">({p.comments.length})</span>{/if}</h2>
		<div class="flex flex-col gap-4">
			{#each p.comments as c (c.id)}
				<div class="group flex gap-3">
					<Avatar user={c} size={32} />
					<div class="min-w-0 flex-1">
						<div class="rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 shadow-sm dark:bg-white/5">
							<div class="text-sm font-semibold">{c.name ?? 'Okänd'}</div>
							<p class="text-[15px] whitespace-pre-line">{c.body}</p>
						</div>
						<div class="mt-1 flex items-center gap-3 px-1 text-xs text-stone-400">
							{relative(c.created_at)}
							{#if c.user_id === data.user.id || isResident(data.user)}
								<form method="POST" action="?/deleteComment" use:enhance onsubmit={(e) => { if (!confirm(`Ta bort kommentaren från ${c.name ?? 'okänd'}?`)) e.preventDefault(); }}>
									<input type="hidden" name="id" value={c.id} />
									<button class="hover:text-red-600">Ta bort</button>
								</form>
							{/if}
						</div>
					</div>
				</div>
			{/each}
		</div>
		<form method="POST" action="?/comment" use:enhance class="sticky bottom-20 mt-6 flex items-end gap-2 lg:bottom-4">
			<Avatar user={data.user} size={36} />
			<textarea name="body" rows="1" placeholder="Skriv en kommentar…" required class="min-h-11 flex-1 resize-none py-2.5" oninput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }}></textarea>
			<button class="btn size-11 p-0" aria-label="Skicka"><Send size={18} /></button>
		</form>
	</section>
</article>
