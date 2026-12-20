<script>
	import StoryEditor from '$lib/components/StoryEditor.svelte';
	let { form } = $props();
</script>

<svelte:head><title>Ny berättelse · Gundla mosse</title></svelte:head>
<div class="mx-auto max-w-3xl">
	<div class="eyebrow mb-2">Ny berättelse</div>
	<StoryEditor {form} />
</div>
