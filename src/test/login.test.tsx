import { beforeEach, expect, test, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router";
import Login from "../pages/Authentication/Login";

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(), signInWithGoogle: vi.fn(), logOut: vi.fn(),
  post: vi.fn(), verify: vi.fn(), error: vi.fn(),
}));
vi.mock("../Firebase/firebase.config", () => ({ auth: {} }));
vi.mock("../hooks/useAuth", () => ({ default: () => mocks }));
vi.mock("../api", () => ({ api: { post: mocks.post } }));
vi.mock("firebase/auth", () => ({ sendEmailVerification: mocks.verify }));
vi.mock("react-hot-toast", () => ({
  default: Object.assign(vi.fn(), { success: vi.fn(), error: mocks.error }),
}));

const user = { email: "tester@example.com", emailVerified: true, displayName: "Tester" };
beforeEach(() => {
  vi.resetAllMocks();
  render(<MemoryRouter initialEntries={["/login"]}>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<p>Dashboard reached</p>} />
    </Routes>
  </MemoryRouter>);
});

function submit() {
  fireEvent.change(screen.getByPlaceholderText("you@example.com"), { target: { value: user.email } });
  fireEvent.change(document.querySelector('input[type="password"]')!, { target: { value: "simulated" } });
  fireEvent.click(screen.getByRole("button", { name: "Login" }));
}

test("allows retry after a failed password and opens the dashboard on success", async () => {
  mocks.signIn.mockRejectedValueOnce(new Error()).mockResolvedValueOnce({ user });
  submit();
  await waitFor(() => expect(mocks.error).toHaveBeenCalled());
  expect(mocks.post).not.toHaveBeenCalled();
  submit();
  await screen.findByText("Dashboard reached");
  expect(mocks.signIn).toHaveBeenCalledWith(user.email, "simulated");
  expect(mocks.post).toHaveBeenCalledWith("/users", expect.objectContaining({ name: "Tester" }));
});

test("Google login completes account setup", async () => {
  mocks.signInWithGoogle.mockResolvedValue({ user });
  fireEvent.click(screen.getByText("Continue with Google"));
  await screen.findByText("Dashboard reached");
  expect(mocks.post).toHaveBeenCalledTimes(1);
});

test("development login accepts unverified email without sending a link", async () => {
  mocks.signIn.mockResolvedValue({ user: { ...user, emailVerified: false } });
  submit();
  await screen.findByText("Dashboard reached");
  expect(mocks.verify).not.toHaveBeenCalled();
  expect(mocks.logOut).not.toHaveBeenCalled();
  expect(mocks.post).toHaveBeenCalledOnce();
});

test("profile setup failure signs out and restores the login button", async () => {
  mocks.signIn.mockResolvedValue({ user });
  mocks.post.mockRejectedValue({ isAxiosError: true, response: { status: 401 } });
  submit();
  await waitFor(() => expect(mocks.logOut).toHaveBeenCalled());
  expect(mocks.error).toHaveBeenCalledWith(expect.stringContaining("401"));
  expect(screen.getByRole("button", { name: "Login" })).toBeEnabled();
  expect(screen.queryByText("Dashboard reached")).toBeNull();
});

test("shows and hides the password without submitting or changing it", () => {
  const input = screen.getByLabelText("Password");
  fireEvent.change(input, { target: { value: "simulated" } });
  fireEvent.click(screen.getByRole("button", { name: "Show password" }));
  expect(input).toHaveAttribute("type", "text");
  fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
  expect(input).toHaveAttribute("type", "password");
  expect(input).toHaveValue("simulated");
  expect(mocks.signIn).not.toHaveBeenCalled();
});
