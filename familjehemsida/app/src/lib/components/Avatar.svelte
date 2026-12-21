<script>
	let { user, size = 32 } = $props();
	let broken = $state(false);
	const initials = $derived(
		(user?.name ?? '?')
			.split(/\s+/)
			.map((s) => s[0])
			.join('')
			.slice(0, 2)
			.toUpperCase()
	);
</script>

{#if user?.avatar_url && !broken}
	<img
		src={user.avatar_url}
		alt={user?.name}
		title={user?.name}
		referrerpolicy="no-referrer"
		onerror={() => (broken = true)}
		class="inline-block shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-moss-950"
		style="width:{size}px;height:{size}px"
	/>
{:else}
	<span
		class="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-moss-950"
		style="width:{size}px;height:{size}px;font-size:{size * 0.38}px;background:{user?.color ?? '#999'}"
		title={user?.name}>{initials}</span
	>
{/if}
