<script>
	let { user, size = 32 } = $props();
	const initials = $derived(
		(user?.name ?? '?')
			.split(/\s+/)
			.map((s) => s[0])
			.join('')
			.slice(0, 2)
			.toUpperCase()
	);
</script>

<span
	class="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-moss-950"
	style="width:{size}px;height:{size}px;font-size:{size * 0.38}px;background:{user?.color ?? '#999'}"
	title={user?.name}>{initials}</span
>
