---
name: adr
description: ADR (Architecture Decision Record) を docs/adrs/ に作成する。新規 ADR の作成時に使用。
---

main ブランチとの差異を確認し、template.md を使って `docs/adrs/{通し番号}-{title}.md` を作成してください。

- ファイル名の title は英語で、本文は英語です。
- Source URL は、引数に参照元 URL が含まれる場合のみ設定してください
- 引数に含まれる背景情報、論点、参照資料をもとに ADR を作成してください
- Contributor は `$(git config user.name)<$(git config user.email)>` 
としてください

ADR にする:
- 複数の実現方法があり、コスト・リスク・運用・チーム知識のトレードオフで人間が選ぶ必要がある
- システム全体・複数 Unit に影響する設計
- 要件・設計・UI の矛盾を解消する解釈

ADR にしない:
- 要件から一意に導出できるもの
- 作業内で完結する技術選択で、定型パターンに従うもの
- 将来の検討事項のメモ

テンプレート ./template.md に従ってください