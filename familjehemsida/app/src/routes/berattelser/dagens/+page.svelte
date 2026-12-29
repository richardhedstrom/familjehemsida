<script>
	import PostEditor from '$lib/components/PostEditor.svelte';
	let { data, form } = $props();
</script>

<svelte:head><title>Dagens bild · Gundla mosse</title></svelte:head>
<div class="mx-auto max-w-xl">
	<h1 class="page-title mb-1">Dagens bild</h1>
	<p class="mb-6 text-sm text-stone-500">En bild och en rad. Klart på en halv minut.</p>
	<PostEditor {form} quick story={{ place: data.place }} action="/berattelser/ny" albums={data.albums} albumId={data.albumId} submitLabel="Lägg upp" />
</div>
