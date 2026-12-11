# M4 SYS-404 — 住民・文明発展の統合検証

更新: 2026-12-11 JST  
対象: [37f7739](https://github.com/takenoko-kun/grit-land_pixel/commit/37f773910b6d3fb7dc8d968ff2f09eb0832c5d51) の4日/40日試験、[8a6d0c9](https://github.com/takenoko-kun/grit-land_pixel/commit/8a6d0c9fe6f96aa81c17f6a92fdf8821fbb94879) の中断・加入境界試験、[0184540](https://github.com/takenoko-kun/grit-land_pixel/commit/01845402348b5e6244b029d02f71fa13d07ab9d9) のCI連携。  
次の対象: SYS-500（身体部位・負傷の基礎）。

## 結果

既存の実装を変えず、未習得の技術から開始する4住民の統合試験を実行。小規模グリッド上の本番createColonyロジックで、実際の建設・研究・農業・製粉・製パン・清掃・社会関係・自律仕事・保存復元を検証。比較実行の片方だけ新規インスタンスへの復元を繰り返す。

| 検証 | 結果 |
| --- | --- |
| 4日間 | 288,000tick、2,395監査、48回の厳密な保存復元、3技術を習得、製粉51回・製パン51回 |
| 40日間 | 2,880,000tick、40回の日次監査、8回の保存復元。時計ジャンプ・開発者解禁なしで加入期限を迎える |
| 精神的不調と研究 | 本物の研究進捗から不調発生、設備予約を即解放し余分なXP・文明ポイントを生まない。研究優先度を保持し、自律住民が設備を引き継ぐ |
| 加入期限と研究 | 全体仕事OFFでも自律研究継続。期限1tick前は自律、期限ちょうどに研究中断・予約解放・余分なポイントなし・個人設定を保持 |
| 異常保存 | 所属期限、関係、技能、心情、技術台帳、資源、停止枠、研究カテゴリ等の矛盾を拒否し元状態を保持 |

## 自動テスト

| テスト | 合格 |
| --- | ---: |
| colony-smoke | 713 |
| visual-smoke | 44 |
| developer-smoke | 196 |
| system-long-run | 15 |
| farming-smoke | 26 |
| production-smoke | 66 |
| person-smoke | 41 |
| mood-smoke | 62 |
| accession-smoke | 43 |
| development-smoke | 56 |
| m4-integration（4日） | 18 |
| m4-integration --year（40日） | 4 |
| m4-transitions | 14 |
| 合計 | **1,298** |

GitHubから取得した同一バージョンのHTML/JSとテスト関数をV8環境で実行。既存の描画/DOM/localStorageはモック。Node CLI・GitHub Actions・Windows Chromeの実行結果は別途確認が必要。CIのpush/PR監視と実行手順に3種類のM4試験を追加。

## 限定事項

- 4日/40日の試験用食料・飲水は有限の在庫fixture。水源の長期自給能力を保証しない。
- 4日試験では精神的不調は0回だったため、独立した中断試験で保存fixtureにより発生閾値を与え、本番updateで発生・中断を確認。境界試験は時計を期限2tick前に設定するが、別の40日試験では実際に全tickを進めた。
- ゲーム本体・描画・保存形式（root v15 / colony v17）は変更しない。既存セーブの新規開始は不要。
- 複数拠点、人口拡張、実機・FPS、恒常水源、正式バランスは未完。M4基礎範囲のモック統合検証のみ完了。
