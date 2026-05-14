# Vercel 初期設定

Operator: Ishikuro Shunsuke<shunsuke.ishikuro@10pocket.jp>
Executed By: human
Status: completed
Completed At: 2026-01-23T10:00:00+0900

## Steps

### 1. Vercel API トークンと Team ID を取得する

1. Vercel ダッシュボード（https://vercel.com/dashboard）にログインする
2. 右上のプロフィールアイコンから `Settings` を開く
3. `Tokens` を開き、`Create Token` を実行する
4. トークン名を入力し、必要なスコープを選択して発行する
5. 表示されたトークンを安全な保管先へ保存する
6. Team プランの場合は、対象 Team の `Settings > General` から `Team ID` を控える

### 2. GitHub リポジトリ連携を承認する

1. Vercel ダッシュボードで対象プロジェクトを開く
2. `Settings > Git` を開く
3. `Connect Git Repository` を選択する
4. GitHub 側の承認画面が出た場合は、必要な権限を確認して承認する
5. 対象リポジトリを選択して `Import` を実行する

### 3. 初回デプロイ開始を人が承認する

1. Vercel 側のデプロイ設定を確認する
2. 問題なければ `Deploy` を実行する
3. 課金や本番影響がある警告が表示された場合は、内容を確認したうえで承認する
