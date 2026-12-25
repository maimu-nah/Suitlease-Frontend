import {
  FiBell,
  FiCheck,
  FiCreditCard,
  FiFileText,
  FiHome,
  FiShield,
} from "react-icons/fi";
import { useContext, useEffect, useState } from "react";
import { api } from "../../api";
import { AuthContext } from "../../context/AuthContext";

type Item = { id: string; date: string; text: string; read: boolean };
type Inbox = { items: Item[]; unread: number };

export default function AccountUpdates({
  unreadOnly = false,
}: {
  unreadOnly?: boolean;
}) {
  const uid = useContext(AuthContext)?.user?.uid;
  const [result, setResult] = useState<{ uid: string; data?: Inbox }>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    if (!uid) return;
    const controller = new AbortController();
    api
      .get<Inbox>("/notifications", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ uid, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ uid });
      });
    return () => controller.abort();
  }, [uid, revision]);
  if (!uid)
    return unreadOnly ? (
      <p className="rounded-2xl bg-brand-ivory p-5 text-sm text-brand-muted">
        Sign in to see unread account updates.
      </p>
    ) : null;
  const current = result?.uid === uid ? result : undefined;
  const data = current?.data;
  const items = data?.items.filter((item) => !unreadOnly || !item.read) ?? [];
  async function mark(id: string) {
    setBusy(true);
    setError("");
    try {
      await api.post("/notifications/read", { id });
      refresh((n) => n + 1);
    } catch {
      setError("Could not mark this update as read.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-4">
      <h2 className="flex flex-wrap items-center gap-3 text-xl font-bold">
        <FiBell
          className="size-9 rounded-xl bg-brand-peach p-2 text-brand-rust"
          aria-hidden
        />
        Account updates {data && "· " + data.unread + " unread"}
      </h2>
      {error && <p role="alert">{error}</p>}
      {!current ? (
        <p role="status">Loading updates…</p>
      ) : !data ? (
        <p role="alert">
          Could not load account updates.{" "}
          <button className="underline" onClick={() => refresh((n) => n + 1)}>
            Retry
          </button>
        </p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-brand-line bg-brand-ivory p-8 text-center">
          <FiCheck
            className="mx-auto mb-3 text-brand-rust"
            size={22}
            aria-hidden
          />
          <p className="font-semibold">
            {unreadOnly ? "You?re all caught up" : "No account updates yet"}
          </p>
        </div>
      ) : (
        items.map((item) => {
          const Icon = item.id.startsWith("payment:")
            ? FiCreditCard
            : item.id.startsWith("lease:")
              ? FiFileText
              : item.id.startsWith("listing:")
                ? FiHome
                : FiShield;
          return (
            <article
              key={item.id}
              className={
                "flex flex-wrap items-center gap-3 rounded-2xl border p-4 sm:gap-4 " +
                (item.read
                  ? "border-brand-line bg-white"
                  : "border-brand-orange/25 bg-brand-peach/45")
              }
            >
              <Icon
                aria-hidden
                className="size-10 shrink-0 rounded-xl bg-white p-2.5 text-brand-rust ring-1 ring-brand-line"
              />
              <div className="min-w-0 flex-1 basis-36 wrap-anywhere">
                <p className={item.read ? "" : "font-semibold"}>{item.text}</p>
                <time dateTime={item.date} className="text-sm text-brand-muted">
                  {new Date(item.date).toLocaleString()}
                </time>
              </div>
              {!item.read && (
                <button
                  className="min-h-10 rounded-full border border-brand-line bg-white px-3 text-xs font-semibold hover:border-brand-rust hover:text-brand-rust disabled:opacity-50"
                  disabled={busy}
                  onClick={() => mark(item.id)}
                >
                  Mark as read
                </button>
              )}
            </article>
          );
        })
      )}
    </section>
  );
}
