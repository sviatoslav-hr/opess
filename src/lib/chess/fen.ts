import { FILE_CHARS, PieceColor, RANK_CHARS } from '$lib/chess/basic';
import { CASTLING_RIGHTS, ChessSquare, EnPassant, ChessBoard } from '$lib/chess/engine';
import { PieceId } from '$lib/chess/piece';
import { isNumberChar } from '$lib/number';

export const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const FEN_CASTLING = [
	['K', CASTLING_RIGHTS.WHITE_KINGSIDE],
	['Q', CASTLING_RIGHTS.WHITE_QUEENSIDE],
	['k', CASTLING_RIGHTS.BLACK_KINGSIDE],
	['q', CASTLING_RIGHTS.BLACK_QUEENSIDE],
] as const;

const FEN_PIECES = 'prnbqkPRNBQK';
// WARN: Order of this array must be the same as in the FEN string above.
const PIECE_ID_TO_FEN: PieceId[] = [
	PieceId.BLACK_PAWN,
	PieceId.BLACK_ROOK,
	PieceId.BLACK_KNIGHT,
	PieceId.BLACK_BISHOP,
	PieceId.BLACK_QUEEN,
	PieceId.BLACK_KING,
	PieceId.WHITE_PAWN,
	PieceId.WHITE_ROOK,
	PieceId.WHITE_KNIGHT,
	PieceId.WHITE_BISHOP,
	PieceId.WHITE_QUEEN,
	PieceId.WHITE_KING,
];

function fenPieceToPieceId(c: string): PieceId | null {
	if (c.length !== 1) return null;
	const index = FEN_PIECES.indexOf(c);
	return PIECE_ID_TO_FEN[index] ?? null;
}

export function pieceIdToFen(pieceId: PieceId): string {
	const index = PIECE_ID_TO_FEN.indexOf(pieceId);
	if (index === -1) {
		throw new Error(`Invalid piece ID: ${pieceId}`);
	}
	return FEN_PIECES[index] ?? null;
}

export function isFenValid(fen: string): boolean {
	return parseFen(fen)[1] == null;
}

export function boardToFen(board: ChessBoard): string {
	const ranks: string[] = [];
	for (let rankIndex = RANK_CHARS.length - 1; rankIndex >= 0; rankIndex--) {
		let rankStr = '';
		let emptyCount = 0;

		for (let fileIndex = 0; fileIndex < FILE_CHARS.length; fileIndex++) {
			const square = ChessSquare.from(fileIndex, rankIndex);
			const piece = board.getPiece(square);
			if (piece != null) {
				if (emptyCount > 0) {
					rankStr += emptyCount;
					emptyCount = 0;
				}
				rankStr += pieceIdToFen(piece);
			} else {
				emptyCount++;
			}
		}
		if (emptyCount > 0) {
			rankStr += emptyCount;
		}
		ranks.push(rankStr);
	}

	const placement = ranks.join('/');
	const turn = board.turnColor === PieceColor.WHITE ? 'w' : 'b';

	let castling = '';
	for (const [symbol, right] of FEN_CASTLING) {
		if (board.castlingRights & right) castling += symbol;
	}
	if (!castling) castling = '-';

	let enPassant = '-';
	if (board.enPassantTarget != null) {
		enPassant = ChessSquare.toString(board.enPassantTarget);
	}
	const halfMove = board.halfMoveClock;
	const fullMove = board.fullMoveNumber;

	return `${placement} ${turn} ${castling} ${enPassant} ${halfMove} ${fullMove}`;
}

export type FENError =
	{ type: 'invalidFEN'; message: string } | { type: 'invalidFENPiece'; message: string };

function fenError<T>(type: FENError['type'], message: string): Either<T, FENError> {
	return [, { type, message }];
}

function splitFenFields(fen: string): string[] {
	const fields: string[] = [];
	let fieldStart = 0;
	for (let charIndex = 0; charIndex < fen.length; charIndex++) {
		// Skip printable ASCII within fields, but accept Unicode whitespace in pasted FEN.
		const charCode = fen.charCodeAt(charIndex);
		if (charCode > 32 && charCode < 127) continue;
		if (fen[charIndex].trim() !== '') continue;
		if (charIndex > fieldStart) {
			fields.push(fen.slice(fieldStart, charIndex));
			if (fields.length > 6) return fields;
		}
		fieldStart = charIndex + 1;
	}
	if (fieldStart < fen.length) fields.push(fen.slice(fieldStart));
	return fields;
}

function parseCastlingRights(field: string): number | null {
	if (field === '-') return 0;
	// Consume each right at most once, in canonical FEN order.
	let charIndex = 0;
	let rights = 0;
	for (const [symbol, right] of FEN_CASTLING) {
		if (field[charIndex] !== symbol) continue;
		rights |= right;
		charIndex++;
	}
	return charIndex === field.length ? rights : null;
}

function parseFenCounter(field: string): number | null {
	if (!field.length) return null;
	for (const char of field) {
		if (!isNumberChar(char)) return null;
	}
	const value = Number(field);
	return Number.isSafeInteger(value) ? value : null;
}

/** Parse a fresh board without generating legal moves. Only trailing fields may be omitted. */
export function parseFen(fen: string): Either<ChessBoard, FENError> {
	const fenParts = splitFenFields(fen);
	if (!fenParts[0]) {
		return fenError('invalidFEN', 'Must contain at least the piece placement');
	}
	if (fenParts.length > 6) return fenError('invalidFEN', 'Must contain at most 6 fields');

	const [
		piecePlacement,
		turnStr = 'w',
		castlingRightsStr = '-',
		enPassantTargetStr = '-',
		halfMoveClockStr = '0',
		fullMoveNumberStr = '1',
	] = fenParts;
	const fenRanks = piecePlacement.split('/');
	if (fenRanks.length !== 8) {
		return fenError('invalidFEN', 'Must contain exactly 8 rows');
	}
	fenRanks.reverse(); // Reverse the rows to match the board's coordinate system, because FEN starts from rank 8 to rank 1
	const board = new ChessBoard();
	for (let rankIndex = fenRanks.length - 1; rankIndex >= 0; rankIndex--) {
		const rankStr = fenRanks[rankIndex];
		const [, rankEncodingError] = validateFenRankRow(rankStr);
		if (rankEncodingError) return [, rankEncodingError];

		let fileIndex = 0;
		for (const char of rankStr) {
			if (isNumberChar(char)) {
				fileIndex += Number(char);
				continue;
			}
			const pieceId = fenPieceToPieceId(char);
			if (pieceId == null) return fenError('invalidFENPiece', `Invalid piece ID "${char}"`);
			if (!ChessSquare.isFile(fileIndex)) {
				return fenError('invalidFEN', `Rank must contain exactly 8 squares: "${rankStr}"`);
			}

			const square = ChessSquare.from(fileIndex, rankIndex);
			if (PieceId.isPawn(pieceId) && ChessSquare.isPromotion(square)) {
				return fenError('invalidFEN', 'Pawns cannot be placed on rank 1 or 8');
			}
			board.placePiece(square, pieceId);
			fileIndex += 1;
		}
		if (fileIndex !== 8) {
			return fenError('invalidFEN', `Rank must contain exactly 8 squares: "${rankStr}"`);
		}
	}

	if (turnStr !== 'w' && turnStr !== 'b') {
		return fenError('invalidFEN', `Invalid active color: "${turnStr}"`);
	}
	board.turnColor = turnStr === 'w' ? PieceColor.WHITE : PieceColor.BLACK;

	const castlingRights = parseCastlingRights(castlingRightsStr);
	if (castlingRights == null) {
		return fenError('invalidFEN', `Invalid castling rights: "${castlingRightsStr}"`);
	}
	board.castlingRights = castlingRights;

	if (enPassantTargetStr !== '-') {
		if (!ChessSquare.isStr(enPassantTargetStr)) {
			return fenError('invalidFEN', `Invalid en passant target position: "${enPassantTargetStr}"`);
		}
		const enPassantTarget = ChessSquare.from(enPassantTargetStr);
		const doublePawnMove = EnPassant.fromTarget(enPassantTarget, board.turnColor);
		if (
			!doublePawnMove ||
			!EnPassant.matchesPosition(doublePawnMove, {
				atOrigin: board.getPiece(doublePawnMove.pawnOrigin),
				atTarget: board.getPiece(enPassantTarget),
				atPawnSquare: board.getPiece(doublePawnMove.pawnSquare),
			})
		) {
			return fenError('invalidFEN', `Inconsistent en passant target: "${enPassantTargetStr}"`);
		}
		board.enPassantTarget = enPassantTarget;
	}

	const halfMoveClock = parseFenCounter(halfMoveClockStr);
	if (halfMoveClock == null) {
		return fenError('invalidFEN', `Invalid half move clock: "${halfMoveClockStr}"`);
	}

	const fullMoveNumber = parseFenCounter(fullMoveNumberStr);
	if (fullMoveNumber == null || fullMoveNumber < 1) {
		return fenError('invalidFEN', `Invalid full move number: "${fullMoveNumberStr}"`);
	}

	board.halfMoveClock = halfMoveClock;
	board.fullMoveNumber = fullMoveNumber;
	return [board];
}

export function parseFenOrThrow(fen: string): ChessBoard {
	const [board, error] = parseFen(fen);
	if (error) throw new Error(`Invalid FEN "${fen}": ${error.message}`, { cause: error });
	return board;
}

function validateFenRankRow(rank: string): Either<void, FENError> {
	let previousWasDigit = false;

	for (const char of rank) {
		if (!isNumberChar(char)) {
			previousWasDigit = false;
			continue;
		}
		if (char === '0') {
			return fenError('invalidFEN', `Rank must not contain a zero digit: "${rank}"`);
		}
		if (previousWasDigit) {
			return fenError('invalidFEN', `Rank must not contain consecutive digits: "${rank}"`);
		}
		previousWasDigit = true;
	}
	return [undefined];
}
