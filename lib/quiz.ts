export function winner(answers: number[]) {
  const totals = Array(6).fill(0);
  for (const n of answers) totals[n]++;
  return answers.findLast((n) => totals[n] === Math.max(...totals)) ?? 0;
}
