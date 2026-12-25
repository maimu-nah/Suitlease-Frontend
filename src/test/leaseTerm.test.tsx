import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import LeaseTerm from "../pages/DashBoard/LeaseTerm";

const post = vi.hoisted(() => vi.fn());
vi.mock("../api", () => ({ api: { post } }));
vi.mock("react-hot-toast", () => ({ default: { success: vi.fn() } }));
const lease = { _id: "active", endsAt: "2090-02-01T00:00:00.000Z" };
const offer = { id: "offered", endsAt: "2091-02-01T00:00:00.000Z" };

test("owner proposes an inclusive last day later than the current lease", async () => {
  const refresh = vi.fn();
  render(<LeaseTerm lease={lease} owner onChange={refresh} />);
  expect(screen.getByText(/Lease through Jan 31, 2090/)).toBeVisible();
  fireEvent.click(screen.getByText("Offer renewal"));
  const input = screen.getByLabelText(/Last day/);
  expect(input).toHaveAttribute("min", "2090-02-01");
  fireEvent.change(input, { target: { value: "2091-01-31" } });
  fireEvent.click(screen.getByText("Send offer"));
  await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(post).toHaveBeenCalledWith("/owner/agreements/active/term", {
    until: "2091-01-31",
  });
});

test("tenant can only answer the current offer and failed responses keep it visible", async () => {
  const refresh = vi.fn();
  post.mockRejectedValueOnce(new Error());
  render(
    <LeaseTerm lease={{ ...lease, termOffer: offer }} onChange={refresh} />,
  );
  expect(screen.queryByText("Withdraw offer")).toBeNull();
  fireEvent.click(screen.getByText("Accept offer"));
  await screen.findByRole("alert");
  expect(post).toHaveBeenCalledWith("/tenant/agreements/active/term", {
    decision: "accept",
    offerId: "offered",
  });
  expect(refresh).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Decline"));
  await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(post).toHaveBeenCalledWith("/tenant/agreements/active/term", {
    decision: "decline",
    offerId: "offered",
  });
});
