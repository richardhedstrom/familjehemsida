<script>
	// ⋯-meny på ett inlägg: öppna, redigera, ta bort bilden som visas, ta bort inlägget.
	import { Ellipsis, ExternalLink, Pencil, ImageMinus, Trash2, BellRing } from '@lucide/svelte';
	import { page } from '$app/state';
	import { isResident } from '$lib/roles.js';
	let { post = $bindable(), index = 0, ondeleted = null, light = false } = $props();
	let open = $state(false);
	let busy = $state(false);
	let err = $state('');
	let root = $state();

	const me = $derived(page.data.user);
	const canEdit = $derived(me && (post.author_id === me.id || isResident(me)));
	const onPost = $derived(page.url.pathname === `/berattelser/${post.id}`);
	const current = $derived(post.images?.[index]);
	const isVideo = (u) => /\.(mp4|mov|webm)$/i.test(u ?? '');

	$effect(() => {
		if (!open) return;
		const close = (e) => !root?.contains(e.target) && (open = false);
		const esc = (e) => e.key === 'Escape' && (open = false);
		document.addEventListener('pointerdown', close);
		document.addEventListener('keydown', esc);
		return () => {
			document.removeEventListener('pointerdown', close);
			document.removeEventListener('keydown', esc);
		};
	});

	async function removeImage() {
		const what = isVideo(current.url) ? 'filmen' : 'bilden';
		const n = post.images.length;
		if (!confirm(`Ta bort ${what} (${index + 1} av ${n}) ur inlägget "${post.title}"?`)) return;
		busy = true;
		err = '';
		const r = await fetch(`/api/story/${post.id}/image`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: current.url }) });
		busy = false;
		if (!r.ok) return (err = (await r.json().catch(() => ({}))).message ?? 'Kunde inte ta bort');
		post.images = (await r.json()).images;
		open = false;
	}

	async function announce() {
		if (!confirm(`Meddela alla om "${post.title}"? De som följer får en notis och ett mejl. Det går bara att göra en gång.`)) return;
		busy = true;
		err = '';
		const r = await fetch(`/api/story/${post.id}/notify`, { method: 'POST' });
		busy = false;
		if (!r.ok) return (err = (await r.json().catch(() => ({}))).message ?? 'Kunde inte meddela');
		post.notified_at = (await r.json()).notified_at;
		open = false;
	}

	async function removePost() {
		if (!confirm(`Ta bort hela inlägget "${post.title}" med alla bilder, filmer och kommentarer?`)) return;
		busy = true;
		err = '';
		const r = await fetch(`/api/story/${post.id}`, { method: 'DELETE' });
		busy = false;
		if (!r.ok) return (err = (await r.json().catch(() => ({}))).message ?? 'Kunde inte ta bort');
		open = false;
		if (ondeleted) ondeleted();
		else location.href = '/berattelser';
	}
</script>

<div class="relative" bind:this={root}>
	<button class="flex size-9 items-center justify-center rounded-full transition {light ? 'hover:bg-stone-100 dark:hover:bg-white/10' : 'hover:bg-stone-100 dark:hover:bg-white/10'}" aria-label="Fler val för inlägget" aria-expanded={open} onclick={() => (open = !open)}>
		<Ellipsis size={20} />
	</button>
	{#if open}
		<div class="absolute top-10 right-0 z-30 w-60 overflow-hidden rounded-xl border border-stone-200 bg-white py-1 text-sm shadow-lg dark:border-white/10 dark:bg-stone-900" role="menu">
			{#if !onPost}
				<a href="/berattelser/{post.id}" class="flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-stone-50 dark:hover:bg-white/5" role="menuitem"><ExternalLink size={16} /> Öppna inlägget</a>
			{/if}
			{#if canEdit}
				{#if !post.notified_at}
					<button disabled={busy} onclick={announce} class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left hover:bg-stone-50 dark:hover:bg-white/5" role="menuitem"><BellRing size={16} /> Meddela alla</button>
				{/if}
				<a href="/berattelser/{post.id}/redigera" class="flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-stone-50 dark:hover:bg-white/5" role="menuitem"><Pencil size={16} /> Redigera</a>
				{#if current}
					<button disabled={busy} onclick={removeImage} class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10" role="menuitem">
						<ImageMinus size={16} /> Ta bort {isVideo(current.url) ? 'filmen' : 'bilden'}{post.images.length > 1 ? ` som visas (${index + 1}/${post.images.length})` : ''}
					</button>
				{/if}
				<button disabled={busy} onclick={removePost} class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10" role="menuitem"><Trash2 size={16} /> Ta bort inlägget</button>
			{/if}
			{#if err}<p class="px-3.5 py-2 text-xs text-red-600">{err}</p>{/if}
		</div>
	{/if}
</div>
