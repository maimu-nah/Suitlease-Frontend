import { expect, test, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import InquiryQueue from "../pages/DashBoard/InquiryQueue";

test("filters and searches across pages and reviews the correct property after sorting", () => {
  const review = vi.fn();
  const rows = Array.from({ length: 10 }, (_, i) => ({
    reference: String(i),
    property: "House " + i,
    area: i === 9 ? "Sylhet" : "Dhaka",
    units: i + 1,
    email: "owner" + i + "@example.test",
    pending: true,
  }));
  render(<InquiryQueue rows={rows} busy={false} review={review} />);
  fireEvent.click(screen.getByText("Next"));
  expect(screen.getByText("House 9")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Single unit/ }));
  expect(screen.getByText("House 0")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Multi-unit/ }));
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "sylhet" },
  });
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByRole("link")).toHaveAttribute(
    "href",
    "mailto:owner9@example.test?subject=SuiteLease%20inquiry%3A%20House%209",
  );
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
  fireEvent.change(screen.getByRole("combobox"), {
    target: { value: "units" },
  });
  fireEvent.click(screen.getAllByText("Mark reviewed")[0]);
  expect(review).toHaveBeenCalledWith("9");
});
