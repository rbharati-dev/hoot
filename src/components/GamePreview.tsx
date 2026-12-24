// A small printed-page picture of each game, like the puzzle page of a
// newspaper. Ink on paper: colours come from the theme.
import type { ReactNode } from 'react';
import type { GameId } from '../lib/activity';
import type { Lang } from '../lib/data';

const CYR: Record<string, string> = { R: 'Р', A: 'А', D: 'Д', I: 'И', O: 'О', T: 'Т', E: 'Е', P: 'П', N: 'Н', C: 'С', K: 'К', G: 'Г', M: 'М', U: 'У', L: 'Л', B: 'Б', W: 'В', S: 'З', H: 'Х', Y: 'Ы' };
const DEV: Record<string, string> = { R: 'र', A: 'आ', D: 'ड', I: 'इ', O: 'ओ', T: 'त', E: 'ए', P: 'प', N: 'न', C: 'च', K: 'क', G: 'ग', M: 'म', U: 'उ', L: 'ल', B: 'ब', W: 'व', S: 'स', H: 'ह', Y: 'य' };

const INK = 'var(--ink)';
const PAPER = 'var(--surface)';
const RED = 'var(--accent)';

function Txt({ x, y, size, children, serif, fill = INK }: { x: number; y: number; size: number; children: ReactNode; serif?: boolean; fill?: string }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight={600} fill={fill} fontFamily={serif ? "'Source Serif 4', Georgia, serif" : 'Inter, sans-serif'}>
      {children}
    </text>
  );
}

function Board() {
  return (
    <>
      {Array.from({ length: 16 }, (_, k) => (
        <rect key={k} x={44 + (k % 4) * 28} y={6 + Math.floor(k / 4) * 28} width={28} height={28} fill={(k + Math.floor(k / 4)) % 2 ? 'var(--board)' : PAPER} />
      ))}
      <rect x={44} y={6} width={112} height={112} fill="none" stroke={INK} />
    </>
  );
}

function art(game: GameId, ch: (c: string) => string): ReactNode {
  switch (game) {
    case 'crossword':
      return ['#R#T#', 'RADIO', '#D#E ', 'PIANO', '#O# #'].flatMap((row, r) =>
        [...row].map((c, k) => (
          <g key={`${r}${k}`}>
            <rect x={47.5 + k * 21} y={9.5 + r * 21} width={21} height={21} fill={c === '#' ? INK : PAPER} stroke={INK} />
            {c !== '#' && c !== ' ' && (
              <Txt x={58 + k * 21} y={25 + r * 21} size={14}>
                {ch(c)}
              </Txt>
            )}
          </g>
        )),
      );
    case 'wordsearch':
      return (
        <>
          <rect x={38} y={32} width={124} height={20} rx={10} fill={RED} opacity={0.25} />
          {['KTAGMU', 'RECORD', 'TNLBWE', 'OPKARI', 'ESHUTY'].flatMap((row, r) =>
            [...row].map((c, k) => (
              <Txt key={`${r}${k}`} x={48 + k * 21} y={27 + r * 20} size={15}>
                {ch(c)}
              </Txt>
            )),
          )}
        </>
      );
    case 'hangman':
      return [...'PI NO'].map((c, i) => (
        <g key={i}>
          <path d={`M${20 + i * 34} 82h26`} stroke={INK} strokeWidth={2.5} />
          {c !== ' ' && (
            <Txt x={33 + i * 34} y={74} size={30} serif>
              {ch(c)}
            </Txt>
          )}
        </g>
      ));
    case 'scramble':
      return [...'DIRAO'].map((c, i) => (
        <g key={i} transform={`translate(0 ${(i % 2) * 6})`}>
          <rect x={18 + i * 34} y={42} width={30} height={34} rx={3} fill={PAPER} stroke={INK} />
          <Txt x={33 + i * 34} y={67} size={20} serif>
            {ch(c)}
          </Txt>
        </g>
      ));
    case 'sudoku':
      return (
        <>
          <rect x={52} y={14} width={96} height={96} fill={PAPER} />
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d={`M${52 + i * 10.667} 14v96M52 ${14 + i * 10.667}h96`} stroke={INK} strokeWidth={i % 3 ? 0.6 : 1.8} />
          ))}
          {[[0, 0, 5], [1, 0, 3], [4, 0, 7], [0, 1, 6], [3, 1, 1], [4, 1, 9], [5, 1, 5], [1, 2, 9], [7, 2, 6], [0, 3, 8], [4, 3, 6], [8, 3, 3], [0, 4, 4], [3, 4, 8], [5, 4, 3], [8, 4, 1], [4, 5, 2], [8, 5, 6], [1, 6, 6], [6, 6, 2], [3, 7, 4], [4, 7, 1], [8, 7, 5], [4, 8, 8], [7, 8, 7]].map(([a, b, n]) => (
            <Txt key={`${a}${b}`} x={57.3 + a * 10.667} y={23 + b * 10.667} size={9}>
              {n}
            </Txt>
          ))}
        </>
      );
    case 'quickmath':
      return (
        <Txt x={100} y={80} size={52} serif>
          7 × 8
        </Txt>
      );
    case 'pattern':
      return (
        <Txt x={100} y={76} size={42} serif>
          2, 4, 8, …
        </Txt>
      );
    case 'trivia':
      return (
        <Txt x={100} y={80} size={54} serif>
          1964?
        </Txt>
      );
    case 'solitaire':
      return (
        [
          [46, 30, 'Q', '♠', INK, -12],
          [76, 26, 'J', '♥', RED, 0],
          [106, 30, '10', '♣', INK, 12],
        ] as const
      ).map(([x, y, rank, suit, fill, rot]) => (
        <g key={rank} transform={`rotate(${rot} ${x + 24} ${y + 34})`}>
          <rect x={x} y={y} width={48} height={68} rx={4} fill={PAPER} stroke={INK} />
          <Txt x={x + 11} y={y + 18} size={15} serif fill={fill}>
            {rank}
          </Txt>
          <Txt x={x + 25} y={y + 50} size={30} fill={fill}>
            {suit}
          </Txt>
        </g>
      ));
    case 'chess':
      return (
        <>
          <Board />
          {([[58, 30, '♜'], [114, 58, '♞'], [86, 86, '♟'], [142, 114, '♚']] as const).map(([x, y, p]) => (
            <Txt key={p} x={x} y={y} size={26}>
              {p + '\uFE0E'}
            </Txt>
          ))}
        </>
      );
    case 'checkers':
      return (
        <>
          <Board />
          {([[86, 20, 0], [142, 20, 0], [114, 48, 0], [58, 104, 1], [86, 76, 1], [114, 104, 1]] as const).map(([x, y, red]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r={10} fill={red ? RED : INK} stroke={INK} />
          ))}
        </>
      );
    case 'tune':
      return (
        <>
          {[0, 1, 2, 3, 4].map(i => (
            <path key={i} d={`M22 ${38 + i * 12}h156`} stroke={INK} />
          ))}
          {([[48, 86], [82, 74], [116, 62], [150, 80]] as const).map(([x, y]) => (
            <g key={x}>
              <ellipse cx={x} cy={y} rx={8} ry={6} transform={`rotate(-20 ${x} ${y})`} fill={INK} />
              <path d={`M${x + 7} ${y - 2}v-36`} stroke={INK} strokeWidth={2} />
            </g>
          ))}
        </>
      );
    default:
      return null;
  }
}

/** Pictures too wide for a square cut: shown smaller instead. */
const WIDE = new Set<GameId>(['trivia', 'tune', 'pattern', 'scramble', 'hangman', 'quickmath']);

export default function GamePreview({ game, lang, square }: { game: GameId; lang: Lang; square?: boolean }) {
  const map = lang === 'ru' ? CYR : lang === 'hi' || lang === 'ne' ? DEV : null;
  return (
    <svg className="game-preview" viewBox={square ? (WIDE.has(game) ? '8 -30 184 184' : '34 -4 132 132') : '0 0 200 124'} aria-hidden="true" focusable="false">
      {art(game, c => map?.[c] ?? c)}
    </svg>
  );
}
