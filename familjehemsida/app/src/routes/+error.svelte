<script>
	import { page } from '$app/state';
</script>

<div class="flex min-h-[60vh] flex-col items-center justify-center text-center">
	<div class="font-display text-7xl font-semibold text-moss-200 dark:text-moss-800">{page.status}</div>
	<h1 class="mt-2 text-2xl font-semibold">{page.error?.message ?? 'Något gick fel'}</h1>
	<a href="/" class="btn mt-6">Till startsidan</a>
</div>
