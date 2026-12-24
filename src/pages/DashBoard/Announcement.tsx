import { publicApi } from "../../api";
import { useEffect, useState } from "react";
import { Announcement as AnnouncementType } from "../../types";

const Announcement = () => {
  const [announcements, setAnnouncements] = useState<AnnouncementType[]>([]);

  const [failed, setFailed] = useState(false);
  useEffect(() => {
    publicApi.get("/announcements")
      .then(({ data }) => setAnnouncements(data))
      .catch(() => setFailed(true));
  }, []);

  if (failed) return <p>Could not load announcements.</p>;
  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-4">Announcements</h2>
      <ul className="space-y-4">
        {announcements.map((a) => (
          <li key={a._id} className="p-4 border rounded shadow">
            <h3 className="text-lg font-semibold">{a.title}</h3>
            <p>{a.description}</p>
            <small className="text-gray-500">
              {new Date(a.date).toLocaleDateString()}
            </small>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Announcement;

