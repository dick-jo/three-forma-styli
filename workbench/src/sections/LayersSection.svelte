<script lang="ts">
	import type { WorkbenchData } from 'three-forma-styli';
	import { readToken } from '../lib/css';
	import Section from '../lib/Section.svelte';

	interface Props {
		layers: WorkbenchData['layers'];
		preview: HTMLElement | undefined;
		readStamp: number;
	}

	let { layers, preview, readStamp }: Props = $props();

	/** Highest first in the markup, so only their z-index can put them in order. */
	let cards = $derived.by(() => {
		void readStamp;
		return layers
			.map((token, index) => ({ token, index, value: readToken(preview, token) }))
			.reverse();
	});
</script>

<Section title="Layers">
	<div class="stack" style:--loc-count={layers.length}>
		{#each cards as { token, index, value } (token)}
			<div class="card" style:--loc-index={index} style:--loc-z="var(--{token})">
				{token} <b>{value}</b>
			</div>
		{/each}
		<div class="page">page <b>0</b></div>
	</div>
</Section>

<style>
	.stack {
		--loc-step: 1rem;
		--loc-height: 4rem;

		height: calc(var(--loc-step) * (var(--loc-count) - 1) + var(--loc-height));
		position: relative;
		font:
			0.6875rem ui-monospace,
			monospace;
		isolation: isolate;

		& > .card {
			width: calc(100% / var(--loc-count) + 2rem);
			height: var(--loc-height);
			padding: 0.5rem;
			position: absolute;
			top: calc(var(--loc-step) * var(--loc-index));
			left: calc((100% - 2rem) / var(--loc-count) * var(--loc-index));
			box-sizing: border-box;
			background-color: #fff;
			border: 1px solid #0003;
			border-radius: 0.5rem;
			z-index: var(--loc-z);
		}

		& > .page {
			padding: 0.5rem;
			position: absolute;
			inset: 2rem 0 0;
			display: flex;
			align-items: flex-end;
			gap: 0.5rem;
			background-color: #4f6bed22;
			border-radius: 0.5rem;
		}
	}
</style>
