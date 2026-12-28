import { beforeEach, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import Apartments from "../pages/Apartments/Apartments";
import ApartmentDetails from "../pages/Apartments/ApartmentDetails";
import Login from "../pages/Authentication/Login";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  status: vi.fn(),
  post: vi.fn(),
  signIn: vi.fn(),
  fire: vi.fn(),
  user: null as null | { email: string },
}));
vi.mock("../api", () => ({
  publicApi: { get: mocks.get },
  api: { post: mocks.post, get: mocks.status },
}));
vi.mock("../Firebase/firebase.config", () => ({ auth: {} }));
vi.mock("../hooks/useAuth", () => ({ default: () => mocks }));
vi.mock("../hooks/useUserInfo", () => ({
  default: () => ({ role: "user", loading: false }),
}));
vi.mock("sweetalert2", () => ({ default: { fire: mocks.fire } }));
vi.mock("react-hot-toast", () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

const listing = {
  _id: "0123456789abcdef01234567",
  leased: false,
  apartmentNo: "A-101",
  rent: 850,
  floor: 1,
  block: "A",
};
const response = { data: listing };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.user = null;
  mocks.status.mockResolvedValue({ data: { status: null } });
  mocks.get.mockResolvedValue(response);
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

function show(path = `/apartments?block=A&unit=${listing._id}`) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/apartments" element={<Apartments />} />
        <Route path="/apartment/:id" element={<ApartmentDetails />} />
        <Route path="/login" element={<Login />} />
      </Routes>
    </MemoryRouter>,
  );
}

test("returns to the selected filtered apartment after login without applying", async () => {
  mocks.signIn.mockImplementation(async () => {
    mocks.user = { email: "demo@example.com" };
    return { user: mocks.user };
  });
  show();
  fireEvent.click(await screen.findByText("Log in to apply"));
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "demo@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "simulated" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Login" }));
  await screen.findByText("Apply for agreement");
  expect(screen.getByText("Back to apartments")).toHaveAttribute(
    "href",
    "/apartments?block=A",
  );
  expect(mocks.post).toHaveBeenCalledTimes(1);
  expect(mocks.post.mock.calls[0][0]).toBe("/users");
});

test("shows application errors inline and requires a complete application and preserves details on retry", async () => {
  mocks.user = { email: "demo@example.com" };
  mocks.post
    .mockRejectedValueOnce({ response: { data: { message: "Try later" } } })
    .mockResolvedValueOnce({ data: { insertedId: "simulated" } });
  show();
  fireEvent.click(await screen.findByText("Apply for agreement"));
  expect(mocks.post).not.toHaveBeenCalled();
  const fill = (name: string, value: string) =>
    fireEvent.change(screen.getByLabelText(name), { target: { value } });
  fill("Full legal name", "Demo Applicant");
  fill("Phone", "0123456789");
  fill("Current address", "Demo Street");
  fill(
    "First day of tenancy",
    new Date(Date.now() + 86400000).toISOString().slice(0, 10),
  );
  fill("Billing months (1-36)", "12");
  fill("Occupants (1-20)", "1");
  fireEvent.click(screen.getByText("Continue"));
  fill("Occupation", "Designer");
  fill("Employer or income source", "Demo Co");
  fill("Monthly income (USD)", "3000");
  fill("Emergency contact", "Demo Person");
  fill("Relationship", "Sibling");
  fill("Emergency phone", "0123456789");
  fireEvent.click(screen.getByText("Continue"));
  for (const label of ["National ID or passport", "Proof of income"]) {
    fireEvent.change(screen.getByLabelText(label), {
      target: {
        files: [new File(["demo"], "demo.pdf", { type: "application/pdf" })],
      },
    });
  }
  fireEvent.click(screen.getByRole("checkbox"));
  const apply = screen.getByText("Submit application");
  fireEvent.click(apply);
  expect(await screen.findByRole("alert")).toHaveTextContent("Try later");
  fireEvent.click(apply);
  await waitFor(() => expect(mocks.fire).toHaveBeenCalledOnce());
  expect(mocks.post).toHaveBeenLastCalledWith("/agreements", {
    apartmentNo: "A-101",
    application: expect.objectContaining({
      fullName: "Demo Applicant",
      consent: true,
      months: 12,
      income: 3000,
      documents: {
        identity: "data:application/pdf;base64,ZGVtbw==",
        income: "data:application/pdf;base64,ZGVtbw==",
      },
    }),
  });
  await screen.findByText("Application pending");
});

test("a failed listing request can be retried", async () => {
  mocks.get.mockRejectedValueOnce(new Error("offline"));
  show();
  fireEvent.click(await screen.findByText("Retry"));
  await screen.findByText("Log in to apply");
});

test("a direct listing link works without the catalog and blocks leased units", async () => {
  mocks.get.mockResolvedValueOnce({ data: { ...listing, leased: true } });
  show(`/apartment/${listing._id}`);
  await screen.findByText("Already leased");
  expect(screen.getByText("Rented")).toBeVisible();
  expect(
    screen.getByRole("button", { name: "Apply for lease" }),
  ).toBeDisabled();
  expect(mocks.get).toHaveBeenCalledWith(
    `/apartments/${listing._id}`,
    expect.anything(),
  );
  expect(screen.queryByText("Log in to apply")).toBeNull();
});

test("an invalid listing link does not fetch data", async () => {
  show("/apartment/not-an-id");
  await screen.findByText("Apartment not found");
  expect(mocks.get).not.toHaveBeenCalled();
});

test("an existing application prevents a duplicate submission", async () => {
  mocks.user = { email: "demo@example.com" };
  mocks.status.mockResolvedValue({ data: { status: "pending" } });
  show();
  await screen.findByText("Application pending");
  expect(screen.queryByText("Apply for agreement")).toBeNull();
  expect(mocks.post).not.toHaveBeenCalled();
});

test("a signed-in visitor selects and confirms a time without applying for a lease", async () => {
  mocks.user = { email: "demo@example.com" };
  const start = "2030-01-01T04:00:00.000Z";
  mocks.get.mockResolvedValue({
    data: { ...listing, sampleSet: "suitlease-demo-30-v1" },
  });
  mocks.status.mockImplementation(async (path: string) => ({
    data: path.endsWith("/visits") ? [start] : { status: null },
  }));
  mocks.post.mockResolvedValue({ data: { start } });
  show();
  fireEvent.click(
    await screen.findByRole("button", { name: "Schedule a visit" }),
  );
  fireEvent.click(await screen.findByRole("radio", { name: /10:00/ }));
  expect(mocks.post).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Confirm visit" }));
  await screen.findByText(/Visit booked for/);
  expect(mocks.post).toHaveBeenCalledWith(`/apartments/${listing._id}/visits`, {
    start,
  });
  expect(mocks.post).toHaveBeenCalledOnce();
});
