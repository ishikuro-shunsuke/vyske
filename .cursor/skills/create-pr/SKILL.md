---
name: create-pr
description: GitHub PR 本文（ドラフト）を提案し、ユーザーの意図に応じて gh pr create を行う
disable-model-invocation: true
---

GitHub PR 本文（ドラフト）を提案し、承認が取れたら gh pr create で PR を作成してください。

以下の内容を確認してください
- main ブランチの差分(unstaged 含む)
- 差分や日付から考えられる docs/plans/ のアクティブな plan


差分の内容から以下の２つを作ってユーザに提案してください
-  Conventional Commits 準拠の PR タイトル（例: `feat: add meeting-level authorization guard`）を 1 つ提案してください。
     - タイプは `feat` / `fix` / `chore` / `refactor` / `docs` / `test` など。
     - スコープが明確な場合は `feat(auth): ...` のように括弧付きスコープを使ってもよい。
- ./template.md を使用した本文

ユーザからの承認が取れたら以下を実施してください
- `gh pr create` を実行する場合は、提案した Conventional Commits 形式のタイトルを `--title` に、生成したドラフト本文を `--body` に用いる。
- 実行後は、作成された PR の URL と、ローカルで再現可能な `gh pr create` コマンド（`--title` に Conventional Commits 形式のタイトルを含めたもの）をユーザーに返す。


## 注意

- `[]()` のソースコードへの相対リンクは GitHub の PR で読めないため使わないこと