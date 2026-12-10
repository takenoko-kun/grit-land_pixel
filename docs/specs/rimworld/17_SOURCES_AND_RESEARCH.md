# 17 — 調査出典、確認範囲、未検証事項

調査日: **2026-10-14 JST**。基本方針: 公開された開発元資料とGodot公式文書を使用する。コミュニティWikiやMODの情報を原作の確定仕様の代わりにしない。

## 1. 出典の読み方

各章の `[Sxx]` は下表の資料を示す。引用文の転載ではなく短い参照説明と、独立した設計案を記載した。ブログの更新紹介は**導入・変更の存在確認**に使い、現行の細かな係数や全内部処理の根拠にはしない。

技術設計のDRAFT部分は本プロジェクト向けの新規提案。原作コード・デコンパイル・データ抽出・有料素材の複製は行っていない。実ゲームを起動したブラックボックス検証も今回まだ行っていない。

## 2. RimWorldの一次資料

| ID | 資料/公開日 | 確認に用いた範囲 |
| --- | --- | --- |
| <a id="s01"></a>S01 | [RimWorld公式紹介](https://rimworldgame.com/) / 常設 | 住民・生活・身体・関係・生態・物語生成の概要 |
| <a id="s02"></a>S02 | [Alpha17 — On the road](https://ludeon.com/blog/2017/05/alpha-17-on-the-road-released/) / 2017-05-24 | 広域移動/任務、道と川、製作指示等の導入履歴 |
| <a id="s03"></a>S03 | [Beta19 released](https://ludeon.com/blog/2018/08/rimworld-beta-19-released/) / 2018-08-28 | 橋、外交、終盤等の導入履歴 |
| <a id="s04"></a>S04 | [1.2 update](https://ludeon.com/blog/2020/08/1-2-update-with-new-quests-psycasts-gear-and-more/) / 2020-08-10 | Base game節の難易度調整。Royalty節とは分離 |
| <a id="s05"></a>S05 | [1.3 and Ideology announcement](https://ludeon.com/blog/2021/07/announcing-update-1-3-and-the-ideology-expansion/) / 2021-07-04 | 無料更新と拡張の区分、囲い等 |
| <a id="s06"></a>S06 | [Biotech / 1.4 announcement](https://ludeon.com/blog/2022/10/biotech-expansion-announced-update-1-4-on-unstable-branch/) / 2022-10-05 | 1.4無料側とBiotechの区分 |
| <a id="s07"></a>S07 | [1.4 public changelog](https://docs.google.com/document/d/e/2PACX-1vRVirkmrIX9ladhT8FTEKtOA_JZ1dP8IK5ZaHL8zfd2pOOVm5xyPcO6JUKoNZeNt7RWg33vBx0uNqLP/pub) / 1.4公開資料 | 収納、管理、無料側の変更を照合 |
| <a id="s08"></a>S08 | [Anomaly / 1.5 announcement](https://ludeon.com/blog/2024/03/anomaly-expansion-and-update-1-5-announced/) / 2024-03-13 | 本・這い移動等とDLCの区分 |
| <a id="s09"></a>S09 | [1.5 public changelog](https://docs.google.com/document/d/e/2PACX-1vSgQmFRFk0FATWTjyZkKRq4oa58sQps4D0kE_uoyKR1y3ZXJT1nIMZSsno7T8cfG-Y6B8lVL3QFnbwQ/pub) / 1.5公開資料 | Baseゲーム機能、UI、既存DLCからの一部移管 |
| <a id="s10"></a>S10 | [Odyssey / 1.6 announcement](https://ludeon.com/blog/2025/06/announcing-odyssey-and-update-1-6/) / 2025-06-11 | 1.6無料更新とOdysseyの区分 |
| <a id="s11"></a>S11 | [1.6 public changelog](https://docs.google.com/document/d/e/2PACX-1vRCjqVtPQDFGu4POiKTUd_8o3U2Asdhx99SOvcgU66ABdYtk3Cgndd53yJ6BC4tZX530pp_m6lf4Z9P/pub) / 1.6公開資料 | 地形、計画/建築、キャラバン、飛行動物等 |
| <a id="s12"></a>S12 | [Odyssey / 1.6 release](https://ludeon.com/blog/2025/07/the-rimworld-odyssey-expansion-is-out-now/) / 2025-07-11 | 1.6はDLC購入なしで利用できる正式無料更新 |
| <a id="s13"></a>S13 | [1.6.4850 update](https://ludeon.com/blog/2026/06/update-1-6-4850-released/) / 2026-06-08 | Job、経路、移送などの不具合対策の参考 |
| <a id="s14"></a>S14 | [Waylith / 1.7 announcement](https://ludeon.com/blog/2026/10/announcing-the-waylith-engine-and-update-1-7/) / 2026-10-12 | 1.7unstableと通常1.6の状態を確認 |
| <a id="s15"></a>S15 | [Royalty公式](https://rimworldgame.com/royalty/) / 常設 | 爵位、超能力、専用任務等の機能境界 |
| <a id="s16"></a>S16 | [Ideology公式](https://rimworldgame.com/ideology/) / 常設 | 信念、役職、儀礼、奴隷労働等の機能境界 |
| <a id="s17"></a>S17 | [Biotech公式](https://rimworldgame.com/biotech/) / 常設 | 人間の出産/育成、遺伝子、機械制御、汚染 |
| <a id="s18"></a>S18 | [Anomaly公式](https://rimworldgame.com/anomaly/) / 常設 | 怪異と収容・研究等の機能境界 |
| <a id="s19"></a>S19 | [Odyssey公式](https://rimworldgame.com/odyssey/) / 常設 | 移動拠点、追加探索環境等の機能境界 |
| <a id="s20"></a>S20 | [Odyssey preview: animals and fishing](https://ludeon.com/blog/2025/07/odyssey-preview-3-animals-training-and-fishing/) / 2025-07-04 | 釣り・高度な動物行動の拡張区分 |
| <a id="s29"></a>S29 | [1.3 public changelog](https://docs.google.com/document/d/e/2PACX-1vRsxUoc5eA1dqi0nrMKxCuN8nt0So7_qvwwkkiyug6SLyjgJFNEu0XGBmQ7aCb9xgdnfy0t5CSkbPyL/pub) / 1.3公開資料 | 囲い等の無料側の変更を照合 |

Google Docsの公開版はLudeonの記事からリンクされた公開変更履歴であり、ユーザーの非公開Driveを検索したものではない。常設ページ・公開変更履歴は後日変更される可能性があるため、本調査日と対象版を併記する。

## 3. Godotの一次資料

| ID | 資料 | 用途 |
| --- | --- | --- |
| <a id="s21"></a>S21 | [AStarGrid2D](https://docs.godotengine.org/en/stable/classes/class_astargrid2d.html) | 2D論理グリッドの経路探索候補 |
| <a id="s22"></a>S22 | [Camera3D](https://docs.godotengine.org/en/stable/classes/class_camera3d.html) | 正投影とrayによる画面入力 |
| <a id="s23"></a>S23 | [SpriteBase3D](https://docs.godotengine.org/en/stable/classes/class_spritebase3d.html) | 3D内の2D画像、AlphaCut、深度テスト |
| <a id="s24"></a>S24 | [Thread-safe APIs](https://docs.godotengine.org/en/stable/tutorials/performance/thread_safe_apis.html) | workerとSceneTreeの境界 |
| <a id="s25"></a>S25 | [Saving games](https://docs.godotengine.org/en/stable/tutorials/io/saving_games.html) | 保存機能の基礎API |
| <a id="s26"></a>S26 | [Command line tutorial](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html) | import/検証/ビルド入口 |
| <a id="s27"></a>S27 | [RandomNumberGenerator](https://docs.godotengine.org/en/stable/classes/class_randomnumbergenerator.html) | seed/stateと版をまたぐ再現性の注意 |
| <a id="s28"></a>S28 | [Standard Material 3D](https://docs.godotengine.org/en/stable/tutorials/3d/standard_material_3d.html) | 透過表示と描画の制約 |

上記は参照時点のstableドキュメント。**Grit Landの採用Godotバージョンを決定したという意味ではない。** 実装開始時に使用版へURL/テストを固定する。

## 4. 検証していないこと

今回行ったのは公開資料の閲覧・照合と設計作成。以下を実施済みとは扱わない。

- 原作全機能の実プレイ/自動操作による挙動測定。
- 原作の命中率、装甲、感染、心情、求人/仕事選択、襲撃予算の内部式の特定。
- すべての現行アイテム・レシピ・イベント・DLC相互作用のデータ抽出。
- Grit LandのGodot実行、実画面、Windowsビルド、性能測定。
- 商標調査や名称の利用可否の法的確認。

## 5. VERIFYバックログ

| ID | 未確認項目 | 確認方法 | それまでの扱い |
| --- | --- | --- | --- |
| V-01 | 基本版の仕事優先度の厳密な比較順 | 同条件で優先度/距離/欲求を1つずつ変更 | 04の独自優先層を使用する案 |
| V-02 | 食事/睡眠/娯楽の正確な閾値と減衰 | 時間/状態/特性を固定して観察 | 18の仮定数 |
| V-03 | 命中・防御・部位選択の確率式 | 大量試行と条件別集計 | 10の独自Resolver |
| V-04 | 治療・免疫・痛み・死亡の係数 | 同じ傷病・患者・医療条件で比較 | 06の仮ルール |
| V-05 | 心情記憶の重複/寿命、精神状態の選択 | 同イベントの間隔・回数を変更 | 05の明示Memory規則 |
| V-06 | 部屋・屋根・温度の細かな判定 | 単純な部屋を分割/開放して比較 | 03/08の保守的計算 |
| V-07 | 品質・素材・価格・数量集計 | 同品の条件差を比較 | 07/11の設定化モデル |
| V-08 | 動物訓練と種別例外の全件 | 種類・年齢・訓練状態を固定 | AnimalDefの明示タグ |
| V-09 | 脅威と資産・人口・損失の相関 | 固定シナリオから1要因変更 | 12の独自Director |
| V-10 | 基本版とDLCの現行境界の全項目 | バージョン/DLC切替と公式更新履歴照合 | 15の主要区分のみ確定的に引用 |
| V-11 | 初期中世研究/レシピ/勝利条件 | ユーザー判断とプレイ試験 | 未承認案/仮データ |
| V-12 | 実機での人数・マップ性能 | FPS/TPS/メモリを実測 | 人数上限・FPS保証をしない |

## 6. 将来のブラックボックス検証票

```text
検証ID / 日付 / 原作ビルド / DLC / MODなしの確認
問い:
固定した条件:
変えた条件（原則1つ）:
手順:
試行数:
観測結果とログ:
不確実性・再現できなかった点:
Grit Landで同じにする必要性:
仕様変更候補:
```

不明な値が残っているから全開発を止める必要はない。独自の仮ルールで試作し、再現精度が必要な箇所だけ観察・比較する。検証後も原作の数式と推測モデルを混同しない。
