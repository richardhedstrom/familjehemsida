<script>
	import StoryEditor from '$lib/components/StoryEditor.svelte';
	let { data, form } = $props();
</script>

<svelte:head><title>Redigera · Gundla mosse</title></svelte:head>
<div class="mx-auto max-w-3xl">
	<div class="eyebrow mb-2">Redigera berättelse</div>
	<StoryEditor story={data.story} {form} submitLabel="Spara" />
</div>
