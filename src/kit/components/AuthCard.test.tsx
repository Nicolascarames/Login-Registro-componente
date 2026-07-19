import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { authKitConfig } from "../config/kit.config.example";
import type { AuthKitConfig } from "../types";

let currentConfig: AuthKitConfig = authKitConfig;
const signInMock = vi.fn();
const signUpMock = vi.fn();
const resetPasswordMock = vi.fn();

vi.mock("../context/KitProvider", () => ({
  useAuthKitConfig: () => ({ config: currentConfig, client: {} }),
}));

vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({ signIn: signInMock, signUp: signUpMock, resetPassword: resetPasswordMock }),
  EmailConfirmationRequiredError: class EmailConfirmationRequiredError extends Error {},
}));

import { AuthCard } from "./AuthCard";

describe("AuthCard", () => {
  const t = authKitConfig.auth.texts;

  beforeEach(() => {
    vi.clearAllMocks();
    currentConfig = authKitConfig;
    signInMock.mockResolvedValue(undefined);
  });

  it("renders the login form by default with the configured title", () => {
    render(<AuthCard />);
    expect(screen.getAllByText(t.loginTitle).length).toBeGreaterThan(0);
  });

  it("switches to signup and shows first/last name fields", () => {
    render(<AuthCard />);
    fireEvent.click(screen.getByTestId("auth-tab-signup"));
    expect(screen.getByLabelText(t.firstNameLabel)).toBeInTheDocument();
  });

  it("shows the social placeholder modal in placeholder mode", () => {
    render(<AuthCard />);
    fireEvent.click(screen.getByRole("button", { name: "Google" }));
    expect(screen.getByText(t.socialPlaceholderMessage)).toBeInTheDocument();
  });

  it("hides social buttons when social.mode is hidden", () => {
    currentConfig = { ...authKitConfig, social: { mode: "hidden", providers: [] } };
    render(<AuthCard />);
    expect(screen.queryByRole("button", { name: "Google" })).not.toBeInTheDocument();
  });

  it("shows a validation error for an invalid email on submit", () => {
    render(<AuthCard />);
    fireEvent.change(screen.getByLabelText(t.emailLabel), { target: { value: "not-an-email" } });
    fireEvent.change(screen.getByLabelText(t.passwordLabel), { target: { value: "password123" } });
    fireEvent.click(screen.getByTestId("auth-submit"));
    expect(screen.getByText(t.invalidEmailError)).toBeInTheDocument();
  });

  it("calls signIn with valid credentials", async () => {
    render(<AuthCard />);
    fireEvent.change(screen.getByLabelText(t.emailLabel), { target: { value: "a@b.com" } });
    fireEvent.change(screen.getByLabelText(t.passwordLabel), { target: { value: "password123" } });
    fireEvent.click(screen.getByTestId("auth-submit"));
    await waitFor(() =>
      expect(signInMock).toHaveBeenCalledWith({ email: "a@b.com", password: "password123" })
    );
  });
});
