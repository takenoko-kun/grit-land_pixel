# 10 — 戦闘、防衛、敵AI

状態: **DRAFT**。中世の武器例はCONFIRMED。数式・盾・弾薬・攻城の詳細は未承認。  
依存: [04](04_AI_JOBS_PATHING.md)、[06](06_HEALTH_MEDICINE.md)、[08](08_BUILDING_ROOMS_UTILITIES.md)。

## 1. 参照の切り分け

RW-REF: 住民の戦闘と負傷が生活へ影響するゲーム性は公式紹介に含まれる。[S01] 壁を突破して侵入する襲撃は無料1.3更新の説明にある。[S05] 本章の命中・防具・盾の式は**新規設計**であり、RimWorldの確率式を保証しない。

## 2. 徴兵と命令

`drafted=true`で通常Jobを止め、CombatControllerへ切り替える。命令例: 指定位置へ移動、敵を攻撃、指定地点を狙う、待機、自動応射の可否、救助対象を運ぶ。

- 徴兵解除で、以前のJobは再検証して再開する。対象消失・政策変更なら取り直す。
- 混成選択では各人の武器/移動能力に応じた結果を返す。
- 指定位置が塞がっている場合、近隣セルへ分散するか失敗するかを明示する。
- 心神喪失・重傷・拘束による命令不能をUIへ理由付きで返す。

## 3. 武器、防具、装備スロット

```text
WeaponDef { mode: Melee|Ranged, range_min, range_max,
 warmup_ticks, cooldown_ticks, burst_count, burst_interval,
 accuracy_curve, damage_def, penetration,
 projectile_speed?, ammo_policy: None|Consumable,
 required_hands, tags[] }
ArmorDef { covered_parts[], layer, protection_by_type,
 durability_loss_rule, movement_modifier }
AttackState { attacker_id, target_ref, phase, remaining_ticks,
 aim_cell, shot_index, action_nonce }
```

弓の矢や投石の石を在庫として消費するかは未確定。**武器があるから弾薬生産も必須、と自動採用しない**。試作定数では無弾薬モードを使い、消耗弾モードの入口だけ確保する。

## 4. 攻撃状態機械

```text
AcquireTarget → MoveToRange → Aim/Windup → Release/Strike → Cooldown
                             ↘ Cancel（武器喪失、不能、射線喪失等）
```

敵が移動したら射程/射線/敵対関係を再確認する。矢を放った後の武器喪失で既に飛んでいる投射物を消さない。近接攻撃は接触可能範囲、向き、対象の有効性を打撃時に検証する。

## 5. 射線と視覚遮蔽

**画面で木の後ろに隠れることと、弓矢が木に遮られることは別。** GPUの深度結果を戦闘判定へ読まない。

- 論理セルに `blocks_sight / cover_ratio / obstruction_height` を持つ。
- 射線は送射点→目標点のsupercover線分走査等で障害物セルを列挙する。
- 射手・対象自身の占有セルは専用規則で除外/処理する。
- 完全遮蔽物は攻撃不可。低遮蔽物は命中率補正や遮蔽物への命中へ変換する。
- 斜め壁の角を抜けるかは移動とは別の射線規則として固定する。
- カメラを45度から変更しても命中結果が変わらない。

## 6. 命中モデル（試作用の独自案）

基本モード案は**発射時の照準誤差＋飛翔中の衝突**。命中確率を引いてさらに同じ理由で衝突確率を引く二重減衰を避ける。

```text
precision = clamp(base_accuracy(distance)
                  * shooting_skill_factor
                  * sight_and_manipulation_factor
                  * weather_factor, min_precision, max_precision)
error_radius = error_curve(precision, distance)
aim_point = predicted_target_position + sample_disk(error_radius, combat_rng)
spawn Projectile(origin, aim_point, speed, damage, source)
```

予測射撃をどこまで行うか、移動目標補正は設定値。原作再現検証が必要なら、距離・技能・明るさ・天候・遮蔽を1要因ずつ変えて実測する。上記をRimWorld実装と記載しない。

投射物は固定Tickの位置を保存し、前位置→次位置の線分で衝突検査する。高速矢が薄い壁をすり抜けないよう、点の重なりだけで検査しない。見た目の放物線は演出可能だが、地形越しの着弾を許す攻城弾は別の軌道ルールにする。

## 7. 防具と盾

試作用防具案: 命中部位を覆うレイヤーを外側から処理。

```text
r = clamp(armor_resistance - attack_penetration, 0, 10000)
remaining_damage = max(0, floor(incoming_damage * (10000-r) / 10000))
armor_wear = wear_rule(incoming_damage, damage_type)
```

この連続減衰案は原作と同じ方式ではない。確率で弾く/半減する方式への変更は一箇所のArmorResolverで行えるようにする。

**盾はGrit Land向け追加設計候補。** 持ち手、正面角度、受け可能な攻撃、受け流し率、スタミナを使うか、両手武器との排他を定義する。最初は「正面の指定角度内で防御補正」の最小案。盾の見た目だけで前後全方位無敵にしない。具体角度/数値は未確定。

## 8. 誤射、範囲攻撃、罠

投射物は発射後に味方に当たる可能性を設定で制御する。友軍誤射抑制は発射判断と実際の衝突を区別し、弾が味方をすり抜ける設定なのか、撃つのを控える設定なのかを明確にする。

範囲攻撃: 発生点→半径内候補→遮蔽物→距離減衰→DamageRequest。対象順と乱数順を固定する。二次延焼・崩落は別イベントとして予算付きで処理する。

罠: 未作動/作動/再設置待ち、所属判定、発見状態、通過判定、補充Recipe。飛行動物や倒れて運ばれているPawnの判定を分ける。地雷や近代爆薬は中世版へ無断追加しない。

## 9. 敵集団AI

個体AIとGroupPlanを分ける。

```text
GroupPlan: Spawn → Approach → Stage/Wait → Assault
                    ↘ Breach / Steal / Kidnap / Retreat → Exit
```

- 目標選択は集落への到達性、敵戦力、価値、被害、敵対状態を使う。
- 襲撃者はマップ端等の許可スポーン位置から入り、密閉寝室に理由なく現れない。
- 通常侵入、壁突破、包囲、物資奪取、誘拐、撤退を異なる戦術Defにする。
- グループ損害/士気閾値で撤退を判断できる。倒れた味方を運ぶ行動は別候補。
- 盗む品や誘拐対象にもLocation/所有権トランザクションを使う。
- 最短経路がない場合は永久に壁へ歩かず、突破候補か退却へ切り替える。

## 10. 投石機・攻城の候補仕様

世界観の武器例としての投石機と、実際の攻城ルールは分ける。提案構成: 設置/組立→担当者/装填→照準→発射→再装填。人数、弾薬、最低射程、壁への倍率、持ち運び、誤差、屋根への影響は未確定。

最初から高度な剛体破壊や物理的な石の反跳は不要。セル単位の着弾と建物HPでゲーム性を検証し、演出を後から足す。

## 11. 死傷・戦後処理

戦闘終了で全負傷がリセットされない。救助、捕縛、手当、火消し、遺体処理、装備回収、建物修復を通常Jobへ接続する。敵対終了/降伏で既存攻撃が継続しないよう、各発射時に関係revisionを再確認する。

## 12. 受入テスト

| ID | Given / When | Then |
| --- | --- | --- |
| T-COM-01 | 遮蔽物を画面だけ非表示 | 射線・命中結果は不変 |
| T-COM-02 | 高速矢が薄い壁を横切る | 線分判定で衝突し貫通しない |
| T-COM-03 | 発射後に射手死亡 | 飛翔中弾の結果は規則どおり継続 |
| T-COM-04 | 防具非対応部位へ命中 | その防具を誤適用しない |
| T-COM-05 | 正面/背後から盾へ攻撃 | 採用した角度ルールを満たす側だけ効果 |
| T-COM-06 | 襲撃の道を閉塞 | 突破候補/撤退へ進み無限待機しない |
| T-COM-07 | 誘拐対象を出口へ搬送中に撃破 | 対象の所有者と位置が整合し消えない |
| T-COM-08 | 投射物飛翔中に保存 | 再開後の位置・命中・乱数が一致 |
| T-COM-09 | 味方誤射設定を変更 | UI説明と衝突/発射抑制の挙動が一致 |
| T-COM-10 | 休戦成立後に攻撃開始要求 | 関係revisionを再検査し停止/確認を返す |
