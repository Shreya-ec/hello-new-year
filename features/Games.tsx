"use client";
import { insight } from "@/lib/insights";
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import { CurrentGame, useSelection } from "@/components/ReturnPlace";
import { PartyPrint, type PartyRow } from "./PartyPrint";
import {
  memories,
  likely,
  dilemmas,
  dilemmaRounds,
  dealDilemmas,
  deal,
} from "./partyPrompts";
import { Stage } from "./PlayArt";
import { Result } from "@/components/Choices";
import {
  ArrowRight,
  RotateCcw,
  MoveLeft,
  Shuffle,
  Camera,
  Split,
  Trophy,
} from "lucide-react";
import s from "./play.module.css";
import { gameNames as games, gameFragment } from "@/lib/shareLinks";
const marks = [Camera, Split, Trophy];
const packs = [memories, dilemmas, likely];
const rules = [
  "One player writes a secret answer. Pass the phone, guess out loud and reveal. Score one point per match.",
  "Pass the phone and tap one choice each. See where the room agrees and which questions divide it.",
  "On three, point to a friend. Add the winner’s nickname or both names for a tie. Only named awards appear on your card.",
];
const rounds = [5, dilemmaRounds, 8];

// Keep the question on the ticket as round one, then deal without replacement.
function dealRounds<T>(pack: T[], count: number, first?: number) {
  if (first === undefined) return deal(pack, count);
  return [
    pack[first],
    ...deal(
      pack.filter((_, index) => index !== first),
      count - 1,
    ),
  ];
}

function startGame(mode: number, first?: number, previousPairs?: string[][]) {
  insight("game", mode);
  const total = rounds[mode];
  return {
    id: Date.now(),
    mode,
    deck:
      mode === 0
        ? dealRounds(memories, total - 1, first)
        : mode === 2
          ? dealRounds(likely, total, first)
          : [],
    pairs: mode === 1 ? dealDilemmas(first, previousPairs) : [],
    n: 0,
    clue: "",
    answer: "",
    hidden: false,
    revealed: false,
    results: [] as PartyRow[],
    votes: [] as number[],
  };
}
export type Game = ReturnType<typeof startGame>;
function Round({
  game,
  update,
  restart,
}: {
  game: Game;
  update: (patch: Partial<Game>) => void;
  restart: () => void;
}) {
  const { mode, n, answer, hidden, results, votes, deck, pairs } = game;
  const total = rounds[mode];
  const sharedMemory = mode === 0 && n === total - 1;
  const names = [
    ...new Set(
      results.flatMap((row) => (row.kind === "award" ? [row.name] : [])),
    ),
  ];
  const counts = [0, 1].map((i) => votes.filter((v) => v === i).length);
  function advance(correct?: boolean) {
    if (n + 1 === total) insight("done");
    let row: PartyRow | undefined;
    if (mode === 0 && correct !== undefined)
      row = {
        kind: "memory",
        question: sharedMemory ? "Guess the Memory" : deck[n],
        correct,
      };
    if (mode === 1 && votes.length)
      row = { kind: "vote", options: pairs[n], counts };
    if (mode === 2 && answer.trim())
      row = { kind: "award", name: answer.trim(), award: deck[n] };
    update({
      results: row ? [...results, row] : results,
      n: n + 1,
      clue: "",
      answer: "",
      hidden: false,
      revealed: false,
      votes: [],
    });
  }
  if (n === total) {
    const score = results.filter(
      (r) => r.kind === "memory" && r.correct,
    ).length;
    const title =
      mode === 0 && results.length
        ? score + " out of " + results.length
        : mode === 1
          ? "The room has spoken"
          : mode === 2
            ? "The group awards"
            : "Round complete!";
    return (
      <Result>
        <div className="text-center stack">
          <h2>{title}</h2>
          {results.length ? (
            <PartyPrint title={games[mode]} rows={results} />
          ) : (
            <p>
              {mode === 2
                ? "No names recorded. Your votes stayed in the room."
                : "No rounds scored."}
            </p>
          )}
          <button className="btn" onClick={restart}>
            Play again
          </button>
        </div>
      </Result>
    );
  }
  return (
    <Result key={n} focus={n > 0}>
      <div className={"stack text-center " + s.round}>
        <div className="eyebrow">
          Round {n + 1} of {total}
        </div>
        {mode === 2 && (
          <>
            <h2>Who is most likely to {deck[n]}?</h2>
            <label>
              Winner or tie (optional)
              <input
                autoComplete="off"
                maxLength={30}
                value={answer}
                placeholder="Mia or Mia & Sam"
                onChange={(e) => update({ answer: e.target.value })}
              />
            </label>
            {names.length > 0 && (
              <div className="actions">
                {names.map((name) => (
                  <button
                    className="chip"
                    key={name}
                    aria-pressed={answer === name}
                    onClick={() =>
                      update({ answer: answer === name ? "" : name })
                    }
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        {mode === 1 && (
          <>
            {pairs[n].map((choice, i) => (
              <button
                className={"chip " + s.vote}
                key={choice}
                onClick={() => update({ votes: [...votes, i] })}
              >
                <strong>{i ? "B" : "A"}</strong>
                <span>{choice}</span>
                <small>
                  {counts[i]} {counts[i] === 1 ? "vote" : "votes"}
                </small>
              </button>
            ))}
            <div className={s.poll} role="status">
              <div aria-hidden>
                <span
                  style={{
                    width: votes.length
                      ? (counts[0] * 100) / votes.length + "%"
                      : "50%",
                  }}
                />
              </div>
              {votes.length === 0
                ? "Who’s voting first?"
                : votes.length === 1
                  ? "Pass it on for the next vote."
                  : counts[0] === counts[1]
                    ? "Dead even. Who’s breaking the tie?"
                    : !counts[0] || !counts[1]
                      ? "So far, everyone agrees!"
                      : (counts[0] > counts[1] ? "A" : "B") +
                        " is ahead by " +
                        Math.abs(counts[0] - counts[1]) +
                        "."}
            </div>
            <button
              className="under justify-self-center"
              disabled={!votes.length}
              onClick={() => update({ votes: votes.slice(0, -1) })}
            >
              Undo last vote
            </button>
          </>
        )}
        {mode === 0 && (
          <>
            <h2>{sharedMemory ? "Guess the Memory" : deck[n]}</h2>
            {!hidden ? (
              <>
                {sharedMemory && (
                  <label>
                    Write a clue about a moment you shared with someone here.
                    Leave their name out.
                    <textarea
                      value={game.clue}
                      maxLength={220}
                      placeholder="We missed the last train and walked home singing…"
                      onChange={(e) => update({ clue: e.target.value })}
                    />
                  </label>
                )}
                <label>
                  {sharedMemory
                    ? "Who was there? Keep their name secret."
                    : "Write your answer in private."}
                  <textarea
                    value={answer}
                    autoComplete="off"
                    maxLength={sharedMemory ? 60 : 220}
                    onChange={(e) => update({ answer: e.target.value })}
                  />
                </label>
                <button
                  className="btn"
                  disabled={
                    !answer.trim() || (sharedMemory && !game.clue.trim())
                  }
                  onClick={() => update({ hidden: true })}
                >
                  Hide and pass
                </button>
              </>
            ) : (
              <>
                {sharedMemory && (
                  <>
                    <h3 className="break-words">{game.clue}</h3>
                    <p>
                      {game.revealed
                        ? "Time to tell the story!"
                        : "Who shared this moment with the writer?"}
                    </p>
                  </>
                )}
                <Guess
                  answer={answer}
                  advance={advance}
                  reveal={game.revealed}
                  onReveal={() => update({ revealed: true })}
                />
              </>
            )}
          </>
        )}
        {mode !== 0 && (
          <button
            className="btn"
            disabled={mode === 1 && !votes.length}
            onClick={() => advance()}
          >
            {n === total - 1 ? "Finish round" : "Next round"}
          </button>
        )}
        {(mode === 0 || mode === 1) &&
          !hidden &&
          !answer &&
          !game.clue &&
          !votes.length && (
            <button
              className="under justify-self-center"
              onClick={() => advance()}
            >
              Skip round
            </button>
          )}
      </div>
    </Result>
  );
}
function Guess({
  reveal,
  onReveal,
  answer,
  advance,
}: {
  reveal: boolean;
  onReveal: () => void;
  answer: string;
  advance: (correct: boolean) => void;
}) {
  return reveal ? (
    <>
      <h3 className={s.revealed}>{answer}</h3>
      <div className="actions">
        <button className="btn" onClick={() => advance(true)}>
          Got it
        </button>
        <button className="btn alt" onClick={() => advance(false)}>
          Missed it
        </button>
      </div>
    </>
  ) : (
    <>
      <p>Say your guess out loud before you peek.</p>
      <button className="btn" onClick={onReveal}>
        Reveal answer
      </button>
    </>
  );
}
export function Games() {
  // Only the ID enters history. Answers and nicknames stay in this tab’s memory.
  const tableRef = useContext(CurrentGame);
  const [id, select] = useSelection("party", 0);
  const [game, change] = useState<Game | null>(null);
  const [first, setFirst] = useState([0, 0, 0]);
  function shuffle() {
    setFirst(
      packs.map(
        (pack, i) =>
          (first[i] + 1 + Math.floor(Math.random() * (pack.length - 1))) %
          pack.length,
      ),
    );
  }
  const previews = [
    memories[first[0]],
    dilemmas[first[1]].join("  /  "),
    "Who would " + likely[first[2]] + "?",
  ];
  useLayoutEffect(() => {
    if (id && tableRef?.current?.id === id) change(tableRef.current);
  }, [id, tableRef]);
  const play = useCallback(
    (table: Game | null) => {
      if (tableRef) tableRef.current = table;
      select(table?.id ?? 0);
      change(table);
    },
    [select, tableRef],
  );
  useEffect(() => {
    function openSharedGame() {
      const mode = games.findIndex(
        (name) => gameFragment(name) === location.hash,
      );
      if (mode < 0) return;
      // Consume the invitation once so Back restores the round in progress.
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
      play(startGame(mode));
    }
    openSharedGame();
    window.addEventListener("hashchange", openSharedGame);
    return () => window.removeEventListener("hashchange", openSharedGame);
  }, [play]);
  function restart() {
    if (game) play(startGame(game.mode, undefined, game.pairs));
  }
  return (
    <Stage title="Party Games" tone={s.party}>
      {!game ? (
        <div className={s.lobby}>
          <h2>
            Pass the <em>phone.</em>
          </h2>
          <p>Two or more friends? Start with the 2026 memory quiz.</p>
          <div className={s.lineup}>
            {games.map((name, i) => {
              const Mark = marks[i];
              return (
                <button
                  key={name}
                  onClick={() => play(startGame(i, first[i]))}
                  aria-label={name}
                  aria-describedby={"rule-" + i}
                >
                  <span className={s.gameTitle}>
                    <Mark size={22} aria-hidden />
                    <strong>{name}</strong>
                  </span>
                  <span className={s.prompt} key={first[i]} id={"rule-" + i}>
                    {previews[i]}
                  </span>
                  <small>
                    {rounds[i]} rounds <ArrowRight aria-hidden size={19} />
                  </small>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className={"btn alt " + s.shuffle}
            onClick={shuffle}
          >
            <Shuffle size={17} aria-hidden /> Shuffle questions
          </button>
        </div>
      ) : (
        <div className={s.game}>
          <div className={s.gameNav}>
            <button
              onClick={() => {
                shuffle();
                play(null);
              }}
            >
              <MoveLeft size={17} /> Other games
            </button>
            <button onClick={restart}>
              <RotateCcw size={16} /> Restart
            </button>
          </div>
          <div className={s.ticket} key={game.id}>
            <h2>{games[game.mode]}</h2>
            <p>{rules[game.mode]}</p>
            <Round
              game={game}
              update={(patch) => play({ ...game, ...patch })}
              restart={restart}
            />
          </div>
        </div>
      )}
    </Stage>
  );
}
