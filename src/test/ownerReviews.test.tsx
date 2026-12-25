import { expect, test, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { OwnerReviews } from "../pages/DashBoard/OwnerAccess";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("../api", () => ({ api }));

function applicant(status: string, name: string) {
  return { name, email: name + "@example.test", ownership: {
    status, reference: name, requestedAt: "2026-12-01T00:00:00Z",
  } };
}

test("owner search, status filters and pagination work together", async () => {
  api.get.mockResolvedValue({data: [
    ...Array.from({length: 8}, (_, i) => applicant("approved", "Owner" + i)),
    applicant("pending", "First"),
  ]});
  render(<OwnerReviews />);
  await screen.findByText("First");
  fireEvent.click(screen.getByLabelText("Next page"));
  expect(screen.getByText("Owner7")).toBeVisible();
  fireEvent.click(screen.getByRole("button", {name: /Pending/}));
  expect(screen.getByText("First")).toBeVisible();
  expect(screen.queryByText("Owner7")).toBeNull();
  fireEvent.change(screen.getByRole("searchbox"), {target:{value:"owner7@"}});
  fireEvent.click(screen.getByText("Show all"));
  expect(screen.getByText("Owner7")).toBeVisible();
  expect(screen.queryByText("First")).toBeNull();
});

test.each([
  ["pending","Approve","approved"],
  ["pending","Decline","rejected"],
  ["approved","Revoke access","revoked"],
  ["revoked","Restore access","approved"],
])("from %s, %s needs explicit confirmation", async (status, label, decision) => {
  api.post.mockClear().mockResolvedValue({});
  api.get.mockResolvedValueOnce({data:[applicant(status,"Taylor")]}).mockResolvedValue({data:[]});
  render(<OwnerReviews />);
  fireEvent.click(await screen.findByText(label));
  fireEvent.click(screen.getByText("Cancel"));
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText(label));
  fireEvent.click(screen.getByText("Confirm"));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith("/owner-access/review", {reference:"Taylor", decision}));
  await screen.findByText("No owner requests yet");
});
