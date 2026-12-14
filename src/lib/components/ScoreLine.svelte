<script lang="ts">
	import { PieceColor } from '$lib/chess/basic';
	import type { ChessBoard } from '$lib/chess/engine';
	import type { PieceId } from '$lib/chess/piece';
	import { cn } from '$lib/utils';
	import Piece from './Piece.svelte';

	interface Props {
		class?: string;
		color: PieceColor;
		board: ChessBoard;
	}

	let { class: className, color, board }: Props = $props();
	let capturedPieces = $derived(board.capturedPieces[color]);
	let enemyCapturedPieces = $derived(board.capturedPieces[PieceColor.opposite(color)]);
	let score = $derived(board.calculatePiecesScore(color));
	let scoreVisible = $derived(
		score != 0 || capturedPieces.length > 0 || enemyCapturedPieces.length > 0
	);
</script>

<div
	class={cn(
		'@container-size flex h-10 flex-row items-center bg-active px-1 transition-opacity',
		{ 'opacity-0': !scoreVisible },
		className
	)}
>
	<div
		class={cn('inline-flex shrink-0 items-center', {
			'bg-side-white font-bold text-side-black': color === PieceColor.WHITE,
			// NOTE: Use semibold for white because for some reason it looks bigger for black.
			'bg-side-black font-semibold text-side-white': color === PieceColor.BLACK,
		})}
	>
		<span
			class={cn(
				'inline-block h-[80cqh] w-auto min-w-[80cqh] content-center px-0.5 text-center leading-[80cqh]',
				Math.abs(score) <= 9 ? 'text-[50cqh]' : 'text-[40cqh]'
			)}
		>
			{#if score !== 0}
				{#if score > 0}+{/if}{score}
			{/if}
		</span>
	</div>

	{#if capturedPieces.length > 0}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users need to focus the scrollable capture list.) -->
		<div
			class="min-w-0 flex-1 scrollbar-thin self-stretch overflow-x-auto"
			role="region"
			aria-label={`Pieces captured by ${PieceColor.toString(color)}`}
			tabindex="0"
		>
			<div class="flex h-full w-max items-center">
				{#each capturedPieces as piece, pieceIndex}
					{@const prevPiece: PieceId | undefined = capturedPieces[pieceIndex - 1]}
					<Piece
						id={piece}
						class={cn('inline-flex h-4/5 shrink-0', {
							'-ml-4': piece === prevPiece,
							'-ml-2': pieceIndex > 0 && piece !== prevPiece,
						})}
					/>
				{/each}
			</div>
		</div>
	{/if}
</div>
