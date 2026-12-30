<script>
	import PostEditor from '$lib/components/PostEditor.svelte';
	let { data, form } = $props();
</script>

<svelte:head><title>Lägg upp en bild · Gundla mosse</title></svelte:head>
<div class="mx-auto max-w-xl">
	<h1 class="page-title mb-1">Lägg upp en bild</h1>
	<p class="mb-6 text-sm text-stone-500">Välj en eller flera bilder och skriv en rad om dem. Klart på en halv minut.</p>
	<PostEditor {form} quick story={{ place: data.place }} action="/berattelser/ny" albums={data.albums} albumId={data.albumId} submitLabel="Lägg upp" />
</div>
