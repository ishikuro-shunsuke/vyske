---
name: git-commit
description: git の差分と過去ログを確認し適切なメッセージで commit する
disable-model-invocation: true
---

conventional commit とする。英語で書く。

制約
- commit 本文を書かないこと
- **重要** secrets らしいファイル（`.env`, credentials, private key など）は commit しない。含まれていたら止まって確認する

出力
- commit 前に、stage するファイルとコミットメッセージを短く共有する
- commit 後は、commit hash と残変更の有無を簡潔に報告する
