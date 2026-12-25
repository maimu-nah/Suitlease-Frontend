import { useEffect, useState } from "react";
import { publicApi } from "../../api";
import type { Announcement as AnnouncementType } from "../../types";
import { markAnnouncementsSeen } from "../../hooks/useAnnouncements";

const Announcement = () => {
  const [announcements, setAnnouncements] = useState<AnnouncementType[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    publicApi
      .get<AnnouncementType[]>("/announcements")
      .then(({ data }) => {
        setAnnouncements(data);
        markAnnouncementsSeen(data);
      })
      .catch(() => setFailed(true));
  }, []);

  if (failed) return <p role="alert">Could not load announcements.</p>;
  return (
    <div className="space-y-4">
      {!announcements.length && <p>No announcements yet.</p>}
      {announcements.map((a) => (
        <article key={a._id || a.date + a.title} className="rounded-2xl border border-brand-line bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h3 className="text-lg font-semibold wrap-anywhere">{a.title}</h3>
            <small className="text-sm text-gray-500">
              {new Date(a.date).toLocaleDateString()}
            </small>
          </div>
          <p className="mt-2 text-sm leading-6 whitespace-pre-wrap text-brand-muted wrap-anywhere">{a.description}</p>
        </article>
      ))}
    </div>
  );
};

export default Announcement;
