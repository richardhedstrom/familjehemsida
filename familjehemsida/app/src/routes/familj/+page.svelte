<script>
	import { uploadStarted, uploadDone } from '$lib/autorefresh.js';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { LogOut, Trash2, KeyRound, Merge, CalendarPlus, CalendarCheck, Send, Copy, Check, Share2, ImagePlus, Loader2, UserCheck, X, Link2, Mail, RefreshCw } from '@lucide/svelte';
	const CAL_COLORS = ['#2f5d46', '#c2663a', '#3b6ea5', '#8a5aa8', '#b08a2e'];
	import Avatar from '$lib/components/Avatar.svelte';
	import NotifySettings from '$lib/components/NotifySettings.svelte';
	import { ROLES, ROLE_HINT, HOUSE_ROLES, isResident } from '$lib/roles.js';
	import { THEMES } from '$lib/themes.js';
	import { relative } from '$lib/format.js';

	let { data, form } = $props();
	const colors = ['#2f5741', '#467659', '#2563eb', '#7c3aed', '#db2777', '#dc2626', '#d97836', '#ca8a04', '#0d9488', '#475569'];
	let myColor = $state(data.user.color);
	let resetFor = $state(null);
	let mergeFor = $state(null);
	let linkOpen = $state(null);
	let copied = $state(false);
	let uploading = $state(0);
	let fileInput;

	const RINGS = [
		['Vi två', ['admin', 'boende'], 'Ser allt: kalender, inköp, resplaner och huset.'],
		['Huset', ['familj'], 'Barnen som bor hemma. Ser det ni delar med huset, och listor ni har delat med dem.'],
		['Nära', ['nara'], 'Övriga barn, barnbarn, syskon och närmaste vänner. Ser det ni delar med Nära eller Alla.'],
		['Vänner', ['gast'], 'Övriga vänner och bekanta. Ser bara det ni delar med Alla.']
	];
	const ringsShown = $derived(RINGS.map(([t, roles, hint]) => [t, data.members.filter((m) => roles.includes(m.role)), hint]).filter(([, l]) => l.length));
	const residents = $derived(data.members.filter((m) => HOUSE_ROLES.includes(m.role)));
	const me = $derived(data.members.find((m) => m.id === data.user.id && !HOUSE_ROLES.includes(m.role)));
	const daysLeft = (ts) => Math.max(0, Math.ceil((ts - Date.now() / 1000) / 86400));

	async function copy(text) {
		await navigator.clipboard.writeText(text);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
	function share(link, name) {
		navigator.share?.({ title: 'Gundla mosse', text: `${name ? `Hej ${name}! ` : ''}Välkommen till familjens sida Gundla mosse:`, url: link });
	}
	async function uploadHouse(files) {
		for (const file of files) {
			uploading++;
			uploadStarted();
			try {
				const fd = new FormData();
				fd.append('file', file);
				const res = await fetch('/api/upload', { method: 'POST', body: fd });
				if (!res.ok) continue;
				const { url } = await res.json();
				const body = new FormData();
				body.append('url', url);
				await fetch('?/addHouse', { method: 'POST', body, headers: { 'x-sveltekit-action': 'true' } });
			} finally {
				uploading--;
					uploadDone();
			}
		}
		await invalidateAll();
	}
</script>

<svelte:head><title>Familjen · Gundla mosse</title></svelte:head>

<div class="mb-8">
	<div class="eyebrow">Gundla mosse</div>
	<h1 class="page-title">Familjen</h1>
	<p class="lead">{isResident(data.user) ? 'Vilka som är med på sidan, inbjudningar och ditt eget konto.' : 'Vilka som bor på Gundla mosse, och ditt eget konto.'}</p>
</div>

{#snippet member(m)}
	<div class="flex items-center gap-3 px-4 py-3">
		<Avatar user={m} size={40} />
		<div class="min-w-0 flex-1">
			<div class="truncate font-medium">{m.name}</div>
			<div class="truncate text-xs text-stone-500">{m.email ?? `@${m.username}`}{#if m.last_seen}{' · '}{relative(m.last_seen)}{/if}</div>
		</div>
		{#if data.user.isAdmin && m.id !== data.user.id}
			<form method="POST" action="?/setRole" use:enhance>
				<input type="hidden" name="id" value={m.id} />
				<select name="role" class="py-1.5 text-sm" onchange={(e) => e.currentTarget.form.requestSubmit()}>
					{#each ['gast', 'nara', 'familj', 'boende', 'admin'] as k}<option value={k} selected={m.role === k}>{ROLES[k]}</option>{/each}
				</select>
			</form>
			{#if m.role === 'familj' || m.role === 'nara' || m.role === 'gast'}
				<button class="btn-ghost px-2 {m.link ? 'text-moss-600' : ''}" aria-label="Personlig länk" title="Personlig länk" onclick={() => { resetFor = null; mergeFor = null; linkOpen = linkOpen === m.id ? null : m.id; }}><Link2 size={16} /></button>
			{/if}
			<button class="btn-ghost px-2" aria-label="Sätt lösenord" onclick={() => { linkOpen = null; mergeFor = null; resetFor = resetFor === m.id ? null : m.id; }}><KeyRound size={16} /></button>
			<button class="btn-ghost px-2" aria-label="Slå ihop med annat konto" title="Slå ihop med annat konto" onclick={() => { resetFor = null; mergeFor = mergeFor === m.id ? null : m.id; }}><Merge size={16} /></button>
			<form method="POST" action="?/removeMember" use:enhance onsubmit={(e) => { if (!confirm(`Ta bort ${m.name}?`)) e.preventDefault(); }}>
				<input type="hidden" name="id" value={m.id} />
				<button class="btn-danger px-2" aria-label="Ta bort"><Trash2 size={16} /></button>
			</form>
		{:else if isResident(data.user) || HOUSE_ROLES.includes(m.role)}
			<span class="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600 dark:bg-white/5 dark:text-stone-400">{isResident(data.user) ? ROLES[m.role] : 'Bor här'}</span>
		{/if}
	</div>
	{#if linkOpen === m.id}
		{@const url = m.link ? `${data.base}/in/${m.link.token}` : null}
		<div class="flex flex-col gap-2 bg-sand-50 px-4 py-3 text-sm dark:bg-white/[0.02]">
			<p class="text-stone-600 dark:text-stone-400">Med den personliga länken kommer {m.name.split(' ')[0]} in med ett tryck, utan lösenord. Den gäller i 180 dagar och ger bara {m.name.split(' ')[0]}s egen åtkomst. Skickas den vidare kommer andra in som {m.name.split(' ')[0]}, så skapa en ny eller återkalla om det händer.</p>
			{#if url}
				<div class="flex gap-2">
					<input readonly value={url} class="min-w-0 flex-1 font-mono text-xs" onfocus={(e) => e.currentTarget.select()} />
					<button type="button" class="btn-ghost border border-stone-200 px-2.5 dark:border-white/10" aria-label="Kopiera" onclick={() => copy(url)}>{#if copied}<Check size={16} />{:else}<Copy size={16} />{/if}</button>
					{#if typeof navigator !== 'undefined' && navigator.share}<button type="button" class="btn px-2.5" aria-label="Dela" onclick={() => share(url, m.name.split(' ')[0])}><Share2 size={16} /></button>{/if}
				</div>
				<p class="text-xs text-stone-500">Gäller {daysLeft(m.link.expires_at)} dagar till{#if m.link.last_used} · senast använd {relative(m.link.last_used)}{:else} · inte använd än{/if}</p>
				<div class="flex gap-2">
					<form method="POST" action="?/makeLink" use:enhance onsubmit={(e) => { if (!confirm('Skapa en ny länk? Den gamla slutar fungera.')) e.preventDefault(); }}>
						<input type="hidden" name="id" value={m.id} /><button class="btn-ghost"><RefreshCw size={15} /> Ny länk</button>
					</form>
					<form method="POST" action="?/revokeLink" use:enhance onsubmit={(e) => { if (!confirm('Återkalla länken?')) e.preventDefault(); }}>
						<input type="hidden" name="id" value={m.id} /><button class="btn-danger">Återkalla</button>
					</form>
				</div>
			{:else}
				<form method="POST" action="?/makeLink" use:enhance>
					<input type="hidden" name="id" value={m.id} /><button class="btn"><Link2 size={16} /> Skapa personlig länk</button>
				</form>
			{/if}
		</div>
	{/if}
	{#if mergeFor === m.id}
		<form method="POST" action="?/mergeMember" use:enhance={() => async ({ update }) => { await update(); mergeFor = null; }}
			onsubmit={(e) => { const sel = e.currentTarget.into; if (!confirm(`Flytta allt från ${m.name} till ${sel.options[sel.selectedIndex].text} och ta bort ${m.name}?`)) e.preventDefault(); }}
			class="flex flex-col gap-2 bg-sand-50 px-4 py-3 text-sm dark:bg-white/[0.02]">
			<input type="hidden" name="id" value={m.id} />
			<p class="text-stone-600 dark:text-stone-400">Inlägg, kommentarer, reaktioner, listor, kalendrar och Google-koppling flyttas till kontot du väljer. Sedan tas <b>{m.name}</b> ({m.email ?? '@' + m.username}) bort.</p>
			<div class="flex gap-2">
				<select name="into" required class="flex-1">
					{#each data.members.filter((o) => o.id !== m.id && o.status !== 'pending') as o}<option value={o.id}>{o.name} ({o.email ?? '@' + o.username}) · {ROLES[o.role]}</option>{/each}
				</select>
				<button class="btn whitespace-nowrap">Slå ihop</button>
			</div>
		</form>
	{/if}
	{#if resetFor === m.id}
		<form method="POST" action="?/resetPassword" use:enhance={() => async ({ update }) => { await update(); resetFor = null; }} class="flex gap-2 bg-sand-50 px-4 py-3 dark:bg-white/[0.02]">
			<input type="hidden" name="id" value={m.id} />
			<input name="password" type="text" placeholder="Nytt lösenord för {m.name}" minlength="8" required class="flex-1" />
			<button class="btn">Sätt</button>
		</form>
	{/if}
{/snippet}

<div class="grid gap-8 lg:grid-cols-[1fr_360px]">
	<div class="flex flex-col gap-8">
		{#if data.pendingUsers?.length}
			<section>
				<h2 class="mb-3 flex items-center gap-2 text-xl font-semibold"><UserCheck size={20} class="text-ember-500" /> Väntar på godkännande</h2>
				<div class="card divide-y divide-stone-100 border-ember-400/40 dark:divide-white/5">
					{#each data.pendingUsers as p (p.id)}
						<div class="flex flex-wrap items-center gap-3 px-4 py-3">
							<Avatar user={p} size={40} />
							<div class="min-w-0 flex-1">
								<div class="font-medium">{p.name}</div>
								<div class="truncate text-xs text-stone-500">{p.email} · {relative(p.created_at)}</div>
							</div>
							<form method="POST" action="?/approve" use:enhance class="flex gap-1.5">
								<input type="hidden" name="id" value={p.id} />
								<span class="text-xs text-stone-500">Godkänn som:</span>
								<button name="role" value="gast" class="btn px-3 py-2">Vänner</button>
								<button name="role" value="nara" class="btn-ghost">Nära</button>
								<button name="role" value="familj" class="btn-ghost">Huset</button>
							</form>
							<form method="POST" action="?/reject" use:enhance>
								<input type="hidden" name="id" value={p.id} />
								<button class="btn-danger px-2" aria-label="Neka"><X size={16} /></button>
							</form>
						</div>
					{/each}
				</div>
			</section>
		{/if}

		{#if data.user.isAdmin}
			<section>
				<h2 class="mb-3 flex items-center gap-2 text-xl font-semibold"><Send size={19} class="text-moss-500" /> Bjud in</h2>
				<form method="POST" action="?/invite" use:enhance={() => async ({ update }) => update({ reset: false })} class="card flex flex-col gap-3 p-5">
					<div class="grid gap-3 sm:grid-cols-[1fr_auto]">
						<input name="name" placeholder="Namn, t.ex. Bodhi (valfritt)" />
						<select name="role">
							<option value="gast">Vänner – övriga vänner och bekanta</option>
							<option value="nara">Nära – släkt och närmaste vänner</option>
							<option value="familj">Huset – barnen som bor hemma</option>
							<option value="boende">Vi två</option>
						</select>
					</div>
					<label class="flex items-center gap-2 font-normal"><input type="checkbox" name="many" class="size-4" /> Länk för flera personer (giltig 7 dagar)</label>
					<button class="btn self-start"><Link2 size={16} /> Skapa inbjudningslänk</button>
					{#if form?.inviteLink}
						<div class="mt-1 rounded-xl bg-moss-50 p-4 dark:bg-moss-900/40">
							<div class="mb-2 text-sm font-medium text-moss-800 dark:text-moss-200">Skicka den här länken{form.inviteName ? ` till ${form.inviteName}` : ''}:</div>
							<div class="flex items-center gap-2">
								<code class="min-w-0 flex-1 truncate rounded-lg bg-white px-3 py-2 text-xs dark:bg-black/30">{form.inviteLink}</code>
								<button type="button" class="btn-ghost px-2.5" onclick={() => copy(form.inviteLink)} aria-label="Kopiera">{#if copied}<Check size={16} />{:else}<Copy size={16} />{/if}</button>
								{#if typeof navigator !== 'undefined' && navigator.share}
									<button type="button" class="btn px-3" onclick={() => share(form.inviteLink, form.inviteName)}><Share2 size={16} /> Dela</button>
								{/if}
							</div>
						</div>
					{/if}
				</form>
				{#if data.invites.length}
					<div class="mt-3 card divide-y divide-stone-100 dark:divide-white/5">
						{#each data.invites as inv (inv.id)}
							<div class="flex items-center gap-3 px-4 py-2.5 text-sm">
								<span class="min-w-0 flex-1 truncate">{inv.name ?? 'Öppen länk'} <span class="text-stone-400">· {ROLES[inv.role]} · {daysLeft(inv.expires_at)} d kvar{inv.uses_left > 1 ? ` · ${inv.uses_left} platser` : ''}</span></span>
								<button class="btn-ghost px-2" aria-label="Kopiera" onclick={() => copy(`${data.base}/inbjudan/${inv.token}`)}><Copy size={15} /></button>
								<form method="POST" action="?/revokeInvite" use:enhance>
									<input type="hidden" name="id" value={inv.id} />
									<button class="btn-danger px-2" aria-label="Återkalla"><Trash2 size={15} /></button>
								</form>
							</div>
						{/each}
					</div>
				{/if}
			</section>
		{/if}

		<section>
			{#if form?.memberOk}<p class="mb-3 rounded-xl bg-moss-50 px-4 py-2.5 text-sm text-moss-800 dark:bg-moss-900/40 dark:text-moss-200">{form.memberOk}</p>{/if}
			{#if form?.memberError}<p class="mb-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:bg-red-950/40">{form.memberError}</p>{/if}
			{#if isResident(data.user)}
				<p class="mb-4 text-sm text-stone-500">Alla som har tillgång, i fyra ringar. Varje ring ser också det som delas med ringarna längre ut. Bara ni två ser den här listan{data.user.isAdmin ? ', och ringen byter du i rutan till höger' : ''}.</p>
				{#each ringsShown as [title, list, hint]}
					<h2 class="mt-6 text-xl font-semibold first:mt-0">{title} <span class="text-base font-normal text-stone-400">({list.length})</span></h2>
					<p class="mb-3 text-sm text-stone-500">{hint}</p>
					<div class="card divide-y divide-stone-100 dark:divide-white/5">
						{#each list as m (m.id)}{@render member(m)}{/each}
					</div>
				{/each}
			{:else}
				<h2 class="mb-3 text-xl font-semibold">Vi i huset</h2>
				<div class="card divide-y divide-stone-100 dark:divide-white/5">
					{#each residents as m (m.id)}{@render member(m)}{/each}
				</div>
				{#if me}
					<h2 class="mt-8 mb-3 text-xl font-semibold">Du</h2>
					<div class="card">{@render member(me)}</div>
				{/if}
			{/if}
		</section>

		{#if data.user.isAdmin}
			<section>
				<div class="mb-3 flex items-center justify-between">
					<h2 class="text-xl font-semibold">Bilder på huset</h2>
					<button class="btn-ghost" onclick={() => fileInput.click()} disabled={uploading > 0}>
						{#if uploading}<Loader2 size={17} class="animate-spin" /> Laddar upp…{:else}<ImagePlus size={17} /> Lägg till{/if}
					</button>
					<input bind:this={fileInput} type="file" accept="image/*" multiple class="hidden" onchange={(e) => { uploadHouse([...e.currentTarget.files]); e.currentTarget.value = ''; }} />
				</div>
				<p class="mb-3 text-sm text-stone-500">Visas överst på startsidan och på inbjudningar. En ny bild varje dag.</p>
				{#if data.house.length}
					<div class="grid grid-cols-3 gap-2 sm:grid-cols-4">
						{#each data.house as h (h.id)}
							<div class="group relative aspect-[4/3] overflow-hidden rounded-xl">
								<img src={h.url.replace('.webp', '_t.webp')} alt="" class="size-full object-cover" />
								<form method="POST" action="?/removeHouse" use:enhance class="absolute top-1.5 right-1.5">
									<input type="hidden" name="id" value={h.id} />
									<button class="rounded-lg bg-black/50 p-1.5 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 max-sm:opacity-100" aria-label="Ta bort"><Trash2 size={14} /></button>
								</form>
							</div>
						{/each}
					</div>
				{/if}
				<form method="POST" action="?/loginPhoto" use:enhance class="mt-4">
					<label class="flex items-center gap-2 font-normal">
						<input type="checkbox" name="on" checked={data.loginPhoto} class="size-4" onchange={(e) => e.currentTarget.form.requestSubmit()} />
						Visa husbild även på inloggningssidan (syns för alla som går till adressen)
					</label>
				</form>
			</section>
		{/if}
	</div>

	<aside class="flex flex-col gap-6">
		<form method="POST" action="?/profile" use:enhance={() => async ({ update }) => update({ reset: false })} class="card flex flex-col gap-4 p-5">
			<h2 class="text-lg font-semibold">Din profil</h2>
			<div class="flex items-center gap-3">
				<Avatar user={{ ...data.user, color: myColor }} size={52} />
				<input name="name" value={data.user.name} required class="min-w-0 flex-1" />
			</div>
			{#if data.user.avatar_url}
				<label class="flex items-center gap-2 font-normal"><input type="checkbox" name="remove_photo" class="size-4" /> Använd färg i stället för Google-bild</label>
			{/if}
			<div class="flex flex-wrap gap-2">
				{#each colors as c}<button type="button" aria-label={c} onclick={() => (myColor = c)} class="size-7 rounded-full ring-offset-2 transition dark:ring-offset-moss-950 {myColor === c ? 'ring-2 ring-stone-400' : ''}" style="background:{c}"></button>{/each}
			</div>
			<input type="hidden" name="color" value={myColor} />
			{#if data.user.email}
				<p class="text-xs text-stone-500">Kopplad till Google: {data.user.email}</p>
			{:else if data.google}
				<a href="/auth/google?link" data-sveltekit-reload class="btn-ghost justify-start border border-stone-200 dark:border-white/10">Koppla mitt Google-konto</a>
			{/if}
			{#if data.linkError}<p class="text-sm text-red-600">{data.linkError}</p>{/if}
			{#if form?.profileOk}<p class="text-sm text-moss-600">{form.profileOk}</p>{/if}
			{#if form?.profileError}<p class="text-sm text-red-600">{form.profileError}</p>{/if}
			<button class="btn self-end">Spara</button>
		</form>

		{#if data.user.role === 'admin' || data.user.role === 'boende'}
			<section class="card flex flex-col gap-3 p-5">
				<h2 class="text-lg font-semibold">Se sidan som andra ser den</h2>
				<p class="text-sm text-stone-500">Bara du ser skillnaden. Avsluta när du vill med knappen högst upp.</p>
				<div class="flex flex-wrap gap-2">
					<a href="/visa-som?roll=familj" data-sveltekit-reload class="btn-ghost border border-stone-200 dark:border-white/10">👀 Som Huset (barnen)</a>
					<a href="/visa-som?roll=nara" data-sveltekit-reload class="btn-ghost border border-stone-200 dark:border-white/10">👀 Som Nära</a>
					<a href="/visa-som?roll=gast" data-sveltekit-reload class="btn-ghost border border-stone-200 dark:border-white/10">👀 Som Vänner</a>
				</div>
			</section>
		{/if}

		{#if data.user.role === 'admin' || data.user.role === 'boende'}
			<section id="utseende" class="card flex flex-col gap-3 p-5">
				<h2 class="text-lg font-semibold">Utseende</h2>
				<p class="text-sm text-stone-500">Prova ett färgtema. Bara du ser det tills {data.user.isAdmin ? 'du väljer "Använd för alla"' : 'en admin väljer det för alla'}.</p>
				<div class="flex flex-col gap-2">
					{#each Object.entries(THEMES) as [k, t]}
						<a href="/tema?val={k}&till=/familj%23utseende" data-sveltekit-reload class="flex items-center gap-3 rounded-xl border px-3 py-2.5 {data.tema === k ? 'border-moss-600 bg-moss-50 dark:bg-moss-500/10' : 'border-stone-200 dark:border-white/10'}">
							<span class="flex shrink-0 overflow-hidden rounded-lg">{#each t.swatch as c}<span class="size-6" style="background:{c}"></span>{/each}</span>
							<span class="min-w-0 flex-1"><span class="block text-sm font-semibold">{t.name}{#if data.temaAlla === k} · <span class="font-normal text-stone-500">allas tema nu</span>{/if}</span><span class="block text-xs text-stone-500">{t.line}</span></span>
							{#if data.tema === k}<Check size={18} class="text-moss-600" />{/if}
						</a>
					{/each}
				</div>
				{#if data.user.isAdmin && data.tema !== data.temaAlla}
					<a href="/tema?val={data.tema}&alla=1&till=/familj%23utseende" data-sveltekit-reload class="btn self-start">Använd {THEMES[data.tema].name} för alla</a>
				{/if}
			</section>
		{/if}

		<NotifySettings prefs={data.prefs} />

		{#if data.mail}
			<section class="card flex flex-col gap-3 p-5">
				<h2 class="flex items-center gap-2 text-lg font-semibold"><Mail size={18} /> Mejlutskick</h2>
				{#if !data.mail.configured}
					<p class="text-sm text-stone-600 dark:text-stone-400">Inte inställt än. Fyll i <b>gmail_address</b> och <b>gmail_app_password</b> under appens Konfiguration i Home Assistant och starta om appen.</p>
				{:else}
					<p class="text-sm text-stone-600 dark:text-stone-400">Mejl skickas från {data.mail.from}, bara när någon kryssar i <b>Meddela alla</b> på ett inlägg.</p>
					<form method="POST" action="?/mailOthers" use:enhance={() => async ({ update }) => update({ reset: false })}>
						<label class="flex items-start gap-2 font-normal">
							<input type="checkbox" name="on" checked={data.mail.others} class="mt-1 size-4" onchange={(e) => { if (e.currentTarget.checked && !confirm(`Slå på mejl till alla ${data.mail.allCount} som har e-post, alltså även familj och vänner?`)) { e.currentTarget.checked = false; return; } e.currentTarget.form.requestSubmit(); }} />
							<span>Skicka till familj och vänner också<br /><span class="text-xs text-stone-500">{data.mail.others ? `På: går till ${data.mail.count} personer.` : `Av: bara ni som bor här får mejl (${data.mail.count} st).`}</span></span>
						</label>
					</form>
					<form method="POST" action="?/mailTest" use:enhance>
						<button class="btn-ghost justify-start border border-stone-200 dark:border-white/10"><Send size={15} /> Skicka testmejl till mig</button>
					</form>
					{#if form?.mailOk}<p class="text-sm text-moss-600">{form.mailOk}</p>{/if}
					{#if form?.mailError}<p class="text-sm text-red-600">{form.mailError}</p>{/if}
				{/if}
			</section>
		{/if}

		{#if data.user.role === 'admin' || data.user.role === 'boende'}
			<section id="kalender" class="card flex flex-col gap-3 p-5">
				<h2 class="text-lg font-semibold">Mina kalendrar</h2>
				<div class="rounded-xl border border-stone-200 p-3 dark:border-white/10">
					{#if !data.gcal}
						<div class="font-medium">Lägg till och ta bort händelser härifrån</div>
						<p class="mb-3 text-sm text-stone-500">Koppla din Google Kalender så kan du skapa och ta bort händelser direkt på sidan. Ändringarna syns i Google Kalender på en gång.</p>
						{#if data.google}
							<a href="/auth/google?kalender" data-sveltekit-reload class="btn"><CalendarPlus size={16} /> Koppla Google Kalender</a>
							<p class="mt-2 text-xs text-stone-400">Google kan varna för att appen inte är verifierad. Det är vår egen app: tryck <b>Avancerat</b> → <b>Gå till gundlamosse.se</b>.</p>
						{:else}
							<p class="text-sm text-stone-500">Öppna sidan via den publika adressen för att koppla.</p>
						{/if}
					{:else}
						<div class="flex items-center gap-2">
							<CalendarCheck size={18} class="text-moss-600" />
							<div class="min-w-0 flex-1 font-medium">Google Kalender kopplad <span class="text-sm font-normal text-stone-500">({data.gcal.email})</span></div>
							<form method="POST" action="?/gcalUnlink" use:enhance onsubmit={(e) => { if (!confirm('Koppla från Google Kalender? Inga händelser tas bort.')) e.preventDefault(); }}>
								<button class="btn-ghost text-sm">Koppla från</button>
							</form>
						</div>
						{#if data.gcal.error}<p class="mt-2 text-sm text-red-600">{data.gcal.error}</p>{/if}
						{#if data.gcal.options.length}
							<form method="POST" action="?/gcalChoose" use:enhance={() => async ({ update }) => update({ reset: false })} class="mt-3 flex flex-wrap items-center gap-2 text-sm">
								<label for="gcal-cal" class="text-stone-500">Nya händelser hamnar i</label>
								<select id="gcal-cal" name="calendar" class="min-w-0 flex-1" onchange={(e) => e.currentTarget.form.requestSubmit()}>
									{#if !data.gcal.calendarId}<option value="" selected disabled>Välj kalender…</option>{/if}
									{#each data.gcal.options as o}<option value={o.id} selected={o.id === data.gcal.calendarId}>{o.name}{o.primary ? ' (din huvudkalender)' : ''}</option>{/each}
								</select>
							</form>
							{#if !data.gcal.calendarId}<p class="mt-2 text-sm text-ember-700">Välj en kalender för att kunna lägga till händelser.</p>{/if}
							<p class="mt-2 text-xs text-stone-400">Den här kalendern läses direkt från Google, så ändringar syns på en gång. Kopior från jobbkalendern går inte att ta bort här.</p>
						{/if}
						{#if form?.gcalOk}<p class="mt-2 text-sm text-moss-600">{form.gcalOk}</p>{/if}
						{#if form?.gcalError}<p class="mt-2 text-sm text-red-600">{form.gcalError}</p>{/if}
					{/if}
				</div>
				{#if data.calendars.length}
					<ul class="divide-y divide-stone-100 dark:divide-white/5">
						{#each data.calendars as c (c.id)}
							<li class="flex items-center gap-3 py-2">
								<span class="h-3 w-3 shrink-0 rounded-full" style="background:{c.color}"></span>
								<div class="min-w-0 flex-1">
									<div class="font-medium">{c.name}</div>
									<div class="truncate text-xs text-stone-400">{c.url}</div>
								</div>
								<form method="POST" action="?/deleteCalendar" use:enhance>
									<input type="hidden" name="id" value={c.id} />
									<button class="btn-ghost p-2" aria-label="Ta bort {c.name}"><Trash2 size={16} /></button>
								</form>
							</li>
						{/each}
					</ul>
				{/if}
				<form method="POST" action="?/addCalendar" use:enhance={() => async ({ result, update }) => update({ reset: result.type === 'success' })} class="flex flex-col gap-3 rounded-xl bg-stone-50 p-3 dark:bg-white/5">
					<div class="flex gap-2">
						<input name="name" placeholder="Namn, t.ex. Jobb" maxlength="40" class="min-w-0 flex-1 text-sm" />
						<div class="flex items-center gap-1">
							{#each CAL_COLORS as col, i}
								<label class="cursor-pointer">
									<input type="radio" name="color" value={col} checked={i === data.calendars.length % CAL_COLORS.length} class="peer sr-only" />
									<span class="block h-6 w-6 rounded-full ring-offset-2 peer-checked:ring-2 peer-checked:ring-stone-400" style="background:{col}"></span>
								</label>
							{/each}
						</div>
					</div>
					<input name="url" required placeholder="Hemlig iCal-adress (…/basic.ics)" class="text-sm" />
					<p class="text-xs text-stone-500">Google Kalender på datorn → ⚙ Inställningar → välj kalendern → <b>Hemlig adress i iCal-format</b>. Outlook: Inställningar → Kalender → Delade kalendrar → Publicera → ICS-länk. Bara ni som bor här ser kalendrarna.</p>
					{#if form?.calOk}<p class="text-sm text-moss-600">{form.calOk}</p>{/if}
					{#if form?.calError}<p class="text-sm text-red-600">{form.calError}</p>{/if}
					<button class="btn self-end">Lägg till kalender</button>
				</form>
			</section>
		{/if}

		{#if data.user.isAdmin}
			<form method="POST" action="?/price" use:enhance={() => async ({ update }) => update({ reset: false })} class="card flex flex-col gap-3 p-5">
				<h2 class="text-lg font-semibold">Elpris</h2>
				<div class="grid grid-cols-2 gap-3">
					<label class="flex flex-col gap-1">Elområde
						<select name="area">{#each ['SE1', 'SE2', 'SE3', 'SE4'] as a}<option selected={data.priceArea === a}>{a}</option>{/each}</select>
					</label>
					<label class="flex flex-col gap-1">Avgifter öre/kWh
						<input name="extra" inputmode="decimal" value={data.priceExtra} />
					</label>
				</div>
				<p class="text-xs text-stone-500">Avgifter = elhandelspåslag + energiskatt + elnätets överföringsavgift, inkl. moms. 0 visar bara spotpris inkl. moms.</p>
				<button class="btn self-end">Spara</button>
			</form>
		{/if}

		<form method="POST" action="?/password" use:enhance class="card flex flex-col gap-3 p-5">
			<h2 class="text-lg font-semibold">{data.user.hasPassword ? 'Byt lösenord' : 'Lägg till lösenord'}</h2>
			<input type="text" name="username" value={data.user.username} autocomplete="username" class="hidden" />
			{#if data.user.hasPassword}<input name="current" type="password" placeholder="Nuvarande" autocomplete="current-password" required />{/if}
			<input name="next" type="password" placeholder="Nytt (minst 8 tecken)" autocomplete="new-password" minlength="8" required />
			{#if !data.user.hasPassword}<p class="text-xs text-stone-500">Valfritt. Användarnamn: <b>{data.user.username}</b></p>{/if}
			{#if form?.pwOk}<p class="text-sm text-moss-600">{form.pwOk}</p>{/if}
			{#if form?.pwError}<p class="text-sm text-red-600">{form.pwError}</p>{/if}
			<button class="btn self-end">Spara</button>
		</form>

		<form method="POST" action="/logout">
			<button class="btn-ghost w-full"><LogOut size={17} /> Logga ut</button>
		</form>
	</aside>
</div>
