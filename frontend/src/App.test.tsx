import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders heading", () => {
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:8787");
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => JSON.stringify({ status: "ok" }),
    } as Response);

    render(<App />);

    expect(screen.getByRole("heading", { name: "vyske" })).toBeInTheDocument();
  });
});
