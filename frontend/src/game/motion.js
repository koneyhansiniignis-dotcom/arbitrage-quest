export function prefersStill() {
  if (typeof document === "undefined") return false;
  return (
    document.documentElement.classList.contains("still") ||
    (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  );
}

export function setStill(on) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("still", on);
  try {
    localStorage.setItem("arbitrage-quest-still", on ? "1" : "0");
  } catch {
    return;
  }
}

export function loadStill() {
  try {
    const saved = localStorage.getItem("arbitrage-quest-still");
    if (saved === "1") return true;
    if (saved === "0") return false;
  } catch {
    /* ignore */
  }
  return prefersStill();
}
