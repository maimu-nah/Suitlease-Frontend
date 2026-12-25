import { beforeEach, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import Register from "../pages/Authentication/Register";

const mocks = vi.hoisted(() => ({
  signInWithGoogle: vi.fn(), post: vi.fn(), createUser: vi.fn(), logOut: vi.fn(), updateProfile: vi.fn(), verify: vi.fn(),
}));
vi.mock("../api", () => ({ api: { post: mocks.post } }));
vi.mock("../Firebase/firebase.config", () => ({ auth: {} }));
vi.mock("../hooks/useAuth", () => ({ default: () => mocks }));
vi.mock("firebase/auth", () => ({ updateProfile: mocks.updateProfile, sendEmailVerification: mocks.verify }));
vi.mock("react-hot-toast", () => ({ default: { success: vi.fn(), error: vi.fn() } }));

beforeEach(() => {
  vi.resetAllMocks();
  render(<MemoryRouter initialEntries={["/register"]}>
    <Routes>
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard" element={<p>Dashboard reached</p>} />
      <Route path="/apartments" element={<p>Apartments reached</p>} />
      <Route path="/login" element={<p>Login reached</p>} />
    </Routes>
  </MemoryRouter>);
  fireEvent.change(screen.getByLabelText("Full name"), { target: { value: " Demo User " } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "demo@example.com" } });
});

function submit(password: string) {
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
}

test("creates a profile with only a display name and returns to login", async () => {
  const user = { uid: "simulated" };
  mocks.createUser.mockResolvedValue({ user });
  expect(document.querySelector('input[type="url"]')).toBeNull();
  submit("DemoPass");
  await screen.findByText("Login reached");
  expect(mocks.createUser).toHaveBeenCalledWith("demo@example.com", "DemoPass");
  expect(mocks.updateProfile).toHaveBeenCalledWith(user, { displayName: "Demo User" });
  expect(mocks.verify).not.toHaveBeenCalled();
  expect(mocks.logOut).toHaveBeenCalledOnce();
});

test("rejects weak passwords before calling Firebase", async () => {
  submit("weak");
  await screen.findByRole("alert");
  expect(mocks.createUser).not.toHaveBeenCalled();
});

test.each([["Tenant", "Apartments reached"], ["Property Owner", "Dashboard reached"]])(
  "Google signup for %s chooses a destination without setting privileges", async (choice, destination) => {
    mocks.signInWithGoogle.mockResolvedValue({ user: { email: "demo@example.com", emailVerified: true } });
    fireEvent.click(screen.getByRole("radio", { name: choice }));
    fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
    await screen.findByText(destination);
    expect(mocks.post).toHaveBeenCalledWith("/users", { name: "demo", photoURL: undefined, ...(choice === "Property Owner" ? { requestOwnership: true } : {}) });
  }
);
