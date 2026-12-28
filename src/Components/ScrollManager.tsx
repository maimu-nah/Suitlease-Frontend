import { useEffect, useRef, useLayoutEffect } from "react";
import { useLocation, useNavigation } from "react-router";
import {
  prefersReducedMotion,
  instantScrollTo,
  scrollToHash,
} from "../utils/scroll";

/**
 * Global scroll manager for the app.
 *
 * Behavior:
 * - PUSH / REPLACE (new page): instant jump to top before first paint
 * - Same-page hash links: smooth scroll to target with optional offset
 * - Cross-page hash links (e.g. /#features from another page): land on target once rendered
 * - POP (Back/Forward): restore saved scroll position for that history entry, fallback to top
 * - Saves scroll positions per history entry on scroll (rAF-throttled)
 * - Respects prefers-reduced-motion for in-page smooth scrolls
 */
export default function ScrollManager() {
  const location = useLocation();
  const navigation = useNavigation();

  // Track whether the user has interacted (scroll, wheel, touch) since the last render
  const hasUserScrolled = useRef(false);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Save scroll position on user scroll (throttled with rAF)
  useEffect(() => {
    let lastTime = 0;
    const handleScroll = (time: number) => {
      if (time - lastTime > 150) {
        // Save scroll position for this history entry
        try {
          const key = location.key;
          window.history.state!.key = key; // ensure key exists
          // Save the current scroll position
          const positionsKey = `@scroll-${key}`;
          let positions: Record<string, number> = {};
          try {
            const existing = sessionStorage.getItem(positionsKey);
            if (existing) positions = JSON.parse(existing);
          } catch {
            positions = {};
          }
          positions[key] = window.scrollY;
          sessionStorage.setItem(positionsKey, JSON.stringify(positions));
        } catch (_) {}
        lastTime = time;
      }
      // Continue throttled scroll handling
      requestAnimationFrame(handleScroll);
    };
    requestAnimationFrame(handleScroll);

    const scrollListener = () => {
      hasUserScrolled.current = true;
    };
    window.addEventListener("scroll", scrollListener, { passive: true });
    window.addEventListener("wheel", scrollListener, { passive: true });
    window.addEventListener("touchmove", scrollListener, { passive: true });

    return () => {
      window.removeEventListener("scroll", scrollListener);
      window.removeEventListener("wheel", scrollListener);
      window.removeEventListener("touchmove", scrollListener);
    };
  }, [location.key]);

  // On navigation start, reset user-interaction flag
  useEffect(() => {
    hasUserScrolled.current = false;
    // Clear any pending scroll timeout
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = null;
    }
  }, [location.key, navigation.state]);

  // ---------------------------------------------------
  // 1) New page navigation (PUSH / REPLACE)
  // ---------------------------------------------------
  useEffect(() => {
    if (navigation.state !== "idle") return; // only act on final state

    // Instant jump to top before paint
    instantScrollTo(0);

    // Reset saved position for this new entry
    try {
      const positionsKey = `@scroll-${location.key}`;
      sessionStorage.removeItem(positionsKey);
    } catch {
      // ignore
    }
  }, [navigation.state, location.key]);

  // ---------------------------------------------------
  // 2) Cross-page hash navigation
  //    e.g. clicking <Link to="/#how-it-works"> from another page
  // ---------------------------------------------------
  useEffect(() => {
    if (navigation.state !== "idle") return;

    const { hash } = location;
    if (!hash) return;

    // Cross-page hash: scroll to element once the page is rendered
    const target = hash.startsWith("#") ? hash.slice(1) : hash;
    const scrollTarget = scrollToHash.bind(null, target, 80); // 80px offset for header

    // Try immediately, then retry after layout
    scrollTarget();

    // Retry once after paint
    useLayoutEffect(() => {
      scrollTarget();
    }, []);
  }, [navigation.state, location.hash]);

  // ---------------------------------------------------
  // 3) Same-page hash navigation
  //    e.g. <a href="#features"> within the same page
  // ---------------------------------------------------
  useEffect(() => {
    if (navigation.state !== "idle") return;

    const { hash } = location;
    if (!hash) return;

    // Same-page hash: smooth scroll to target respecting reduced motion
    const scrollFunc = prefersReducedMotion()
      ? () => instantScrollTo(0)
      : () => scrollToHash(hash.slice(1), 80);

    scrollFunc();

    // Also handle via scrollIntoView for robustness
    const target = document.getElementById(hash.slice(1));
    if (target) {
      useLayoutEffect(() => {
        target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      }, []);
    }
  }, [navigation.state, location.hash]);

  // ---------------------------------------------------
  // 4) Browser Back/Forward (POP)
  // ---------------------------------------------------
  useEffect(() => {
    if (navigation.state !== "idle") return;

    // Restore saved scroll position for this history entry
    try {
      const positionsKey = `@scroll-${location.key}`;
      const stored = sessionStorage.getItem(positionsKey);
      if (stored) {
        const positions: Record<string, number> = JSON.parse(stored);
        const y = positions[location.key];
        if (typeof y === "number") {
          // Don't restore if the user has scrolled since navigation started
          if (!hasUserScrolled.current) {
            instantScrollTo(y);
          }
        }
      }
    } catch {
      // ignore
    }

    // If the position restores but content height changes later (async data),
    // correct after a short delay, but only if the user hasn't interacted.
    // We use a one-time retry that stops on user scroll.
    const retry = () => {
      if (hasUserScrolled.current) return;
      try {
        const positionsKey = `@scroll-${location.key}`;
        const stored = sessionStorage.getItem(positionsKey);
        if (stored) {
          const positions: Record<string, number> = JSON.parse(stored);
          const y = positions[location.key];
          if (typeof y === "number") {
            instantScrollTo(y);
          }
        }
      } catch {
        instantScrollTo(0);
      }
    };

    // Schedule one retry after a layout cycle, cancel if user scrolls
    scrollTimeoutRef.current = setTimeout(retry, 100);

    // Cancel retry on user scroll
    const onUserScroll = () => {
      hasUserScrolled.current = true;
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
        scrollTimeoutRef.current = null;
      }
    };
    window.addEventListener("scroll", onUserScroll, { passive: true });
    window.addEventListener("wheel", onUserScroll, { passive: true });
    window.addEventListener("touchmove", onUserScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onUserScroll);
      window.removeEventListener("wheel", onUserScroll);
      window.removeEventListener("touchmove", onUserScroll);
    };
  }, [navigation.state, location.key, hasUserScrolled.current]);

  // ---------------------------------------------------
  // 5) history.scrollRestoration = "manual"
  // ---------------------------------------------------
  useEffect(() => {
    // Set once per session
    if (typeof window !== "undefined") {
      ;(window as any).history.scrollRestoration = "manual";
    }
  }, []);

  return null;
}