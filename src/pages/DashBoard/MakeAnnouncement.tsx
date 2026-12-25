import React, { useState } from "react";
import { api as axios } from "../../api";
import { toast } from "react-hot-toast";

const MakeAnnouncement = () => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!title.trim() || !description.trim()) {
      toast.error("All fields are required");
      return;
    }

    try {
      const res = await axios.post("/announcements", {
        title,
        description,
      });

      if (res.data?.result?.insertedId) {
        toast.success("Announcement posted successfully!");
        setTitle("");
        setDescription("");
      } else {
        toast.error("Something went wrong");
      }
    } catch {
      toast.error("Failed to post announcement");
    }
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-2">New announcement</h2>
      <p className="mb-6 text-sm text-brand-muted">
        Published notices are visible to everyone. Leave out personal
        information.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
        <div>
          <label
            htmlFor="announcement-title"
            className="block mb-1 font-medium"
          >
            Title
          </label>
          <input
            id="announcement-title"
            maxLength={200}
            type="text"
            className="input input-bordered w-full"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter announcement title"
            required
          />
        </div>

        <div>
          <label
            htmlFor="announcement-description"
            className="block mb-1 font-medium"
          >
            Description
          </label>
          <textarea
            id="announcement-description"
            maxLength={5000}
            className="textarea textarea-bordered w-full"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enter description"
            required
          />
        </div>

        <button
          type="submit"
          className="rounded-full bg-brand-navy px-5 py-3 text-sm font-medium text-white"
        >
          Post Announcement
        </button>
      </form>
    </div>
  );
};

export default MakeAnnouncement;
