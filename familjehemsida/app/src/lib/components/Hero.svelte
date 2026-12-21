<script>
	let { photo, children } = $props();
</script>

<section class="relative -mx-4 -mt-6 mb-10 overflow-hidden sm:mx-0 sm:mt-0 sm:rounded-3xl {photo ? 'min-h-[22rem] sm:min-h-[26rem]' : 'bg-moss-800 dark:bg-moss-900'}">
	{#if photo}
		<img src={photo} alt="" class="absolute inset-0 size-full object-cover" />
		<div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/5"></div>
	{:else}
		<div class="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-moss-500/40 blur-3xl"></div>
		<div class="pointer-events-none absolute -bottom-32 left-1/3 size-72 rounded-full bg-ember-400/25 blur-3xl"></div>
	{/if}
	<div class="relative flex h-full flex-col justify-end px-6 py-8 text-white sm:px-10 sm:py-10 {photo ? 'min-h-[22rem] sm:min-h-[26rem]' : ''}">
		{@render children()}
	</div>
</section>
