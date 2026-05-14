# vyske

## 環境構築

前提: **Node.js 24 LTS**（Active LTS）、**Make**（Linux / macOS / WSL に標準同梱）、**npm**（Node 同梱）。ルートの workspaces は使わず、`frontend/` と `api/` がそれぞれ独立した `package.json` を持ちます。

1. リポジトリを clone したディレクトリで作業する。
2. 依存関係のインストール:

   ```bash
   make install
   ```

3. 環境変数ファイルを例からコピーし、値を埋める（ローカルで API とフロントをつなぐときは下表を参照）。

   ```bash
   cp frontend/.env.example frontend/.env
   cp api/.dev.vars.example api/.dev.vars
   ```

4. 開発サーバー（ホスト上で直接起動）:

   ```bash
   make dev-api    # http://localhost:8787 （別ターミナル）
   make dev-frontend
   ```

   ブラウザで `http://localhost:5173` を開くと、API の `GET /health` の結果が表示されます。

### Make ターゲット

| ターゲット       | 内容                                      |
|------------------|-------------------------------------------|
| `make install`   | `frontend` / `api` で `npm install`       |
| `make check`     | 両方で lint + typecheck + format（check） |
| `make test`      | 両方でユニットテスト実行                  |
| `make dev-frontend` | `frontend` で Vite dev（5173）         |
| `make dev-api`   | `api` で Wrangler dev（8787）            |

### 環境変数（Phase 0）

| 配置             | 変数名                        | 用途 |
|------------------|-------------------------------|------|
| `frontend/.env`  | `VITE_API_BASE_URL`           | API のオリジン（例: `http://localhost:8787`） |
| `frontend/.env`  | `VITE_SUPABASE_URL`           | 将来の Supabase クライアント用（Phase 0 は未使用可） |
| `frontend/.env`  | `VITE_SUPABASE_ANON_KEY`      | 同上 |
| `api/.dev.vars`  | `SUPABASE_URL`                | サーバ連携用（Phase 0 は未使用可） |
| `api/.dev.vars`  | `SUPABASE_JWT_AUD`            | 同上 |
| `api/.dev.vars`  | `SUPABASE_SERVICE_ROLE_KEY`   | 同上（**機密**。ログやコミットに載せないこと） |
| `api/.dev.vars`  | `FRONTEND_ORIGIN`             | CORS で許可するブラウザのオリジン（例: `http://localhost:5173`） |

本番のシークレットは `wrangler secret put <NAME>` で管理します（`api/wrangler.toml` 参照）。

### 補足

- **contracts/**: Phase 0 はプレースホルダのみ。OpenAPI 契約は T1-5 以降。
- **Supabase ローカル / Docker**: Phase 0 では扱わない。T1-1 で CLI 手順を README に追加予定。
- **CI**: T0-2。Terraform / Wrangler の環境分割: T0-3。

# プロジェクトの進め方

## リポジトリの立ち上げ

by `テックリード`

プロジェクト初期設定をテックリードが行います。

1. docs/inception/requirements.md に要件定義を記載してください。別の箇所にある場合は参照を書いておくか、compaction した要約を記載してください。
2. `/gdlc-construction` で、docs/inception/architecture.md に全体設計を記載してください。
3. `/gdlc-task-breakdown` で、docs/inception/tasks.md にタスク分解をしてください。
4. .cursor/rules を調整してください。

## 各タスク

by `各メンバー`

GitHub CLI をインストールしておいてください。
アサインされたら以下のように作業してください。

### Plan

Plan モードで以下のスキルを使ってください。

```
/gdlc-plan タスクID等
```

ガイド通りに進めるだけですが、そのスキルの中で以下の派生スキルが自動実行されます。

- `/adr`: 設計上の重要な選択を判断した際にチームに共有する文書である ADR を作成します。自分よりあとのメンバーの作業で必ず参照される想定です。
- `/operation-record`: プロジェクトの初期化に必要な CLI 操作やクラウド操作のための手順書兼証跡を作成します。もしチーム全体に関わる変更をコードの外で行う場合は必ず実行してください。
- `/upstream-feedback`: docs/inception/ の文書内では解決できない考慮漏れ等が見つかったとき、実装でどう決めたのか上流に報告する際に使ってください。

もし必要であるのに実行されていなかったら手動で実施してください。

### 実装、Pull Request

実装したら、`/git-commit` でプロジェクトに沿った形式のコミットをします。PR 作成では `/create-pr` も使用可能です。
