import { useEffect, useState, type ReactNode } from "react";
import { FiAlertCircle, FiRefreshCw } from "react-icons/fi";
import { panelStyle } from "../pages/DashBoard/Workspace";

type AsyncState<T> =
  | { status: "loading"; data?: T }
  | { status: "ready"; data: T }
  | { status: "error"; data?: T };

export function useAsyncResource<T>(load: (signal: AbortSignal) => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<AsyncState<T>>({ status: "loading" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((prev) => ({ status: "loading", data: prev.data }));
    load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ status: "ready", data });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        // keep previous data for stale-while-revalidate display
        setState((prev) => ({ status: "error", data: prev.data, _error: error } as AsyncState<T>));
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  return {
    state,
    retry: () => setVersion((n) => n + 1),
    loading: state.status === "loading",
    error: state.status === "error",
    data: state.data,
  };
}

export function AsyncNotice({
  title,
  detail = "Check your connection and try again.",
  retry,
}: {
  title: string;
  detail?: string;
  retry?: () => void;
}) {
  return (
    <div role="alert" className={panelStyle + " text-center"}>
      <FiAlertCircle
        aria-hidden
        className="mx-auto mb-3 size-12 rounded-2xl bg-rose-50 p-3 text-rose-700"
      />
      <p className="font-semibold text-brand-navy">{title}</p>
      <p className="mt-1 text-sm text-brand-muted">{detail}</p>
      {retry && (
        <button
          type="button"
          onClick={retry}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-navy px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-ink"
        >
          <FiRefreshCw aria-hidden />
          Try again
        </button>
      )}
    </div>
  );
}

export function InlineLoadingBar({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-brand-navy/10">
      <div className="h-full w-1/3 rounded-full bg-brand-orange motion-safe:animate-pulse" />
    </div>
  );
}

export function AsyncBlock<T>({
  loading,
  error,
  data,
  skeleton,
  errorTitle,
  retry,
  children,
  keepPrevious = false,
}: {
  loading: boolean;
  error: boolean;
  data: T | undefined;
  skeleton: ReactNode;
  errorTitle: string;
  retry: () => void;
  children: (data: T, stale: boolean) => ReactNode;
  keepPrevious?: boolean;
}) {
  if (loading && (!keepPrevious || data === undefined)) return <>{skeleton}</>;
  if (error && data === undefined) {
    return <AsyncNotice title={errorTitle} retry={retry} />;
  }
  if (data === undefined) return <>{skeleton}</>;
  return (
    <div className={loading && keepPrevious ? "opacity-70 transition-opacity" : undefined}>
      {loading && keepPrevious && <InlineLoadingBar show />}
      {children(data, loading)}
    </div>
  );
}
