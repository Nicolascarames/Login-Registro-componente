import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: {}, from: () => ({}), storage: { from: () => ({}) } }),
}));

vi.mock("./kit/hooks/useAuth", () => ({
  useAuth: () => ({
    user: null,
    session: null,
    loading: false,
    signOut: vi.fn(),
    signIn: vi.fn(),
    signUp: vi.fn(),
    resetPassword: vi.fn(),
  }),
  EmailConfirmationRequiredError: class EmailConfirmationRequiredError extends Error {},
}));

import App from "./App";
import { authKitConfig } from "./kit/config/kit.config.example";

describe("App", () => {
  it("shows the AuthCard login form when signed out", () => {
    render(<App />);
    expect(screen.getAllByText(authKitConfig.auth.texts.loginTitle).length).toBeGreaterThan(0);
  });
});
