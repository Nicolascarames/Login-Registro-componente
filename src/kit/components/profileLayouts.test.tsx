import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../hooks/useProfile", () => ({
  useProfile: () => ({
    profile: null,
    loading: true,
    error: null,
    updateUsername: vi.fn(),
    uploadAvatar: vi.fn(),
    changeEmail: vi.fn(),
    refresh: vi.fn(),
  }),
}));

import { ProfilePage } from "./ProfilePage";
import { ProfileModal } from "./ProfileModal";
import { ProfileDrawer } from "./ProfileDrawer";

describe("ProfilePage", () => {
  it("renders the page title and the shared ProfileForm", () => {
    render(<ProfilePage />);
    expect(screen.getByText("Your profile")).toBeInTheDocument();
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
  });
});

describe("ProfileModal", () => {
  it("calls onClose when the close button is clicked", () => {
    const onClose = vi.fn();
    render(<ProfileModal onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("ProfileDrawer", () => {
  it("calls onClose when the close button is clicked", () => {
    const onClose = vi.fn();
    render(<ProfileDrawer onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(onClose).toHaveBeenCalled();
  });
});
