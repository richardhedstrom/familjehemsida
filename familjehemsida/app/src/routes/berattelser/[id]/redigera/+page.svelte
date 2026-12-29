<script>
	import PostEditor from '$lib/components/PostEditor.svelte';
	let { data, form } = $props();
</script>

<svelte:head><title>Redigera · Gundla mosse</title></svelte:head>
<div class="mx-auto max-w-xl">
	<h1 class="page-title mb-6">Redigera inlägg</h1>
	<PostEditor story={data.story} {form} submitLabel="Spara" albums={data.albums} albumId={data.albumId} />
</div>
