import { describe, it } from 'vitest';

import { moveToAlgebraic } from '$lib/chess/algebraic';
import { type ChessBoard, ChessMove } from '$lib/chess/engine';
import { parseFenOrThrow } from '$lib/chess/fen';
import { getOpenings } from '$lib/chess/openings';
import type { PGNMoveNode } from '$lib/chess/pgn';

describe('opening tree replay', () => {
	it('formats and applies every move on every branch', () => {
		for (const opening of getOpenings()) {
			const board = parseFenOrThrow(opening.fen);
			board.generateLegalMoves();

			for (const firstNode of opening.rootNodes) {
				replayNode(firstNode, board, opening.name, []);
			}
		}
	});
});

function replayNode(
	node: PGNMoveNode,
	positionBeforeMove: ChessBoard,
	openingName: string,
	line: string[]
): void {
	const board = positionBeforeMove.clone();
	let algebraic: string;
	try {
		algebraic = moveToAlgebraic(board, node.move);
	} catch (error) {
		throw new Error(`${openingName}: ${line.join(' ')} at ${node.fullMoveNumber}`, {
			cause: error,
		});
	}
	if (!board.applyMove(ChessMove.pack(node.move))) {
		throw new Error(`${openingName}: failed to apply ${algebraic} after ${line.join(' ')}`);
	}
	board.generateLegalMoves();

	for (const nextNode of node.next) {
		replayNode(nextNode, board, openingName, [...line, algebraic]);
	}
}
