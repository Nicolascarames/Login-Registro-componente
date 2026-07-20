import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockUser = { id: "user-1", email: "alex@example.com" };

vi.mock("./useAuth", () => ({
  useAuth: () => ({ user: mockUser }),
}));

const singleMock = vi.fn();
const updateEqMock = vi.fn();
const insertSingleMock = vi.fn();
const insertMock = vi.fn((values: Record<string, unknown>) => ({
  select: () => ({ single: () => insertSingleMock(values) }),
}));
const fromMock = vi.fn(() => ({
  select: () => ({ eq: () => ({ single: singleMock }) }),
  update: (values: Record<string, unknown>) => ({
    eq: (col: string, val: string) => updateEqMock(values, col, val),
  }),
  insert: insertMock,
}));

const uploadMock = vi.fn();
const getPublicUrlMock = vi.fn();
const storageFromMock = vi.fn(() => ({ upload: uploadMock, getPublicUrl: getPublicUrlMock }));
const updateUserMock = vi.fn();

const mockClient = {
  from: fromMock,
  storage: { from: storageFromMock },
  auth: { updateUser: updateUserMock },
};

vi.mock("../context/KitProvider", () => ({
  useAuthKitConfig: () => ({ client: mockClient, config: { storageBucket: "acme-avatars" } }),
}));

import { useProfile } from "./useProfile";

describe("useProfile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    singleMock.mockResolvedValue({
      data: {
        id: "user-1",
        username: "alex",
        first_name: "Alex",
        last_name: "S",
        avatar_url: null,
        role: "user",
        created_at: "now",
        updated_at: "now",
      },
      error: null,
    });
    updateEqMock.mockResolvedValue({ error: null });
    uploadMock.mockResolvedValue({ error: null });
    getPublicUrlMock.mockReturnValue({ data: { publicUrl: "https://cdn/acme-avatars/user-1/avatar.png" } });
    updateUserMock.mockResolvedValue({ error: null });
  });

  it("loads the profile for the current user", async () => {
    const { result } = renderHook(() => useProfile());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.profile?.username).toBe("alex");
  });

  it("updateUsername updates the row and local state", async () => {
    const { result } = renderHook(() => useProfile());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await result.current.updateUsername("newname");
    expect(updateEqMock).toHaveBeenCalledWith({ username: "newname" }, "id", "user-1");
    await waitFor(() => expect(result.current.profile?.username).toBe("newname"));
  });

  it("uploadAvatar uploads the file and stores the public URL", async () => {
    const { result } = renderHook(() => useProfile());
    await waitFor(() => expect(result.current.loading).toBe(false));
    const file = new File(["x"], "photo.png", { type: "image/png" });
    await result.current.uploadAvatar(file);
    expect(uploadMock).toHaveBeenCalled();
    await waitFor(() =>
      expect(result.current.profile?.avatar_url).toBe("https://cdn/acme-avatars/user-1/avatar.png")
    );
  });

  it("changeEmail calls auth.updateUser", async () => {
    const { result } = renderHook(() => useProfile());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await result.current.changeEmail("new@x.com");
    expect(updateUserMock).toHaveBeenCalledWith({ email: "new@x.com" });
  });

  it("self-provisions a profile row when the account has none here yet (shared auth.users, first login on this app)", async () => {
    singleMock.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST116", message: "Cannot coerce the result to a single JSON object" },
    });
    insertSingleMock.mockResolvedValue({
      data: {
        id: "user-1",
        username: "alex_user-1",
        first_name: null,
        last_name: null,
        avatar_url: null,
        role: "user",
        created_at: "now",
        updated_at: "now",
      },
      error: null,
    });

    const { result } = renderHook(() => useProfile());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(insertMock).toHaveBeenCalledWith({ id: "user-1", username: "alex_user-1" });
    expect(result.current.error).toBeNull();
    expect(result.current.profile?.username).toBe("alex_user-1");
  });
});
