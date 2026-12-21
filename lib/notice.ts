export function notice(detail: string) {
  window.dispatchEvent(new CustomEvent("notice", { detail }));
}
