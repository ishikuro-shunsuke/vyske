import { useEffect, useState } from "react";

function normalizeBase(url: string): string {
  return url.replace(/\/$/, "");
}

export default function App() {
  const base = import.meta.env.VITE_API_BASE_URL;
  const [healthText, setHealthText] = useState<string>(() =>
    base ? "読み込み中…" : "VITE_API_BASE_URL が未設定です",
  );

  useEffect(() => {
    if (!base) {
      return;
    }
    const url = `${normalizeBase(base)}/health`;
    fetch(url)
      .then(async (res) => {
        const body = await res.text();
        if (!res.ok) {
          setHealthText(`HTTP ${res.status}: ${body}`);
          return;
        }
        setHealthText(body);
      })
      .catch((err: unknown) => {
        setHealthText(`取得エラー: ${String(err)}`);
      });
  }, [base]);

  return (
    <main style={{ padding: "1.5rem" }}>
      <h1 style={{ fontSize: "1.25rem" }}>vyske</h1>
      <p>
        <code>GET /health</code> の応答: {healthText}
      </p>
    </main>
  );
}
