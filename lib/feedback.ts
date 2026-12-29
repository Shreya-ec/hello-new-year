// A plain static export has no inbox. Don't offer delivery there.
let available: Promise<boolean> | undefined;
export function feedbackEnabled() {
  return (available ??= fetch("/feedback.json", {
    cache: "no-store",
    credentials: "omit",
  })
    .then(
      async (response) =>
        response.ok && (await response.json()).enabled === true,
    )
    .catch(() => false));
}

export async function submitFeedback(
  data:
    | { kind: "truth"; id: string; reason: string; text: string }
    | { kind: "metrics"; counts: Record<string, number> }
    | { kind: "turn" }
    | { kind: "heart"; visitor: string }
    | { kind: "note"; visitor: string; id: string; text: string },
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: controller.signal,
      keepalive: true,
      body: JSON.stringify(data),
    });
    return response.status;
  } catch {
    return 0;
  } finally {
    clearTimeout(timer);
  }
}

// This count contains no browser identifier or form data.
export async function countTurn() {
  if (await feedbackEnabled()) await submitFeedback({ kind: "turn" });
}

export function feedbackId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
