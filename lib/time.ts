export function target(zone?: string) {
  if (!zone) return new Date(2027, 0, 1).getTime();
  const utc = Date.UTC(2027, 0, 1);
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  });
  let guess = utc;
  for (let i = 0; i < 2; i++) {
    const p = Object.fromEntries(
      format.formatToParts(guess).map((v) => [v.type, Number(v.value)]),
    );
    guess +=
      utc - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  }
  return guess;
}
export function remaining(end: number, now: number) {
  // Until midnight the final partial second must still read 01.
  const n = Math.max(0, Math.ceil((end - now) / 1000));
  return [
    Math.floor(n / 86400),
    Math.floor(n / 3600) % 24,
    Math.floor(n / 60) % 60,
    n % 60,
  ].map((v) => String(v).padStart(2, "0"));
}
