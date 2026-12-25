import { expect, test, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { useLocation, MemoryRouter, Routes, Route } from "react-router";
import Login from "../pages/Authentication/Login";

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(),
  signInWithGoogle: vi.fn(),
  logOut: vi.fn(),
  post: vi.fn(),
  verify: vi.fn(),
  reset: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("../Firebase/firebase.config", () => ({ auth: {} }));
vi.mock("../hooks/useAuth", () => ({ default: () => mocks }));
vi.mock("../api", () => ({ api: { post: mocks.post } }));
vi.mock("firebase/auth", () => ({
  sendEmailVerification: mocks.verify,
  sendPasswordResetEmail: mocks.reset,
}));
vi.mock("react-hot-toast", () => ({
  default: Object.assign(vi.fn(), {
    success: mocks.success,
    error: mocks.error,
  }),
}));

const user = {
  email: "tester@example.com",
  emailVerified: true,
  displayName: "Tester",
};
function mount(destination?: { pathname: string; search?: string }) {
  vi.resetAllMocks();
  render(
    <MemoryRouter
      initialEntries={[{ pathname: "/login", state: { from: destination } }]}
    >
      <Routes>
        <Route path="/dashboard/owner" element={<Destination />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<p>Dashboard reached</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

function submit() {
  fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
    target: { value: user.email },
  });
  fireEvent.change(document.querySelector('input[type="password"]')!, {
    target: { value: "simulated" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Login" }));
}

test("allows retry after a failed password and opens the dashboard on success", async () => {
  mount();
  mocks.signIn
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({ user });
  submit();
  await waitFor(() => expect(mocks.error).toHaveBeenCalled());
  expect(mocks.post).not.toHaveBeenCalled();
  submit();
  await screen.findByText("Dashboard reached");
  expect(mocks.signIn).toHaveBeenCalledWith(user.email, "simulated");
  expect(mocks.post).toHaveBeenCalledWith(
    "/users",
    expect.objectContaining({ name: "Tester" }),
  );
});

test("Google login completes account setup", async () => {
  mount();
  mocks.signInWithGoogle.mockResolvedValue({ user });
  fireEvent.click(screen.getByText("Continue with Google"));
  await screen.findByText("Dashboard reached");
  expect(mocks.post).toHaveBeenCalledTimes(1);
});

test("development login accepts unverified email without sending a link", async () => {
  mount();
  mocks.signIn.mockResolvedValue({ user: { ...user, emailVerified: false } });
  submit();
  await screen.findByText("Dashboard reached");
  expect(mocks.verify).not.toHaveBeenCalled();
  expect(mocks.logOut).not.toHaveBeenCalled();
  expect(mocks.post).toHaveBeenCalledOnce();
});

test("profile setup failure signs out and restores the login button", async () => {
  mount();
  mocks.signIn.mockResolvedValue({ user });
  mocks.post.mockRejectedValue({
    isAxiosError: true,
    response: { status: 401 },
  });
  submit();
  await waitFor(() => expect(mocks.logOut).toHaveBeenCalled());
  expect(mocks.error).toHaveBeenCalledWith(expect.stringContaining("401"));
  expect(screen.getByRole("button", { name: "Login" })).toBeEnabled();
  expect(screen.queryByText("Dashboard reached")).toBeNull();
});

test("shows and hides the password without submitting or changing it", () => {
  mount();
  const input = screen.getByLabelText("Password");
  fireEvent.change(input, { target: { value: "simulated" } });
  fireEvent.click(screen.getByRole("button", { name: "Show password" }));
  expect(input).toHaveAttribute("type", "text");
  fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
  expect(input).toHaveAttribute("type", "password");
  expect(input).toHaveValue("simulated");
  expect(mocks.signIn).not.toHaveBeenCalled();
});

function Destination() {
  return <p>{useLocation().search}</p>;
}
test("returns to the requested owner tab after authentication", async () => {
  mount({ pathname: "/dashboard/owner", search: "?view=income" });
  mocks.signIn.mockResolvedValue({ user });
  submit();
  await screen.findByText("?view=income");
});

test("ignores an external return destination", async () => {
  mount({ pathname: "//example.test" });
  mocks.signIn.mockResolvedValue({ user });
  submit();
  await screen.findByText("Dashboard reached");
});

test("requests a reset with a valid email without signing in", async () => {
  mount();
  const button = screen.getByRole("button", { name: "Forgot password?" });
  fireEvent.click(button);
  expect(mocks.reset).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: user.email },
  });
  fireEvent.click(button);
  await waitFor(() => expect(mocks.success).toHaveBeenCalled());
  expect(mocks.reset).toHaveBeenCalledWith({}, user.email);
  expect(mocks.signIn).not.toHaveBeenCalled();
});
