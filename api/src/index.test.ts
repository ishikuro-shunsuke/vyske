import { describe, expect, it } from "vitest";
import app from "./index";

const testEnv = {
  FRONTEND_ORIGIN: "http://localhost:5173",
  SUPABASE_URL: "",
  SUPABASE_JWT_AUD: "",
  SUPABASE_SERVICE_ROLE_KEY: "",
};

describe("GET /health", () => {
  it("returns ok JSON", async () => {
    const res = await app.request("http://test/health", {}, testEnv);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ status: "ok" });
  });
});
