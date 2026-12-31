<script>
	let { title, subtitle, photo = null, children } = $props();
</script>

<div class="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10">
	{#if photo}
		<img src={photo} alt="" class="absolute inset-0 -z-20 size-full object-cover" />
		<div class="absolute inset-0 -z-10 bg-gradient-to-b from-black/30 via-black/20 to-black/60"></div>
	{:else}
		<div class="pointer-events-none absolute inset-0 -z-10">
			<div class="absolute -top-40 -left-40 size-[32rem] rounded-full bg-moss-200/60 blur-3xl dark:bg-moss-800/40"></div>
			<div class="absolute -right-32 -bottom-40 size-[28rem] rounded-full bg-ember-400/25 blur-3xl"></div>
		</div>
	{/if}
	<div class="w-full max-w-sm">
		<div class="mb-8 flex flex-col items-center text-center {photo ? 'text-white drop-shadow-md' : ''}">
			<img src="/ikon-hus.svg" alt="" class="mb-4 size-16 drop-shadow-sm" />
			<h1 class="text-3xl font-semibold {photo ? '' : 'text-moss-900 dark:text-moss-100'}">{title}</h1>
			{#if subtitle}<p class="mt-1.5 {photo ? 'text-white/85' : 'text-stone-500'}">{subtitle}</p>{/if}
		</div>
		<div class="card p-6 {photo ? 'bg-white/90 backdrop-blur-xl dark:bg-moss-950/85' : ''}">
			{@render children()}
		</div>
		<p class="mt-6 text-center text-xs {photo ? 'text-white/70' : 'text-stone-400'}">Gundla mosse · familjens egen sida</p>
	</div>
</div>
