<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { PieceColor } from '$lib/chess/basic';
	import { ChessMove } from '$lib/chess/engine';
	import { INITIAL_FEN } from '$lib/chess/fen';
	import { ChessGame } from '$lib/chess/game';
	import { matchOpeningNextNode, getOpenings, type Opening } from '$lib/chess/openings';
	import {
		countPGNNextMoveVariations,
		getPGNNextMoveVariations,
		type PGNMoveNode,
	} from '$lib/chess/pgn';
	import { PieceId } from '$lib/chess/piece';
	import { errorAlert } from '$lib/components/Alert';
	import Alert, { type AlertInfo } from '$lib/components/Alert.svelte';
	import Board, { type AutoMove } from '$lib/components/Board.svelte';
	import Button from '$lib/components/Button.svelte';
	import Editor from '$lib/components/Editor.svelte';
	import MoveHistory from '$lib/components/MoveHistory.svelte';
	import OpeningSelector from '$lib/components/OpeningSelector.svelte';
	import { cn, sleep } from '$lib/utils';
	import { onMount } from 'svelte';

	const AUTO_MOVE_DURATION_MS = 160;
	const VIEW_URL_KEY = 'view';
	const OPENING_URL_KEY = 'opening';

	type View = 'board' | 'editor';
	const DEFAULT_VIEW: View = 'board';

	let boardRotation = $state<'white' | 'black'>('white');
	let game = getInitialGame(INITIAL_FEN);
	let gameView = $state.raw(getGameView());
	let board = $derived(gameView.board);
	let openings = $state.raw(getOpenings());
	let currentOpening: Opening | null = $state.raw(null);
	let alert: AlertInfo | null = $state(null);
	let autoMove: AutoMove | null = $state(null);
	let isAutoPlayingMove = $state(false);
	let canUndo = $derived(gameView.canUndo && !isAutoPlayingMove);
	let canRedo = $derived(gameView.canRedo && !isAutoPlayingMove);
	let canRestart = $derived(
		currentOpening !== null &&
			!isAutoPlayingMove &&
			gameView.moves.some((move) => move.color === currentOpening?.color)
	);
	let openingGameFinished = $derived(
		gameView.currentOpeningNode !== null &&
			countPGNNextMoveVariations(gameView.currentOpeningNode) === 0
	);
	const title = page.url.href.includes('localhost') ? 'Opess (dev)' : 'Opess';
	const view = $derived(
		browser ? parseView(page.url.searchParams.get(VIEW_URL_KEY)) : DEFAULT_VIEW
	);
	let isCoordsInside = $state(true);

	onMount(() => {
		const openingId = page.url.searchParams.get(OPENING_URL_KEY);
		const opening = openings.find((o) => o.id === openingId) ?? null;
		if (opening) {
			selectOpening(opening);
		} else if (openingId) {
			console.error('Uknown opening id: ' + openingId);
		}
	});

	function getInitialGame(fenStr: string): ChessGame {
		const [game, initialFenError] = ChessGame.fromFen(fenStr);
		if (!game) {
			throw new Error('Failed to load the initial position', { cause: initialFenError });
		}
		return game;
	}

	// Domain classes are mutable. Publish fresh references at the Svelte rendering boundary.
	function getGameView() {
		return {
			board: game.board.clone(),
			moves: game.getMoveHistory(),
			appliedMoveCount: game.board.appliedMoveCount,
			canUndo: game.canUndo,
			canRedo: game.canRedo,
			currentOpeningNode: game.currentOpeningNode,
		};
	}

	function refreshGameView(): void {
		gameView = getGameView();
	}

	function parseView(value: string | null): View {
		return value === 'editor' ? 'editor' : DEFAULT_VIEW;
	}

	async function setView(nextView: View): Promise<void> {
		alert = null;
		await saveUrlParam(VIEW_URL_KEY, nextView);
	}

	function flipBoardRotation() {
		boardRotation = boardRotation === 'white' ? 'black' : 'white';
	}

	async function movePiece(movePacked: ChessMove) {
		if (isAutoPlayingMove) return;
		const move = ChessMove.unpack(movePacked);
		alert = null;

		if (currentOpening) {
			if (PieceId.colorOf(move.movedPiece) !== currentOpening.color) {
				alert = errorAlert(
					`You are playing ${PieceColor.toString(currentOpening.color)} in ${currentOpening.name}.`
				);
				return;
			}
			const [nextNode, errorMessage] = matchOpeningNextNode(
				currentOpening,
				game.currentOpeningNode,
				move
			);
			if (!nextNode) {
				alert = errorAlert(errorMessage ?? 'Move does not match the selected opening.');
				return;
			}
			if (!game.playMove(movePacked)) {
				alert = errorAlert('Failed to apply the move.');
				return;
			}
			refreshGameView();
			await autoPlayOpeningOpponentMove(currentOpening, nextNode);
			game.completeTurn();
			refreshGameView();
			return;
		}

		if (!game.playMove(movePacked)) {
			alert = errorAlert('Failed to apply the move.');
			return;
		}
		game.completeTurn();
		refreshGameView();
	}

	async function selectOpening(opening: Opening) {
		if (isAutoPlayingMove) return;
		const [nextGame, fenError] = ChessGame.fromFen(opening.fen, opening);
		if (fenError) {
			alert = errorAlert(`Failed to load opening: ${fenError.message}`);
			return;
		}
		currentOpening = opening;
		game = nextGame;
		refreshGameView();
		boardRotation = PieceColor.toString(opening.color);
		autoMove = null;
		alert = null;
		await saveUrlParam(OPENING_URL_KEY, opening.id);
		await autoPlayOpeningOpponentMove(opening, null);
		game.finishSetup();
		refreshGameView();
	}

	async function restartOpening(): Promise<void> {
		if (!currentOpening) {
			console.error('Cannot restart: no opening is selected.');
			return;
		}
		if (!canRestart) {
			// TODO: We should be able to restart while opening is moving...
			console.error(
				isAutoPlayingMove
					? 'Cannot restart while the opponent is moving.'
					: 'Cannot restart before you have made a move in this opening.'
			);
			return;
		}
		await selectOpening(currentOpening);
	}

	async function autoPlayOpeningOpponentMove(
		opening: Opening,
		node: PGNMoveNode | null
	): Promise<void> {
		isAutoPlayingMove = true;
		try {
			while (game.board.turnColor !== opening.color) {
				const opponentMoves = node
					? getPGNNextMoveVariations(node)
					: opening.rootNodes.map((v) => v.move);
				if (opponentMoves.length === 0) break;

				const nextMove = opponentMoves[Math.floor(Math.random() * opponentMoves.length)];
				const [nextNode, errorMessage] = matchOpeningNextNode(opening, node, nextMove);
				if (!nextNode) {
					console.error('Failed to find next opening node:', errorMessage);
					break;
				}
				autoMove = {
					from: nextMove.fromSquare,
					to: nextMove.toSquare,
					piece: nextMove.movedPiece,
				};
				// TODO: This is not optimal, we shouldn't delay board update simply to animate the move.
				//       Ideally, we would update the board immediately and ask to animate the latest move.
				//       Or even simpler - pass in a piece color to animate moves for.
				await sleep(AUTO_MOVE_DURATION_MS);
				if (!game.playMove(ChessMove.pack(nextMove))) {
					alert = errorAlert('Failed to apply an opening move.');
					break;
				}
				autoMove = null;
				refreshGameView();
				node = nextNode;
			}
		} finally {
			autoMove = null;
			isAutoPlayingMove = false;
		}
	}

	function undoGameMove(): void {
		if (!canUndo) return;

		const didUndo = game.undo();
		refreshGameView();
		autoMove = null;
		if (!didUndo) {
			alert = errorAlert('Failed to undo the recorded moves.');
			return;
		}
		alert = null;
	}

	function redoGameMove(): void {
		if (!canRedo) return;
		if (!game.redo()) {
			alert = errorAlert('Failed to redo the recorded moves.');
			return;
		}
		refreshGameView();
		autoMove = null;
		alert = null;
	}

	async function saveUrlParam(key: string, value: string): Promise<void> {
		const url = new URL(page.url);
		url.searchParams.set(key, value);
		await goto(url, {
			replaceState: true,
			noScroll: true,
			keepFocus: true,
		});
	}
</script>

<svelte:head>
	<title>{title}</title>
</svelte:head>

<main class="board-layout h-dvh">
	{#if view === 'board'}
		<Board
			{board}
			rotation={boardRotation}
			onMove={movePiece}
			{autoMove}
			class="board-section min-w-0 [grid-area:board] portrait:max-md:-mx-(--layout-padding)"
			coordinates={isCoordsInside ? 'inside' : 'outside'}
		/>

		<Button
			class="[grid-area:switch] portrait:hidden"
			icon="edit"
			onClick={() => setView('editor')}
		>
			<span class="[@media(height<28rem)]:sr-only">Editor</span>
		</Button>

		<OpeningSelector
			class="min-w-0 [grid-area:opening]"
			{openings}
			selectedId={currentOpening?.id ?? null}
			disabled={isAutoPlayingMove}
			onSelected={selectOpening}
		/>

		<div class="turn-container grid grid-cols-2 gap-2 [grid-area:turn]">
			<div
				class={cn(
					'turn-section min-h-10 content-center rounded text-center text-base font-medium',
					{
						'bg-side-white text-side-black': board.turnColor === PieceColor.WHITE,
						'bg-side-black text-side-white': board.turnColor === PieceColor.BLACK,
					}
				)}
			>
				{board.turnColor === PieceColor.WHITE ? 'White' : 'Black'}'s turn
			</div>
			<div class="tools-section grid grid-cols-2 gap-2">
				<Button
					variant="outlined"
					icon="coordinates"
					onClick={() => (isCoordsInside = !isCoordsInside)}
					><span class="sr-only">Toggle Coordinates</span></Button
				>
				<Button variant="outlined" icon="rotate" onClick={() => flipBoardRotation()}>
					<span class="sr-only">Rotate board</span>
				</Button>
			</div>
		</div>

		<div class="flex min-h-0 flex-col [grid-area:history] portrait:contents">
			<MoveHistory
				class="flex-1 [grid-area:history]"
				moves={gameView.moves}
				appliedMoveCount={gameView.appliedMoveCount}
			/>

			<div
				class="max-h-15 min-w-0 shrink-0 overflow-y-auto [grid-area:alert] portrait:h-15 landscape:not-empty:mt-2"
				role="status"
			>
				{#if currentOpening != null && openingGameFinished}
					<Alert variant="success">Opening complete: {currentOpening.name}.</Alert>
				{:else if alert}
					<Alert variant={alert.type}>{alert.text}</Alert>
				{/if}
			</div>
		</div>

		<Button
			class="[grid-area:restart]"
			variant="danger"
			icon="restart"
			onClick={restartOpening}
			disabled={!canRestart}
		>
			Restart
		</Button>

		<div class="grid grid-cols-2 gap-2 [grid-area:undo]">
			<Button onClick={undoGameMove} icon="undo" disabled={!canUndo}>Undo</Button>
			<Button class="flex-row-reverse" icon="redo" onClick={redoGameMove} disabled={!canRedo}>
				Redo
			</Button>
		</div>
	{:else if view === 'editor'}
		<Editor
			opening={currentOpening ?? openings[0]}
			onError={(error) => (alert = errorAlert(error))}
		>
			{#snippet controls()}
				<Button icon="arrow-left" onClick={() => setView('board')}>Board</Button>
			{/snippet}
			{#if alert}
				<Alert variant={alert.type}>{alert.text}</Alert>
			{/if}
		</Editor>
	{/if}
</main>

<style lang="postcss">
	.board-layout {
		--layout-padding: 1rem;
		padding: var(--layout-padding);
		display: grid;
		grid-template-areas:
			'board switch'
			'board opening'
			'board turn'
			'board history'
			'board restart'
			'board undo';
		grid-template-columns: minmax(0, 1fr) 15rem;
		grid-template-rows: auto auto auto minmax(0, 1fr) auto auto;
		gap: 0.5rem 1rem;
	}

	/* Share the first row on short landscape screens to keep history accessible. */
	@media (orientation: landscape) and (height < 28rem) {
		.board-layout {
			grid-template-areas:
				'board opening switch'
				'board turn    turn'
				'board history history'
				'board restart restart'
				'board undo    undo';
			grid-template-columns: minmax(0, 1fr) 11.75rem 3rem;
			grid-template-rows: auto auto minmax(3rem, 1fr) auto auto;
			gap: 0.25rem;
			--layout-padding: 0.5rem;
		}
	}

	@media (orientation: portrait) {
		.board-layout {
			grid-template-areas:
				'opening    opening'
				'turn       tools'
				'history    history'
				'alert      alert'
				'board      board'
				'restart    restart'
				'undo       undo';

			grid-template-columns: repeat(2, minmax(0, 1fr));
			grid-template-rows: auto auto 5rem auto minmax(0, 1fr) auto auto;
			gap: 0.5rem;
		}
		.turn-container {
			display: contents;
			grid-area: unset;
		}
		.turn-section {
			grid-area: turn;
		}
		.tools-section {
			grid-area: tools;
		}
	}
	@media (orientation: portrait) and (height < 44rem) {
		.board-layout {
			grid-template-rows: auto auto 3rem auto minmax(0, 1fr) auto auto;
			gap: 0.25rem;
			--layout-padding: 0.5rem;
		}
	}

	@media (orientation: portrait) and (width >= 48rem) {
		.board-layout {
			grid-template-areas:
				'opening opening opening turn    turn    tools'
				'history history history history history history'
				'alert   alert   alert   alert   alert   alert'
				'board   board   board   board   board   board'
				'.       restart restart undo    undo    .';

			grid-template-columns: repeat(6, minmax(0, 1fr));
			grid-template-rows: auto 5rem auto minmax(0, 1fr) auto;
		}
	}
</style>
