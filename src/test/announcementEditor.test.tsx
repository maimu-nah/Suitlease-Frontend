import { render, screen, fireEvent } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import MakeAnnouncement from "../pages/DashBoard/MakeAnnouncement";

const mocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("../api", () => ({ publicApi: { get: mocks.get }, api: { post: mocks.post } }));
const notice = { title: "Lift maintenance", description: "Use the stairs.", date: "2026-12-25" };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.get.mockResolvedValue({ data: [] });
});

async function draft() {
  render(<MakeAnnouncement />);
  await screen.findByText("No announcements published yet.");
  expect(screen.getByText("Publish announcement")).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: notice.title } });
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: notice.description } });
  expect(screen.getByRole("heading", { name: notice.title })).toBeVisible();
  fireEvent.click(screen.getByText("Publish announcement"));
}

test("confirmation is required and published notices refresh after success", async () => {
  await draft();
  fireEvent.click(screen.getByText("Cancel"));
  expect(mocks.post).not.toHaveBeenCalled();
  mocks.post.mockResolvedValue({ data: { insertedId: "example" } });
  mocks.get.mockResolvedValue({ data: [notice] });
  fireEvent.click(screen.getByText("Publish announcement"));
  fireEvent.click(screen.getByText("Confirm publication"));
  await screen.findByText("Announcement published.");
  expect(mocks.post).toHaveBeenCalledWith("/announcements", { title: notice.title, description: notice.description });
  expect(screen.getByLabelText("Title")).toHaveValue("");
  fireEvent.click(await screen.findByText(notice.title));
  expect(screen.getByText(notice.description)).toBeVisible();
});

test("failure and history refresh preserve the draft", async () => {
  await draft();
  mocks.post.mockRejectedValue(new Error("offline"));
  fireEvent.click(screen.getByText("Confirm publication"));
  await screen.findByRole("alert");
  fireEvent.click(screen.getByLabelText("Refresh published notices"));
  await screen.findByText("No announcements published yet.");
  expect(screen.getByLabelText("Message")).toHaveValue(notice.description);
});
