# 人物画習得アプリ 実装タスク

## 1. 目的

この文書は `requirements.md` と `architecture.md` をもとに、実装を3人前後で並行しやすい単位へ分解する。

Phase1 では、IaC、CI/CD、テスト基盤、Hono API、Supabase、Frontend を空回りさせず、最小縦串ストーリーを動作させることを目標にする。

最小縦串ストーリー:

- ログイン済みユーザーが、現在のテーマ期間、今日の観察ポイント、未完了の今日の練習を取得できる。
- 対象 API は `GET /me/practice-program/current` とする。

## 2. 作業レーン

### Lane A: Platform / Data / Auth

主担当:

- Supabase Auth / Postgres / RLS
- seed データ
- Terraform / Wrangler / Cloudflare Workers 環境
- Google Cloud Storage bucket / IAM
- シークレット管理

主な成果物:

- DB schema / migration / seed
- RLS policy
- local / staging 用の環境変数整理
- Cloudflare Workers と GCS のインフラ定義

### Lane B: API / Domain

主担当:

- Hono API
- Supabase JWT 検証
- 練習プログラム進行ロジック
- 今日の練習、ドローイング、参照画像、AI 分類の業務ルール
- API 契約テスト

主な成果物:

- API route
- domain service
- repository / database access
- Vitest contract test

### Lane C: Frontend / E2E / UX

主担当:

- Vite / React / React Router
- Supabase Auth UI
- 今日の練習開始・再開画面
- ドローイング UI / タイマー UI
- 画像アップロード前処理
- Playwright E2E

主な成果物:

- app shell
- auth flow
- product screens
- API client
- E2E scenario

## 3. 進め方

- 各タスクは、別レーンの未完了作業に強く依存しないよう、mock / fixture / contract を先に決めて進める。
- API と Frontend の接続点は、OpenAPI 風の型または共有 TypeScript 型で早めに固定する。
- Phase1 では、監査ログは DB テーブルで始めるかアプリケーションログで始めるかを最初に決める。
- 画像、AI 分類、アカウント削除は Phase1 縦串の後に実装する。

## 4. Phase 0: プロジェクト基盤

### T0-1. リポジトリ構成を作る

担当候補: Lane A / Lane B

依存: なし

作業:

- Vite frontend と Hono Workers API の配置を決める。
- shared package を置くか、frontend / api それぞれに型を持つか決める。
- TypeScript, ESLint, Prettier, Vitest の最小設定を入れる。
- 環境変数の命名と `.env.example` を用意する。

完了条件:

- local で frontend と api を起動できる。
- `lint`, `typecheck`, `test` の npm script が存在する。

### T0-2. CI の最小パイプラインを作る

担当候補: Lane C

依存: T0-1

作業:

- GitHub Actions で lint, typecheck, Vitest を実行する。
- Playwright は初期状態では smoke test だけでもよい。
- CI 用の環境変数と secret の未設定時挙動を整理する。

完了条件:

- pull request 相当の変更で CI が実行される。
- Phase1 の API 契約テストを CI に載せられる状態になっている。

### T0-3. インフラ管理方針を固定する

担当候補: Lane A

依存: なし

作業:

- Cloudflare Workers, Wrangler Secrets, Google Cloud Storage, IAM を Terraform で管理する範囲を決める。
- local / staging / production の環境分離方針を決める。
- Supabase project / migration / seed の管理方法を決める。

完了条件:

- 手作業で作るものと Terraform で作るものの境界が明文化されている。

## 5. Phase 1: 最小縦串

### T1-1. Phase1 DB schema と seed を作る

担当候補: Lane A

依存: T0-1

作業:

- `practice_themes` を作る。
- `observation_points` を作る。
- `user_practice_settings` を作る。
- `user_practice_program_progress` を作る。
- `daily_practices` を作る。
- Phase1 で必要な seed データを投入する。
- user-owned table に `user_id` を持たせる。

完了条件:

- 初回ユーザーの現在テーマと現在観察ポイントを計算できる seed がある。
- Phase1 API が必要とする table / column / index が揃っている。

### T1-2. Phase1 RLS policy を作る

担当候補: Lane A

依存: T1-1

作業:

- `user_practice_settings` は本人のみ select / insert / update できるようにする。
- `user_practice_program_progress` は本人のみ select / insert / update できるようにする。
- `daily_practices` は本人のみ select / insert / update できるようにする。
- seed table は authenticated user が read できるようにする。

完了条件:

- 他ユーザーの進行状態や今日の練習を取得できない。
- API 側の `user_id` 条件と RLS の二層で保護されている。

### T1-3. Supabase Auth と API 認証境界を作る

担当候補: Lane B

依存: T0-1

作業:

- Hono API で Bearer token を受け取る。
- Supabase Auth JWT を検証する。
- 検証済み `sub` を API 内の `user_id` として扱う。
- 未認証リクエストは `401 Unauthorized` を返す。

完了条件:

- 認証必須 route の共通 middleware がある。
- 未認証時の契約テストが通る。

### T1-4. 練習プログラム現在位置ロジックを実装する

担当候補: Lane B

依存: T1-1

作業:

- `user_practice_settings` を取得する。
- 未作成時の初期値補完または作成方針を実装する。
- `user_practice_program_progress` を取得する。
- 未作成時の初期化方針を実装する。
- `completed_daily_practice_count` と `theme_period_length_days` から現在テーマ期間を計算する。
- `practice_themes.sort_order` と `observation_points.sort_order` から現在観察ポイントを決定する。

完了条件:

- 設定値が現在位置計算に反映される。
- seed の並び順に基づいて観察ポイントが安定して決定される。

### T1-5. `GET /me/practice-program/current` を実装する

担当候補: Lane B

依存: T1-2, T1-3, T1-4

作業:

- 現在の練習プログラム状態を返す。
- 現在テーマを返す。
- 現在観察ポイントを返す。
- 未完了の `daily_practices` を返す。
- `canStartNewDailyPractice` を返す。

完了条件:

- 未完了の今日の練習がある場合、再開情報を返す。
- 未完了の今日の練習がない場合、`resumeDailyPractices` は空配列になる。
- 他ユーザーの未完了練習は返らない。

### T1-6. Phase1 API 契約テストを作る

担当候補: Lane B / Lane C

依存: T1-5

作業:

- 未認証リクエストは `401` になることを検証する。
- 初回アクセス時に現在テーマ、現在観察ポイント、新規開始情報を取得できることを検証する。
- 未完了の今日の練習がある場合、再開情報を取得できることを検証する。
- 未完了の今日の練習がない場合、再開情報が空配列になることを検証する。
- 他ユーザーの進行状態や未完了の今日の練習が返らないことを検証する。
- ユーザー設定が現在位置の計算に反映されることを検証する。

完了条件:

- Phase1 API の契約テストが CI で通る。

### T1-7. Frontend auth shell を作る

担当候補: Lane C

依存: T0-1

作業:

- React Router の route 構成を作る。
- Supabase Auth の login / signup / logout UI を作る。
- メールアドレス確認が必要な状態を表示する。
- OAuth login 導線を作る。
- 認証済み API client が Bearer token を付与するようにする。

完了条件:

- ログイン済みユーザーだけが練習画面に入れる。
- API に Supabase access token を渡せる。

### T1-8. 現在の練習プログラム画面を作る

担当候補: Lane C

依存: T1-5 の contract

作業:

- `GET /me/practice-program/current` を呼び出す。
- 現在テーマ期間を表示する。
- 今日の観察ポイントと説明を表示する。
- 未完了の今日の練習がある場合、再開導線を表示する。
- 未完了の今日の練習がない場合、新規開始導線を表示する。
- loading / error / unauthenticated 状態を表示する。

完了条件:

- mock または実 API で Phase1 画面が動作する。
- API のレスポンス変更に気づける型またはテストがある。

### T1-9. Phase1 E2E smoke test を作る

担当候補: Lane C

依存: T1-7, T1-8

作業:

- ログイン済みユーザーが現在テーマ期間を確認できることを検証する。
- 今日の観察ポイントを確認できることを検証する。
- 未完了の今日の練習がある場合の再開導線を検証する。

完了条件:

- Playwright smoke test が CI または local で安定して実行できる。

## 6. Phase 2: 今日の練習とドローイング

### T2-1. 今日の練習開始 API を作る

担当候補: Lane B

依存: T1-4, T1-5

作業:

- 現在の `program_step_index` を決定する。
- 今日の `observation_point_id` を確定する。
- `required_drawing_count` を設定からスナップショット保存する。
- 必要回数分の `drawing_attempts` を作成するか、開始時に逐次作成するかを決めて実装する。

完了条件:

- 設定変更や seed 並び変更があっても、作成済みの今日の練習の意味が変わらない。

### T2-2. ドローイング API を作る

担当候補: Lane B

依存: T2-1

作業:

- ドローイング開始または取得 API を作る。
- 観察ポイントに合う参照画像を1つ提示する。
- 画像なし完了 API を作る。
- 描画画像アップロード完了 API を作る。
- タイマー終了では状態変更しない。

完了条件:

- `drawing_attempts.status` が `pending`, `completed_with_upload`, `completed_without_upload` で管理される。
- アップロード失敗時でも画像なし完了に進める。

### T2-3. 今日の練習完了 API を作る

担当候補: Lane B

依存: T2-2

作業:

- 気づき保存 API を作る。
- 完了済みドローイング数を検証する。
- 気づき保存済みであることを検証する。
- `daily_practices.status = in_progress` の場合だけ completed に更新する。
- `user_practice_program_progress.completed_daily_practice_count` を一度だけ増やす。

完了条件:

- 必要回数分のドローイング完了と気づき保存が揃った時点で、今日の練習が完了扱いになる。
- 同じ今日の練習が進行へ重複反映されない。

### T2-4. ドローイング画面を作る

担当候補: Lane C

依存: T2-2 の contract

作業:

- 参照画像を表示する。
- 開始時刻との差分から残り時間を表示する。
- 0:00 になっても自動遷移や自動完了をしない。
- 描画画像アップロード UI を作る。
- 画像なし完了 UI を作る。
- アップロード失敗時のエラーと継続導線を表示する。

完了条件:

- タイマー挙動が要件通りになっている。
- 画像あり / 画像なしの両方でドローイングを完了できる。

### T2-5. 気づき保存・今日の練習完了画面を作る

担当候補: Lane C

依存: T2-3 の contract

作業:

- 今日の参照画像と描いた画像の組み合わせを一覧表示する。
- 気づきをテキストで保存する。
- 完了条件を満たした時点で今日の練習完了状態を表示する。

完了条件:

- ユーザーが1日の練習結果を振り返って完了できる。

## 7. Phase 3: 画像ストレージと参照画像管理

### T3-1. Google Cloud Storage integration を作る

担当候補: Lane A / Lane B

依存: T0-3

作業:

- private bucket を用意する。
- 参照画像 prefix を `users/{userId}/reference-images/{referenceImageId}/{fileName}` にする。
- 描画画像 prefix を `users/{userId}/drawing-assets/{drawingAttemptId}/{fileName}` にする。
- DB には公開 URL ではなく `internal_uri` を保存する。
- 短時間有効な署名付き URL を発行する。

完了条件:

- 画像表示は Hono API 経由の署名付き URL で行われる。
- 署名付き URL は DB に保存されない。

### T3-2. 画像アップロード検証を実装する

担当候補: Lane B

依存: T3-1

作業:

- 認証済みユーザーであることを検証する。
- 対象レコードの所有者がログインユーザーであることを検証する。
- ファイルサイズが 2MB 以下であることを検証する。
- JPG / PNG など許可形式を検証する。
- object key がログインユーザーの prefix 配下であることを検証する。

完了条件:

- Frontend の変換に失敗しても Backend で拒否できる。

### T3-3. Frontend 画像変換・圧縮を作る

担当候補: Lane C

依存: T2-4, T3-2 の contract

作業:

- アップロード前に可能な範囲で 2MB 以下へ変換・圧縮する。
- JPG または PNG に変換する。
- 変換失敗時は Backend validation に委ね、ユーザーには分かるエラーを表示する。

完了条件:

- 主要な画像形式でアップロード前処理が動作する。

### T3-4. アップロード済み参照画像一覧を作る

担当候補: Lane B / Lane C

依存: T3-1

作業:

- 自分の参照画像一覧 API を作る。
- 参照画像種別、分類状態、観察ポイントを返す。
- Frontend 一覧画面を作る。
- 他ユーザーの参照画像は表示しない。

完了条件:

- AI 分類失敗や未設定の参照画像も一覧に表示される。

## 8. Phase 4: AI 分類

### T4-1. AI 分類 service を作る

担当候補: Lane B

依存: T3-1, T3-2

作業:

- Vercel AI SDK 経由で Anthropic API を呼び出す。
- 参照画像種別を `photo`, `drawing`, `other` に分類する。
- 観察ポイント候補から適切なタグを判定する。
- 個人情報や不要なユーザー情報を送らない。

完了条件:

- AI 出力は初期提案として保存される。
- 分類失敗時に手動修正へ進める状態になる。

### T4-2. 参照画像アップロードと AI 分類フローを接続する

担当候補: Lane B

依存: T4-1

作業:

- `reference_images` を `ai_classification_status = pending` で作成する。
- GCS に画像を保存する。
- AI 分類を実行する。
- 成功時は `image_type` と `reference_image_observation_points` を保存し、`succeeded` にする。
- 失敗時は `failed` にする。
- AI 分類実行を監査ログまたはアプリケーションログに記録する。

完了条件:

- 参照画像アップロード後に分類状態が追跡できる。

### T4-3. AI 分類結果の手動修正 UI / API を作る

担当候補: Lane B / Lane C

依存: T3-4, T4-2

作業:

- `image_type` を修正できる API を作る。
- 観察ポイント関連を修正できる API を作る。
- 対象 `reference_image_id` がログインユーザーの所有物であることを検証する。
- Frontend 一覧から修正できる UI を作る。

完了条件:

- AI 分類結果が失敗または不正確でも、ユーザーが手動で実用状態に戻せる。

## 9. Phase 5: アカウント管理と削除

### T5-1. アカウント情報変更導線を作る

担当候補: Lane C / Lane B

依存: T1-7

作業:

- メールアドレス変更 UI を作る。
- パスワード変更 UI を作る。
- Supabase Auth の確認フローに合わせた状態表示を作る。
- 重要イベントを監査ログまたはアプリケーションログに記録する。

完了条件:

- ログイン済みユーザーがメールアドレスとパスワードを変更できる。

### T5-2. アカウント削除 API を作る

担当候補: Lane A / Lane B

依存: T3-1

作業:

- 対象ユーザーの参照画像と描画画像の `internal_uri` を収集する。
- GCS の対象オブジェクトを削除する。
- アプリケーション DB のユーザー所有レコードを削除する。
- Supabase Auth ユーザーを削除する。
- 削除イベントを監査ログまたはアプリケーションログに記録する。
- ストレージ削除失敗時の再試行方針を決める。

完了条件:

- アカウント削除時に DB レコードと GCS オブジェクトが削除される。
- DB 削除後にストレージ削除対象を失わない。

### T5-3. アカウント削除 UI を作る

担当候補: Lane C

依存: T5-2 の contract

作業:

- 削除前の確認画面を作る。
- 削除対象と復元不可であることを説明する。
- 削除失敗時の表示と再試行導線を作る。

完了条件:

- ユーザーが自分の意思でアカウント削除を開始できる。

## 10. 横断タスク

### X-1. 監査ログ方針を決める

担当候補: Lane A / Lane B

依存: なし

作業:

- Phase1 から `audit_logs` table を作るか、アプリケーションログから始めるか決める。
- DB に残す場合、アカウント削除後の `user_id` 参照整合性を設計する。
- `metadata` に個人情報、画像内容、署名付き URL、プロンプト全量を保存しないルールを明文化する。

完了条件:

- アカウント削除、メールアドレス変更、パスワード変更、AI 分類実行、画像削除の記録先が決まっている。

### X-2. API error response を標準化する

担当候補: Lane B / Lane C

依存: T0-1

作業:

- `401`, `403`, `404`, `409`, `422`, `500` のレスポンス形式を決める。
- Frontend が表示に使える error code / message を整理する。
- API 契約テストに代表的なエラーを含める。

完了条件:

- Frontend が API エラーを一貫して扱える。

### X-3. 利用規約・プライバシーポリシーの下書きを作る

担当候補: Lane C

依存: なし

作業:

- Anthropic API へ画像を送信することを記載する。
- ユーザーアップロード画像の利用範囲を記載する。
- アカウント削除時の完全削除の定義を記載する。
- OAuth 利用時に取得する情報を記載する。

完了条件:

- AI 分類と画像保存を開始する前に、ユーザーへ説明できる文面がある。

### X-4. セキュリティレビュー項目を作る

担当候補: Lane A / Lane B / Lane C

依存: T1-2, T3-1

作業:

- Frontend に service role key が出ていないことを確認する。
- GCS の画像が公開 URL で露出していないことを確認する。
- 署名付き URL の有効期限が短いことを確認する。
- RLS と API の `user_id` 条件で他ユーザーデータが漏れないことを確認する。
- 監査ログに個人情報や画像内容が入らないことを確認する。

完了条件:

- release 前に確認すべき security checklist がある。

## 11. 3人での並行作業例

### Sprint 1

- Lane A: T0-3, T1-1, T1-2
- Lane B: T0-1, T1-3, T1-4
- Lane C: T0-2, T1-7, T1-8 の mock 実装

合流点:

- `GET /me/practice-program/current` の response contract を固定する。
- Phase1 DB schema と seed を API contract test から使えるようにする。

### Sprint 2

- Lane A: RLS / migration / seed の検証、staging 環境整理
- Lane B: T1-5, T1-6
- Lane C: T1-8 の実 API 接続、T1-9

合流点:

- Phase1 縦串が CI で通る。
- ログイン済みユーザーが現在テーマ、今日の観察ポイント、再開情報を画面で確認できる。

### Sprint 3

- Lane A: T3-1 の先行準備
- Lane B: T2-1, T2-2, T2-3
- Lane C: T2-4, T2-5

合流点:

- 今日の練習開始からドローイング完了、気づき保存、練習完了までが動く。

### Sprint 4

- Lane A: GCS / IAM / secret 周りの本実装
- Lane B: T3-2, T4-1, T4-2
- Lane C: T3-3, T3-4, T4-3

合流点:

- 参照画像アップロード、AI 分類、手動修正、練習利用の流れが動く。

## 12. 未決論点

- Phase1 で `audit_logs` table を作るか、アプリケーションログから開始するか。
- `GET /me/practice-program/current` で設定・進行状態が存在しない場合、API 内で永続化するか、レスポンス上の補完に留めるか。
- 参照画像の提示アルゴリズムを、観察ポイント一致だけにするか、画像種別や使用履歴も加味するか。
- AI 分類結果の信頼度を保存するか。
- AI 分類の再判定を誰が、どのタイミングで実行できるようにするか。
- アカウント削除時のストレージ削除失敗を、同期的にユーザーへ返すか、非同期リトライ対象にするか。
