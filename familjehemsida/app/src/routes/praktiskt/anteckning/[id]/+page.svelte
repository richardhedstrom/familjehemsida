<script>
	import { enhance } from '$app/forms';
	import { ArrowLeft, Trash2 } from '@lucide/svelte';
	let { data } = $props();
</script>

<svelte:head><title>{data.note.title || 'Anteckning'} · Gundla mosse</title></svelte:head>

<div class="mx-auto max-w-2xl">
	<a href="/praktiskt" class="btn-ghost -ml-3 mb-4"><ArrowLeft size={18} /> Praktiskt</a>
	<form method="POST" action="?/save" use:enhance class="card flex flex-col gap-3 p-5">
		<input name="title" value={data.note.title} placeholder="Rubrik" autofocus class="border-0 bg-transparent px-0 font-display text-2xl font-semibold shadow-none focus:ring-0 dark:bg-transparent" />
		<textarea name="body" rows="14" placeholder="Skriv här… (stöd för **fet**, listor med -, länkar)" class="resize-y border-0 bg-transparent px-0 leading-relaxed shadow-none focus:ring-0 dark:bg-transparent">{data.note.body}</textarea>
		<div class="flex items-center justify-between border-t border-stone-100 pt-3 dark:border-white/5">
			<button formaction="?/delete" class="btn-danger" onclick={(e) => { if (!confirm('Ta bort anteckningen?')) e.preventDefault(); }}><Trash2 size={16} /> Ta bort</button>
			<button class="btn">Spara</button>
		</div>
	</form>
</div>
