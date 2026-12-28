export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function instantScrollTo(top = 0) {
  if (typeof window === "undefined") return;
  window.scrollTo({
    top,
    behavior: "instant",
  });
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

/**
 * Scroll to a hash target, respecting reduced motion and optional header offset.
 * If the target doesn't exist yet, retry after a short delay.
 *
 * @param hash - the hash without `#`, e.g. `"how-it-works"`
 * @param offset - pixels to offset from the top (e.g., for a fixed header)
 * @param retries - how many times to retry if the element is missing
 */
export function scrollToHash(
  hash: string,
  offset = 0,
  retries = 3,
): void {
  if (!hash) {
    instantScrollTo(0);
    return;
  }

  function attempt() {
    const element = document.getElementById(hash);
    if (element) {
      const scrollTop = element.offsetTop - offset;
      instantScrollTo(scrollTop);
      return;
    }
    if (retries > 0) {
      // retry after a frame
      requestAnimationFrame(attempt);
    } else {
      instantScrollTo(0);
    }
  }

  attempt();
}