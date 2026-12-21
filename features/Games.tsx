"use client";
import { useState } from "react";
import { Card } from "@/components/Card";
import { Stage } from "./PlayArt";
import { Result } from "@/components/Choices";
import { ArrowRight, RotateCcw, MoveLeft } from "lucide-react";
import s from "./play.module.css";
const likely = [
  "turn a five-minute stop into a three-hour adventure",
  "send a voice note at exactly midnight",
  "learn a whole dance before breakfast",
  "start a book club and forget to read the book",
  "make a new friend in a lift",
  "take a photo of everyone and be in none",
  "pack snacks for the whole group",
  "stick to a resolution until December",
];
const choices = [
  ["Relive your best day of 2026", "Peek at one day of 2027"],
  ["Spend midnight on a mountain", "Dance barefoot on a beach"],
  ["Get a year of free concerts", "Get a year of free train tickets"],
  ["Have a personal chef", "Have a perfectly tidy home"],
  ["Travel back ten years", "Visit yourself ten years from now"],
  ["Keep your photos", "Keep your playlists"],
];
const trivia = [
  ["How many times do temple bells ring for Joya no Kane?", "108", "12", "365"],
  [
    "Where did the first Times Square ball drop take place?",
    "New York",
    "London",
    "Sydney",
  ],
  [
    "Which city celebrates on Copacabana Beach?",
    "Rio de Janeiro",
    "Dubai",
    "Bangkok",
  ],
  [
    "Which food is associated with Japan’s year-crossing tradition?",
    "Soba noodles",
    "Rice pudding",
    "Mango sticky rice",
  ],
  [
    "Which landmark is next to the Sydney Harbour Bridge fireworks?",
    "Opera House",
    "London Eye",
    "Wat Arun",
  ],
];
const prompts = [
  "Where did I have my favourite meal of 2026?",
  "Which song did I play on repeat?",
  "What was my funniest mistake?",
  "What new thing did I try?",
  "Which day would I repeat?",
];
const games = [
  "Most likely to",
  "Guess the memory",
  "New Year trivia",
  "Would you rather",
  "2026 memory quiz",
];
const rules = [
  "Read the question aloud. On three, point to a friend. Whoever gets the most votes wins the round.",
  "Write a clue about a shared memory. Let the group guess who was there, then tell the story.",
  "Agree on one answer per question. Each correct pick earns the group a point.",
  "Pass the phone. Tap one choice each, then compare the votes before moving on.",
  "One player writes a secret answer. Pass the phone, guess out loud and reveal. Score one point per match.",
];
const rounds = [
  likely.length,
  1,
  trivia.length,
  choices.length,
  prompts.length,
];
function Round({ mode, restart }: { mode: number; restart: () => void }) {
  const [n, next] = useState(0),
    [score, points] = useState(0),
    [answer, set] = useState(""),
    [hidden, hide] = useState(false),
    [favourites, keep] = useState<string[]>([]),
    [votes, vote] = useState([0, 0]);
  const total = rounds[mode];
  function advance() {
    if (mode === 3 && votes.some(Boolean))
      keep([
        ...favourites,
        votes[0] === votes[1]
          ? "Split vote · " + choices[n].join(" or ")
          : choices[n][votes[0] > votes[1] ? 0 : 1],
      ]);
    next(n + 1);
    set("");
    hide(false);
    vote([0, 0]);
  }
  if (n === total)
    return (
      <Result>
        <div className="text-center stack">
          <h2>
            {mode === 2 || mode === 4
              ? score + " out of " + total
              : "Round complete!"}
          </h2>
          <Card
            theme={2}
            title={games[mode]}
            body={
              mode === 3 && favourites.length
                ? "Our choices\n" + favourites.join("\n")
                : mode === 2 || mode === 4
                  ? "We got " + score + " out of " + total + "!"
                  : mode === 1
                    ? "Ask your friends which moment they’d relive with you."
                    : "Our next adventure starts with whoever packed the snacks."
            }
          />
          <button className="btn" onClick={restart}>
            Play again
          </button>
        </div>
      </Result>
    );
  return (
    <Result key={n} focus={n > 0}>
      <div className={"stack text-center " + s.round}>
        {mode !== 1 && (
          <div className="eyebrow">
            Round {n + 1} of {total}
          </div>
        )}
        {mode === 0 && <h2>Who is most likely to {likely[n]}?</h2>}
        {mode === 3 && (
          <>
            <h2>Would you rather…</h2>

            {choices[n].map((s, i) => (
              <button
                key={s}
                className="chip"
                onClick={() => vote(votes.map((v, j) => (i === j ? v + 1 : v)))}
              >
                {s} · {votes[i]} {votes[i] === 1 ? "vote" : "votes"}
              </button>
            ))}
          </>
        )}
        {mode === 2 && (
          <>
            <h2>{trivia[n][0]}</h2>
            {[0, 1, 2]
              .map((i) => trivia[n][1 + ((i + n + 1) % 3)])
              .map((s) => (
                <button
                  className="chip"
                  key={s}
                  disabled={!!answer}
                  data-state={
                    !answer
                      ? undefined
                      : s === trivia[n][1]
                        ? "right"
                        : s === answer
                          ? "wrong"
                          : undefined
                  }
                  onClick={() => {
                    set(s);
                    if (s === trivia[n][1]) points(score + 1);
                  }}
                >
                  {s}
                </button>
              ))}
            {answer && (
              <p role="status">
                {answer === trivia[n][1]
                  ? "Correct!"
                  : "The answer is " + trivia[n][1] + "."}
              </p>
            )}
          </>
        )}
        {(mode === 1 || mode === 4) && (
          <>
            <h2>{mode === 1 ? "Guess the memory" : prompts[n]}</h2>
            {!hidden ? (
              <>
                <label>
                  {mode === 1
                    ? "Secretly write a memory you shared with someone here."
                    : "Write your answer in private."}
                  <textarea
                    value={answer}
                    maxLength={220}
                    onChange={(e) => set(e.target.value)}
                  />
                </label>
                <button
                  className="btn"
                  disabled={!answer.trim()}
                  onClick={() => hide(true)}
                >
                  {mode === 1 ? "Show the clue" : "Hide and pass"}
                </button>
              </>
            ) : mode === 1 ? (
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
                correct={() => points(score + 1)}
                advance={advance}
              />
            )}
          </>
        )}
        {mode !== 4 && (mode !== 1 || hidden) && (
          <button
            className="btn"
            disabled={
              (mode === 2 && !answer) || (mode === 3 && !votes.some(Boolean))
            }
            onClick={advance}
          >
            {n === total - 1 ? "Finish round" : "Next round"}
          </button>
        )}
        {n < total - 1 &&
          mode !== 0 &&
          !hidden &&
          !answer &&
          !votes.some(Boolean) && (
            <button className="under justify-self-center" onClick={advance}>
              Skip round
            </button>
          )}
      </div>
    </Result>
  );
}
function Guess({
  answer,
  correct,
  advance,
}: {
  answer: string;
  correct: () => void;
  advance: () => void;
}) {
  const [reveal, set] = useState(false);
  return reveal ? (
    <>
      <h3>{answer}</h3>
      <div className="actions">
        <button
          className="btn"
          onClick={() => {
            correct();
            advance();
          }}
        >
          Got it
        </button>
        <button className="btn alt" onClick={advance}>
          Missed it
        </button>
      </div>
    </>
  ) : (
    <>
      <p>Say your guess out loud before you peek.</p>
      <button className="btn" onClick={() => set(true)}>
        Reveal answer
      </button>
    </>
  );
}
export function Games() {
  const [mode, set] = useState(-1);
  const [session, refresh] = useState(0);
  function restart() {
    refresh((k) => k + 1);
  }
  return (
    <Stage title="Party Games" tone={s.party}>
      {mode === -1 ? (
        <div className={s.lobby}>
          <h2>
            Pass the <em>phone.</em>
          </h2>
          <p>One screen, two or more friends. Pick a game to start.</p>
          <div className={s.lineup}>
            {games.map((name, i) => (
              <button
                key={name}
                onClick={() => set(i)}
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
            <button onClick={() => set(-1)}>
              <MoveLeft size={17} /> Other games
            </button>
            <button onClick={restart}>
              <RotateCcw size={16} /> Restart
            </button>
          </div>
          <div className={s.ticket} key={session}>
            <h2>{games[mode]}</h2>
            <p>{rules[mode]}</p>
            <Round mode={mode} restart={restart} />
          </div>
        </div>
      )}
    </Stage>
  );
}
