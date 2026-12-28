import BrandLogo from "./BrandLogo";
import { SkeletonBlock } from "./Skeleton";

export default function LoadingPage({
  label = "Opening SuiteLease",
  embedded = false,
}) {
  if (embedded) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-live="polite"
        className="min-h-56 rounded-2xl border border-brand-line bg-white p-6 text-brand-navy shadow-sm"
      >
        <span className="sr-only">{label}</span>
        <div aria-hidden="true" className="space-y-5">
          <div className="flex items-center gap-4">
            <SkeletonBlock className="size-11 rounded-2xl" />
            <div className="min-w-0 flex-1">
              <SkeletonBlock className="h-4 w-40 max-w-full" />
              <SkeletonBlock className="mt-2 h-3 w-64 max-w-full" />
            </div>
            <SkeletonBlock className="hidden h-9 w-28 rounded-full sm:block" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <SkeletonBlock key={index} className="h-20 rounded-2xl" />
            ))}
          </div>
          <div className="space-y-3">
            {[0, 1, 2].map((index) => (
              <SkeletonBlock key={index} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="grid min-h-dvh place-items-center bg-brand-ivory text-brand-navy motion-safe:animate-[fade-up_.2s_ease-out]"
    >
      <div className="flex flex-col items-center gap-5 px-5 py-10">
        <BrandLogo />
        <span aria-hidden="true" className="flex h-9 items-end gap-1.5">
          {[16, 28, 36, 22, 14].map((height, index) => (
            <span
              key={index}
              className={
                "w-2 rounded-sm motion-safe:animate-pulse " +
                (index === 2 ? "bg-brand-orange" : "bg-brand-navy")
              }
              style={{ height, animationDelay: index * 140 + "ms" }}
            />
          ))}
        </span>
        <span className="text-sm font-medium text-brand-muted">{label}</span>
      </div>
    </div>
  );
}

export function AccessRetry({ retry }: { retry: () => void }) {
  return (
    <div
      role="alert"
      className="grid min-h-dvh place-content-center justify-items-center gap-4 bg-brand-ivory px-6 text-center text-brand-navy"
    >
      <BrandLogo />
      <h1 className="font-heading text-xl">We couldn't check your access</h1>
      <p className="text-sm text-brand-muted">
        Check your connection and try again.
      </p>
      <button
        onClick={retry}
        className="rounded-full bg-brand-navy px-6 py-3 text-sm font-medium text-white hover:bg-brand-ink"
      >
        Try again
      </button>
    </div>
  );
}
