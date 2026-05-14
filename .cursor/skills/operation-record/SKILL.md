---
name: operation-record
description: プロジェクト状態に影響する、一回限りの操作の証跡を docs/operation-records/ に作成する。ローカル初期生成、手作業、AI/CLI によるリモート変更、IaC で管理しない作業の記録時に使用。
---

プロジェクト状態に影響する一回限りの操作の証跡を作成してください。

- operation record に含めるもの:
    - `npx create-*` などのローカル初期生成
    - IaC で変更できないクラウド画面の設定、キーの払い出し、コピー&ペースト
    - AI や人間が CLI で実行したリモートリソース変更など
- operation record に含めないもの:
    - 通常の動作確認、テスト、繰り返し使う標準手順。検証は正式なテストコードや README.md に記録します。

秘密情報は記録しないでください。トークン、シークレット、認証情報は保管先名だけを書き、値は残しません。

ファイル名: `docs/operation-records/{YYYYMMDDHHmmss}_{operation-name}.md`

テンプレート: ./template.md
サンプル: ./example.md

人間が操作するものについては手順書を兼ねます。Executed By: human, Status: planned として、操作を促してください。操作完了の報告を受け取ったら Status: completed にしてください。
