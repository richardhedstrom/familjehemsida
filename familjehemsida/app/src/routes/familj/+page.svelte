<script>
	import { enhance } from '$app/forms';
	import { LogOut, UserPlus, Trash2, KeyRound, ShieldCheck } from '@lucide/svelte';
	import Avatar from '$lib/components/Avatar.svelte';
	let { data, form } = $props();
	const colors = ['#2f5741', '#467659', '#2563eb', '#7c3aed', '#db2777', '#dc2626', '#d97836', '#ca8a04', '#0d9488', '#475569'];
	let myColor = $state(data.user.color);
	let newColor = $state('#2563eb');
	let adding = $state(false);
	let resetFor = $state(null);
</script>

<svelte:head><title>Familj · Gundla mosse</title></svelte:head>

<div class="mb-8">
	<div class="eyebrow">Gundla mosse</div>
	<h1 class="page-title">Familjen</h1>
</div>

<div class="grid gap-6 lg:grid-cols-[1fr_380px]">
	<section>
		<div class="mb-3 flex items-center justify-between">
			<h2 class="text-xl font-semibold">Medlemmar</h2>
			{#if data.user.isAdmin}<button class="btn-ghost" onclick={() => (adding = !adding)}><UserPlus size={17} /> Lägg till</button>{/if}
		</div>
		{#if form?.memberOk}<p class="mb-3 rounded-xl bg-moss-50 px-4 py-2.5 text-sm text-moss-800 dark:bg-moss-900/40 dark:text-moss-200">{form.memberOk}</p>{/if}
		{#if form?.memberError}<p class="mb-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:bg-red-950/40">{form.memberError}</p>{/if}

		{#if adding}
			<form method="POST" action="?/addMember" use:enhance={() => async ({ update, result }) => { await update(); if (result.type === 'success') adding = false; }} class="card mb-4 grid gap-3 p-5 sm:grid-cols-2">
				<input name="name" placeholder="Namn" required />
				<input name="username" placeholder="Användarnamn" autocapitalize="none" required />
				<input name="password" type="text" placeholder="Startlösenord (min 8)" minlength="8" required class="sm:col-span-2" />
				<div class="flex flex-wrap gap-2 sm:col-span-2">
					{#each colors as c}<button type="button" aria-label={c} onclick={() => (newColor = c)} class="size-8 rounded-full ring-offset-2 transition dark:ring-offset-moss-950 {newColor === c ? 'ring-2 ring-stone-400' : ''}" style="background:{c}"></button>{/each}
				</div>
				<input type="hidden" name="color" value={newColor} />
				<label class="flex items-center gap-2"><input type="checkbox" name="is_admin" class="size-4" /> Administratör</label>
				<div class="flex justify-end"><button class="btn">Lägg till</button></div>
			</form>
		{/if}

		<div class="card divide-y divide-stone-100 dark:divide-white/5">
			{#each data.members as m (m.id)}
				<div class="flex items-center gap-3 px-4 py-3">
					<Avatar user={m} size={40} />
					<div class="min-w-0 flex-1">
						<div class="flex items-center gap-1.5 font-medium">{m.name}{#if m.is_admin}<ShieldCheck size={14} class="text-moss-500" />{/if}</div>
						<div class="text-xs text-stone-500">@{m.username}</div>
					</div>
					{#if data.user.isAdmin && m.id !== data.user.id}
						<button class="btn-ghost px-2" aria-label="Nytt lösenord" onclick={() => (resetFor = resetFor === m.id ? null : m.id)}><KeyRound size={16} /></button>
						<form method="POST" action="?/removeMember" use:enhance onsubmit={(e) => { if (!confirm(`Ta bort ${m.name}?`)) e.preventDefault(); }}>
							<input type="hidden" name="id" value={m.id} />
							<button class="btn-danger px-2" aria-label="Ta bort"><Trash2 size={16} /></button>
						</form>
					{/if}
				</div>
				{#if resetFor === m.id}
					<form method="POST" action="?/resetPassword" use:enhance={() => async ({ update }) => { await update(); resetFor = null; }} class="flex gap-2 bg-sand-50 px-4 py-3 dark:bg-white/[0.02]">
						<input type="hidden" name="id" value={m.id} />
						<input name="password" type="text" placeholder="Nytt lösenord för {m.name}" minlength="8" required class="flex-1" />
						<button class="btn">Sätt</button>
					</form>
				{/if}
			{/each}
		</div>
	</section>

	<aside class="flex flex-col gap-6">
		<form method="POST" action="?/profile" use:enhance={() => async ({ update }) => update({ reset: false })} class="card flex flex-col gap-4 p-5">
			<h2 class="text-lg font-semibold">Din profil</h2>
			<div class="flex items-center gap-3">
				<Avatar user={{ ...data.user, color: myColor }} size={52} />
				<input name="name" value={data.user.name} required class="flex-1" />
			</div>
			<div class="flex flex-wrap gap-2">
				{#each colors as c}<button type="button" aria-label={c} onclick={() => (myColor = c)} class="size-7 rounded-full ring-offset-2 transition dark:ring-offset-moss-950 {myColor === c ? 'ring-2 ring-stone-400' : ''}" style="background:{c}"></button>{/each}
			</div>
			<input type="hidden" name="color" value={myColor} />
			{#if form?.profileOk}<p class="text-sm text-moss-600">{form.profileOk}</p>{/if}
			{#if form?.profileError}<p class="text-sm text-red-600">{form.profileError}</p>{/if}
			<button class="btn self-end">Spara</button>
		</form>

		<form method="POST" action="?/password" use:enhance class="card flex flex-col gap-3 p-5">
			<h2 class="text-lg font-semibold">Byt lösenord</h2>
			<input type="text" name="username" value={data.user.username} autocomplete="username" class="hidden" />
			<input name="current" type="password" placeholder="Nuvarande" autocomplete="current-password" required />
			<input name="next" type="password" placeholder="Nytt (minst 8 tecken)" autocomplete="new-password" minlength="8" required />
			{#if form?.pwOk}<p class="text-sm text-moss-600">{form.pwOk}</p>{/if}
			{#if form?.pwError}<p class="text-sm text-red-600">{form.pwError}</p>{/if}
			<button class="btn self-end">Byt</button>
		</form>

		<form method="POST" action="/logout">
			<button class="btn-ghost w-full"><LogOut size={17} /> Logga ut</button>
		</form>
	</aside>
</div>
