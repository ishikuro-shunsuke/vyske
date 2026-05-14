---
name: git-push
description: リモートへ送る前に差分と CI・サプライチェーン観点のリスクを確認し、問題なければ git push する
---

未コミットの変更がある場合は、`/git-commit` スキルを使用する。上流ブランチ・リモート名が不明なときは推測で push せず確認する。

## push 前のチェック

- 乗る差分に `.env`、鍵、トークン、クレデンシャルっぽい内容が含まれていないか
- `.github/workflows/` や CI 設定の変更がある場合は、`actions/checkout` の ref、`pull_request_target`、広い `permissions`、外部スクリプトの取り込みなど、プライチェーン・権限の観点でリスクが無いか
- `package.json` 等の依存関係の変更がある場合は、追加パッケージの出所・`scripts`（`postinstall` 等）に実行時リスクが増えていないか確認する。必要に応じて `npm audit` 相当のツールも活用
- Terraform や環境固有の値を誤って載せていないか、変更意図と一致しているか。
- 大きなバイナリの混入、意図しない生成物のコミットがないか

問題があればユーザに確認をとること。

## push
リモートには、ローカルの現在ブランチと同名のブランチを明示指定する。main や別名のブランチには push しないこと
例: ローカルが `skills/git` なら `git push origin skills/git`

コミット数・主要な変更を短く共有してから push する
