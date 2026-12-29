<script>
	import { enhance } from '$app/forms';
	import { Globe, House, Lock } from '@lucide/svelte';
	let { data, form } = $props();
	const a = data.album;
	let visibility = $state(a.visibility);
	const ICONS = { alla: Globe, huset: House, boende: Lock };
	const HELP = {
		alla: 'Alla som har tillgång till sidan, även vänner och släkt.',
		huset: 'Du, Jeanette och barnen. Vänner ser inte albumet alls.',
		boende: 'Bara ni som bor här. Barn och vänner ser inte albumet alls.'
	};
</script>

<svelte:head><title>{a.id ? 'Ändra album' : 'Nytt album'} · Gundla mosse</title></svelte:head>
<div class="mx-auto max-w-xl">
	<h1 class="page-title mb-6">{a.id ? 'Ändra album' : 'Nytt album'}</h1>
	<form method="POST" action="?/save" use:enhance class="flex flex-col gap-5">
		<div class="flex gap-3">
			<input name="emoji" value={a.emoji ?? ''} placeholder="🏝️" maxlength="16" class="w-16 text-center text-2xl" aria-label="Emoji" />
			<input name="title" value={a.title} required maxlength="80" placeholder="Namn, t.ex. Thailand 2027" class="min-w-0 flex-1 text-lg" />
		</div>
		<textarea name="description" rows="2" maxlength="300" placeholder="Kort beskrivning (valfritt)">{a.description ?? ''}</textarea>
		<fieldset class="flex flex-col gap-2">
			<legend class="mb-2 text-sm font-semibold">Vem får se albumet?</legend>
			{#each Object.entries(data.visibility) as [k, label]}
				{@const Icon = ICONS[k]}
				<label class="flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition {visibility === k ? 'border-moss-500 bg-moss-50 dark:bg-moss-500/10' : 'border-stone-200 bg-white dark:border-white/10 dark:bg-white/[0.03]'}">
					<input type="radio" name="visibility" value={k} bind:group={visibility} class="mt-1" />
					<span><span class="flex items-center gap-1.5 font-medium"><Icon size={15} /> {label}</span><span class="text-sm text-stone-500">{HELP[k]}</span></span>
				</label>
			{/each}
		</fieldset>
		{#if form?.error}<p class="text-sm text-red-600">{form.error}</p>{/if}
		<div class="flex justify-end gap-2">
			<a href={a.id ? `/berattelser?album=${a.id}` : '/berattelser'} class="btn-ghost">Avbryt</a>
			<button class="btn px-6">Spara</button>
		</div>
	</form>
	{#if a.id && !data.isDefault && (a.visibility === 'alla' || !data.count)}
		<form method="POST" action="?/delete" use:enhance class="mt-10 border-t border-stone-200 pt-6 dark:border-white/10" onsubmit={(e) => { if (!confirm(`Ta bort albumet "${a.title}"? ${data.count ? `De ${data.count} inläggen flyttas till "Vad händer på Gundla mosse".` : ''}`)) e.preventDefault(); }}>
			<button class="btn-danger">Ta bort albumet</button>
			<p class="mt-2 text-xs text-stone-500">Inläggen försvinner inte, de flyttas till det löpande albumet.</p>
		</form>
	{/if}
</div>
