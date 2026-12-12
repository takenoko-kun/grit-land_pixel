# Grit-Land Pixel — システム開発ロードマップ

最終更新: **2026-12-12（JST）**  
担当: **システム実装**  
確認対象　[21f93b8](https://github.com/takenoko-kun/grit-land_pixel/commit/21f93b8fd78fe096183c777fe42b37e1314e1708)。v0.27 上で Node.js 2,153項目、ブラウザ確認67項目に合格。<br>
現在地　**M0〜M8・環境の基本機能を接続済み。初回クリア後の継続、全滅後の再出発、単一HTMLを検証。全10章の実践チュートリアルとWikiを下部の管理メニューに対応。**<br>
次の確認　**SYS-Q02・Q03・Q05　Windows Chrome の入力と音声、長時間の実機負荷、公開品質。**

[ゲームをプレイ](https://takenoko-kun.github.io/grit-land_pixel/) ｜ [Wikiを開く](https://takenoko-kun.github.io/grit-land_pixel/#wiki) ｜ [ゲーム本体](../index.html) ｜ [M2実装記録](PIXEL_SYSTEM_M2_PROGRESS.md) ｜ [M1停止位置・移動実装記録](PIXEL_SYSTEM_M1_STOP_PROGRESS.md) ｜ [M1経路・壁・通知実装記録](PIXEL_SYSTEM_M1_PATH_PROGRESS.md) ｜ [M1安全な保存実装記録](PIXEL_SYSTEM_M1_SAVE_PROGRESS.md) ｜ [M2共通在庫・物流実装記録](PIXEL_SYSTEM_M2_INVENTORY_PROGRESS.md) ｜ [M2仕事管理実装記録](PIXEL_SYSTEM_M2_WORK_PROGRESS.md) ｜ [M2自由建築・解体実装記録](PIXEL_SYSTEM_M2_BUILD_PROGRESS.md) ｜ [M2備蓄区域・建築レイヤー実装記録](PIXEL_SYSTEM_M2_STOCKPILE_PROGRESS.md) ｜ [M2生活・健康実装記録](PIXEL_SYSTEM_M2_HEALTH_PROGRESS.md) ｜ [M2長時間統合検証](PIXEL_SYSTEM_M2_LONG_RUN_PROGRESS.md) ｜ [M3汚れ・清掃区域](PIXEL_SYSTEM_M3_DIRT_PROGRESS.md) ｜ [M3清掃Job](PIXEL_SYSTEM_M3_CLEANING_PROGRESS.md) ｜ [M3小麦農業](PIXEL_SYSTEM_M3_FARM_PROGRESS.md) ｜ [M3食品生産](PIXEL_SYSTEM_M3_PRODUCTION_PROGRESS.md) ｜ [M4個性・技能](PIXEL_SYSTEM_M4_PERSON_PROGRESS.md) ｜ [M4心情・関係](PIXEL_SYSTEM_M4_MOOD_PROGRESS.md) ｜ [M4加入・自律](PIXEL_SYSTEM_M4_ACCESSION_PROGRESS.md) ｜ [M4文明発展・研究](PIXEL_SYSTEM_M4_DEVELOPMENT_PROGRESS.md) ｜ [M4統合検証](PIXEL_SYSTEM_M4_INTEGRATION_PROGRESS.md) ｜ [M5身体・負傷](PIXEL_SYSTEM_M5_BODY_PROGRESS.md) ｜ [M5医療・救助](PIXEL_SYSTEM_M5_MEDICAL_PROGRESS.md) ｜ [M5徴兵・防衛](PIXEL_SYSTEM_M5_DEFENSE_PROGRESS.md)

## 1. この文書の役割

ピクセルアート版で未実装のゲームシステムを依存順に並べ、作業のたびに進捗・試験結果・残課題を更新する。旧Godot版の実装済み記録は参考であり、Pixel版の完了判定には使わない。

今回の実装対象はユーザー指定のHTML/CSS/JavaScript、Canvas 2D、2:1アイソメトリック、256×256タイル以上、固定60Hz、外部通信を必要としない単一HTMLのブラウザ試作。既存の正式採用仕様は引き継ぐが、旧版の描画・エンジン固有の契約は直接移植しない。製品版のエンジン選定を新たに確定するものではない。

仕様判断はユーザーの最新指示と [採用済み](specs/grit-land/ADOPTED_FEATURES.md)・[不採用](specs/grit-land/REJECTED_FEATURES.md)・[未決定](specs/grit-land/OPEN_DECISIONS.md) を優先する。本書の工程分割・順序は実装管理上の案であり、未承認のゲーム機能や仮定数を採用済みに変更しない。

### 状態の凡例

| 状態 | 意味 |
| --- | --- |
| 実装済 | 記載した限定範囲をコードで実装。製品品質や全仕様の充足は意味しない |
| 一部実装 | 基本動作はあるが、記載の残件がある |
| 未着手 | このPixel版では未実装、または実装の証拠未確認 |
| 実装中 | 実際に着手したが完了・検証・統合前 |
| 保留 | 仕様決定・外部依存などで進められない |
| 検証済（モック／実機） | 対象テストを実行し合格。モックと実機は別に記録 |

チェックボックスは各行の限定した実装・受入条件を満たした場合だけオンにする。行数ベースの進捗率は作業量やゲーム全体の完成率を表さないため、段階と残件で管理する。

## 2. 全体ロードマップ

| 段階 | 内容 | 状態（Pixel版） | 完了条件 |
| --- | --- | --- | --- |
| M0 | 起動・開発基盤 | 実装済（試作） | ブラウザ起動、共通リポジトリ、反復可能なテスト |
| M1 | グリッド・移動・時間・保存 | 基本実装・経路検算済 | 1,200地図で照合。遠距離の初回遅延を引き続き計測 |
| M2 | 住民AI・生活・物流・建築 | 基本実装・長時間検証済 | 生活と仕事の割込、採水・浄化を接続。長期収支は調整対象 |
| M3 | 清掃・農業・生産 | 基本実装・長時間検証済 | 季節、室温、食品の保存・衛生を接続 |
| M4 | 住民の個性・研究・発展 | 基本完了・4日統合/40日自律検証済み | 技能・心情・加入制限・技術解放・保存 |
| M5 | 医療・戦闘・襲撃 | 基本実装・検証済 | 定期襲撃から負傷・搬送・治療・仕事再開まで |
| M6 | 世界・交易・外交・複数拠点 | 基本実装・検証済 | 遠征と常設農場の管理、在庫・移動途中の保存 |
| M7 | 生活拡充・家畜・信仰 | 基本実装・検証済 | 家族・子ども・動物・加入、20人の居住試験 |
| M8 | 攻城戦・終盤・継続 | 基本実装・検証済 | 城壁上の経路、攻城戦、初回クリア・続行・全滅後の入居 |
| ENV | 環境・季節・部屋・衛生 | 基本実装・検証済 | 水・気温・保存・屋根・火災、住民の仕事との連動 |
| QA | 検証・性能・公開品質 | 一部検証 | Linux Chromium・単一HTML確認済。Windows 実機と長時間の性能測定が残る |

ENV・QAは独立した後回し工程ではなく、関係する機能と並行して実装・検証する。全段階でデータ契約、失敗処理、保存を追加時点から考慮する。

## 3. 次の実装順（直近）

| 優先順 | ID | 次に作る内容 | 確認すること |
| --- | --- | --- | --- |
| 1 | SYS-Q02 | Windows Chrome | 実機での入力、表示、音声、襲撃時の操作 |
| 2 | SYS-Q03 | 大規模な負荷計測 | 20人と農場・家畜・攻城戦の長時間描画、初回経路探索の遅延 |
| 3 | SYS-Q05 | 公開版の最終確認 | 各難易度の長期バランスとデザイン側の演出連携 |

## 4. 機能別チェックリスト

### M0 — 起動・開発基盤

- [x] **SYS-001** 単一HTMLで起動するブラウザ試作、固定解像度Canvas、外部アセット不要。
- [x] **SYS-002** GitHub管理・反復可能なシステム／描画操作モックテスト。
- [x] **SYS-003** 文明の各機能を状態・操作・表示用データ・保存検証に分け、UIを共通の manage / systemView に接続。製品版は単一HTMLを維持。
- [x] **SYS-004** 開発タブのゲーム内Wiki。操作、各機能の条件、詰まったときの対処法、検索としおり。全10分類・84記事。[確認手順](PIXEL_WIKI.md)
- [x] **SYS-005** Wikiに攻略チャートと分野別データベースを追加。既存の攻略記事と検索を維持。
- [x] **SYS-006** 集落経営と探索を実際の操作で覚えるチュートリアル。全10章、途中再開、目次、配置と作業進捗の案内。[手順と検証](PIXEL_TUTORIAL.md)
- [x] **SYS-007** 下部から住民 C・仕事 Z・建築 B・建物 N・在庫 K・研究 T・医療 H・地図 M・記録 I・設定 Esc を直接開く。右には文明、世界・交易、家畜、外交、通知履歴、チュートリアル。Xは既存の指示取消を維持。
  - 開いた画面は同じボタンか Esc で閉じる。設定に保存・音量と操作早見表、開発版「各種情報」に時間帯・天候のテストを移動。音量とミュートはブラウザに別保存。ゲーム保存は v19／集落 v21 を維持。
  - 通知は在籍人数、通常仕事の停止、施工・解体件数、備蓄不足、習得可能技術数、治療対象者、保存異常。備蓄不足は食料か飲水が在籍者1人あたり1個を下回った時点を暫定基準とする。

### M1 — 移動・時間・保存

- [x] **SYS-100** 256×256タイルの地形、アイソメトリック座標変換、A*経路探索、基本障害物回避。
- [x] **SYS-101** 旅人の移動、カメラ移動・追従、基本選択、探索地図、ランドマーク・収集。
- [x] **SYS-102** 60Hz固定処理、停止/1/2/6倍、停止中のカメラ・UI、時間状態保存。
- [x] **SYS-103** localStorage、旅人・収集・住民・在庫・建築の基本保存／復元。
- [x] **SYS-110** 停止セルの排他占有と目的地予約、固定ID競合・解放と代替先、住民同士の移動中非衝突を維持。基本範囲を実装・モック検証済。探索上限と極端な密集状態は[実装記録](PIXEL_SYSTEM_M1_STOP_PROGRESS.md)参照。
- [x] **SYS-111** 個別・範囲移動、取り消し、身体幅を含む経路、壁完成待ち、10件以上の通知切替を検証。[経路検算](PIXEL_SYSTEM_PATH_QA.md) ／ [通知](PIXEL_SYSTEM_POPULATION_QA.md)
- [x] **SYS-112** 基本の保存検証をv2／集落v4で導入。現行はv19／集落v21。読込候補の全体検証後に状態を一括確定、ID・数量・予約・経路・探索の不整合を拒否、破損時に現在セッションを維持、自動保存を停止、同一Tickの再開を比較検証。旧版データは別キーに保管し移行しない。後続機能の保存契約、Windows実機、長時間試験は継続。[詳細](PIXEL_SYSTEM_M1_SAVE_PROGRESS.md)

### M2 — 住民・仕事・物流・建築・生活

- [x] **SYS-200** 初期3住民の簡易AI、採集・運搬・備蓄、資源の有限量、基本の仕事排他予約。
- [x] **SYS-201** 食事・飲水・休息の基本欲求、最後の食料/飲水の数量競合防止、寝床の排他利用。
- [x] **SYS-202** 指定2区画の木壁/寝床建築、材料予約→拾得→搬入→施工→完成。
- [x] **SYS-203** 建築取消、運搬中資材の保持と返却、搬入済み資材・施工進捗の保存。完成壁の通行不可。
- [x] **SYS-210** 現行4資源の単一Inventory・一意のスタックID/Job ID・所在・数量予約・収支を実装しモック検証済。採集→地面→取得→運搬→保管、食事/飲水、建築への分割搬入、途中中断/取消で地面に現物を保持。保存v3／集落v5で所有・予約・収支の検証と復元。在庫内訳UIと地面資源の選択表示を追加。複数倉庫、容量/品質、後続職種、長時間性能は将来拡張。[詳細](PIXEL_SYSTEM_M2_INVENTORY_PROGRESS.md)
- [x] **SYS-211** 現行6仕事の住民別1〜4/OFF・通常仕事全体ON/OFF・同値固定列順・実行可能候補の比較を実装しモック検証済。数字変更は次のJobから、現在担当OFF/全体OFFは即中断し現物・予約・施工進捗を保全。生活・手動移動は仕事停止と独立。仕事管理画面、Xで作業取消、保存v4／集落v6に対応。清掃（ON/OFFのみ）はSYS-301で追加済み。消火・医療など未実装職種は後続で追加。[詳細](PIXEL_SYSTEM_M2_WORK_PROGRESS.md)
- [x] **SYS-212** 現行範囲の自由建築・解体・備蓄区域を基本実装・モック検証済。木壁/寝床/木床/木扉の設計図、材料運搬・施工・解体・回収、安全な扉開閉、複数矩形備蓄区域、タイル別容量・搬入先予約、区域解除時の現物保全、床と上部設備の独立配置・撤去、保存v6／集落v8。品目フィルタ・保管先優先度・倉庫設備・自動開閉・部屋/屋根は後続拡張。[建築](PIXEL_SYSTEM_M2_BUILD_PROGRESS.md)・[備蓄/レイヤー](PIXEL_SYSTEM_M2_STOCKPILE_PROGRESS.md)
- [x] **SYS-213** 現行範囲の生活・健康を基本実装・モック検証済。飢餓/脱水/疲労の独立蓄積・段階的回復、健康指標・移動/通常作業の能力低下、危機欲求の優先、実行可能な生活行動だけで仕事中断、寝床の排他予約と孤立時の地面休息、健康UI・保存v7／集落v9。係数・閾値は仮値で死亡・行動不能・身体部位・医療・水質/温度による疾患は後続。[詳細](PIXEL_SYSTEM_M2_HEALTH_PROGRESS.md)
- [x] **SYS-214** 現行M2の長時間モック統合検証を完了。実生成マップと混合操作マップで各2日（144,000 Tick）、対照実行との保存状態比較、合計2,520回の定期整合性監査・92回の保存復元、混合操作210件、検証用給水後の全員回復を確認。専用テスト14項目合格。水源枯渇による長期自給不能は確認済みの制約で、補給・水処理は後続。[詳細](PIXEL_SYSTEM_M2_LONG_RUN_PROGRESS.md)

### M3 — 清掃・農業・生産

- [x] **SYS-300** 塵/泥/嘔吐物の独立量・種類別上限・行動由来の発生、雨洗浄、床材別必要清掃量/タイル清潔度、2つの手動ホームエリア（1タイル最大1所属、直接移管、優先度1〜4）、タイル詳細・汚れ強調・外観/区域保存を実装しモック検証済み。嘔吐物は発生イベント接続待ち。清掃Job・住民別掃除ON/OFF・家具前清掃はSYS-301で追加済み。部屋評価/屋根、疾病・血液・動物汚れは未実装。[詳細](PIXEL_SYSTEM_M3_DIRT_PROGRESS.md)
- [x] **SYS-301** 現行範囲の自動/単発手動清掃、掃除ON/OFF、区域数値と固定仕事列順、経路距離/座標順による対象・作業位置選択、1タイル排他予約、区域移管/解除、手動再指示の冪等性、OFF・中断・外因消失時の進捗/予約処理、動的必要量と完了時一括除去、寝床前清掃/再汚染、UI/保存を実装・モック検証済み。厳密連続最短経路・多数住民/大規模区域の性能、後続家具/疾病/部屋効果は残件。[詳細](PIXEL_SYSTEM_M3_CLEANING_PROGRESS.md)
- [x] **SYS-302** 矩形畑指定・解除、農業優先度、種まき/成長/成熟/収穫/枯死・再播種、温度条件、排他Job・中断、共通在庫への小麦生成と既存運搬、UI・保存を基本実装・モック検証済み。仮値20℃一定（検証APIで変更）、種の個別在庫なし。動的気温/季節、厳密経路、大規模農地性能、実ブラウザ目視は残件。[詳細](PIXEL_SYSTEM_M3_FARM_PROGRESS.md)
- [x] **SYS-303** 製粉台/かまど建築・単発加工指示（最大20件）・設備別FIFO・生産優先度・実物の搬入と予約・共通在庫による小麦→粉→食料・薪消費・UIを基本実装・モック検証済み。建築費・表示は仮値。[詳細](PIXEL_SYSTEM_M3_PRODUCTION_PROGRESS.md)
- [x] **SYS-304** 加工の中断/取消・解体時返却・数量と設備排他検証、保存/不正拒否、設備タイル清潔度による食品リスク、分割/運搬/消費時の保持、決定的な食中毒抽選と健康・嘔吐物への接続を基本実装・モック検証済み。部屋平均・屋根・腐敗/鮮度/温度、独立疾病/医療、実機検証は後続。[詳細](PIXEL_SYSTEM_M3_PRODUCTION_PROGRESS.md)

### M4 — 個性・心情・発展

- [x] **SYS-400** 固定seedで住民別技能（建築/農業/生産/研究）、経歴・性格を生成し保存。建築/解体・播種/収穫・加工の有効進捗だけでXP成長、技能・健康・働き者の速度補正、仕事許可維持、人物UIと不正保存拒否をモック検証。研究JobはSYS-403で接続。穏やか/きれい好きの心情効果はSYS-401で接続。数値は仮値。[詳細](PIXEL_SYSTEM_M4_PERSON_PROGRESS.md)
- [x] **SYS-401** 生活欲求・健康・現在タイルの清潔度・性格・期限付き記憶・近接関係による心情、継続低心情で仕事休止/静養/未予約木材の一度だけの破損・回復・指示制限、友好/不仲の対称関係、UIと保存を基本実装・モック検証済み。部屋平均・恋愛/結婚・本格的な交流イベントは後続。数値は仮値。[詳細](PIXEL_SYSTEM_M4_MOOD_PROGRESS.md)
- [x] **SYS-402（基礎範囲）** 移住者1人を迎える試作、動的住民・関係・物資所有権、40日（2,880,000tick）自律、技能・不足資源に応じたCPU仕事、個人指示拒否、全体仕事停止の例外、解禁・保存をモック検証済み。移住者1人制限は試作のみ。救助/捕虜説得の加入過程、人口拡張、自然な40日間の運営は後続。[詳細](PIXEL_SYSTEM_M4_ACCESSION_PROGRESS.md)
- [x] **SYS-403** 建築・農業・生産のカテゴリ別文明ポイント台帳、実作業と研究での獲得、製粉台の排他予約を共有する研究Job、家具作り/小麦栽培/製パンの各8pt習得・内容解放、主拠点限定、UIと保存を基本実装・モック検証済み。技術による一律速度上昇なし。既定の初期寝床枠は維持、新規寝床/畑/製パンは要習得。技術セットと係数は仮値。[詳細](PIXEL_SYSTEM_M4_DEVELOPMENT_PROGRESS.md)
- [x] **SYS-404（基本完了）** 未習得からの4人・4日統合運営、2,395監査/48回新規インスタンス復元の一致、40日実tickの自律期間満了/8回復元、不調時の研究/加工中断・回復と物資・ポイント整合、不正な発展ポイントの時間/人数上限と研究進捗の検査を追加。v15／集落v17を維持。40日試験は有限の試験用食料/水、実ブラウザ目視・自然自給・人口拡張は別途。[詳細](PIXEL_SYSTEM_M4_INTEGRATION_PROGRESS.md)

### M5 — 医療・戦闘・襲撃

- [x] **SYS-500（基礎完了）** 主要6部位、傷・欠損・後遺症、自然回復、部位別能力補正、行動不能・死亡、Job/物資/停止予約整理、状態表示、開発版試験入力、保存v16／集落v18。41専用項目＋既存回帰合格。医療はSYS-501、戦闘からの負傷はSYS-502で接続。遺体/埋葬は後続。[詳細](PIXEL_SYSTEM_M5_BODY_PROGRESS.md)
- [x] **SYS-501（基礎完了）** 医療担当の1〜4/OFF、個人医療技能/XP、患者/寝床排他、現地手当て・療養、行動不能者の実移動搬送、切断の抽象手術・木製義肢（木材4の予約/運搬/完了時消費）、中断/死亡/解体時の安全な予約・資材・患者の解放、UI/保存を基本実装・モック検証済み。治療資材の多様化・感染症・部屋評価・専用演出は後続。[詳細](PIXEL_SYSTEM_M5_MEDICAL_PROGRESS.md)
- [x] **SYS-502（基礎完了）** 徴兵・解除、防衛位置指定、近接/弓、明示目標と自動攻撃、通常矢の味方保護、未徴兵時の反撃/逃走/無視、医療・負傷・予約との連動、保存v18／集落v20。[M5徴兵・防衛](PIXEL_SYSTEM_M5_DEFENSE_PROGRESS.md)
- [x] **SYS-503** 開始時に難易度を選択。経過日による強化、定期襲撃、自動停止を接続。[進行規則](PIXEL_SYSTEM_CAMPAIGN_PROGRESS.md)
- [x] **SYS-504** 6倍速からの停止、負傷、救助、手当て、仕事復帰、途中の保存と再開を38項目で確認。[統合試験](../tests/raid-medical-smoke.cjs)

### M6 — 交易・外交・遠征・複数拠点

- [x] **SYS-600** 地点とルートの一覧による世界地図、遠征隊の編成・移動・帰還。
- [x] **SYS-601** 商人の有限在庫、価格、取引・贈り物・威嚇等の採用済み操作と一括確定。
- [x] **SYS-602** 派閥・友好度、訪問/襲撃への影響、外交イベント。
- [x] **SYS-603** 少人数・専門用途の常設サブ拠点、主拠点限定の高度生産/研究、文明共通時計と発展ポイント。
- [x] **SYS-604** 拠点間・遠征中の住民/物資の所有者一意性、移送中・交易・帰還の保存と復元。

### M7 — 生活の拡充

- [x] **SYS-700** 恋愛・結婚、出生・育児・成長、性格・能力の継承、子どもの活動と技能。
- [x] **SYS-701** 野生動物、家畜、繁殖、飼料、産物、採用範囲の運搬/遠征同行。家畜は種類ごとに管理する。
- [x] **SYS-702** 軽めの信仰・礼拝・祭り、長期の生活・社会・加入との連携。
- [x] **SYS-703** 文明全体10〜20人程度を設計目安として長期生活・複数拠点・動物の負荷と整合を検証。厳密な人口上限にはしない。

### M8 — 攻城戦・終盤・継続

- [x] **SYS-800** 城壁・門、城壁通路の高低差、登り降りと戦闘/移動。
- [x] **SYS-801** 敵味方の投石機、梯子・攻城塔、壁/門破壊、範囲攻撃と巻き込み。
- [x] **SYS-802** 難易度ごとの進行、大規模戦闘での初回クリア、継続モード・定期大規模戦闘。
- [x] **SYS-803** 文明全住民の死亡/喪失の判定、スコア、他拠点・遠征が残る場合の継続、同一世界での再出発。

### ENV — 環境・衛生・設備（関連段階で順次接続）

- [x] **SYS-E00** 昼夜・晴れ/雨/霧の切替と時間帯表示、基本環境表現。
- [x] **SYS-E01** ゲーム内暦（1日20分、1年40日、4期各10日）、地域・季節・気温・作物/健康への影響。
- [x] **SYS-E02** 水源量と雨/乾燥/季節、採水・濾過/煮沸・共通水在庫。採水地点を井戸か川に設定する。
- [x] **SYS-E03** 部屋判定、屋根の論理状態、室温、薪暖房、採用済み非電動冷却設備。
- [x] **SYS-E04** 腐敗・乾燥保存・食品衛生、採用済みの火災/消火を接続。

### QA — 安定性・性能・公開品質

- [x] **SYS-Q00** 2026-12-12、全2,153項目合格。第8波までの実生成地形、20人の居住、4日統合・40日自然自律試験を含む。
- [x] **SYS-Q01** 今回の変更の正常・異常・競合・取消・保存往復の試験を追加。以後も各変更で追加する。
- [ ] **SYS-Q02** Windows Chrome実機で起動、入力・描画・音声、全主要機能のプレイ確認。
- [ ] **SYS-Q03** Linux Chromium で通常59.70 FPS、負荷時59.80 FPS。20人の模擬戦闘・農場・動物を別途計測。Windows 実機での長時間の描画とメモリは未測定。
- [x] **SYS-Q04** 保存異常系、予約の解放、途中復元、実生成地形4日超の資源収支を確認。旧版のスロットは残して新規開始。
- [ ] **SYS-Q05** 単一HTML版の外部リクエスト0件。操作説明と制約を記録。実機での公開品質確認は継続。

## 5. 現在の仮採用値と既知の制約

- 木壁: 木材4・施工10秒、寝床: 木材6・施工12秒。飲水初期12、採集地点24、欲求/回復速度はPROVISIONAL。
- 建築は探索済み有効タイルに木壁/寝床/木床/木扉を自由配置。既存2区画は試作枠。床と上部設備は別レイヤーで各1件まで。解体の全量回収・時間・レシピ・2048件上限は仮値。扉は手動開閉。矩形備蓄区域の容量24個/タイル、1区域128タイル・全512タイル・64区域上限は仮値。区域の空き容量を優先し、満杯/到達不能時は野営地に搬入（容量制限なし）。既存備蓄の自動再配分、品目/優先度設定、倉庫設備は後続。水質・腐敗はENVで接続。
- 建築・運搬・採集・農業・生産・研究・医療などを住民別に設定する。環境作業も職種と予約を共有。消火は個別設定。壁完成待ちの再検証0.5秒と身体幅3/8タイルは仮値。
- 生活欲求と飢餓・脱水・疲労の蓄積/回復を独立管理。健康指標20〜100、移動・通常作業倍率の下限35%は非致死の暫定モデル。係数、回復速度、優先閾値と供給バランスは仮値。身体部位・負傷による能力低下と死亡/行動不能はSYS-500で別途接続済み。温度の消耗と水質リスクを接続。生活欲求からの直接死亡は未接続。
- 旧来の有限水源だけの試験を回帰用に維持。文明開始後は天気と温度で採水地点が回復し、3人・2日間の補給なし試験で脱水なし。
- 汚れの種類係数/量・雨洗浄速度/床材の基礎清潔度・初期ホームA=2/B=3・1回の区域指定上限512タイルは仮値。清掃区域は既知の有効地面に明示指定し、建築で自動追加しない。屋根のあるタイルでは雨による洗浄を行わない。食中毒による嘔吐を接続。
- 清掃作業は通常作業能力倍率×(0.5＋休息度/200)で進行（仮値）。掃除初期ON、全体仕事OFFでも有効な手動清掃を維持、危機的食料/水分または実行中生活Jobで新規手動指示を拒否する仮判断。汚れを踏む直接減速/発症はなし。寝床前の清掃は建築担当の仕事として処理し、掃除OFF/区域外でも実行する。
- ゲームv19／集落v21。旧v18以下は別キーに残す。攻城、遠征・交易、家族、環境、スコアを含む全体状態を検証後に反映する。
- 既存の探索/描画機能は維持しつつ、追加仕様の最終的な見た目・操作の配置は担当間で調整する。

## 6. テスト記録

2026-12-12（JST）　[21f93b8](https://github.com/takenoko-kun/grit-land_pixel/commit/21f93b8fd78fe096183c777fe42b37e1314e1708) で検証。

| テスト | 合格項目 |
| --- | ---: |
| colony-smoke --campaign（第8波まで） | 768 |
| visual-smoke | 44 |
| developer-smoke | 197 |
| wiki-smoke（記事・検索・状況別の案内・データベース・材料見積もり） | 138 |
| system-long-run | 15 |
| farming-smoke | 26 |
| production-smoke | 66 |
| person-smoke | 41 |
| mood-smoke | 62 |
| accession-smoke | 43 |
| development-smoke | 56 |
| m4-integration（4日） | 37 |
| m4-integration --year（40日） | 4 |
| m4-transitions | 14 |
| body-smoke | 41 |
| medical-smoke | 58 |
| defense-smoke | 104 |
| campaign-smoke | 45 |
| raid-medical-smoke | 38 |
| world-smoke | 102 |
| life-smoke --population | 95 |
| siege-smoke | 73 |
| environment-smoke | 48 |
| path-smoke（1,200地図を含む） | 5 |
| population-smoke | 33 |
| **合計** | **2,153/2,153** |

Node.js 24.24.0。DOM・Canvasはモック。別途、既存の描画検査39項目、Linux Chromium 158 で browser-review.py の67項目と [Wiki全84記事と初期199件の操作試験](PIXEL_WIKI.md)、[チュートリアル](PIXEL_TUTORIAL.md)と campaign-browser.py の開発版・単一HTML版を確認。[試験範囲・再現手順・実機未確認事項](PIXEL_SYSTEM_CAMPAIGN_PROGRESS.md)

[管理メニューのブラウザ試験](../tests/management-browser.py) で開発版と単一HTML版のボタン、キー、文明画面からの切替、通知、手動保存、音量復元、開発用操作の分離を確認。48人のページ送り試験で見つかった左下の住民一覧のクリック漏れと、横画面の家畜一覧の高さ超過を修正して再試験。実機でのタップのしやすさと備蓄警告のタイミングは引き続き確認する。

## 7. 各作業での更新手順（担当共通の参照用）

1. 最新main・本ロードマップ・対象仕様と既存テストを読み、担当と対象IDを特定する。
2. 着手したIDを「実装中」と記録し、依存・対象外・仮採用値を明確にする。
3. 作業ブランチでコード・テストを更新。共通の状態/Command/在庫/予約を使い、UI側から正本を書き換えない。
4. 正常系、失敗/中断/競合、保存往復、関連する既存回帰を実際に実行する。未実施の実機確認を合格と書かない。
5. mainの最新差分を再確認し、他担当の更新を保持した統合版をテストする。強制pushや無関係な差分の巻き戻しをしない。
6. **同じ作業内で本書を更新**する。対象IDのチェック・段階の状態・最新テスト結果・既知の制約・次の着手項目を更新し、変更履歴に追記する。詳細な実装記録は別mdへリンクする。
7. 反映先コミットと結果をユーザーへ報告する。未完・保留・実機未検証を明記する。

完了の基準: 対象仕様に沿う実装・関連試験・保存整合（該当時）・他担当差分を保った統合・記録更新を区別する。試験未実施の場合は「実装済／未検証」と記載する。作業ごとの状態変更は実際のコードと試験結果に基づき、文書更新だけで実装済みにしない。

### 変更履歴（追記式）

| 日付（JST） | 対象ID・範囲 | 変更／結果 | コミット |
| --- | --- | --- | --- |
| 2026-12-10 | M0〜M2・ENV基本 | 既存の探索・住民・建築・生活・時計・保存を確認。モック71+18項目合格 | [da3c41d](https://github.com/takenoko-kun/grit-land_pixel/commit/da3c41db7579283e1f47e39dfa5746a876ddd5e4) |
| 2026-12-10 | ロードマップ初版 | Pixel版固有の実装状況、残件、依存順、受入条件、更新ルールを整理。ゲームコード変更なし | 本文追加コミット |
| 2026-12-10 | SYS-110 / SYS-111 / SYS-112 | 排他停止・目的地予約、競合・取消、住民の範囲選択と直接移動、経路変更・snapshot v3。SYS-110完了、SYS-111/112一部対応。v0.4・開発者ビューとの統合版モック130+44=174合格。[詳細](PIXEL_SYSTEM_M1_STOP_PROGRESS.md) | [eba44d7](https://github.com/takenoko-kun/grit-land_pixel/commit/eba44d70fc580153980ce6f2e73b49f4e63d74aa) |
| 2026-12-10 | SYS-111 | A*後の連続経路短縮、全経路を検証する壁完成処理、指示別通知とカメラ切替を追加。168+44+32=244モック合格。厳密最短経路等は残件。[詳細](PIXEL_SYSTEM_M1_PATH_PROGRESS.md) | [0571be4](https://github.com/takenoko-kun/grit-land_pixel/commit/0571be42dbac46099a8b9a8d15ce9a2b78a20c3d) |
| 2026-12-10 | SYS-112 | 保存v2／集落v4、候補検証と一括確定、破損時の自動保存停止・退避、旧版の別キー保管、同一Tick再開比較を実装。最新描画との統合版245+44+59=348モック合格。新規開始が必要。[詳細](PIXEL_SYSTEM_M1_SAVE_PROGRESS.md) | [e19c6ff](https://github.com/takenoko-kun/grit-land_pixel/commit/e19c6ffc11703ffea2604c52b1539350c490564b) |
| 2026-12-10 | SYS-210 | 単一在庫台帳・物理資源・数量予約・運搬・建築消費・取消時の現物保持、在庫内訳UI、保存v3／集落v5。最新描画との統合版297+44+59=400モック合格。旧セーブを残し新規開始。[詳細](PIXEL_SYSTEM_M2_INVENTORY_PROGRESS.md) | [f25f300](https://github.com/takenoko-kun/grit-land_pixel/commit/f25f3007243d116d8b686525f230eccde9c9f4d7) |
| 2026-12-11 | SYS-211 | 6列の住民別仕事表・全体ON/OFF・順位比較・中断/現物保全・生活との分離、X取消、保存v4／集落v6。最新描画との統合版348+44+72=464モック合格。旧セーブ保持・新規開始。[詳細](PIXEL_SYSTEM_M2_WORK_PROGRESS.md) | [9f06594](https://github.com/takenoko-kun/grit-land_pixel/commit/9f06594f9012fdbc8787419eaf37255b7d25e6ee) |

| 2026-12-11 | SYS-212（一部） | 木壁/寝床/木床/木扉の自由配置・設計図取消・住民による解体・資材回収・扉の安全な開閉、配置UI、保存v5／集落v7。397+44+102=543モック合格。旧セーブ保持・新規開始。備蓄区域と床/設備レイヤーは残件。[詳細](PIXEL_SYSTEM_M2_BUILD_PROGRESS.md) | [6929893](https://github.com/takenoko-kun/grit-land_pixel/commit/6929893a36d2b1b73b5f9cafc7d7d6037f5a55dd) |

| 2026-12-11 | SYS-212（基本完了） | 矩形備蓄区域・複数保管先・タイル別容量/搬入予約・区域解除時現物保全・床と上部設備の重ね配置と個別撤去・保存v6／集落v8。451+44+102=597モック合格。旧セーブ保持・新規開始。[詳細](PIXEL_SYSTEM_M2_STOCKPILE_PROGRESS.md) | [0e91b68](https://github.com/takenoko-kun/grit-land_pixel/commit/0e91b682c9188a0a01ba30ba9aa3874a180a7693) |

| 2026-12-11 | SYS-213（基本完了） | 飢餓/脱水/疲労の蓄積・回復、健康と能力低下、到達可能な生活行動、寝床/孤立時の休息、健康UI、保存v7／集落v9。499+44+102=645モック合格。旧セーブ保持・新規開始。[詳細](PIXEL_SYSTEM_M2_HEALTH_PROGRESS.md) | [28364a3](https://github.com/takenoko-kun/grit-land_pixel/commit/28364a384e4ee3731fa072ef96a60b6a2b99396f) |

| 2026-12-11 | SYS-214（基本完了） | 実生成/混合操作マップの各2日、2,520監査・92復元、対照再現、資源枯渇と検証用補給。専用14＋既存645＝659合格。CI追加、ゲーム・保存形式変更なし。[詳細](PIXEL_SYSTEM_M2_LONG_RUN_PROGRESS.md) | [ed96fb2](https://github.com/takenoko-kun/grit-land_pixel/commit/ed96fb21f2fdb0db17ba66f2bc3a75bec049deab) |

| 2026-12-11 | SYS-300（基本完了） | 塵/泥/嘔吐物の独立状態・雨洗浄・床材別清潔度、Home A/Bの一意な所属と優先度、タイル詳細/強調、保存v8／集落v10。560+44+102+14=720合格。長時間区域編集・再現確認。清掃JobはSYS-301。[詳細](PIXEL_SYSTEM_M3_DIRT_PROGRESS.md) | [f4f105e](https://github.com/takenoko-kun/grit-land_pixel/commit/f4f105ec56cb353c2d629966516a50e0ebfed384) |

| 2026-12-11 | SYS-301（基本完了） | 自動/手動清掃・個別掃除ON/OFF・区域優先度と予約、中断/再指示/動的作業量、寝床前清掃と再汚染対応、操作UI・保存v9／集落v11。627+44+102+15=788合格。長時間74タイル清掃、清掃中934回監査。[詳細](PIXEL_SYSTEM_M3_CLEANING_PROGRESS.md) | [ef9af0f](https://github.com/takenoko-kun/grit-land_pixel/commit/ef9af0f9cbdaff3591653904e5c290037bd20d86) |

| 2026-12-11 | SYS-302（基本完了） | 矩形農地/農業優先度、小麦の播種・温度条件・成熟・枯死/再播種・収穫、共通在庫と運搬・UI、保存v10／集落v12。639+44+102+15+26=826合格、生活動作デザイン統合後は639+44+134+15+26=858合格。農業2日間1,200監査・24復元・59収穫。[詳細](PIXEL_SYSTEM_M3_FARM_PROGRESS.md) | [16c7509](https://github.com/takenoko-kun/grit-land_pixel/commit/16c75093ece2ee8747b59b1b2253a676423d39e1) |

| 2026-12-11 | SYS-303〜304（基本完了） | 製粉台/かまど、材料運搬・設備別加工Job・単発指示/取消・出力、食品リスク/嘔吐/健康、保存v11／集落v13。農業デザイン統合後651+44+152+15+26+66=954合格。生産2日間1,200監査、24復元、製粉26/製パン26。 [詳細](PIXEL_SYSTEM_M3_PRODUCTION_PROGRESS.md) | [16d78e0](https://github.com/takenoko-kun/grit-land_pixel/commit/16d78e0a549835806d7b812274822a08d7c48585) |

| 2026-12-11 | SYS-400（基本完了） | 住民別技能/経験/経歴/性格、実作業XP・速度補正・人物UI、保存v12／集落v14。最新生産デザイン統合後663+44+165+15+26+66+41=1,020合格。技能2日間1,200監査、24復元、農業Lv.1→7/Lv.4→10、運搬担当Lv.4不変。[詳細](PIXEL_SYSTEM_M4_PERSON_PROGRESS.md) | [5fc2654](https://github.com/takenoko-kun/grit-land_pixel/commit/5fc265413eebe1a386c5f70befefaadae2377751) |

| 2026-12-11 | SYS-401（基本完了） | 心情/記憶・性格/環境・友好/不仲・不調3種と回復、予約/物資保護・人物UI・保存v13／集落v15。建築デザイン統合後677+44+172+15+26+66+41+62=1,103合格。2日間1,200監査、24復元、5回の不調・1木材破損・回復。 [詳細](PIXEL_SYSTEM_M4_MOOD_PROGRESS.md) | [e697fed](https://github.com/takenoko-kun/grit-land_pixel/commit/e697fed8dd8eddd2fec229cb8f636c85990825f8) |

| 2026-12-11 | SYS-402（基礎完了） | 移住者1人・40日自律・CPU仕事・指示解禁・動的住民保存v14／集落v16。照明デザイン統合後695+44+196+15+26+66+41+62+43=1,188合格。4人で2日間1,200監査・24復元、解禁の1tick境界、停止/倍速、試験解禁の分離。 [詳細](PIXEL_SYSTEM_M4_ACCESSION_PROGRESS.md) | [0de7f6c](https://github.com/takenoko-kun/grit-land_pixel/commit/0de7f6c5ac2ddb701ba9a0a479dbb48d66d1fab2) |

| 2026-12-11 | SYS-403（基本完了） | 実作業/研究による3カテゴリの文明ポイント、技術3件の内容解放、研究設備排他、保存v15／集落v17。10種の試験713+44+196+15+26+66+41+62+43+56=1,262合格。2日間1,200監査・24復元・3習得・製粉/製パン各18回。 [詳細](PIXEL_SYSTEM_M4_DEVELOPMENT_PROGRESS.md) | [6fa16ac](https://github.com/takenoko-kun/grit-land_pixel/commit/6fa16acab0fa0f5338dfbf14f6bbc849fd71abfe) |

| 2026-12-11 | SYS-404（M4基本完了） | 全1,303項目合格（従来1,262＋統合37＋40日4）。4日288,000tick・2,395監査・48復元・技術3件習得・製粉/製パン各51回、40日2,880,000tick・40監査・8復元・自然解禁。発展台帳の時間/進捗検査と研究表示修正。 [詳細](PIXEL_SYSTEM_M4_INTEGRATION_PROGRESS.md) | [f1dd312](https://github.com/takenoko-kun/grit-land_pixel/commit/f1dd312473ec79bc95042fa46dac819a48b25905) |

| 2026-12-11 | SYS-404（追加回帰） | 自律住民の研究中に全体仕事OFFのまま加入期限を迎える場合の予約解放、ポイント・XP・個人設定の整合、保存拒否と再現。14項目追加、全1,317合格。 [詳細](PIXEL_SYSTEM_M4_INTEGRATION_PROGRESS.md) | 本文追加コミット |

| 2026-12-12 | SYS-501（基礎完了） | 医療1〜4/OFF、手当て/療養・医療技能、救助搬送・寝床予約、抽象手術・木製義肢、資材/患者/予約の中断保全、保存v17／集落v19。医療58＋画面13追加、全1,429合格。4日統合37・40日4再合格。 [詳細](PIXEL_SYSTEM_M5_MEDICAL_PROGRESS.md) | [0769cdd](https://github.com/takenoko-kun/grit-land_pixel/commit/0769cdd7e5159ca117810f0041548600cc0ee4f0) |

| 2026-12-12 | SYS-502（基礎完了） | 徴兵・配置・目標指定、自衛3種、通常矢の味方保護、医療中断、試験襲撃、保存v18／集落v20。全1,552項目とChromium操作を確認。[M5徴兵・防衛](PIXEL_SYSTEM_M5_DEFENSE_PROGRESS.md) | [02370d9](https://github.com/takenoko-kun/grit-land_pixel/commit/02370d9cd3177f4d8b0b46fd87309f27ced635b8) |

| 2026-12-12 | SYS-003・111・503〜504・600〜604・700〜703・800〜803・ENV | v0.16 に難易度、襲撃、遠征・交易・農場、家族・家畜、季節・防火、攻城戦、クリア後の継続と全滅後の再出発を接続。v19／集落v21。2,014項目に合格。Windows実機は未検証。 | [f894da5](https://github.com/takenoko-kun/grit-land_pixel/commit/f894da57992ec53c5bd6f622180492de2468868a) |
| 2026-12-12 | SYS-004 | 開発タブに[検索付きWiki](PIXEL_WIKI.md)を追加。10分類・84記事、セーブと独立したしおり、集落の状況と地図に合わせた案内。全2,149項目、Chromium 61項目、Wiki全記事とゲーム復帰を確認。 | [ac3d631](https://github.com/takenoko-kun/grit-land_pixel/commit/ac3d631a54ee4c75e0d7c8e12514197d2640154f) |
| 2026-12-12 | SYS-005 | [Wiki](PIXEL_WIKI.md)に34分野・初期199件、比較・検索、建築と加工の材料計算、攻略マップ、初日から初回クリアまでの8段階を追加。全84記事を維持。全2,153項目とChromium の63項目に合格。[d09da95](https://github.com/takenoko-kun/grit-land_pixel/commit/d09da952e75a8a70ec083060bcd2ef9beb0c4bde) |
| 2026-12-12 | SYS-006 | [実践チュートリアル](PIXEL_TUTORIAL.md)をタイトルとゲーム画面に追加。小麦6個の搬入と手動保存までの10章、途中再開、タッチ補助。全2,153項目とChromium の67項目、開発版と単一HTML版で10章の通し操作を確認。[aaabb94](https://github.com/takenoko-kun/grit-land_pixel/commit/aaabb948ea4453653236d8d2eb59dab675fac219) |
| 2026-12-12 | SYS-007 | 下部10項目と右側の直接操作、通知、設定、仕事表11列、チュートリアル・Wiki連携を実装。Node.js 2,153項目、Chromium 67項目、開発版と単一HTML版の管理操作・10章を確認。[21f93b8](https://github.com/takenoko-kun/grit-land_pixel/commit/21f93b8fd78fe096183c777fe42b37e1314e1708) |

次回記録テンプレート:

```md
- 日付・対象ID:
- 状態（実装中／一部実装／実装済／保留）:
- 実装内容・変更ファイル:
- 仮採用値／仕様との差分:
- 実行テスト・結果／未実施:
- 保存互換・新規開始の要否:
- 他担当との統合・残課題:
- コミット／次のID:
```

## 8. 参照資料

- [文明の進行・統合試験](PIXEL_SYSTEM_CAMPAIGN_PROGRESS.md)
- [M6 遠征・交易・外交・農場](PIXEL_SYSTEM_M6_PROGRESS.md)
- [M7 生活・家畜・加入](PIXEL_SYSTEM_M7_PROGRESS.md)
- [M8 城壁と攻城戦](PIXEL_SYSTEM_M8_SIEGE_PROGRESS.md)
- [環境・設備](PIXEL_SYSTEM_ENV_PROGRESS.md)
- [身体幅と経路](PIXEL_SYSTEM_PATH_QA.md) ／ [多数の住民・通知](PIXEL_SYSTEM_POPULATION_QA.md)

- [Pixel版移行ベースライン](PIXEL_ART_PORTING_BASELINE.md)
- [Pixel版M2実装記録](PIXEL_SYSTEM_M2_PROGRESS.md)
- [Pixel版M1停止位置・移動実装記録](PIXEL_SYSTEM_M1_STOP_PROGRESS.md)
- [Pixel版M1経路・壁・通知実装記録](PIXEL_SYSTEM_M1_PATH_PROGRESS.md)
- [Pixel版M1安全な保存実装記録](PIXEL_SYSTEM_M1_SAVE_PROGRESS.md)
- [Pixel版M2共通在庫・物流実装記録](PIXEL_SYSTEM_M2_INVENTORY_PROGRESS.md)
- [Pixel版M2仕事管理実装記録](PIXEL_SYSTEM_M2_WORK_PROGRESS.md)
- [Pixel版M2自由建築・解体実装記録](PIXEL_SYSTEM_M2_BUILD_PROGRESS.md)
- [Pixel版M2備蓄区域・建築レイヤー実装記録](PIXEL_SYSTEM_M2_STOCKPILE_PROGRESS.md)
- [Pixel版M2生活・健康実装記録](PIXEL_SYSTEM_M2_HEALTH_PROGRESS.md)
- [Pixel版M2長時間統合検証](PIXEL_SYSTEM_M2_LONG_RUN_PROGRESS.md)
- [Pixel版M3汚れ・清掃区域](PIXEL_SYSTEM_M3_DIRT_PROGRESS.md)
- [Pixel版M3清掃Job](PIXEL_SYSTEM_M3_CLEANING_PROGRESS.md)
- [Pixel版M3小麦農業](PIXEL_SYSTEM_M3_FARM_PROGRESS.md)
- [Pixel版M3食品生産](PIXEL_SYSTEM_M3_PRODUCTION_PROGRESS.md)
- [Pixel版M4個性・技能](PIXEL_SYSTEM_M4_PERSON_PROGRESS.md)
- [Pixel版M4心情・関係](PIXEL_SYSTEM_M4_MOOD_PROGRESS.md)
- [Pixel版M4加入・自律](PIXEL_SYSTEM_M4_ACCESSION_PROGRESS.md)
- [Pixel版M4文明発展・研究](PIXEL_SYSTEM_M4_DEVELOPMENT_PROGRESS.md)
- [Pixel版M4統合検証](PIXEL_SYSTEM_M4_INTEGRATION_PROGRESS.md)
- [旧版の段階別デモ実装計画 M0〜M8](specs/grit-land/DEMO_IMPLEMENTATION_PLAN.md)
- [旧版の現行仕様サマリー](specs/grit-land/CURRENT_IMPLEMENTATION_SPEC.md)
- [正式仕様索引](specs/grit-land/README.md)／[採用済み](specs/grit-land/ADOPTED_FEATURES.md)／[不採用](specs/grit-land/REJECTED_FEATURES.md)／[未決定](specs/grit-land/OPEN_DECISIONS.md)
- [旧版の要件追跡](specs/grit-land/16_TRACEABILITY_AND_ROADMAP.md)

本書のSYS-IDはPixel版の作業追跡IDであり、旧版のGL-FEAT等の採用決定IDを置き換えるものではない。詳細仕様や個別要件の取り込み漏れは対象章を読む際に本書へ追加する。

| 2026-12-11 | SYS-500（基礎完了） | 6部位負傷・後遺症・欠損・能力・行動不能/死亡、Job/物資/停止予約解放、保存v16/集落v18。既存1,317＋身体41＝1,358合格。旧セーブ保管・新規開始。[詳細](PIXEL_SYSTEM_M5_BODY_PROGRESS.md) | [3138acd](https://github.com/takenoko-kun/grit-land_pixel/commit/3138acdc77d5080c161b125bc48f64305099b1d4) |
