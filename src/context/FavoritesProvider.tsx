import { useEffect, useRef, useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import { api } from "../api";
import useAuth from "../hooks/useAuth";
import { FavoritesContext } from "../hooks/useFavorite";

const empty: string[] = [];
type List = { uid?: string; ids: string[]; error?: boolean };

export default function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const uid = user?.uid;
  const [list, setList] = useState<List>({ ids: empty });
  const [revision, refresh] = useState(0);
  const pending = useRef(new Set<string>());
  const session = useRef<AbortController | null>(null);
  const current = list.uid === uid ? list : undefined;

  useEffect(() => {
    const controller = new AbortController();
    session.current = controller;
    const { signal } = controller;
    pending.current = new Set();
    setList({ ids: empty });
    if (uid) {
      api.get<string[]>("/favorites", { signal, expectedUid: uid }).then(({ data }) => {
        if (!Array.isArray(data)) throw Error("Invalid favorites");
        if (!signal.aborted) setList({ uid, ids: data });
      }).catch(() => {
        if (!signal.aborted) setList({ uid, ids: empty, error: true });
      });
    }
    return () => controller.abort();
  }, [uid, revision]);

  async function setFavorite(id: string, saved: boolean) {
    const signal = session.current?.signal;
    const writes = pending.current;
    if (loading || !current || !signal || signal.aborted || writes.has(id)) return false;
    if (current.error) {
      toast.error("Could not load saved apartments. Reloading your list.");
      refresh(n => n + 1);
      return false;
    }
    writes.add(id);
    try {
      if (uid) {
        const path = "/favorites/" + encodeURIComponent(id);
        if (saved) await api.put(path, {}, { signal, expectedUid: uid });
        else await api.delete(path, { signal, expectedUid: uid });
      }
      if (signal.aborted) return false;
      setList(previous => previous.uid !== uid ? previous : {
        uid, ids: saved ? [...new Set([...previous.ids, id])] : previous.ids.filter(value => value !== id),
      });
      if (!uid && saved) toast.success("Saved for this guest session only.");
      return true;
    } catch {
      if (!signal.aborted) toast.error("Could not update saved apartments. Please try again.");
      return false;
    } finally {
      writes.delete(id);
    }
  }

  return (
    <FavoritesContext.Provider value={{
      uid, ids: current?.ids ?? empty, loading: loading || !current,
      error: !!current?.error, retry: () => refresh(n => n + 1), setFavorite,
    }}>
      {children}
    </FavoritesContext.Provider>
  );
}
