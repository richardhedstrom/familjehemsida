<script>
	import PostEditor from '$lib/components/PostEditor.svelte';
	let { data, form } = $props();
</script>

<svelte:head><title>Nytt inlägg · Gundla mosse</title></svelte:head>
<div class="mx-auto max-w-xl">
	<h1 class="page-title mb-1">Skriv ett längre inlägg</h1>
	<p class="mb-6 text-sm text-stone-500">Med rubrik, text och så många bilder du vill.</p>
	<PostEditor {form} albums={data.albums} albumId={data.albumId} />
</div>
