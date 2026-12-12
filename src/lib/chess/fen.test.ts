import { describe, expect, it } from 'vitest';

import { ChessSquare, PieceColor } from '$lib/chess/basic';
import { CASTLING_RIGHTS } from '$lib/chess/engine';
import { boardToFen, isFenValid, parseFen, parseFenOrThrow } from '$lib/chess/fen';
import { PieceId } from '$lib/chess/piece';

describe('chess/FEN', () => {
	it('includes the invalid FEN and the parsing error when throwing', () => {
		const fen = '8/8/8/8/8/8/8/4K3 x - - 0 1';
		expect(() => parseFenOrThrow(fen)).toThrow(`Invalid FEN "${fen}": Invalid active color: "x"`);
	});

	it('validates piece placement structure', () => {
		expect(isFenValid('8/8/8/8/8/8/8/4K3 w - - 0 1')).toBe(true);
		expect(isFenValid('8/8/8/8/8/8/8/4X3 w - - 0 1')).toBe(false);
		expect(isFenValid('8/8/8/8/8/8/8/5K3 w - - 0 1')).toBe(false);
		expect(isFenValid('8/8/8/8/8/8/8/9 w - - 0 1')).toBe(false);
		expect(isFenValid('8/8/8/8/8/8/8 w - - 0 1')).toBe(false);
		expect(isFenValid('')).toBe(false);
	});

	it('parses board pieces and metadata', () => {
		const board = parseFenOrThrow('r3k3/8/8/8/3pP3/8/8/4K2R b Kq e3 0 22');

		expect(board.getPiece('e8')).toBe(PieceId.BLACK_KING);
		expect(board.getPiece('e4')).toBe(PieceId.WHITE_PAWN);
		expect(board.turnColor).toBe(PieceColor.BLACK);
		expect(board.castlingRights & CASTLING_RIGHTS.WHITE_KINGSIDE).toBeTruthy();
		expect(board.castlingRights & CASTLING_RIGHTS.WHITE_QUEENSIDE).toBeFalsy();
		expect(board.castlingRights & CASTLING_RIGHTS.BLACK_QUEENSIDE).toBeTruthy();
		expect(board.enPassantTarget).not.toBeNull();
		expect(ChessSquare.toString(board.enPassantTarget!)).toBe('e3');
		expect(board.halfMoveClock).toBe(0);
		expect(board.fullMoveNumber).toBe(22);
	});

	it('fills in default metadata when optional fields are omitted', () => {
		expect(isFenValid('8/8/8/8/8/8/8/4K3')).toBe(true);
		const board = parseFenOrThrow('8/8/8/8/8/8/8/4K3');

		expect(board.turnColor).toBe(PieceColor.WHITE);
		expect(board.castlingRights & CASTLING_RIGHTS.WHITE_KINGSIDE).toBeFalsy();
		expect(board.enPassantTarget).toBe(null);
		expect(board.halfMoveClock).toBe(0);
		expect(board.fullMoveNumber).toBe(1);
	});

	it.each([
		['b', 'b - - 0 1'],
		['b Kq', 'b Kq - 0 1'],
		['b Kq e3', 'b Kq e3 0 1'],
		['b Kq - 12', 'b Kq - 12 1'],
	])('accepts partial metadata: %s', (fields, expected) => {
		const placement = 'r3k3/8/8/8/4P3/8/8/4K2R';
		const fen = `${placement} ${fields}`;
		expect(isFenValid(fen)).toBe(true);
		const board = parseFenOrThrow(fen);
		expect(boardToFen(board)).toBe(`${placement} ${expected}`);
	});

	it('accepts mixed whitespace between fields in pasted FEN', () => {
		const board = parseFenOrThrow('  4k3/8/8/8/8/8/8/4K3\tb  -\r\n-\u00a012  34\n');
		expect(boardToFen(board)).toBe('4k3/8/8/8/8/8/8/4K3 b - - 12 34');
	});

	it('returns errors for invalid metadata values', () => {
		expect(parseFen('8/8/8/8/8/8/8/4K3 w - zz 0 1')[1]?.message).toContain('en passant target');
		expect(parseFen('8/8/8/8/8/8/8/4K3 w - - -1 1')[1]?.message).toContain('half move clock');
		expect(parseFen('8/8/8/8/8/8/8/4K3 w - - 0 0')[1]?.message).toContain('full move number');
	});

	it.each(['8/8/8/8/8/8/8 w - - 0 1', '8/8/8/8/8/8/8/8/8 w - - 0 1'])(
		'rejects piece placement without exactly eight ranks: %s',
		(fen) => {
			expect(isFenValid(fen)).toBe(false);

			expect(parseFen(fen)[1]?.message).toContain('Must contain exactly 8 rows');
		}
	);

	it.each(['8/8/8/8/8/8/8/7', '8/8/8/8/8/8/8/9', '8/8/8/8/8/8/8/6K', '8/8/8/8/8/8/8/8K'])(
		'returns an error for ranks shorter or longer than eight squares: %s',
		(piecePlacement) => {
			expect(isFenValid(piecePlacement)).toBe(false);
			expect(parseFen(piecePlacement)[1]?.message).toContain('Rank must contain exactly 8 squares');
		}
	);

	it('rejects zero digit in piece placement', () => {
		const fen = '8/8/8/8/8/8/8/0K7 w - - 0 1';

		expect(isFenValid(fen)).toBe(false);
		expect(parseFen(fen)[1]?.message).toContain('zero digit');
	});

	it('rejects consecutive digits in piece placement', () => {
		const fen = '8/8/8/8/8/8/8/44 w - - 0 1';

		expect(isFenValid(fen)).toBe(false);
		expect(parseFen(fen)[1]?.message).toContain('consecutive digits');
	});

	it.each([
		'x - - 0 1',
		'W - - 0 1',
		'w K- - 0 1',
		'w QK - 0 1',
		'w KQkk - 0 1',
		'w z - 0 1',
		'w - d4 0 1',
		'w - d9 0 1',
		'w - - -1 1',
		'w - - 2.5 1',
		'w - - 1x 1',
		'w - - 1e2 1',
		'w - - 0 +2',
		'w - - 0 0',
		'w - - 0 3.5',
		'w - - 0 12abc',
		'w - - 0 9007199254740993',
		'w - - 0 1 extra',
	])('rejects invalid metadata: %s', (fields) => {
		const fen = `4k3/8/8/8/8/8/8/4K3 ${fields}`;
		expect(isFenValid(fen)).toBe(false);
		expect(parseFen(fen)[1]?.type).toBe('invalidFEN');
	});

	it.each([
		'P3k3/8/8/8/8/8/8/4K3 w - - 0 1',
		'4k3/8/8/8/8/8/8/p3K3 b - - 0 1',
		'p3k3/8/8/8/8/8/8/4K3 w - - 0 1',
		'4k3/8/8/8/8/8/8/P3K3 w - - 0 1',
		'4k3/8/3n4/3pP3/8/8/8/4K3 w - d6 0 1',
		'4k3/8/8/4P3/8/8/8/4K3 w - d1 0 1',
		'4k3/8/8/4P3/8/8/8/4K3 w - d6 0 1',
		'4k3/8/8/3PP3/8/8/8/4K3 w - d6 0 1',
		'4k3/3n4/8/3pP3/8/8/8/4K3 w - d6 0 1',
		'4k3/8/8/3pP3/8/8/8/4K3 b - d6 0 1',
		'4k3/8/8/8/3Pp3/3N4/8/4K3 b - d3 0 1',
		'4k3/8/8/8/8/8/8/4K3 w - - 0 2x',
	])('rejects malformed FEN without returning a partial board: %s', (fen) => {
		const [board, error] = parseFen(fen);
		expect(isFenValid(fen)).toBe(false);
		expect(board).toBeUndefined();
		expect(error?.type).toBe('invalidFEN');
	});

	it.each([
		'r3k2r/8/8/3pP3/8/8/8/R3K2R w KQkq d6 0 22',
		'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
		'4k3/8/8/7p/8/8/8/4K3 w - h6 0 22',
		'4k3/P7/8/8/8/8/p7/4K3 b - - 7 22',
	])('preserves valid positions through move generation: %s', (fen) => {
		expect(isFenValid(fen)).toBe(true);
		const board = parseFenOrThrow(fen);
		board.generateLegalMoves();
		expect(boardToFen(board)).toBe(fen);
	});

	it('serializes placement and metadata fields', () => {
		const board = parseFenOrThrow('r3k3/8/8/3pP3/8/8/8/4K2R w Kq d6 0 22');
		const [placement, turn, castling, enPassant, halfMove, fullMove] = boardToFen(board).split(' ');

		expect(placement).toBe('r3k3/8/8/3pP3/8/8/8/4K2R');
		expect(turn).toBe(board.turnColor === PieceColor.WHITE ? 'w' : 'b');
		expect(castling).toBe('Kq');
		expect(enPassant).toBe('d6');
		expect(halfMove).toBe('0');
		expect(fullMove).toBe('22');
	});
});
