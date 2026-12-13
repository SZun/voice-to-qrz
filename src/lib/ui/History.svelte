<script lang="ts">
	import type { Entry } from '../lookup/history';
	let { entries, open }: { entries: Entry[]; open: (call: string) => void } = $props();
	let expanded = $state(true);
</script>

<details bind:open={expanded} class="border-t border-neutral-300 dark:border-neutral-700">
	<summary class="flex min-h-16 cursor-pointer items-center justify-between text-lg font-semibold">
		Recent lookups<span aria-hidden="true">{expanded ? '−' : '+'}</span>
	</summary>
	{#each entries as entry (entry.call)}
		<button
			class="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 border-t border-neutral-200 hover:underline dark:border-neutral-800"
			onclick={() => open(entry.call)}
		>
			<b class="font-mono text-lg">{entry.call}</b><time
				class="text-sm text-neutral-600 dark:text-neutral-400"
				datetime={new Date(entry.at).toISOString()}
			>
				{new Date(entry.at).toLocaleString(undefined, {
					month: 'short',
					day: 'numeric',
					hour: 'numeric',
					minute: '2-digit'
				})}
			</time>
		</button>
	{:else}<p class="text-neutral-600 dark:text-neutral-400">
			Your lookups will appear here for 90 days.
		</p>{/each}
</details>
