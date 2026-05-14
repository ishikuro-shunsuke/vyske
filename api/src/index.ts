import { Hono } from "hono";
import { cors } from "hono/cors";

export type Bindings = {
  FRONTEND_ORIGIN: string;
  SUPABASE_URL: string;
  SUPABASE_JWT_AUD: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
};

const app = new Hono<{ Bindings: Bindings }>();

app.use(
  "*",
  cors({
    origin: (origin, c) => {
      const allowed = c.env.FRONTEND_ORIGIN;
      if (!allowed) return undefined;
      if (!origin) return allowed;
      return origin === allowed ? origin : undefined;
    },
  }),
);

app.get("/health", (c) => c.json({ status: "ok" as const }));

export default app;
