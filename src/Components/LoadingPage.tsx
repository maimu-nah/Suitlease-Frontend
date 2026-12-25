import BrandLogo from "./BrandLogo";

export default function LoadingPage({
  label = "Opening SuiteLease",
  embedded = false,
}) {
  return (
    <div
      role="status"
      className={
        "grid place-items-center bg-brand-ivory text-brand-navy " +
        (embedded
          ? "min-h-56 rounded-2xl border border-brand-line"
          : "min-h-dvh")
      }
    >
      <div className="flex flex-col items-center gap-5 px-5 py-10">
        {!embedded && <BrandLogo />}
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
