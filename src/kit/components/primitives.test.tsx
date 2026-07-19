import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { InputGroup } from "./InputGroup";
import { PrimaryButton } from "./PrimaryButton";
import { SocialButton } from "./SocialButton";
import { StepItem } from "./StepItem";
import { SocialPlaceholderModal } from "./SocialPlaceholderModal";

describe("InputGroup", () => {
  it("renders a labelled input and forwards value changes", () => {
    const onChange = vi.fn();
    render(<InputGroup label="Email" value="" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.com" } });
    expect(onChange).toHaveBeenCalled();
  });
});

describe("PrimaryButton", () => {
  it("disables the button while loading", () => {
    render(<PrimaryButton loading>Submit</PrimaryButton>);
    expect(screen.getByRole("button", { name: /submit/i })).toBeDisabled();
  });
});

describe("SocialButton", () => {
  it("calls onClick when clicked", () => {
    const onClick = vi.fn();
    render(<SocialButton icon={<span />} label="Google" onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: /google/i }));
    expect(onClick).toHaveBeenCalled();
  });
});

describe("StepItem", () => {
  it("renders the step number and text", () => {
    render(<StepItem number={1} text="Register your identity" active />);
    expect(screen.getByText("Register your identity")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
  });
});

describe("SocialPlaceholderModal", () => {
  it("shows the configured message and closes on click", () => {
    const onClose = vi.fn();
    render(<SocialPlaceholderModal message="Coming soon" onClose={onClose} />);
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /got it/i }));
    expect(onClose).toHaveBeenCalled();
  });
});
