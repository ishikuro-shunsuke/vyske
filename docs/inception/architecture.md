# 人物画習得アプリ 全体設計

## 1. 目的

この文書は、`docs/inception/requirements.md` で定義した人物画習得アプリをどのような責務境界、データモデル、API、外部サービス連携で実現するかを定義する。

要件定義では「ユーザーに何が提供されるべきか」「どの状態なら完了か」を扱い、この全体設計では「どう実現するか」「どの層が責務を持つか」「データをどう保持し保護するか」を扱う。

## 2. システム概要

本アプリケーションは、React フロントエンド、Hono API、Supabase、Google Cloud Storage、Anthropic API を組み合わせて構成する。

- Frontend: Vite / React / TypeScript / React Router / Tailwind CSS / shadcn/ui
- API: Hono on Cloudflare Workers
- Auth: Supabase Auth
- Database: Supabase Postgres
- Storage: Google Cloud Storage
- AI: Vercel AI SDK 経由の Anthropic API
- CI/CD: GitHub Actions / Wrangler / Terraform / Vitest / Playwright

ユーザー所有データの永続化は Supabase Postgres を中心に行い、画像バイナリは Google Cloud Storage に保存する。API はユーザー認証、業務ルール、外部サービス連携、署名付き URL 発行、画像削除などの実行境界を担う。

## 3. システム境界

### Frontend

Frontend はユーザー操作と表示を担当する。

- Supabase Auth を利用したログイン、ログアウト、メールアドレス確認、OAuth ログインを提供する。
- Hono API に Supabase Auth のアクセストークンを渡してアプリケーション操作を行う。
- 画像アップロード前に、可能な範囲で画像を 2MB 以下へ変換・圧縮する。
- ドローイングタイマーは開始時刻との差分から表示する。タイマー終了時の自動完了や自動遷移は行わない。
- 参照画像、描画画像、気づき、練習プログラムの状態を API レスポンスに基づいて表示する。

Frontend は業務上の完了判定を最終決定しない。今日の練習の完了、プログラム進行、画像所有者検証、AI 分類結果の確定は API 側の責務とする。

### Hono API

Hono API はアプリケーションの業務ルール境界を担当する。

- Supabase Auth の JWT を検証し、認証済みユーザーを特定する。
- Supabase RLS と組み合わせ、ユーザー本人のデータのみ取得・更新する。
- 今日の練習開始、ドローイング完了、気づき保存、練習プログラム進行を制御する。
- 参照画像アップロード、描画画像アップロード、署名付き URL 発行、画像削除を制御する。
- AI 分類を実行し、分類結果と観察ポイントタグを保存する。
- アカウント削除時に DB レコードと Google Cloud Storage オブジェクトを削除する。
- 重要イベントを監査ログへ記録する。

### Supabase

Supabase は認証とユーザー所有データの保護基盤を担当する。

- Supabase Auth でメールアドレス、パスワード、OAuth 認証を管理する。
- Postgres に練習設定、練習進行、参照画像メタデータ、今日の練習、ドローイング、監査ログを保存する。
- RLS により、ユーザー所有データへの直接アクセスを本人に限定する。

### Google Cloud Storage

Google Cloud Storage は画像バイナリの保存を担当する。

- 参照画像と描画画像を保存する。
- オブジェクトは公開 URL ではなく、Hono API が発行する署名付き URL でアクセスする。
- アカウント削除時は対象ユーザーに紐づく画像オブジェクトを削除する。

### Anthropic API

Anthropic API は参照画像の分類と観察ポイントタグ付けに利用する。

- 参照画像種別を `photo`, `drawing`, `other` に分類する。
- 画像に適した観察ポイントを判定する。
- 分類結果はユーザーが後から修正できるため、AI の出力は確定データではなく初期提案として扱う。

## 4. 認証・認可モデル

### 認証

Frontend は Supabase Auth で認証し、取得したアクセストークンを Hono API へ送る。Hono API はリクエストごとに JWT を検証し、`sub` をアプリケーション上の `user_id` として扱う。

未認証リクエストは API 境界で拒否する。Phase1 の `GET /me/practice-program/current` も認証必須とする。

### 認可

認可は Supabase RLS と Hono API の二層で行う。

- Supabase RLS: `user_id = auth.uid()` を基本として、ユーザー所有データへのアクセスを本人に限定する。
- Hono API: 練習完了条件、プログラム進行、画像所有者検証、AI 分類、アカウント削除などの業務ルールを実行する。

ユーザー生成データには原則として `user_id` を持たせる。中間テーブルにも `user_id` を持たせ、RLS と削除処理を単純にする。

### サービスロールの扱い

通常のユーザー操作はユーザー権限で実行する。次のような処理はサービスロールキーの利用を許容するが、Hono API 内に閉じ込める。

- アカウント削除時の関連データ削除
- Supabase Auth ユーザー削除
- 監査ログの強制記録
- 必要に応じたシステム管理処理

サービスロールキーは Frontend に渡さない。Cloudflare Workers の secret として管理する。

## 5. データモデル方針

詳細なカラム定義、制約、RLS policy は必要に応じて `docs/architecture/data-model.md` に分離する。この README では全体設計上の責務と関係を定義する。

### マスタデータ

`practice_themes` と `observation_points` は seed データとして投入する。

- `practice_themes` は練習テーマを表す。
- `observation_points` は練習テーマに属する観察ポイントを表す。
- 並び順は `sort_order` で管理する。
- 運用中に頻繁に増減するデータではなく、練習プログラムの基礎データとして扱う。

過去の練習履歴が seed データの並び変更に影響されないよう、今日の練習作成時点で `daily_practices.observation_point_id` と `daily_practices.program_step_index` を保存する。

### ユーザー設定

`user_practice_settings` はアカウントごとの練習設定を保持する。

- `daily_required_drawing_count`: 1日の必要ドローイング回数
- `drawing_timer_minutes`: 1ドローイングあたりのタイマー分数
- `theme_period_length_days`: テーマ期間の長さ

今日の練習開始時点の設定値は、履歴の再現性を保つため `daily_practices.required_drawing_count` などへスナップショット保存する。

### 練習進行

`user_practice_program_progress` はユーザーごとの練習プログラムの現在位置を保持する。

- `started_on` はユーザーの練習プログラム開始日を表す。
- `completed_daily_practice_count` は完了済みの今日の練習数を表す。
- `current_theme_period_index` は現在のテーマ期間を高速に参照するために保持する。

プログラム進行はカレンダー日数ではなく、完了済みの今日の練習数で進める。未完了の今日の練習が残っている場合でも、新しい今日の練習開始は許容する。

### 参照画像

`reference_images` はユーザーがアップロードした参照画像のメタデータを保持する。画像本体は Google Cloud Storage に保存し、DB には `internal_uri` を保存する。

AI 分類結果は次のフィールドで管理する。

- `image_type`: `photo`, `drawing`, `other`, または未設定
- `ai_classification_status`: `pending`, `succeeded`, `failed`

観察ポイントとの関連は `reference_image_observation_points` に保存する。ユーザーが AI 分類結果を修正できるよう、AI 由来の結果も最終的には通常の関連データとして扱う。

### 今日の練習

`daily_practices` は1日分の練習単位を表す。

- `status` は `in_progress` または `completed` とする。
- `program_step_index` は作成時点の練習プログラム位置を表す。
- `observation_point_id` は今日取り組む観察ポイントを表す。
- `required_drawing_count` は開始時点の必要ドローイング回数を表す。
- `reflection_note_text` は気づきのテキストを保持する。

今日の練習は、必要回数分のドローイング完了と気づき保存が揃った時点で完了扱いになる。

### ドローイング

`drawing_attempts` は1回のドローイングを表す。

- `status` は `pending`, `completed_with_upload`, `completed_without_upload` とする。
- `reference_image_id` は提示された参照画像を表す。
- `drawing_asset_uri` はアップロードされた描画画像の保存先を表す。

ドローイングはアップロード成功、または画像なし完了ボタンの押下で完了する。タイマー終了は状態変更のトリガーにしない。

### 監査ログ

`audit_logs` は重要イベントを記録する。

記録対象は次を基本とする。

- アカウント削除
- メールアドレス変更
- パスワード変更
- AI 分類実行
- 画像削除

監査ログには個人情報や画像そのものを保存しない。`metadata` も最小限に留める。

## 6. 練習プログラム進行ロジック

### 現在位置の決定

現在の練習位置は `completed_daily_practice_count` とユーザー設定から決定する。

1. ユーザーの `user_practice_program_progress` を取得する。
2. ユーザーの `user_practice_settings` を取得する。存在しない場合は初期値で作成または補完する。
3. `completed_daily_practice_count` を現在の `program_step_index` とみなす。
4. `theme_period_length_days` を使って現在のテーマ期間インデックスを計算する。
5. テーマ期間に対応する練習テーマを `practice_themes.sort_order` から決定する。
6. テーマ内の観察ポイントを `observation_points.sort_order` から順番に割り当てる。

`theme_period_length_days` は「完了済みの今日の練習数に対する区切り」として扱う。実際のカレンダー日数ではなく、練習完了数ベースで進行する。

### 今日の練習作成

今日の練習を作成する時点で、次の値を `daily_practices` に固定する。

- `program_step_index`
- `observation_point_id`
- `required_drawing_count`

これにより、後から seed データの並びやアカウント設定が変更されても、過去の練習履歴の意味が変わらない。

### 今日の練習完了

今日の練習完了時は、次の条件を API 側で確認する。

- 完了済みの `drawing_attempts` 数が `daily_practices.required_drawing_count` 以上である。
- `daily_practices.reflection_note_text` が保存されている。
- `daily_practices.status` がまだ `completed` ではない。

条件を満たす場合、同一トランザクション相当の処理として次を行う。

1. `daily_practices.status` を `completed` にする。
2. `daily_practices.completed_at` を保存する。
3. `user_practice_program_progress.completed_daily_practice_count` を 1 増やす。
4. 必要に応じて `current_theme_period_index` を更新する。

未完了の今日の練習が複数ある場合でも、それぞれの今日の練習は完了時に一度だけ進行へ反映する。重複反映を防ぐため、`daily_practices.status` の更新条件に `in_progress` を含める。

## 7. Phase1 API 設計

Phase1 の最小縦串では、ログイン済みユーザーが現在のテーマ期間、今日の観察ポイント、未完了の今日の練習を取得できる状態を作る。

### GET /me/practice-program/current

認証済みユーザーの現在の練習プログラム状態を返す。

#### 認証

- Supabase Auth の Bearer token を必須とする。
- JWT 検証に失敗した場合は `401 Unauthorized` を返す。

#### 処理概要

1. JWT から `user_id` を特定する。
2. `user_practice_settings` を取得する。存在しない場合は初期値で作成またはレスポンス上で補完する。
3. `user_practice_program_progress` を取得する。存在しない場合は `started_on` を現在日として初期化する。
4. `completed_daily_practice_count` から現在のテーマ期間と観察ポイントを決定する。
5. ログインユーザーの未完了 `daily_practices` を取得する。
6. 現在位置、新規開始に必要な情報、再開可能な今日の練習を返す。

#### レスポンス方針

レスポンスは UI が「今日の練習を開始できるか」「未完了の今日の練習を再開できるか」を判断できる形にする。

```json
{
  "program": {
    "startedOn": "2026-05-02",
    "completedDailyPracticeCount": 3,
    "currentThemePeriodIndex": 0,
    "currentProgramStepIndex": 3
  },
  "settings": {
    "dailyRequiredDrawingCount": 4,
    "drawingTimerMinutes": 10,
    "themePeriodLengthDays": 14
  },
  "currentTheme": {
    "id": "theme-id",
    "name": "Gesture",
    "description": "..."
  },
  "currentObservationPoint": {
    "id": "observation-point-id",
    "name": "Line of action",
    "description": "..."
  },
  "resumeDailyPractices": [
    {
      "id": "daily-practice-id",
      "programStepIndex": 3,
      "observationPointId": "observation-point-id",
      "requiredDrawingCount": 4,
      "completedDrawingCount": 2,
      "startedAt": "2026-05-02T09:00:00Z"
    }
  ],
  "canStartNewDailyPractice": true
}
```

未完了の今日の練習がない場合、`resumeDailyPractices` は空配列にする。新規開始に必要な現在テーマと観察ポイントは常に返す。

#### 認可境界

取得対象は JWT の `user_id` に紐づくデータに限定する。他ユーザーの `user_practice_program_progress` や `daily_practices` は RLS と API クエリ条件の両方で除外する。

#### 契約テスト観点

Vitest では少なくとも次を検証する。

- 未認証リクエストは `401` になる。
- 初回アクセス時に現在テーマ、現在観察ポイント、新規開始情報を取得できる。
- 未完了の今日の練習がある場合、再開情報を取得できる。
- 未完了の今日の練習がない場合、再開情報は空配列になる。
- 他ユーザーの進行状態や未完了の今日の練習は返らない。
- ユーザー設定が現在位置の計算に反映される。

## 8. 画像・ストレージ設計

### Bucket 方針

Google Cloud Storage には、ユーザーアップロード画像を保存する private bucket を用意する。参照画像と描画画像は同一 bucket 内で prefix を分ける。

- 参照画像: `users/{userId}/reference-images/{referenceImageId}/{fileName}`
- 描画画像: `users/{userId}/drawing-assets/{drawingAttemptId}/{fileName}`

`internal_uri` には bucket と object key を復元できる内部形式を保存する。公開 URL は保存しない。

### アップロード

Frontend はアップロード前に画像を 2MB 以下へ変換・圧縮する。対応形式は JPG または PNG を基本とする。

Hono API はアップロード時に次を検証する。

- 認証済みユーザーであること
- 対象レコードの所有者がログインユーザーであること
- ファイルサイズが 2MB 以下であること
- ファイル形式が許可されていること
- 保存先 object key がログインユーザーの prefix 配下であること

Frontend の変換に失敗しても、Hono API の検証を最終防衛線とする。

### 署名付き URL

画像表示時は Hono API が短時間有効な署名付き URL を発行する。

- URL の有効期限は短く設定する。
- DB には署名付き URL を保存しない。
- 署名付き URL 発行前に、対象画像の所有者を検証する。

### 削除

アカウント削除時は、DB に保存された `internal_uri` をもとに対象ユーザーの画像オブジェクトを削除する。削除失敗に備え、失敗した object key はログまたは監査ログに記録し、再試行できる形にする。

## 9. AI 分類フロー

参照画像アップロード後、Hono API は AI 分類を実行する。

1. `reference_images` を `ai_classification_status = pending` で作成する。
2. Google Cloud Storage に画像を保存する。
3. Anthropic API へ分類リクエストを送る。
4. 成功時は `image_type` と `reference_image_observation_points` を保存し、`ai_classification_status = succeeded` にする。
5. 失敗時は `ai_classification_status = failed` にし、ユーザーが手動で分類できる状態にする。

Anthropic API に送るデータは分類に必要な画像と観察ポイント候補に限定する。個人情報や不要なユーザー情報は送らない。

分類結果はユーザーによる修正を前提とする。ユーザー修正 API では、対象 `reference_image_id` がログインユーザーの所有物であることを確認したうえで、`image_type` と観察ポイント関連を更新する。

信頼度保存と再判定機能は将来拡張とする。将来追加する場合に備え、AI 分類結果の履歴テーブルや `classification_confidence` の追加を検討できる。

## 10. アカウント削除フロー

アカウント削除は認証済みユーザー本人のみ実行できる。

削除処理は次の順序を基本とする。

1. 対象ユーザーの参照画像と描画画像の `internal_uri` を収集する。
2. Google Cloud Storage の対象オブジェクトを削除する。
3. アプリケーション DB のユーザー所有レコードを削除する。
4. Supabase Auth のユーザーを削除する。
5. 監査ログまたはアプリケーションログに削除イベントを記録する。

DB 削除後にストレージ削除対象を失わないよう、先に削除対象オブジェクトを収集する。ストレージ削除に失敗した場合は、ユーザーに削除処理が完了しなかったことを表示し、再試行可能な状態を残す。

DB レコードは外部キーの cascade 方針を整理したうえで削除する。監査ログを DB に残す場合、アカウント削除後に `user_id` が削除済みユーザーを参照しても整合性を壊さない設計にする。

## 11. 監査・ログ設計

Phase1 では `audit_logs` テーブルを作成する方針を基本とする。ただし、実装コストを優先する場合はアプリケーションログ出力から開始し、後続で DB 化する。

監査ログの最小項目は次とする。

- `id`
- `user_id`
- `event_type`
- `target_type`
- `target_id`
- `metadata`
- `created_at`

`metadata` には、状態遷移や処理結果を追跡するための最小情報のみ保存する。メールアドレス、画像内容、署名付き URL、プロンプト全量などは保存しない。

## 12. テスト方針

### API 契約テスト

Hono API は Vitest で契約テストを持つ。Phase1 では `GET /me/practice-program/current` を最小縦串として検証する。

重点的に検証する観点は次とする。

- 認証必須であること
- 他ユーザーのデータが返らないこと
- ユーザー設定から現在位置が計算されること
- 未完了の今日の練習の有無でレスポンスが変わること
- 初回ユーザーでも必要な初期状態が返ること

### E2E テスト

Playwright では主要ユーザーストーリーを段階的に検証する。Phase1 では、ログイン済みユーザーが現在のテーマ期間、今日の観察ポイント、未完了の今日の練習を確認できることを対象にする。

### RLS テスト

RLS policy は、SQL レベルまたは API 契約テストの補助データで検証する。他ユーザーの `daily_practices`, `reference_images`, `drawing_attempts` にアクセスできないことを重点的に確認する。

## 13. CI/CD と環境管理

GitHub Actions で lint、typecheck、Vitest、Playwright を実行する。Cloudflare Workers へのデプロイは Wrangler を利用する。

シークレットは次で管理する。

- Cloudflare Workers runtime secrets: Supabase service role key、Anthropic API key、Google Cloud Storage credentials など
- GitHub Actions Secrets: CI で必要な認証情報
- Terraform variables: インフラ構築に必要な値

Terraform は Cloudflare Workers、必要な環境変数、Google Cloud Storage bucket、関連 IAM などの管理に使う方針とする。

## 14. 今後分離する設計文書

この README は全体設計を扱う。詳細が増えた段階で、次の文書へ分離する。

- `docs/architecture/data-model.md`: テーブル定義、外部キー、unique 制約、index、RLS policy、削除方針
- `docs/architecture/api.md`: API 一覧、リクエスト、レスポンス、エラー、契約テスト観点
- `docs/architecture/storage.md`: GCS bucket、object key、署名付き URL、画像変換、削除リトライ

## 15. 未決論点

次の論点は実装計画または詳細設計で決める。

- `audit_logs` を Phase1 から DB テーブルとして実装するか、アプリケーションログから開始するか。
- `GET /me/practice-program/current` でユーザー設定や進行状態が存在しない場合に、API 内で永続化するか、レスポンス上の補完に留めるか。
- 参照画像の提示アルゴリズムを、観察ポイント一致だけにするか、画像種別や使用履歴も加味するか。
- AI 分類結果の信頼度を保存するか。
- AI 分類の再判定を誰が、どのタイミングで実行できるようにするか。
- アカウント削除時のストレージ削除失敗を、同期的にユーザーへ返すか、非同期リトライ対象にするか。

