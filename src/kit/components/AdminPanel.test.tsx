import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const orderMock = vi.fn();
const selectMock = vi.fn(() => ({ order: orderMock }));
const updateEqMock = vi.fn();
const updateMock = vi.fn((values: Record<string, unknown>) => ({
  eq: (col: string, val: string) => updateEqMock(values, col, val),
}));
const deleteEqMock = vi.fn();
const deleteMock = vi.fn(() => ({ eq: deleteEqMock }));
const fromMock = vi.fn(() => ({ select: selectMock, update: updateMock, delete: deleteMock }));

const mockClient = { from: fromMock };

vi.mock("../context/KitProvider", () => ({
  useAuthKitConfig: () => ({ client: mockClient, config: { roles: ["user", "mid", "admin"] } }),
}));

vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));

import { AdminPanel } from "./AdminPanel";

const profiles = [
  {
    id: "user-1",
    username: "alex",
    first_name: "Alex",
    last_name: "S",
    avatar_url: null,
    role: "admin",
    created_at: "now",
    updated_at: "now",
  },
  {
    id: "user-2",
    username: "sam",
    first_name: "Sam",
    last_name: "T",
    avatar_url: null,
    role: "user",
    created_at: "now",
    updated_at: "now",
  },
];

describe("AdminPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    orderMock.mockResolvedValue({ data: profiles, error: null });
    updateEqMock.mockResolvedValue({ error: null });
    deleteEqMock.mockResolvedValue({ error: null });
  });

  it("lists users with their role", async () => {
    render(<AdminPanel />);
    await waitFor(() => expect(screen.getByText("alex")).toBeInTheDocument());
    expect(screen.getByText("sam")).toBeInTheDocument();
  });

  it("disables the role dropdown and delete button for the current user", async () => {
    render(<AdminPanel />);
    await waitFor(() => expect(screen.getByText("alex")).toBeInTheDocument());
    expect(screen.getByLabelText("Role for alex")).toBeDisabled();
    expect(screen.getByLabelText("Delete alex")).toBeDisabled();
  });

  it("changes another user's role", async () => {
    render(<AdminPanel />);
    await waitFor(() => expect(screen.getByText("sam")).toBeInTheDocument());
    fireEvent.change(screen.getByLabelText("Role for sam"), { target: { value: "mid" } });
    await waitFor(() => expect(updateEqMock).toHaveBeenCalledWith({ role: "mid" }, "id", "user-2"));
  });

  it("deletes another user", async () => {
    render(<AdminPanel />);
    await waitFor(() => expect(screen.getByText("sam")).toBeInTheDocument());
    fireEvent.click(screen.getByLabelText("Delete sam"));
    await waitFor(() => expect(deleteEqMock).toHaveBeenCalledWith("id", "user-2"));
    await waitFor(() => expect(screen.queryByText("sam")).not.toBeInTheDocument());
  });
});
