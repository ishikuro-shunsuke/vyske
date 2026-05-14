---
name: gdlc-task-breakdown
description: docs/inception/requirements.md と docs/inception/architecture.md から docs/inception/tasks.md に実装タスクを作成する。初期計画を実装可能なフェーズ、作業レーン、依存関係、完了条件へ分解するときに使用。
---

何人のエンジニアが並行して作業し得るか最初にユーザに質問してください。これを作業レーンとします。

`docs/inception/requirements.md` と `docs/inception/architecture.md` を入力として、`docs/inception/tasks.md` に実装タスクを日本語で作成または更新してください。

- `docs/README.md`
- `docs/inception/README.md`
- `docs/inception/requirements.md`
- `docs/inception/architecture.md`
- `docs/inception/tasks.md` が存在する場合は既存内容

要件、設計、既存タスクに矛盾がある場合は、勝手に解釈を固定せずユーザーに確認してください。

- 初期Phaseのゴールは初期検証スライスを CI/CD 上で検証することです。
- Platform / Data / Auth、API / Domain、Frontend / E2E / UX のように責務境界ごとの作業レーンを設ける。

## 出力構成

`docs/inception/tasks.md` は次の構成を基本にしてください。プロジェクトの性質に応じて Phase や章の追加・削除は可能です。

```markdown
# [プロダクト名] 実装タスク

## 1. 目的

## 2. 作業レーン

### Lane A: Platform / Data / Auth
### Lane B: API / Domain
### Lane C: Frontend / E2E / UX

## 3. 進め方

## 4. Phase 0: プロジェクト基盤

### T0-1. [タスク名]

担当候補: [Lane]

依存: [なし / タスクID / contract]

作業:

- [作業項目]

完了条件:

- [テスト可能な完了条件]

## 5. Phase 1: [初期検証スライス]

## 6. Phase 2: [主要機能]

## 7. Phase 3: [外部連携・ストレージなど]

## 8. 横断タスク

## 9. n人での並行作業例

## タスク粒度

1タスクは、1つの PR または短い連続 PR にできる大きさを目安にします。大きすぎる場合は API、DB、Frontend、テスト、インフラなどの境界で分割してください。

良いタスク:

- 成果物が明確で、レビュー対象が想像できる。
- 依存関係が明示されている。
- 完了条件が動作、テスト、契約、セキュリティ観点で確認できる。

避けるタスク:

- 「画面を全部作る」「バックエンドを作る」のように範囲が広すぎる。
- 完了条件が「実装されている」だけで検証不能。
- 別レーンの未完了作業を待たないと何も進められない。
