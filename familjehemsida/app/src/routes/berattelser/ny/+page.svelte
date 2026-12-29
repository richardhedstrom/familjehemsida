<script>
	import PostEditor from '$lib/components/PostEditor.svelte';
	let { data, form } = $props();
</script>

<svelte:head><title>Nytt inlägg · Gundla mosse</title></svelte:head>
<div class="mx-auto max-w-xl">
	<h1 class="page-title mb-6">Nytt inlägg</h1>
	<PostEditor {form} albums={data.albums} albumId={data.albumId} />
</div>
