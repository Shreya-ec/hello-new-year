"use client";
import { useContext, useLayoutEffect, useState } from "react";
import { CurrentGame, useSelection } from "@/components/ReturnPlace";
import { PartyPrint, type PartyRow } from "./PartyPrint";
import { memories, likely, dilemmas, deal } from "./partyPrompts";
import { Stage } from "./PlayArt";
import { Result } from "@/components/Choices";
import { ArrowRight, RotateCcw, MoveLeft } from "lucide-react";
import s from "./play.module.css";
const games = [
  "2026 memory quiz",
  "Would you rather",
  "Most likely to",
  "Guess the memory",
];
const rules = [
  "One player writes a secret answer. Pass the phone, guess out loud and reveal. Score one point per match.",
  "Pass the phone and tap one choice each. See where the room agrees and which questions divide it.",
  "On three, point to a friend. Add the winner’s nickname or both names for a tie. Only named awards appear on your card.",
  "Write a clue about a shared memory. Let the group guess who was there, then tell the story.",
];
const rounds = [5, 6, 8, 1];

function startGame(mode: number) {
  const total = rounds[mode];
  return {
    id: Date.now(),
    mode,
    deck:
      mode === 0
        ? deal(memories, total)
        : mode === 2
          ? deal(likely, total)
          : [],
    pairs: mode === 1 ? deal(dilemmas, total) : [],
    n: 0,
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
  const names = [
    ...new Set(
      results.flatMap((row) => (row.kind === "award" ? [row.name] : [])),
    ),
  ];
  const counts = [0, 1].map((i) => votes.filter((v) => v === i).length);
  function advance(correct?: boolean) {
    let row: PartyRow | undefined;
    if (mode === 0 && correct !== undefined)
      row = { kind: "memory", question: deck[n], correct };
    if (mode === 1 && votes.length)
      row = { kind: "vote", options: pairs[n], counts };
    if (mode === 2 && answer.trim())
      row = { kind: "award", name: answer.trim(), award: deck[n] };
    update({
      results: row ? [...results, row] : results,
      n: n + 1,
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
              {mode === 3
                ? "Pass the phone to the next storyteller."
                : mode === 2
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
        {mode !== 3 && (
          <div className="eyebrow">
            Round {n + 1} of {total}
          </div>
        )}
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
            <h2>Would you rather…</h2>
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
            <button
              className="under justify-self-center"
              disabled={!votes.length}
              onClick={() => update({ votes: votes.slice(0, -1) })}
            >
              Undo last vote
            </button>
          </>
        )}
        {(mode === 3 || mode === 0) && (
          <>
            <h2>{mode === 3 ? "Guess the memory" : deck[n]}</h2>
            {!hidden ? (
              <>
                <label>
                  {mode === 3
                    ? "Secretly write a memory you shared with someone here."
                    : "Write your answer in private."}
                  <textarea
                    value={answer}
                    maxLength={220}
                    onChange={(e) => update({ answer: e.target.value })}
                  />
                </label>
                <button
                  className="btn"
                  disabled={!answer.trim()}
                  onClick={() => update({ hidden: true })}
                >
                  {mode === 3 ? "Show the clue" : "Hide and pass"}
                </button>
              </>
            ) : mode === 3 ? (
              <>
                <p>
                  Read this memory aloud. Guess who shared it with the writer,
                  then ask them to tell the story.
                </p>
                <h3 className="break-words">{answer}</h3>
              </>
            ) : (
              <Guess
                answer={answer}
                advance={advance}
                reveal={game.revealed}
                onReveal={() => update({ revealed: true })}
              />
            )}
          </>
        )}
        {mode !== 0 && (mode !== 3 || hidden) && (
          <button
            className="btn"
            disabled={mode === 1 && !votes.length}
            onClick={() => advance()}
          >
            {n === total - 1 ? "Finish round" : "Next round"}
          </button>
        )}
        {(mode === 0 || mode === 1) && !hidden && !answer && !votes.length && (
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
      <h3>{answer}</h3>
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
  useLayoutEffect(() => {
    if (id && tableRef?.current?.id === id) change(tableRef.current);
  }, [id, tableRef]);
  function play(table: Game | null) {
    if (tableRef) tableRef.current = table;
    select(table?.id ?? 0);
    change(table);
  }
  function restart() {
    if (game) play(startGame(game.mode));
  }
  return (
    <Stage title="Party Games" tone={s.party}>
      {!game ? (
        <div className={s.lobby}>
          <h2>
            Pass the <em>phone.</em>
          </h2>
          <p>One phone is all you need. Who’s going first?</p>
          <div className={s.lineup}>
            {games.map((name, i) => (
              <button
                key={name}
                onClick={() => play(startGame(i))}
                aria-label={name}
                aria-describedby={"rule-" + i}
              >
                <span>0{i + 1}</span>
                <div>
                  <strong>{name}</strong>
                  <span id={"rule-" + i}>{rules[i]}</span>
                </div>
                <small>
                  {rounds[i]} {rounds[i] === 1 ? "round" : "rounds"}{" "}
                  <ArrowRight aria-hidden size={19} />
                </small>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className={s.game}>
          <div className={s.gameNav}>
            <button onClick={() => play(null)}>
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
