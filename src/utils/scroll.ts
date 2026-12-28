export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function smoothScrollTo(top = 0) {
  if (typeof window === "undefined") return;
  window.scrollTo({
    top,
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });
}

export function smoothScrollToId(id: string) {
  if (typeof document === "undefined") return;
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "start",
  });
  // Move focus for keyboard/screen-reader users when possible.
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  (target as HTMLElement).focus?.({ preventScroll: true });
}
