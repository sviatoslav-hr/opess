<script lang="ts">
	import { PieceColor } from '$lib/chess/basic';
	import type { ChessMoveDisplay } from '$lib/chess/game';
	import { cn } from '$lib/utils';

	interface Props {
		moves: readonly ChessMoveDisplay[];
		appliedMoveCount: number;
		class?: string;
	}

	const { moves, appliedMoveCount, class: classInput }: Props = $props();
	let list: HTMLDivElement | undefined = $state();

	$effect(() => {
		if (!list) return;
		const index = Math.max(0, appliedMoveCount - 1);
		list.querySelector(`[data-move="${index}"]`)?.scrollIntoView({
			block: 'nearest',
			inline: 'nearest',
		});
	});

	interface HistoryMove {
		algebraic: string;
		index: number;
	}
	interface HistoryRecord {
		moveNumber: number;
		whiteMove: HistoryMove | null;
		blackMove: HistoryMove | null;
	}

	let rows = $derived.by(() => {
		const historyRows: HistoryRecord[] = [];
		for (const [index, move] of moves.entries()) {
			let row = historyRows.at(-1);
			if (!row || row.moveNumber !== move.moveNumber) {
				row = { moveNumber: move.moveNumber, whiteMove: null, blackMove: null };
				historyRows.push(row);
			}
			const historyMove = { algebraic: move.algebraic, index };
			if (move.color === PieceColor.WHITE) row.whiteMove = historyMove;
			else row.blackMove = historyMove;
		}
		return historyRows;
	});
</script>

<div
	class={cn(
		'@container-size flex min-h-0 min-w-0 flex-col rounded border-(length:--spacing-border) border-teal-700 px-3 py-1',
		classInput
	)}
>
	<div class="history-title my-1 text-sm font-semibold">Move History</div>
	{#if rows.length === 0}
		<div class="content-center text-sm opacity-50">No moves yet.</div>
	{:else}
		<div
			bind:this={list}
			class="flex min-h-0 flex-col gap-1 overflow-auto portrait:flex-row portrait:gap-4"
			role="region"
			aria-label="Move history"
		>
			{#each rows as row}
				<div class="grid shrink-0 grid-cols-[1.5rem_1fr_1fr] gap-2 text-sm portrait:flex">
					<div class="content-center opacity-50">{row.moveNumber}.</div>
					<div
						data-move={row.whiteMove?.index}
						class={cn('content-center px-2 py-1 font-mono', {
							'opacity-40': row.whiteMove && row.whiteMove.index >= appliedMoveCount,
							'rounded bg-teal-800': row.whiteMove && row.whiteMove.index === appliedMoveCount - 1,
						})}
						title={row.whiteMove && row.whiteMove.index >= appliedMoveCount
							? 'Undone move'
							: undefined}
					>
						{row.whiteMove?.algebraic ?? ''}
					</div>
					<div
						data-move={row.blackMove?.index}
						class={cn('content-center px-2 py-1 font-mono', {
							'opacity-40': row.blackMove && row.blackMove.index >= appliedMoveCount,
							'rounded bg-teal-800': row.blackMove && row.blackMove.index === appliedMoveCount - 1,
						})}
						title={row.blackMove && row.blackMove.index >= appliedMoveCount
							? 'Undone move'
							: undefined}
					>
						{row.blackMove?.algebraic ?? ''}
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
	@container (height < 4rem) {
		.history-title {
			display: none;
		}
	}
</style>
