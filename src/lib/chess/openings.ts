import { moveToLongAlgebraic } from '$lib/chess/algebraic';
import { PieceColor } from '$lib/chess/basic';
import { ChessBoard, chessMoveInfoEquals, type ChessMoveInfo } from '$lib/chess/engine';
import JOBAVA_LONDON_PGN from '$lib/chess/openings/jobava-london.pgn?raw';
import LONDON_SYSTEM_PGN from '$lib/chess/openings/london-system.pgn?raw';
import QUEENS_PAWN_PGN from '$lib/chess/openings/queens-pawn.pgn?raw';
import SCANDINAVIAN_PGN from '$lib/chess/openings/scandinavian.pgn?raw';
import { PGN, type PGNMoveNode } from '$lib/chess/pgn';

import { loadFen } from '$lib/chess/fen';

// PERF: This whole thing must be rebuilt.
//       We need the functionality to quickly check if certain move
//       is valid based on the opening.

export interface Opening {
	id: string;
	name: string;
	fen: string;
	color: PieceColor;
	rootNodes: PGNMoveNode[];
}

export function getOpenings(): Opening[] {
	const openings: Opening[] = [];

	addOpening(LONDON_SYSTEM_PGN);
	addOpening(JOBAVA_LONDON_PGN);
	addOpening(QUEENS_PAWN_PGN);
	addOpening(SCANDINAVIAN_PGN);

	function addOpening(pgnString: string): void {
		const [tree, pgnError] = PGN.parse(pgnString);
		if (pgnError) {
			throw new Error(`Failed to parse PGN: ${pgnError.type}`, {
				cause: pgnError,
			});
		}
		const playerColor = tree.tags['Color'] === 'White' ? PieceColor.WHITE : PieceColor.BLACK;
		const name = tree.tags['Name'] ?? 'Unknown';
		const opening: Opening = {
			id: openingIdFromName(name),
			name: name,
			color: playerColor,
			rootNodes: tree.roots,
			fen: tree.fen,
		};
		openings.push(opening);
	}
	return openings;
}

export function openingIdFromName(openingName: string): string {
	const id = openingName
		.replace(/[^A-Za-z ]/g, '')
		.toLowerCase()
		.replaceAll(' ', '_');
	return id;
}

export function matchOpeningNextNode(
	opening: Opening,
	node: PGNMoveNode | null,
	move: ChessMoveInfo
): Either<PGNMoveNode, string> {
	const nextNodes = node?.next ?? opening.rootNodes;
	if (!nextNodes.length) {
		return [, 'Opening line is finished, no next move available.'];
	}
	const matchedNode = nextNodes.find((n) => chessMoveInfoEquals(n.move, move));
	if (matchedNode) {
		return [matchedNode];
	}
	return [, formatOpeningMoveMismatchError(opening.name, move, nextNodes)];
}

function formatOpeningMoveMismatchError(
	openingName: string,
	actualMove: ChessMoveInfo,
	nextNodes: PGNMoveNode[]
): string {
	const expectedMoveHints = Array.from(
		new Set(
			nextNodes.map((node) => {
				const comment = node.moveComment?.trim();
				const algebraic = moveToLongAlgebraic(node.move);
				if (comment) return `${algebraic} (${comment})`;
				if (nextNodes.length > 1) return `${algebraic}`;
				return algebraic;
			})
		)
	);
	const expectedStr = expectedMoveHints.join(' or ');
	return `Move "${moveToLongAlgebraic(actualMove)}" does not match ${openingName}. Expected ${expectedStr}.`;
}

export function createBoardFromOpeningNode(
	opening: Opening,
	destNode: PGNMoveNode | null
): Either<ChessBoard, Error> {
	const board = new ChessBoard();
	const [, fenError] = loadFen(board, opening.fen);
	if (fenError) {
		return [, new Error(fenError.message)];
	}
	board.generateLegalMoves();
	if (!destNode) return [board];

	const nodeLine = collectPGNNodesLine(destNode);
	for (const node of nodeLine) {
		const move = board.makeMove(
			node.move.fromSquare,
			node.move.toSquare,
			node.move.promotion ?? undefined
		);
		if (!move) {
			return [, new Error(`Failed to make move: ${node.move.fromSquare} -> ${node.move.toSquare}`)];
		}
	}
	return [board];
}

function collectPGNNodesLine(destNode: PGNMoveNode): PGNMoveNode[] {
	const nodes: PGNMoveNode[] = [];
	let node: PGNMoveNode | null = destNode;
	while (node) {
		nodes.push(node);
		node = node.prev;
	}
	nodes.reverse(); // Reverse because we were pushing from last to the root.
	return nodes;
}
