<script>
	import { CloudUpload, Loader2, WifiOff } from '@lucide/svelte';
	import { outbox, processOutbox } from '$lib/outbox.svelte.js';
</script>

{#if outbox.pending}
	<div class="mb-5 flex items-center gap-3 rounded-2xl border border-ember-200 bg-ember-50 px-4 py-3 text-sm dark:border-ember-500/20 dark:bg-ember-500/10">
		{#if outbox.busy}<Loader2 size={18} class="shrink-0 animate-spin text-ember-600" />{:else}<WifiOff size={18} class="shrink-0 text-ember-600" />{/if}
		<div class="flex-1">
			<div class="font-semibold">
				{outbox.pending} {outbox.pending === 1 ? 'inlägg väntar' : 'inlägg väntar'} på att skickas{#if outbox.files} · {outbox.files} {outbox.files === 1 ? 'fil' : 'filer'} kvar{/if}
			</div>
			<div class="text-stone-600 dark:text-stone-400">{outbox.busy ? 'Skickar nu…' : 'Det skickas av sig självt när nätet är bättre. Öppna appen ibland så går det fortare.'}</div>
		</div>
		{#if !outbox.busy}<button class="btn-ghost shrink-0 px-3 py-1.5" onclick={() => processOutbox()}><CloudUpload size={16} /> Försök nu</button>{/if}
	</div>
{/if}
{#if outbox.error}<p class="mb-5 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{outbox.error}</p>{/if}
