import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

let mockProfileState: { profile: { role: string } | null; loading: boolean } = {
  profile: { role: "mid" },
  loading: false,
};

vi.mock("../context/KitProvider", () => ({
  useAuthKitConfig: () => ({ config: { roles: ["user", "mid", "admin"] }, client: {} }),
}));

vi.mock("../hooks/useProfile", () => ({
  useProfile: () => mockProfileState,
}));

import { RoleGate } from "./RoleGate";

describe("RoleGate", () => {
  it("renders children when the profile role meets the minimum", () => {
    mockProfileState = { profile: { role: "mid" }, loading: false };
    render(
      <RoleGate minRole="user">
        <span>secret</span>
      </RoleGate>
    );
    expect(screen.getByText("secret")).toBeInTheDocument();
  });

  it("renders the fallback when the profile role is below the minimum", () => {
    mockProfileState = { profile: { role: "user" }, loading: false };
    render(
      <RoleGate minRole="admin" fallback={<span>nope</span>}>
        <span>secret</span>
      </RoleGate>
    );
    expect(screen.getByText("nope")).toBeInTheDocument();
    expect(screen.queryByText("secret")).not.toBeInTheDocument();
  });

  it("renders nothing while loading", () => {
    mockProfileState = { profile: null, loading: true };
    const { container } = render(
      <RoleGate minRole="user">
        <span>secret</span>
      </RoleGate>
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("throws for an unknown role", () => {
    mockProfileState = { profile: { role: "mid" }, loading: false };
    expect(() =>
      render(
        <RoleGate minRole="superadmin">
          <span>secret</span>
        </RoleGate>
      )
    ).toThrow(/not one of the configured roles/);
  });
});
