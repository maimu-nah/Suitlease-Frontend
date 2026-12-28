import type { CSSProperties, ReactNode } from "react";

type BlockProps = {
  className?: string;
  style?: CSSProperties;
};

export function SkeletonBlock({ className = "", style }: BlockProps) {
  return (
    <span
      aria-hidden="true"
      className={
        "block rounded-xl bg-brand-navy/[.06] motion-safe:animate-pulse " +
        className
      }
      style={style}
    />
  );
}

export function SkeletonText({
  lines = 3,
  className = "",
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={"grid gap-2 " + className}>
      {Array.from({ length: lines }, (_, index) => (
        <SkeletonBlock
          key={index}
          className={
            "h-3 " + (index === lines - 1 && lines > 1 ? "w-2/3" : "w-full")
          }
        />
      ))}
    </div>
  );
}

export function SkeletonStatus({
  label = "Loading…",
  className = "",
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function SkeletonStat() {
  return (
    <div className="min-w-0 rounded-[1.35rem] border border-brand-navy/10 bg-white p-4 shadow-[0_5px_22px_rgba(15,36,72,.035)] sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <SkeletonBlock className="h-3 w-24" />
        <SkeletonBlock className="size-9 rounded-xl" />
      </div>
      <SkeletonBlock className="mt-5 h-8 w-24" />
      <SkeletonBlock className="mt-3 h-3 w-32" />
    </div>
  );
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="rounded-2xl border border-brand-navy/10 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <SkeletonBlock className="size-12 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <SkeletonBlock className="h-4 w-40 max-w-full" />
          <SkeletonBlock className="mt-2 h-3 w-56 max-w-full" />
        </div>
        <SkeletonBlock className="hidden h-8 w-24 rounded-full sm:block" />
      </div>
      <div className="mt-5">
        <SkeletonText lines={lines} />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-brand-line bg-white">
      <div className="hidden gap-4 border-b border-brand-line bg-brand-ivory/70 px-5 py-3 sm:grid sm:grid-cols-[1.4fr_.8fr_.8fr_auto]">
        {Array.from({ length: 4 }, (_, index) => (
          <SkeletonBlock key={index} className="h-3 w-20" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="grid gap-3 border-b border-brand-line/70 px-5 py-4 last:border-b-0 sm:grid-cols-[1.4fr_.8fr_.8fr_auto] sm:items-center"
        >
          <div className="flex items-center gap-3">
            <SkeletonBlock className="size-10 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <SkeletonBlock className="h-3.5 w-36 max-w-full" />
              <SkeletonBlock className="mt-2 h-3 w-48 max-w-full" />
            </div>
          </div>
          <SkeletonBlock className="h-7 w-24 rounded-full" />
          <SkeletonBlock className="h-3 w-28" />
          <SkeletonBlock className="h-9 w-28 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonChart() {
  return (
    <div className="mt-7 grid grid-cols-6 gap-1 sm:gap-3">
      {[45, 70, 52, 90, 62, 78].map((height, index) => (
        <div key={index} className="min-w-0 text-center">
          <div className="flex h-48 flex-col items-center justify-end border-b border-brand-line bg-[repeating-linear-gradient(to_top,transparent_0_47px,#f1f2f5_47px_48px)]">
            <SkeletonBlock className="mb-2 h-3 w-10" />
            <SkeletonBlock
              className="w-2/3 max-w-12 rounded-t-lg"
              style={{ height }}
            />
          </div>
          <SkeletonBlock className="mx-auto mt-3 h-3 w-10" />
        </div>
      ))}
    </div>
  );
}
