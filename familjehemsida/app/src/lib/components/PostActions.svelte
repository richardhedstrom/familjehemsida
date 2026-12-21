<script>
	import { Heart, MessageCircle, Share2 } from '@lucide/svelte';
	let { post = $bindable() } = $props();

	export async function toggleLike(force = null) {
		if (force === true && post.liked) return;
		post.liked = !post.liked;
		post.likes += post.liked ? 1 : -1;
		const r = await fetch(`/api/like/${post.id}`, { method: 'POST' });
		if (r.ok) Object.assign(post, await r.json());
	}
	function share() {
		const url = `${location.origin}/berattelser/${post.id}`;
		if (navigator.share) navigator.share({ title: post.title, url });
		else navigator.clipboard.writeText(url);
	}
</script>

<div class="flex items-center gap-1 px-2 pt-2">
	<button onclick={() => toggleLike()} aria-label={post.liked ? 'Sluta gilla' : 'Gilla'} class="rounded-full p-2 transition active:scale-90 {post.liked ? 'text-red-500' : 'text-stone-700 hover:text-stone-900 dark:text-stone-300'}">
		<Heart size={25} class={post.liked ? 'fill-current' : ''} strokeWidth={1.9} />
	</button>
	<a href="/berattelser/{post.id}#kommentarer" aria-label="Kommentera" class="rounded-full p-2 text-stone-700 transition hover:text-stone-900 dark:text-stone-300"><MessageCircle size={24} strokeWidth={1.9} /></a>
	<button onclick={share} aria-label="Dela" class="rounded-full p-2 text-stone-700 transition hover:text-stone-900 dark:text-stone-300"><Share2 size={22} strokeWidth={1.9} /></button>
</div>
{#if post.likes}
	<div class="px-4 text-sm font-semibold">{post.likes} {post.likes === 1 ? 'gillning' : 'gillningar'}</div>
{/if}
