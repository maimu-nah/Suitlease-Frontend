import { test, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import Announcement from "../pages/DashBoard/Announcement";
import Notifications from "../pages/DashBoard/Notifications";
import Workspace from "../pages/DashBoard/Workspace";
import { useAnnouncementInbox } from "../hooks/useAnnouncements";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../api", () => ({ publicApi: { get } }));

afterEach(() => localStorage.clear());

function Probe() {
  const { unseen, ready } = useAnnouncementInbox();
  return <div>{ready ? `unseen:${unseen}` : "loading"}</div>;
}

test("announcement view marks announcements as seen", async () => {
  get.mockResolvedValueOnce({ data: [{ _id: "1", title: "Hello", description: "Body", date: "2026-05-13T10:00:00Z" }] });
  render(<MemoryRouter><Announcement /></MemoryRouter>);
  await screen.findByText("Hello");
  expect(localStorage.getItem("suitlease_announcements_seen_at")).toBe(String(Date.parse("2026-05-13T10:00:00Z")));
});

test("unseen count reflects announcements newer than last seen", async () => {
  localStorage.setItem("suitlease_announcements_seen_at", String(Date.parse("2026-05-13T10:00:00Z")));
  get.mockResolvedValueOnce({ data: [
    { _id: "1", title: "Old", description: "old", date: "2026-05-13T10:00:00Z" },
    { _id: "2", title: "New", description: "new", date: "2026-05-14T10:00:00Z" },
  ] });
  render(<MemoryRouter><Probe /></MemoryRouter>);
  expect(await screen.findByText("unseen:1")).toBeInTheDocument();
});

test("notifications page lists announcements and marks them seen", async () => {
  get.mockResolvedValueOnce({ data: [{ _id: "1", title: "Notice", description: "Details", date: "2026-05-14T10:00:00Z" }] });
  render(<MemoryRouter><Notifications /></MemoryRouter>);
  await screen.findByText("Notice");
  expect(localStorage.getItem("suitlease_announcements_seen_at")).toBe(String(Date.parse("2026-05-14T10:00:00Z")));
});

test("workspace header shows a notification badge for unseen announcements", async () => {
  localStorage.setItem("suitlease_announcements_seen_at", String(Date.parse("2026-05-13T10:00:00Z")));
  get.mockResolvedValueOnce({ data: [
    { _id: "1", title: "Old", description: "old", date: "2026-05-13T10:00:00Z" },
    { _id: "2", title: "New", description: "new", date: "2026-05-14T10:00:00Z" },
  ] });
  render(
    <MemoryRouter>
      <Workspace workspace="Admin" tabs={[["", "Overview", () => null]] as never} active="" href={() => "/dashboard/admin"} title="Overview" switchTo="/" switchLabel="View website">
        <p>Content</p>
      </Workspace>
    </MemoryRouter>,
  );
  const bell = await screen.findByRole("link", { name: "Notifications (1 new)" });
  expect(bell.getAttribute("href")).toBe("/notifications");
});
