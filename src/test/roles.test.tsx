import { expect, test, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import useUserInfo from "../hooks/useUserInfo";

const { get, account } = vi.hoisted(() => ({
  get: vi.fn(), account: { user: { uid: "first", email: "tester@example.com", emailVerified: false }, loading: false },
}));
vi.mock("../hooks/useAuth", () => ({ default: () => account }));
vi.mock("../api", () => ({ api: { get } }));

test("drops the previous role immediately and denies access on a failed lookup", async () => {
  get.mockResolvedValueOnce({ data: { role: "admin" } }).mockRejectedValueOnce(new Error());
  const { result, rerender } = renderHook(useUserInfo);
  await waitFor(() => expect(result.current.role).toBe("admin"));
  account.user = { uid: "second", email: "tester@example.com", emailVerified: false };
  rerender();
  expect(result.current).toEqual({ role: null, loading: true });
  await waitFor(() => expect(result.current).toEqual({ role: null, loading: false }));
});

test("owner approval coexists with an active tenant membership", async () => {
  get.mockResolvedValueOnce({ data: { role: "member", ownerStatus: "approved" } });
  const { result } = renderHook(useUserInfo);
  await waitFor(() => expect(result.current).toEqual({
    role: "member", ownerStatus: "approved", loading: false,
  }));
});
