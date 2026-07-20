import { beforeEach, describe, expect, it, vi } from "vitest";

const createClientMock = vi.fn((..._args: unknown[]) => ({ mocked: true }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: (...args: unknown[]) => createClientMock(...args),
}));

import { createAuthKitClient } from "./supabaseClient";

describe("createAuthKitClient", () => {
  beforeEach(() => {
    createClientMock.mockClear();
  });

  it("creates a plain client for the public schema", () => {
    createAuthKitClient({ url: "https://x.supabase.co", anonKey: "anon-key", schema: "public" });
    expect(createClientMock).toHaveBeenCalledWith("https://x.supabase.co", "anon-key", undefined);
  });

  it("passes db.schema for a custom schema", () => {
    createAuthKitClient({ url: "https://x.supabase.co", anonKey: "anon-key", schema: "acme" });
    expect(createClientMock).toHaveBeenCalledWith("https://x.supabase.co", "anon-key", {
      db: { schema: "acme" },
    });
  });
});
