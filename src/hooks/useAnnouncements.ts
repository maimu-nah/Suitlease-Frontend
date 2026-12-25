import { useEffect, useState } from "react";
import { publicApi } from "../api";
import type { Announcement } from "../types";

const key = "suitlease_announcements_seen_at";

export function markAnnouncementsSeen(items: Announcement[]) {
  const latest = items.reduce((max, item) => {
    const time = Date.parse(item.date);
    return Number.isFinite(time) && time > max ? time : max;
  }, 0);
  if (latest > 0) localStorage.setItem(key, String(latest));
}

export function useAnnouncementInbox() {
  const [items, setItems] = useState<Announcement[]>();

  useEffect(() => {
    async function load() {
      try {
        const { data } = await publicApi.get<Announcement[]>("/announcements");
        if (!controller.signal.aborted) setItems(data);
      } catch {
        if (!controller.signal.aborted) setItems([]);
      }
    }
    const controller = new AbortController();
    void load();
    return () => controller.abort();
  }, []);

  const seen = Number(localStorage.getItem(key) || 0);
  const unseen = (items || []).filter((item) => {
    const time = Date.parse(item.date);
    return Number.isFinite(time) ? time > seen : false;
  }).length;

  return { items, unseen, ready: items !== undefined };
}
