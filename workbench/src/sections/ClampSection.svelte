<script lang="ts">
	import type { WorkbenchData } from 'three-forma-styli';
	import { parseLength, readToken } from '../lib/css';
	import Section from '../lib/Section.svelte';

	interface Props {
		clamp: WorkbenchData['clamp'];
		preview: HTMLElement | undefined;
		readStamp: number;
	}

	let { clamp, preview, readStamp }: Props = $props();

	/** Drawn as shares of the widest, since the real widths rarely fit this page. */
	let widths = $derived.by(() => {
		void readStamp;
		const all = clamp.map((token) => ({ token, value: readToken(preview, token) }));
		const widest = parseLength(all.at(-1)?.value ?? '').number || 1;
		return all.map((width) => ({
			...width,
			share: (parseLength(width.value).number / widest) * 100,
		}));
	});
</script>

<Section title="Clamp">
	<div class="widths">
		{#each widths as { token, value, share } (token)}
			<div class="width" style:width="{share}%">{token} <b>{value}</b></div>
		{/each}
	</div>
</Section>

<style>
	.widths {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
		font:
			0.75rem ui-monospace,
			monospace;

		& > .width {
			padding: 0.5rem;
			box-sizing: border-box;
			background-color: #4f6bed22;
			border-inline: 2px solid #4f6bed;
		}
	}
</style>
