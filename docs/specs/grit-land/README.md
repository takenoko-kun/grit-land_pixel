# Grit Land — 正式仕様書

**このフォルダがゲーム開発の正本（Source of Truth）です。**

現在の実装は**M6・世界地図／遠征／交易と小規模な農場拠点**。[M6実装記録](M6_IMPLEMENTATION_NOTES.md)に仮決定・状態／保存v9・検証範囲をまとめています。

- [MASTER_SPEC.md](MASTER_SPEC.md) — 決定した基本方針・各仕様書への入口
- [COMPARISON_MATRIX.md](COMPARISON_MATRIX.md) — RimWorld旧19分冊とGrit Land19章の**1対1比較・抜け漏れ確認**
- [00_SPEC_TEMPLATE.md](00_SPEC_TEMPLATE.md) — **共通の書式とステータス・採用手順**
- **[01〜19の詳細仕様雛形](COMPARISON_MATRIX.md)** — 対応した章名、全項目の初期状態を「未確定」として整理
- [ADOPTED_FEATURES.md](ADOPTED_FEATURES.md) — **採用を決めた機能**を記録
- [REJECTED_FEATURES.md](REJECTED_FEATURES.md) — **ユーザーが明示的に不採用と決めた機能**を、未確定とは別に記録
- [WORLD.md](WORLD.md) — 世界観
- [GAME_SYSTEMS.md](GAME_SYSTEMS.md) — ゲームシステムの基本方針
- [TECHNICAL.md](TECHNICAL.md) — Godot・方法Bの技術基準
- [OPEN_DECISIONS.md](OPEN_DECISIONS.md) — 未確定・採用保留の項目

## 19章の雛形について

**同じ番号・ファイル名の章を1対1対応**させた雛形を新設しました。各章に「確定事項」「参照元の見出しに対する採用判断」「採用後に埋める実装処理」「実装・テスト状況」を設けています。

- **章を作成しただけでは、その機能は採用・実装済みになりません。**
- すでに決まったGodot・方法B・中世・住民中心の大枠だけを確定として記載しています。
- 比較対象は **19章・197個の見出し単位**。RimWorldの全アイテム・全レシピ・全内部処理の完全網羅を保証するものではありません。
- Grit Land独自要素は、採用した段階で各章に追加できます。RimWorldの章から機能をコピーして採用済みにしません。

## 別フォルダのRimWorld資料

[../rimworld/](../rimworld/README.md) は原作調査と旧Grit Land初期DRAFT設計の保管庫です。旧19分冊が**自動的にGrit Landの実装対象になるわけではありません**。

## 仕様の追加ルール

1. RimWorld資料を参考にする。
2. ユーザーがGrit Landへの採用・変更を判断する。
3. 採用した要素のみ `ADOPTED_FEATURES.md` に「採用日時・参照元・適用範囲」を記録する。
4. 詳細が決まった機能は対応する `01_*.md`〜`19_*.md` の雛形に「データ、処理、状態、エラー、中断、保存、テスト」を記載する。必要ならその章から `systems/*.md` へ分割する。
5. **未決定の要素は `OPEN_DECISIONS.md` に置き、正式仕様に紛れ込ませない。**
6. 既存のRimWorld文書は原則編集せず、独自の仕様書をGrit Land側で成長させる。


## M3デモの実装追記（2026-10-21）

M2はユーザーのWindowsで生活・運搬・壁/ベッド建築・建築保存/読込・仕事停止/再開を確認し、PR #2をmainへ取り込み済み。その後の「続けて」という依頼でM3へ進行。**Godot 4.7.2 Standard** を維持し、手動エリア指定の自動清掃・区域外の手動1タイル清掃・汚れと家具前清掃、簡単な小麦栽培→製粉→乾燥パンを追加した。

状態／予約／保存v3の契約、PROVISIONALの値、試験と未検証範囲は [M3実装記録](M3_IMPLEMENTATION_NOTES.md)、初心者向けの3ステップずつの起動・確認は [game/README.md](../../../game/README.md) を参照。M3のWindows実機・EXE・性能はこれから確認する。採水/浄水・本格的な気候/部屋温度・腐敗・M4以降は未実装。過去の「M3未着手」は履歴であり、この限定範囲の追記を現行進捗とする。
