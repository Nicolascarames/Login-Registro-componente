import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const updateUsernameMock = vi.fn();
const uploadAvatarMock = vi.fn();
const changeEmailMock = vi.fn();

const baseProfile = {
  id: "user-1",
  username: "alex",
  first_name: "Alex",
  last_name: "S",
  avatar_url: null,
  role: "user",
  created_at: "now",
  updated_at: "now",
};

let mockState: { profile: typeof baseProfile | null; loading: boolean; error: string | null } = {
  profile: baseProfile,
  loading: false,
  error: null,
};

vi.mock("../hooks/useProfile", () => ({
  useProfile: () => ({
    ...mockState,
    updateUsername: updateUsernameMock,
    uploadAvatar: uploadAvatarMock,
    changeEmail: changeEmailMock,
    refresh: vi.fn(),
  }),
}));

import { ProfileForm } from "./ProfileForm";

describe("ProfileForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState = { profile: baseProfile, loading: false, error: null };
    updateUsernameMock.mockResolvedValue(undefined);
    uploadAvatarMock.mockResolvedValue(undefined);
    changeEmailMock.mockResolvedValue(undefined);
  });

  it("shows a loading state while the profile loads", () => {
    mockState = { profile: null, loading: true, error: null };
    render(<ProfileForm />);
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
  });

  it("shows the error instead of an infinite loading spinner when the fetch fails", () => {
    mockState = { profile: null, loading: false, error: "permission denied" };
    render(<ProfileForm />);
    expect(screen.getByText(/permission denied/i)).toBeInTheDocument();
    expect(screen.queryByText(/^Loading/i)).not.toBeInTheDocument();
  });

  it("renders the current username and role", () => {
    render(<ProfileForm />);
    expect(screen.getByDisplayValue("alex")).toBeInTheDocument();
    expect(screen.getByText("user")).toBeInTheDocument();
  });

  it("saves a new username", async () => {
    render(<ProfileForm />);
    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "newname" } });
    fireEvent.click(screen.getByTestId("profile-save-username"));
    await waitFor(() => expect(updateUsernameMock).toHaveBeenCalledWith("newname"));
  });

  it("uploads a new avatar file", async () => {
    render(<ProfileForm />);
    const file = new File(["x"], "photo.png", { type: "image/png" });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(uploadAvatarMock).toHaveBeenCalledWith(file));
  });

  it("reveals the email form and submits a new email", async () => {
    render(<ProfileForm />);
    fireEvent.click(screen.getByTestId("profile-edit-email"));
    fireEvent.change(screen.getByLabelText("New email"), { target: { value: "new@x.com" } });
    fireEvent.click(screen.getByTestId("profile-save-email"));
    await waitFor(() => expect(changeEmailMock).toHaveBeenCalledWith("new@x.com"));
  });
});
