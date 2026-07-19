import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { KitProvider, useAuthKitConfig } from "./KitProvider";
import { authKitConfig } from "../config/kit.config.example";

const fakeClient = {} as SupabaseClient;

function Consumer() {
  const { config, client } = useAuthKitConfig();
  return (
    <div>
      <span>{config.brand.name}</span>
      <span>{client === fakeClient ? "same-client" : "different-client"}</span>
    </div>
  );
}

describe("KitProvider", () => {
  it("exposes config and client to descendants", () => {
    render(
      <KitProvider config={authKitConfig} client={fakeClient}>
        <Consumer />
      </KitProvider>
    );
    expect(screen.getByText("BabIA")).toBeInTheDocument();
    expect(screen.getByText("same-client")).toBeInTheDocument();
  });

  it("throws when used outside a KitProvider", () => {
    function Broken() {
      useAuthKitConfig();
      return null;
    }
    expect(() => render(<Broken />)).toThrow("useAuthKitConfig must be used within a KitProvider");
  });
});
