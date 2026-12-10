# 17 — Grit Land：調査出典・確認範囲・未検証事項

> **TEMPLATE／未実装** — 最終更新 2026-10-14。  
> 参照元：[RimWorld 17：調査出典・確認範囲・未検証事項](../rimworld/17_SOURCES_AND_RESEARCH.md)  
> 原作参照の全節と対応する。**参考機能の羅列はGrit Landへの採用を意味しない。**

## 1. 確定事項（CONFIRMED）

| 関連決定ID | 確定している内容 | 確定していない範囲 |
| --- | --- | --- |
| （なし） | この章の詳細について新たにユーザーが確定した事項は**まだない** | 元資料の数値・提案・出典は自動採用しない |

## 2. RimWorld参照資料との対応・未確定一覧

| Grit Land項目ID | 対応するRimWorld節 | Grit Landで決定すること | 採用判断 | 独自変更/理由 |
| --- | --- | --- | --- | --- |
| GL-17-01 | [1. 出典の読み方](../rimworld/17_SOURCES_AND_RESEARCH.md) | 原作参照と独自設計案をどの証拠基準で区別するか | **未確定** | — |
| GL-17-02 | [2. RimWorldの一次資料](../rimworld/17_SOURCES_AND_RESEARCH.md) | 原作のどの公式情報を何版の根拠として採用するか | **未確定** | — |
| GL-17-03 | [3. Godotの一次資料](../rimworld/17_SOURCES_AND_RESEARCH.md) | Godotのどの版のAPIを参照するか | **未確定** | — |
| GL-17-04 | [4. 検証していないこと](../rimworld/17_SOURCES_AND_RESEARCH.md) | 原作挙動不明、再現できない式などの限界をどこに置くか | **未確定** | — |
| GL-17-05 | [5. VERIFYバックログ](../rimworld/17_SOURCES_AND_RESEARCH.md) | 未検証事項の優先順位・担当と調査結果をどう管理するか | **未確定** | — |
| GL-17-06 | [6. 将来のブラックボックス検証票](../rimworld/17_SOURCES_AND_RESEARCH.md) | 入力条件・操作・観測・差分・再現手順をどう記録するか | **未確定** | — |

## 第8問：史実に基づく冷却・屋根・乾燥保存の参考資料（2026-10-14）

この節は**史実・科学的根拠の調査メモ**。記載した設備が自動的にゲーム仕様へ採用されるわけではない。

| テーマ | 確認したこと | 主な出典 | Grit Landの採否 |
| --- | --- | --- | --- |
| 古い気化熱利用 | 水が素焼きの壺の表面から蒸発して内部を冷やす原理は古くから存在。歴史的な個別容器の用途は出典ごとに慎重に確認する | [Birmingham Egyptology](https://more.bham.ac.uk/birminghamegyptology/eton-myers-project/virtual-museum/objects-come-to-life/articles/vessel-for-this-life-and-the-next/)、[Botijo Museum](https://museodelbotijo.com/en/science-of-a-botijo/) | **史実準拠の非電動冷却方針は確定**。壺式具体装置は未確定 |
| 二重壺・濡れた砂の形式 | Mohammed Bah AbbaのPot-in-Pot Coolerは1995年の設計で、中世に同一製品があったとは言えない | [Smithsonian](https://www.si.edu/es/object/pot-pot-cooler%3Achndm_DO90.012)、[FAOの製作例](https://www.fao.org/4/a1549e/a1549e01.pdf) | **技術的に可能な創作設備として正式採用（2026-10-14）**。機能の数値は未確定 |
| 蒸発冷却の効率 | 高温・乾燥・通風で効きやすく、湿った環境では弱い。食品の種類によっては冷蔵庫ほど冷えない | [FAO：伝統的な壺による冷却](https://www.fao.org/4/y5169e/y5169e0a.htm)、[FAO AGRIS 研究例](https://agris.fao.org/search/en/providers/122436/records/67598a0dc7a957febdfb757d) | **物理原理を尊重する方針は確定**。効率式・湿度効果の数値は未確定 |
| 屋根の熱特性 | 葺き方・厚さ・下地・通気層・支持荷重による物理的な差がある。史実では茅屋根を重ねる修繕が行われた | [Historic England：茅屋根](https://historicengland.org.uk/advice/technical-advice/buildings/thatching-advice) | **Grit Landは屋根の追加改修を採用**。一方、**第10問C案で屋根の支持距離・構造的崩落のゲーム処理を明示不採用**。史実の荷重計算をゲームの施工制限へ自動反映しない |
| 中世の食料保存 | 乾燥は穀物・肉・魚・果物等で使われ、塩蔵/燻製/発酵なども存在 | [Medieval Food Preservation](https://www.thoughtco.com/medieval-food-preservation-1788842) | **乾燥主体は確定**。塩蔵・燻製・発酵の個別実装は未確定 |
| RimWorldの保存 | 食品は低温で腐敗が遅くなり、凍結で腐敗停止。電動冷凍庫が大容量保存の主流だが、ペミカンなどの長期保存食もある | [Temperature](https://rimworldwiki.com/wiki/Temperature)、[Pemmican](https://rimworldwiki.com/wiki/Pemmican) | **電動冷凍庫を中心とする保存運営は不採用**。低温保存と乾燥主体は確定 |

### 技術的実現可能性の新方針（2026-10-14）

- **確定：** 電気設備は不採用。歴史上の発明年に限定せず、当時の材料・技術なら合理的に可能な非電動技術は採用候補にしてよい。**Pot-in-Pot Coolerは個別採用済み**。
- **第9問で確定したこと：** 既存の壁・屋根を活かして外装・補強・下地・瓦等を追加施工する方針。**荷重・火災・湿気で必要なら部分更新を認める**。実物の全層を常に積む必要はなく、既存建築を維持した改修という操作を採用。
- **引き続き未確定：** 個別材料の正式な重ね順・実際の厚み・断熱値/耐久値・施工技術・部分撤去の判定。
- **建築の追加改修資料：** [Historic England：外壁側の追加](https://historicengland.org.uk/advice/technical-advice/retrofit-and-energy-efficiency-in-historic-buildings/upgrading-thermal-elements-installing-insulation/external-wall-insulation/)、[Historic England：屋根の伝統的補修](https://historicengland.org.uk/advice/technical-advice/buildings/thatching-advice/)。
- **第10問C案（明示不採用）**：ゲーム内で屋根支持距離・支持喪失による屋根崩落を計算しない。RimWorldの6マス支持・Crush被害は比較情報にとどめる。[RimWorld Wiki — Roof](https://rimworldwiki.com/wiki/Roof)。この不採用は建築のリアルな見た目・屋根の温度機能の不採用ではない。

### 第11問：火災・延焼・屋根が消える条件（2026-10-14）

- **RimWorldの挙動：** 木壁・植物・家具などが着火・延焼し、住民の消火Jobがある。屋内では火災が気温を上昇させ、壁や柱が焼失した際には屋根の支持不足から落下崩落する場合がある。[RimWorld Wiki — Fire](https://rimworldwiki.com/wiki/Fire)、[Roof](https://rimworldwiki.com/wiki/Roof)。
- **Grit Landで採用：** 火災・延焼・被害・消火。**その建物の壁がすべて失われれば屋根を状態から自動削除（無害）**。
- **不採用を維持：** RimWorld型の6マス支持半径/屋根荷重判定とCrushダメージ。全壁消失時の屋根削除は物理崩落ではない。
- **第11問時点で未確定だった接続判定：** 第12問A案で連続屋根群に壁が1か所以上つながれば維持する方式は**採用済み**。上下左右4方向/斜め8方向等の具体判定は引き続き未確定。火災のダメージ数値/煙/雨なども未確定。**第13問では小火/大火の消火資源方式を確定**。

### 第13問：RimWorldの消火とGrit Landの資源式消火（2026-10-14）

- **確認した原作挙動：** RimWorldの一般的な住民の消火は炎を**踏み消して**行い、水・砂を消耗品として使わない。自動消火の対象はHomeエリア等に制限される。別方式として消火泡装備/設備があり、それらには資材や装備、場合によっては補充燃料の仕組みがある。[Fire](https://rimworldwiki.com/wiki/Fire)、[Home area](https://rimworldwiki.com/wiki/Home_area)、[Firefoam pop pack](https://rimworldwiki.com/wiki/Firefoam_pop_pack)。
- **Grit Landの新たな確定：** 第13問A案。小火は踏み消し等で消耗資源を使わず、大火では水・砂等の消耗資源を**補給/運搬して消費**する。火災の規模に応じて方法を切り替える。水と砂の併用・代替関係や量は未確定。
- **第13問時点で未確定だった点：** 火災規模の閾値・水/砂の量/効率、桶/道具、貯蔵、水源・住民Job。**第14問A案で井戸・川等からの採水、砂採取・備蓄と運搬、同じ水資源を消火/壺冷却へ供給する方針を確定**。具体的な採取量、貯蔵/運搬設備、仕事の優先度は未確定。**枯渇と回復の基本方針は後続の第15問A案で確定済みで、量/速度は未確定**。
- **区別：** RimWorldの消火泡設備をGrit Landに採用したわけではない。中世風の資源式消火を採用しただけであり、**新しい電気設備は引き続き不採用**。

### 第14問：RimWorldバニラと水・砂資源を使ったGrit Landの差（2026-10-14）

- **RimWorldバニラ（RW-REF）：** 川/水辺の地形は存在するが、住民が一般の消火Jobのために井戸から水を汲み、砂を採掘・貯蔵する**共通資源在庫システムは標準仕様ではない**。通常は炎を踏み消す。[Fire — RimWorld Wiki](https://rimworldwiki.com/wiki/Firefighting)。
- **RimWorld MODとの区別：** [Dubs Bad Hygiene](https://github.com/ScribioTeam/Dubs-Bad-Hygiene)などが井戸、配管、貯水槽、風力/電気ポンプ、衛生などを追加する。**バニラの標準機能と誤認しない**。
- **Grit Landで採用済み：** 井戸/川から採水して砂も採取、双方を備蓄/運搬し、大火の消火と壺式冷却で水を共用。**第15問では採水可能量の季節/雨/乾燥変動と渇水/回復を追加採用**。具体的な供給量・処理式、飲用・灌漑/配管等の採否は未確定。
- **第15問A案で解決：** 井戸/川の採水量が季節・雨・乾燥に応じて変動し、渇水/枯渇で制限/停止・降水等で回復する基本挙動を採用。**完全流体シミュレーションは不採用**。**未確定：** 採水量と回復量の具体値、雨/季節の数式・水位/流量表現、可用性UI。

### 第15問：RimWorldの水地形とGrit Landの渇水システム（2026-10-14）

- **RimWorldの原作仕様（RW-REF）：** バニラの住民による一般消火は炎を踏み消す方法であり、井戸・河川の採水可能量を消費し、季節の降水と連動して回復する**水資源循環システムを持たない**。[Firefighting](https://rimworldwiki.com/wiki/Firefighting)。
- **MODとの違い：** [Dubs Bad Hygiene](https://steamcommunity.com/sharedfiles/filedetails/?id=836308268)は井戸/ポンプ/水タンク等を追加し、[開発者の説明](https://steamcommunity.com/workshop/filedetails/discussion/836308268/1729828401667899404/)には地下水の表示・井戸の使い方がある。**バニラの標準仕様として引用しない**。
- **Grit Landの確定方針：** **季節・降雨・乾燥による井戸/川の可採量の変化、渇水・枯渇時の採水制限・降雨等による回復を採用**。水源内の可採量と採取済み在庫を分ける。
- **実装しない方式：** 水タイルごとの液体運動や圧力等を網羅する**完全流体シミュレーション**。水源量の数式は未確定であり、単純な水位アニメーション等の視覚効果まで排除する判断ではない。
- **未確定：** 地図と井戸/河川の実地形の表現、気候入力・数値/更新間隔、季節の始まり・天候の細部、渇水の通知、住民の飲み水・農業用途（第16問以降で個別採否）。

### 第16問と別チャットの描画方針：RimWorldとの差・飲水安全性（2026-10-14）

- **RimWorld（バニラ）**：通常の住民のNeedsはFood/Rest/Recreation等で、**独立した喉の渇き欲求は標準にない**。[RimWorld Wiki — Needs](https://rimworldwiki.com/wiki/Needs)。Dubs Bad HygieneのようなMODが飲水やThirstの要求を追加するが、MODをバニラと混同しない。[MOD](https://steamcommunity.com/sharedfiles/filedetails/?id=836308268)。
- **Grit Landで追加確定：** 食料とは独立した定期的な飲水と水不足による健康被害、井戸/川の源別品質と濾過・煮沸による水処理を採用する。**井戸水の濾過は必須ではない**が、汚染されないと断言しない。未処理川水には発病リスクを設ける。
- **科学上の注意：** [CDCの井戸水ガイド](https://www.cdc.gov/drinking-water/safety/guidelines-for-treating-well-water.html)によれば井戸水にも有害微生物・化学物質が含まれ得る。[CDCの緊急用飲水処理](https://www.cdc.gov/water-emergency/about/index.html)では濁った水をろ過/沈殿させた後の煮沸を推奨し、**煮沸は病原体を殺せても化学的汚染を除去できない**と記載する。**濾過だけですべての病原体が消える等の不正確な仕様を避ける**。
- **描画の改訂：** 旧方法Bは2D風背景と3Dキャラを同一World3Dで表現する案。今回の決定では**地形・建物・木・設備・キャラすべてを3Dのワールド実体**にする。UIは2D。**屋根は描画せず論理のみ**。カメラ45度・MultiMesh/GridMapなどの個別技術は未確定。
- **RimWorld表示との比較：** 開発元[Ludeon FAQ](https://ludeon.com/blog/faq/)ではRimWorldをタイル基盤の2Dゲームと説明している（ゲームの使用エンジンは新発表により変更され得るため、古いエンジン記述を現在の情報として引用しない）。Grit Landは簡素な2D風画風でもゲーム世界は3Dを基本とする。
- **今回未確定：** 脱水症状・水処理の正確な数値/設備、3D素材とGodotノード、屋根の内部状態を可視化するUI。

### 第17問：飲料水の独立浄化工程と事前備蓄（2026-10-14）

- **RimWorldバニラ（RW-REF）：** 入植者のNeedsにFood/Rest/Recreationなどはあるが、**通常の入植者に独立のThirst欲求がない**。濾過Job・煮沸Job・飲料水の完成品在庫が住民の必須生活資源となる仕組みはバニラの標準機能ではない。[Needs — RimWorld Wiki](https://rimworldwiki.com/wiki/Needs)。
- **MODとの区別：** [Dubs Bad Hygiene](https://github.com/ScribioTeam/Dubs-Bad-Hygiene)は水・衛生/入浴や配管等を拡張するMOD。**原作標準の浄水工程と混同しない**。MODの設備性能や燃料消費をGrit Landに自動移植しない。
- **Grit LandのA案（CONFIRMED）：** **濾過・煮沸をそれぞれ独立した住民の加工作業とし、完成した飲料水を飲用前に別途備蓄**。通常の井戸水には濾過を必須としない。未処理の川水に病気リスクがあり、濾過・煮沸を安全化の基本工程とする。
- **科学的な注意：** 濾過はフィルター次第で除去する成分が違う。煮沸は微生物のリスクを減らすが化学汚染を除去できない。[CDC Drinking Water Emergencies](https://www.cdc.gov/water-emergency/about/index.html)。井戸水は必ず安全とは断言しない。
- **未確定：** 濾過器・炉/容器と薪、バッチ量・処理時間・ロス、浄化の成功/水質別の発症率、処理済み水の貯水容器の具体材質/容量と生水混合の水質式（受動的再汚染は第19問で撤回）、Jobの優先順位と在庫予約・セーブ。
- **後続決定：** 第18問A案で受動的再汚染も採用したが、**第19問でこれを撤回し生水との混合による水質低下のみ維持**。

### 第18問：貯蔵した飲料水の再汚染・混合による危険性（2026-10-14）

- **原作RimWorldとの差：** バニラには通常入植者のThirstや、飲料水を採水/浄化/貯蔵して水質を維持する標準システムがない。よって**浄化済みの飲料水が容器から再汚染されること/原水を混ぜて危険性が上がることは原作の標準機能ではない**。[RimWorld Wiki — Needs](https://rimworldwiki.com/wiki/Needs)。水/衛生関連の[Dubs Bad Hygiene](https://github.com/ScribioTeam/Dubs-Bad-Hygiene)はMODとして区別。
- **第18問当時の採用（第19問で一部撤回）：** 当初は容器の清潔さ/密閉・保管環境からの受動的再汚染と原水混合の水質低下を採用していたが、**第19問で受動的再汚染を撤回**。**原水を完成水と混ぜた際の安全性低下のみ維持**。具体的な混合式・病気率は未確定。
- **現実の参考とゲーム仕様の区別：** [CDC Safe Water Storage](https://www.cdc.gov/global-water-sanitation-hygiene/about/about-safe-water-storage.html)は清潔で密閉できる容器・清潔な取水器具が現実の再汚染防止に重要と説明。**Grit Landではゲームを簡略化し、水瓶の通常使用/経年/保管環境起因の汚染は第19問で不採用**。現実の安全性を否定するものではない。
- **混合の扱いで未確定：** 危険度は低下すると確定したが、**少量の生水を足すと全量が必ず最悪になる**等の極端な汚染式は未承認。生水/浄水の量に応じた混合リスク、病原体/濁り/毒性の別々の扱いは次の判断で具体化できる。
- **科学・時代感の区別：** 水の再汚染や密閉容器の効果は普遍的な原理。現代のプラスチックタンクや塩素剤・電気浄化設備を中世のGrit Landへ自動的に移植したわけではない。 **第19問で水瓶の通常保管の再汚染はゲームの仕様から除外した**。

### 第19・20問：RimWorld型の部屋清潔度と独自の部屋別清掃優先度（2026-10-15）

- **RimWorldバニラの清潔度：** [Rooms](https://rimworldwiki.com/wiki/Rooms)と[Filth](https://rimworldwiki.com/wiki/Filth)では、床材・血液/泥などが部屋のCleanlinessに影響し、調理の食中毒、医療/感染、研究速度、部屋の印象に関連する。[Work](https://rimworldwiki.com/wiki/Work)は住民別・作業種類別の仕事優先度と清掃Jobを扱う。
- **原作とMODの区別：** 独立した**エリア/部屋別の清掃優先度**はバニラの仕事優先度とは別。[Cleaning Priority MOD](https://github.com/emipa606/CleaningPriority)は清掃対象エリアごとの優先設定を追加する例であり、バニラと混同しない。
- **Grit Landの第19問：** **RimWorld型の床/部屋清潔度と住民の掃除を採用**。一方で、**貯水容器の通常使用/経年による受動的汚染と水瓶の清掃Jobは不採用**。第18問A案から**生水混合の水質低下だけを維持**。
- **Grit Landの第20問B案：** **部屋ごとに清掃優先度を設定可能**。数値段階・初期値、汚れの発生/清掃速度、部屋の分割/統合や屋外清掃の扱いは未確定。
- **実装/動作テスト：未着手**。住民の清掃Jobは一般の床/部屋に適用し、貯水容器には作成しない。

### 実装判断時の確認事項（VERIFY）

- 水分・湿度・風による気化熱冷却の実効値は地図の気候と室内通風を確定してから決定する。湿気の多い地図で同じ効率にして「史実準拠」とは言わない。
- 瓦の色・空気層・熱容量・日射反射・厚さ・茅/木などの施工要因は熱工学の資料と照合し、**単純な瓦＞木の断熱ランキングを史実として断定しない**。
- 乾燥食品の保存性と寒冷地での腐敗抑制は別の物理・ゲーム機構。食品が凍っても屋外の風雨・動物被害・栄養の変化は自動的に解決しない。

## 3. 具体的な実装仕様の記入欄（機能採用後に複製）

- **機能ID：** GL-17-XX
- **採用状態と明示的な範囲：** 未確定 / 一部確定 / 確定 / 不採用 / 保留
- **実装・テスト状態：** 未着手 / 実装中 / 実装済 / 検証済
- **元RimWorld資料・該当節／確認済みの出典：** ../rimworld/17_SOURCES_AND_RESEARCH.md のXX節、未検証事項
- **ユーザー決定の記録（日付/根拠）：** 未記入
- **ゲーム内の目的と期待動作：** 未記入
- **原作からの継承/中世化/独自化/除外：** 未記入
- **依存、入力、出力、型、担当システム：** 未記入
- **処理手順、更新順序、状態遷移：** 未記入
- **失敗、競合、キャンセル、中断：** 未記入
- **画面/音/通知、操作・例外：** 未記入
- **セーブ/ロード/再開・互換：** 未記入
- **性能要件・計測方法：** 未記入
- **テスト（正常/境界/異常/保存）：** 未記入
- **実装・レビュー・検証の証拠：** 未記入

## 4. 確定履歴と進捗

| 日付 | GL機能ID | 確定範囲・決定理由 | 実装状態 |
| --- | --- | --- | --- |
| — | — | 未記入 | **未着手** |

**共通ルール**：確定は[採用済み一覧](ADOPTED_FEATURES.md)に、未確定は[未確定事項](OPEN_DECISIONS.md)に記録。暫定数値はPROVISIONAL、原作未検証はVERIFYとし、承認とは分ける。[記入ガイド](00_SPEC_TEMPLATE.md)。
