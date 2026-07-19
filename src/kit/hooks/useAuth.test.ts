import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockClient = {
  auth: {
    getSession: vi.fn(),
    onAuthStateChange: vi.fn(),
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    signOut: vi.fn(),
    resetPasswordForEmail: vi.fn(),
  },
};

vi.mock("../context/KitProvider", () => ({
  useAuthKitConfig: () => ({ client: mockClient, config: {} }),
}));

import { EmailConfirmationRequiredError, useAuth } from "./useAuth";

describe("useAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockClient.auth.getSession.mockResolvedValue({ data: { session: null } });
    mockClient.auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });
  });

  it("starts loading, then resolves to no session", async () => {
    const { result } = renderHook(() => useAuth());
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
  });

  it("signUp throws EmailConfirmationRequiredError when no session comes back", async () => {
    mockClient.auth.signUp.mockResolvedValue({ data: { user: { id: "1" }, session: null }, error: null });
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await expect(
      result.current.signUp({ firstName: "Alex", lastName: "S", email: "a@b.com", password: "12345678" })
    ).rejects.toBeInstanceOf(EmailConfirmationRequiredError);
  });

  it("signIn calls signInWithPassword and throws on error", async () => {
    mockClient.auth.signInWithPassword.mockResolvedValue({ error: { message: "bad" } });
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await expect(result.current.signIn({ email: "a@b.com", password: "x" })).rejects.toEqual({
      message: "bad",
    });
    expect(mockClient.auth.signInWithPassword).toHaveBeenCalledWith({ email: "a@b.com", password: "x" });
  });
});
