import "./index.css";
import { StrictMode, useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import { useCallback, useEffect, useState } from "react";
import "./App.css";

type Cell = { row: number; col: number };

const LOGICAL_SIZE = 3;
const BOARD_SIZE = LOGICAL_SIZE * 2 + 1;

const MOVES = [
  { label: "Up", symbol: "↑", row: -1, col: 0 },
  { label: "Left", symbol: "←", row: 0, col: -1 },
  { label: "Down", symbol: "↓", row: 1, col: 0 },
  { label: "Right", symbol: "→", row: 0, col: 1 },
];

const KEY_MOVES: Record<string, Cell> = {
  ArrowUp: { row: -1, col: 0 },
  ArrowLeft: { row: 0, col: -1 },
  ArrowDown: { row: 1, col: 0 },
  ArrowRight: { row: 0, col: 1 },
  w: { row: -1, col: 0 },
  a: { row: 0, col: -1 },
  s: { row: 1, col: 0 },
  d: { row: 0, col: 1 },
};

function cellKey(cell: Cell): string {
  return `${cell.row}:${cell.col}`;
}

function hashSeed(value: string): number {
  let hash = 2166136261;

  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

function makeRandom(seed: number): () => number {
  let state = seed || 1;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function findPath(grid: boolean[][], start: Cell, goal: Cell): Cell[] {
  const queue: Cell[] = [start];
  const previous = new Map<string, string | null>();
  previous.set(cellKey(start), null);

  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index]!;

    if (cellKey(current) === cellKey(goal)) break;

    for (const move of MOVES) {
      const next = {
        row: current.row + move.row,
        col: current.col + move.col,
      };

      if (grid[next.row]?.[next.col] !== false) continue;

      const nextKey = cellKey(next);
      if (previous.has(nextKey)) continue;

      previous.set(nextKey, cellKey(current));
      queue.push(next);
    }
  }

  const goalKey = cellKey(goal);
  if (!previous.has(goalKey)) return [];

  const path: Cell[] = [];
  let cursor: string | null = goalKey;

  while (cursor !== null) {
    const [row, col] = cursor.split(":").map(Number);
    path.push({ row, col });
    cursor = previous.get(cursor) ?? null;
  }

  return path.reverse();
}

function createPuzzle(dayKey: string) {
  const random = makeRandom(hashSeed(dayKey));
  const maze = Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => true),
  );

  const visited = Array.from({ length: LOGICAL_SIZE }, () =>
    Array.from({ length: LOGICAL_SIZE }, () => false),
  );

  const logicalMoves = [
    { row: -1, col: 0 },
    { row: 1, col: 0 },
    { row: 0, col: -1 },
    { row: 0, col: 1 },
  ];

  const stack: Cell[] = [{ row: 0, col: 0 }];
  visited[0]![0] = true;
  maze[1]![1] = false;

  while (stack.length > 0) {
    const current = stack[stack.length - 1]!;
    const choices = logicalMoves
      .map((move) => ({
        row: current.row + move.row,
        col: current.col + move.col,
        move,
      }))
      .filter(
        (next) =>
          next.row >= 0 &&
          next.row < LOGICAL_SIZE &&
          next.col >= 0 &&
          next.col < LOGICAL_SIZE &&
          !visited[next.row]![next.col],
      );

    if (choices.length === 0) {
      stack.pop();
      continue;
    }

    const choice = choices[Math.floor(random() * choices.length)]!;
    const middleRow = current.row + choice.row + 1;
    const middleCol = current.col + choice.col + 1;
    const nextCell = { row: choice.row, col: choice.col };

    maze[middleRow]![middleCol] = false;
    maze[nextCell.row * 2 + 1]![nextCell.col * 2 + 1] = false;
    visited[nextCell.row]![nextCell.col] = true;
    stack.push(nextCell);
  }

  const start = { row: 1, col: 1 };
  const goal = { row: BOARD_SIZE - 2, col: BOARD_SIZE - 2 };
  const route = findPath(maze, start, goal);

  const firstUpvote = route[Math.floor((route.length - 1) / 3)] ?? start;
  const secondUpvote =
    route[Math.floor(((route.length - 1) * 2) / 3)] ?? goal;

  const startDate = Date.UTC(2026, 10, 11);
  const puzzleDate = Date.parse(`${dayKey}T00:00:00.000Z`);
  const number = Math.max(
    1,
    Math.floor((puzzleDate - startDate) / 86_400_000) + 1,
  );

  return {
    maze,
    start,
    goal,
    par: route.length - 1,
    number,
    dateLabel: new Intl.DateTimeFormat("en-SG", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${dayKey}T12:00:00.000Z`)),
    upvotes: new Set([cellKey(firstUpvote), cellKey(secondUpvote)]),
  };
}

function getStars(moves: number, par: number, hints: number): number {
  const detourPenalty = Math.floor(Math.max(0, moves - par) / 4);
  return Math.max(1, 3 - hints - detourPenalty);
}

export default function App() {
  const [puzzle] = useState(() =>
    createPuzzle(new Date().toISOString().slice(0, 10)),
  );

  const [player, setPlayer] = useState<Cell>(puzzle.start);
  const [moves, setMoves] = useState(0);
  const [hints, setHints] = useState(0);
  const [hintedCell, setHintedCell] = useState<string | null>(null);
  const [trail, setTrail] = useState<Set<string>>(
    () => new Set([cellKey(puzzle.start)]),
  );
  const [collected, setCollected] = useState<Set<string>>(() => new Set());
  const [status, setStatus] = useState<"playing" | "won">("playing");
  const [shareMessage, setShareMessage] = useState("");
  const [shareText, setShareText] = useState("");

  const attemptMove = useCallback(
    (next: Cell) => {
      if (status !== "playing") return;

      const isAdjacent =
        Math.abs(next.row - player.row) + Math.abs(next.col - player.col) === 1;

      if (!isAdjacent || puzzle.maze[next.row]?.[next.col] !== false) return;

      const nextKey = cellKey(next);

      setPlayer(next);
      setMoves((count) => count + 1);
      setTrail((previous) => new Set(previous).add(nextKey));
      setHintedCell(null);

      if (puzzle.upvotes.has(nextKey)) {
        setCollected((previous) => new Set(previous).add(nextKey));
      }

      if (nextKey === cellKey(puzzle.goal)) {
        setStatus("won");
      }
    },
    [player, puzzle, status],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const move = KEY_MOVES[event.key] ?? KEY_MOVES[event.key.toLowerCase()];
      if (!move) return;

      event.preventDefault();
      attemptMove({
        row: player.row + move.row,
        col: player.col + move.col,
      });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [attemptMove, player]);

  const showHint = () => {
    if (status !== "playing") return;

    const route = findPath(puzzle.maze, player, puzzle.goal);
    if (route.length > 1) {
      setHintedCell(cellKey(route[1]!));
      setHints((count) => count + 1);
    }
  };

  const resetGame = () => {
    setPlayer(puzzle.start);
    setMoves(0);
    setHints(0);
    setHintedCell(null);
    setTrail(new Set([cellKey(puzzle.start)]));
    setCollected(new Set());
    setStatus("playing");
    setShareMessage("");
    setShareText("");
  };

  const canMove = (row: number, col: number) =>
    status === "playing" &&
    puzzle.maze[player.row + row]?.[player.col + col] === false;

  const stars = getStars(moves, puzzle.par, hints);
  const result = `Snoo’s Shortcut #${puzzle.number} · ${puzzle.dateLabel}
${"⭐".repeat(stars)}${"☆".repeat(3 - stars)}
${moves} moves (par ${puzzle.par}) · ${collected.size}/${puzzle.upvotes.size} upvotes`;

  const shareResult = async () => {
    setShareText(result);

    try {
      await navigator.clipboard.writeText(result);
      setShareMessage("Copied! Paste your score into the comments.");
    } catch {
      setShareMessage("Select the result below to copy it into the comments.");
    }
  };

  return (
    <div className="shortcut-app">
      <header className="app-topbar">
        <div className="brand">
          <span className="brand-icon">r/</span>
          <span>DAILY ARCADE</span>
        </div>
        <span className="daily-label">SAME PUZZLE FOR EVERYONE</span>
      </header>

      <main className="game-shell">
        <section className="game-heading">
          <div className="eyebrow">THE COMMUNITY MAZE · #{puzzle.number}</div>
          <h1>
            Snoo’s <span>Shortcut</span>
          </h1>
          <p>
            Guide Snoo through the comment maze and find today’s fresh thread.
            Grab the upvotes along the way!
          </p>
        </section>

        <section className="game-card">
          <div className="challenge-row">
            <div>
              <div className="challenge-title">TODAY’S THREAD</div>
              <div className="challenge-date">{puzzle.dateLabel}</div>
            </div>
            <div className="daily-chip">DAILY #{puzzle.number}</div>
          </div>

          <div className="stats-row">
            <div className="stat">
              <span>MOVES</span>
              <strong>{moves}</strong>
            </div>
            <div className="stat">
              <span>PAR</span>
              <strong>{puzzle.par}</strong>
            </div>
            <div className="stat">
              <span>UPVOTES</span>
              <strong>
                {collected.size}/{puzzle.upvotes.size}
              </strong>
            </div>
          </div>

          <div className="board" role="grid" aria-label="Today’s comment maze">
            {puzzle.maze.flatMap((row, rowIndex) =>
              row.map((isWall, colIndex) => {
                const cell = { row: rowIndex, col: colIndex };
                const key = cellKey(cell);

                if (isWall) {
                  return (
                    <div
                      className="tile tile-wall"
                      key={key}
                      aria-hidden="true"
                    />
                  );
                }

                const isCurrent = key === cellKey(player);
                const isStart = key === cellKey(puzzle.start);
                const isGoal = key === cellKey(puzzle.goal);
                const isUpvote = puzzle.upvotes.has(key);
                const isCollected = collected.has(key);
                const isHint = hintedCell === key;
                const isVisited = trail.has(key);
                const isAdjacent =
                  Math.abs(rowIndex - player.row) +
                    Math.abs(colIndex - player.col) ===
                  1;

                const className = [
                  "tile",
                  "tile-floor",
                  isVisited && "tile-visited",
                  isCurrent && "tile-current",
                  isGoal && "tile-goal",
                  isHint && "tile-hint",
                  isAdjacent && status === "playing" && "tile-nearby",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <button
                    className={className}
                    key={key}
                    type="button"
                    role="gridcell"
                    aria-label={
                      isCurrent
                        ? "Snoo’s current position"
                        : isGoal
                          ? "Fresh thread goal"
                          : isUpvote
                            ? "Upvote tile"
                            : "Maze path"
                    }
                    disabled={!isAdjacent || status !== "playing"}
                    onClick={() => attemptMove(cell)}
                  >
                    {isCurrent ? (
                      <span className="snoo-marker">S</span>
                    ) : isGoal ? (
                      <span className="thread-marker">r/</span>
                    ) : isHint ? (
                      <span className="hint-marker">➜</span>
                    ) : isUpvote && isCollected ? (
                      <span className="collected-marker">✓</span>
                    ) : isUpvote ? (
                      <span className="upvote-marker">▲</span>
                    ) : isStart ? (
                      <span className="start-marker">START</span>
                    ) : isVisited ? (
                      <span className="trail-marker" />
                    ) : null}
                  </button>
                );
              }),
            )}
          </div>

          <div className="legend">
            <span>
              <i className="legend-snoo">S</i> Snoo
            </span>
            <span>
              <i className="legend-upvote">▲</i> Upvote
            </span>
            <span>
              <i className="legend-thread">r/</i> Thread
            </span>
          </div>

          <div className="control-panel">
            <div className="dpad" aria-label="Movement controls">
              <button
                type="button"
                className="direction-up"
                aria-label="Move up"
                disabled={!canMove(-1, 0)}
                onClick={() =>
                  attemptMove({ row: player.row - 1, col: player.col })
                }
              >
                ↑
              </button>
              <button
                type="button"
                className="direction-left"
                aria-label="Move left"
                disabled={!canMove(0, -1)}
                onClick={() =>
                  attemptMove({ row: player.row, col: player.col - 1 })
                }
              >
                ←
              </button>
              <button
                type="button"
                className="direction-down"
                aria-label="Move down"
                disabled={!canMove(1, 0)}
                onClick={() =>
                  attemptMove({ row: player.row + 1, col: player.col })
                }
              >
                ↓
              </button>
              <button
                type="button"
                className="direction-right"
                aria-label="Move right"
                disabled={!canMove(0, 1)}
                onClick={() =>
                  attemptMove({ row: player.row, col: player.col + 1 })
                }
              >
                →
              </button>
            </div>

            <div className="game-actions">
              <button
                className="secondary-button"
                type="button"
                onClick={showHint}
                disabled={status !== "playing"}
              >
                💡 Hint · costs a star
              </button>
              <button
                className="text-button"
                type="button"
                onClick={resetGame}
              >
                Start over
              </button>
            </div>
          </div>

          <p className="how-to-play">
            Tap a neighboring path tile or use the arrow keys / WASD. Reach the
            thread. Each hint costs a star.
          </p>

          {status === "won" && (
            <div className="result-card" role="status">
              <div className="result-stars">{"⭐".repeat(stars)}</div>
              <h2>Thread delivered!</h2>
              <p>
                You made it in <strong>{moves} moves</strong> with{" "}
                <strong>{collected.size}/{puzzle.upvotes.size}</strong> upvotes.
              </p>
              <button
                className="share-button"
                type="button"
                onClick={shareResult}
              >
                Share your score
              </button>
              {shareMessage && (
                <div className="share-panel">
                  <p>{shareMessage}</p>
                  <textarea
                    aria-label="Shareable game result"
                    readOnly
                    value={shareText}
                    onFocus={(event) => event.currentTarget.select()}
                  />
                </div>
              )}
            </div>
          )}
        </section>

        <footer className="community-footer">
          <span>🧡</span> Same maze for the whole community. Compare routes in
          the comments!
        </footer>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);