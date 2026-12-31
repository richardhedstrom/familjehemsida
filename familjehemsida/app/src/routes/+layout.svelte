<script>
	import '../app.css';
	import { page } from '$app/state';
	import Avatar from '$lib/components/Avatar.svelte';
	import { House, ListChecks, Images, Lightbulb, Users, CalendarDays, Gauge, Plane, Menu, X } from '@lucide/svelte';
	import { isResident, isHouse } from '$lib/roles.js';
	import { onMount } from 'svelte';
	import { setupAutoRefresh } from '$lib/autorefresh.js';
	import { startOutbox } from '$lib/outbox.svelte.js';
	import OutboxBar from '$lib/components/OutboxBar.svelte';

	onMount(() => setupAutoRefresh(() => page.url.pathname));
	onMount(() => startOutbox());

	let { data, children } = $props();

	// Mobil: de fyra viktigaste + Mer (med en förklaring per rad). Dator: allt i sidomenyn.
	const nav = $derived(
		isResident(data.user)
			? [
					{ href: '/', label: 'Hem', icon: House, hint: 'Överblick över allt' },
					{ href: '/resor', label: 'Resor', icon: Plane, hint: 'Reseberättelser, planer och packlistor' },
					{ href: '/berattelser', label: 'Bilder', icon: Images, hint: 'Bilder från vardagen' },
					{ href: '/listor', label: 'Listor', icon: ListChecks, hint: 'Att göra och inköp' },
					{ href: '/kalender', label: 'Kalender', icon: CalendarDays, hint: 'Era kalendrar på ett ställe', more: true },
					{ href: '/hemma', label: 'Hemma', icon: Gauge, hint: 'Huset just nu: värme, el, kamera, nätverk', more: true },
					{ href: '/praktiskt', label: 'Praktiskt', icon: Lightbulb, hint: 'Anteckningar och bra länkar', more: true },
					{ href: '/familj', label: 'Familjen', icon: Users, hint: 'Vilka som är med, inbjudningar och ditt konto', more: true, mobileOnly: true }
				]
			: [
					{ href: '/', label: 'Hem', icon: House },
					{ href: '/resor', label: 'Resor', icon: Plane },
					{ href: '/berattelser', label: 'Bilder', icon: Images },
					...(isHouse(data.user) ? [{ href: '/listor', label: 'Listor', icon: ListChecks }] : []),
					{ href: '/familj', label: 'Familjen', icon: Users, mobileOnly: true }
				]
	);
	const sideNav = $derived(nav.filter((n) => !n.mobileOnly));
	const mobileNav = $derived(nav.filter((n) => !n.more));
	const moreNav = $derived(nav.filter((n) => n.more));
	let more = $state(false);
	const moreActive = $derived(moreNav.some((n) => active(n.href)));
	const active = (href) => (href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href));
</script>

<svelte:head><title>Gundla mosse</title></svelte:head>

{#if data.user?.status === 'active'}
	<div class="min-h-dvh lg:pl-64">
		<!-- Sidomeny (desktop) -->
		<aside class="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-stone-200/70 bg-white/60 px-4 py-6 backdrop-blur lg:flex dark:border-white/5 dark:bg-black/20">
			<a href="/" class="mb-8 flex items-center gap-3 px-2">
				<img src="/ikon-hus.svg" alt="" class="size-10" />
				<div>
					<div class="font-display text-lg leading-tight font-semibold text-moss-900 dark:text-moss-100">Gundla mosse</div>
					<div class="text-xs text-stone-500">Familjens sida</div>
				</div>
			</a>
			<nav class="flex flex-col gap-1">
				{#each sideNav as item}
					<a
						href={item.href}
						class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition {active(item.href)
							? 'bg-moss-700 text-white shadow-sm dark:bg-moss-600'
							: 'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-white/5'}"
					>
						<item.icon size={19} strokeWidth={2} />
						{item.label}
					</a>
				{/each}
			</nav>
			<div class="mt-auto">
				<a href="/familj" class="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-stone-100 dark:hover:bg-white/5 {active('/familj') ? 'bg-stone-100 dark:bg-white/5' : ''}">
					<Avatar user={data.user} size={34} />
					<div class="min-w-0 flex-1">
						<div class="truncate text-sm font-semibold">{data.user.name}</div>
						<div class="text-xs text-stone-500">{data.pending ? `${data.pending} väntar på godkännande` : 'Familj & konto'}</div>
					</div>
					<Users size={16} class="text-stone-400" />
				</a>
			</div>
		</aside>

		<!-- Topprad (mobil) -->
		<header class="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200/60 bg-sand-50/85 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-lg lg:hidden dark:border-white/5 dark:bg-moss-950/85">
			<a href="/" class="flex h-14 items-center gap-2.5">
				<img src="/ikon-hus.svg" alt="" class="size-8" />
				<span class="font-display text-lg font-semibold text-moss-900 dark:text-moss-100">Gundla mosse</span>
			</a>
			<a href="/familj" aria-label="Familj och konto" class="relative"><Avatar user={data.user} size={34} />{#if data.pending}<span class="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-ember-500 ring-2 ring-white"></span>{/if}</a>
		</header>

		{#if data.user.previewing}
			<div class="sticky top-0 z-40 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-ember-500 px-4 py-2 text-sm font-medium text-white shadow">
				<span>👀 Du ser sidan som {data.user.previewing === 'gast' ? 'Vänner' : data.user.previewing === 'nara' ? 'Nära' : 'barnen (Huset)'} ser den</span>
				{#each [['familj', 'Huset'], ['nara', 'Nära'], ['gast', 'Vänner']].filter(([r]) => r !== data.user.previewing) as [r, l]}<a href="/visa-som?roll={r}&till={encodeURIComponent(page.url.pathname)}" data-sveltekit-reload class="underline">Som {l}</a>{/each}
				<a href="/visa-som?roll=av&till={encodeURIComponent(page.url.pathname)}" data-sveltekit-reload class="rounded-full bg-white px-3 py-0.5 text-ember-600">Avsluta</a>
			</div>
		{/if}
		<main class="mx-auto max-w-5xl px-4 pt-6 pb-32 sm:px-6 lg:px-10 lg:pt-10 lg:pb-16">
			<OutboxBar />
			{@render children()}
		</main>

		<!-- Bottenmeny (mobil) -->
		<nav class="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200/70 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden dark:border-white/5 dark:bg-moss-950/90">
			{#if more}
				<div class="border-b border-stone-200/70 px-4 py-3 dark:border-white/5">
					<div class="mx-auto flex max-w-md flex-col gap-1">
						{#each moreNav as item}
							<a href={item.href} onclick={() => (more = false)} class="flex items-center gap-3 rounded-xl px-3 py-2.5 {active(item.href) ? 'bg-moss-100 text-moss-800 dark:bg-moss-800/60 dark:text-moss-200' : 'text-stone-700 dark:text-stone-200'}"><item.icon size={20} class="shrink-0" /><span class="flex flex-col"><span class="text-[15px] font-medium">{item.label}</span><span class="text-xs text-stone-500">{item.hint}</span></span></a>
						{/each}
					</div>
				</div>
			{/if}
			<div class="mx-auto grid max-w-md" style="grid-template-columns:repeat({mobileNav.length + (moreNav.length ? 1 : 0)},minmax(0,1fr))">
				{#each mobileNav as item}
					<a href={item.href} class="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition {active(item.href) ? 'text-moss-700 dark:text-moss-300' : 'text-stone-500'}">
						<span class="rounded-full px-3.5 py-1 transition {active(item.href) ? 'bg-moss-100 dark:bg-moss-800/60' : ''}">
							<item.icon size={21} strokeWidth={active(item.href) ? 2.3 : 1.9} />
						</span>
						{item.label}
					</a>
				{/each}
				{#if moreNav.length}
					<button onclick={() => (more = !more)} class="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition {more || moreActive ? 'text-moss-700 dark:text-moss-300' : 'text-stone-500'}">
						<span class="rounded-full px-3.5 py-1 transition {more || moreActive ? 'bg-moss-100 dark:bg-moss-800/60' : ''}">
							{#if more}<X size={21} />{:else}<Menu size={21} />{/if}
						</span>
						Mer
					</button>
				{/if}
			</div>
		</nav>
	</div>
{:else}
	{@render children()}
{/if}
