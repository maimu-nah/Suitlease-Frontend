import { useEffect, useState } from "react";
import { FiArrowUp } from "react-icons/fi";
import { smoothScrollTo } from "../utils/scroll";

export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function onScroll() {
      setVisible(window.scrollY > 500);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;
  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => smoothScrollTo(0)}
      className="fixed right-5 bottom-5 z-30 grid size-11 place-items-center rounded-full border border-brand-line bg-white/95 text-brand-navy shadow-lg backdrop-blur transition hover:-translate-y-0.5 hover:border-brand-rust hover:text-brand-rust motion-safe:animate-[fade-up_.18s_ease-out]"
    >
      <FiArrowUp aria-hidden />
    </button>
  );
}
