import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders the preview placeholder", () => {
    render(<App />);
    expect(screen.getByText(/Login-Registro-componente preview/i)).toBeInTheDocument();
  });
});
