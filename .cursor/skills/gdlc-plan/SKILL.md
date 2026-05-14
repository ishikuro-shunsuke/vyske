---
name: gdlc-plan
description: アサインされた docs/inception/tasks.md のタスクについて、Plan モードの対話を docs/plans/ のコミット可能な実装計画に落とし込む。実装前の計画作成、タスク選定、設計判断、手作業、上流フィードバックの整理時に使用。
---

アサインされたタスクを実装に移す前に、Plan モードで調査・対話し、その結果を `docs/plans/` に作成してください。

## Plan モードでの進め方

1. アサイン対象が不明な場合は、`docs/inception/tasks.md` のどのタスクを扱うかユーザーに確認してください。
2. まだ Plan モードでない場合は、Plan モードへの切り替えを提案してください。
3. ユーザーとの対話で方針を確定し、実装計画を `docs/plans/{YYYYMMDDHHmmss}_{task-id-and-topic}.md` に残してください。

過去 Plan ファイルは参照不要ですが、同じタスクや同じ Issue の継続作業では確認してもよいです。

## 派生スキルの使い分け

Plan で確定事項があれば次のような first-class ドキュメント作成系スキルを適宜起動し、コード実装以外の状況を整えてください。

- `/adr`
- `/operation-record`
- `/upstream-feedback`

通常のテスト実行、動作確認、実装中の作業メモはこれらで記録しなくてよいです。正式なテスト、README、または Plan の検証方針に残してください。
