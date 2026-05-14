# リポジトリ構成とローカル開発方針

- ID: ADR-0001
- Source URL:
- Date: 2026-05-14
- Contributor: Ishikuro Shunsuke<ishikuro.shunsuke@gmail.com>

## Context

フロントエンドと API を長期的に保守し、将来 API 実装言語の変更（例: Go）にも耐えさせたい。ローカル開発の再現性とオンボーディングコストを抑えつつ、ツールチェーン（Node / Wrangler / Vite）と整合したい。

## Decision

次を採用する。

- **npm workspaces は使わない**。`frontend/` と `api/` にそれぞれ独立した `package.json` を置き、ルートには集約 `package.json` を置かない。
- **API 契約の正本**は将来 `contracts/`（OpenAPI 等）に置く。Phase 0 はディレクトリのみ用意し、フロントは環境変数で API ベース URL を指す。
- **ローカル実行はホスト上の Node 24 LTS**で行う。Vite / Wrangler dev を Docker で統一しない（Supabase CLI が内部で Docker を使う場合はその責務に任せる）。
- **オーケストレーションは Makefile**に集約し、`install` / `check` / `test` / `dev-frontend` / `dev-api` を共通インターフェースとする。
- **Node の範囲**は各 `package.json` の `engines` で `>=24.0.0 <25.0.0` に固定し、`packageManager` で npm の版を揃える。

## Alternatives Considered

- **npm / pnpm workspaces + ルート package.json**: 依存の hoist やタスクの一元化には有利だが、将来 `api/` を別言語に置き換えるときにルート JS ツールチェーンが残りやすいため見送った。
- **docker compose でフロント・API を統一**: 環境の均一化には有効だが、Wrangler / Vite のホットリロード体験やディスク・権限コストが増え、本プロジェクトの Phase 0 スコープ外とした。
- **Taskfile / Just 等**: 表現力は高いが、追加インストールやチーム習熟が必要。Make は想定環境で追加導入が不要なため優先した。

## Consequences

- 各アプリで `npm install` が必要になるが、`make install` で手順は一つにまとまる。
- CI からも同じ Make ターゲットを呼び出しやすい（T0-2 で明示する）。
- 契約駆動の型共有は T1-5 以降の OpenAPI 導入まで、フロント側はフェッチと表示の最小実装に留まる。
