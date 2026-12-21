<script>
	import AuthShell from '../AuthShell.svelte';
	let { data } = $props();
</script>

<svelte:head><title>Väntar på godkännande · Gundla mosse</title></svelte:head>
<AuthShell title="Tack, {data.user.name.split(' ')[0]}!" subtitle="Ditt konto väntar på att godkännas">
	<p class="text-center text-sm text-stone-600 dark:text-stone-400">Någon i familjen behöver godkänna dig innan du kommer in. Kom tillbaka om en stund – du är redan inloggad.</p>
	<div class="mt-5 flex gap-2">
		<a href="/vantar" class="btn flex-1" data-sveltekit-reload>Kolla igen</a>
		<form method="POST" action="/logout"><button class="btn-ghost">Logga ut</button></form>
	</div>
</AuthShell>
