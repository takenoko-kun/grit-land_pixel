# 02 — データモデルと共通インターフェース

状態: **DRAFT**。以下は言語非依存の型契約。GDScript/C#はまだ選ばない。

## 1. 定義データとプレイ状態

`Def` は読み取り専用のマスターデータ。`State` はセーブ対象。Godot ResourceをDefの制作に使う案はあるが、セーブの外部入力から任意Resourceやスクリプトをロードしない。

```text
DefId = String          // 例: grit:food.rough_meal。翻訳名とは別
EntityId = UInt64       // JSONでは桁落ち回避のため10進文字列
MapId, PawnId, JobId, QuestId, FactionId = typed ID
Tick = Int64            // 0以上、丸めず保存
Ratio = Int32           // 0..10000 = 0..100%
MilliUnit = Int64       // 栄養/重量/作業量など単位の1/1000
Cell = { x: Int32, z: Int32 }
Revision = Int64
Result<T> = Ok(T) | Error(code, details)
```

整数の乗算はオーバーフローを検査する。`mul_ratio(v,r)=floor(v*r/10000)`、負数は明示的にfloorを使う。反復の微小変化は剰余を保持し、端数切り捨てでゼロになり続けない。

## 2. 基本実体と位置

```text
EntityState {
  id, def_id, revision, created_tick,
  faction_id?: FactionId,
  location: Location,
  components: typed component records
}
Location = OnMap(map_id, cell, sub_x, sub_z)
         | InContainer(container_id, slot)
         | CarriedBy(pawn_id)
         | InCaravan(caravan_id)
         | WorldHolding(group_id)
         | Destroyed(tick, reason)
```

同じアイテムを `OnMap` と `CarriedBy` の両方に登録しない。地図の空間インデックス・容器リストはLocationの索引であり、独立の所有権ではない。移動時は所有者と索引を同じトランザクションで更新する。

## 3. 住民・種族・身体

```text
PawnDef { body_def, base_stats, need_defs[], diet_tags[], species_tags[], art_def }
PawnState {
 id, def_id, name, birth_tick_or_age, faction_id,
 membership, life_state, mobility_state, presence_state,
 background_ids[], trait_ids[], skill_states{},
 needs{}, mood, memories[], relationships{},
 body_parts{}, conditions[], capacities{},
 equipment_slots{}, apparel_ids[], inventory_container_id,
 policy_ids{food,apparel,medicine,drug,area,schedule,work},
 current_job_id?, queued_order_ids[], drafted,
 next_decision_tick, decision_revision,
 death_event_id?, corpse_entity_id?
}
Membership = Colonist | Prisoner | Guest | Neutral | Hostile
LifeState = Active | Downed | Dead
MobilityState = Walk | Crawl | Immobile
PresenceState = Present | Missing
SkillState { xp_milli, level, passion, last_used_tick }
NeedState { value: Ratio, remainder, last_tick, thresholds_def_id }
MemoryState { def_id, source_id?, created_tick, expires_tick?, stack_key, magnitude }
RelationState { other_pawn_id, type_ids[], opinion, last_interaction_tick }
BodyPartState { part_id, parent_part_id?, hp_milli, missing, replacement_def_id? }
ConditionState { id, def_id, part_id?, severity, immunity, tend_quality,
                 last_tended_tick?, expires_tick?, progress_remainders{} }
```

**身分・生命状態・移動能力・所在確認を別々に保持する。** 捕虜が倒れた場合は `membership=Prisoner, life_state=Downed` となり、捕虜の情報を失わない。`Neutral/Hostile`は操作主体から見た関係であり、正本のFactionRelationから再計算する。UI用の総合状態はこれらから導出し、別の正本として保存しない。

`can_move/can_manipulate/can_speak/can_work` は身体・精神・拘束等から導く能力値。`mobility_state`は能力変化時に再計算するキャッシュで、ロード時にも再検証する。`Dead`は終端状態で、復活はOPTIONALの明示コマンド以外許可しない。

死亡時はPawnの人格・関係・身体記録を履歴として保持するが、能動Pawnとしての空間占有とJobを解除する。物理的な遺体は別のCorpse Entityが唯一のLocationを持ち、`corpse_entity_id`で対応付ける。Pawnの最終地点は履歴情報であって、遺体と別に占有・在庫へ数えない。死亡イベントと遺体生成は一括確定する。

## 4. アイテム・レシピ・製作指示

```text
ItemDef { tags[], stack_limit, mass_milli, nutrition_milli,
          max_durability, rot_def?, material_rules?, quality_enabled,
          equipment_def?, market_base, art_def }
ItemState { quantity, durability, quality?, material_def?,
            ingredient_signature, rot_progress, contamination_tags[],
            forbidden, owner_claim?, revision }
RecipeDef { input_slots[], outputs[], work_milli, station_tags[],
            skill_id?, minimum_level, temperature_range?, research_ids[] }
IngredientSlot { allowed_filter, amount, measure: Count|Nutrition|Mass }
BillState { id, recipe_id, owner_station_id, order,
            mode: Count|UntilTarget|Forever, remaining_count?, target?,
            pause_at_target, resume_below?, ingredient_filter,
            product_filter, radius_cells?, worker_filter,
            output_destination_policy, suspended }
WorkpieceState { recipe_id, bill_id, work_done, consumed_input_records[],
                 material_result, quality_context, owner_job_id? }
```

同種の完成品でも品質・素材・汚染・鮮度の条件が異なれば、製作目標数への算入を分ける。`Count`の減算は仕事を始めた時でなく、完成トランザクション時に1回だけ行う。

## 5. マップ・部屋・建築

```text
WorldState { seed, generator_version, tiles[], factions{}, sites{}, global_tick }
WorldTile { id, neighbors[], biome_id, elevation, latitude,
            temperature_profile, rainfall, roads[], rivers[], site_ids[] }
MapState { id, world_tile_id, width, height, generator_seed,
           generator_version, cells[], entity_ids[], topology_revision,
           weather_state, room_states{}, area_defs{}, designations[] }
CellState { terrain_id, fertility, elevation, water_depth,
            roof_type, snow, filth, gas[], revealed, occupancy_ids[] }
BuildingDef { footprint[], rotations[], terrain_requirements,
              blocks_movement, blocks_sight, cover,
              roof_support, work_to_build, costs[], components[] }
BuildingState { hp, material, facing, operating_state, fuel?, room_id?, containers[] }
ConstructionState { blueprint_id, def_id, cell, facing, materials_delivered{},
                    work_done, stage: Planned|Delivering|Building|Complete|Cancelled }
RoomState { id, cell_ids[], boundary_ids[], roofed_count, open_to_outdoors,
            thermal_energy, effective_volume, role_id?, stat_cache, revision }
```

部屋IDは壁の変更で変わり得る。ベッド等は部屋IDを永久の所有者として保存せず、再計算で所属を求め直す。部屋分割時の熱エネルギー配分は体積比で行う。

## 6. 仕事と予約

```text
JobState { id, def_id, pawn_id, targets[], stage, created_tick,
           work_done, stage_started_tick, reservation_ids[],
           interrupt_policy, resume_payload, failure_reason?, commit_nonce }
JobCandidate { def_id, targets[], priority_tier, utility,
               expected_revisions{}, requirements[], reservation_requests[] }
Reservation { id, job_id, pawn_id,
  key: EntityAmount(entity_id)|ExclusiveEntity(entity_id)|CellSlot(map_id,cell,slot),
  amount, expires_tick?, expected_revision }
```

数量予約と独占予約を同じカウンタで混ぜない。作業台は使用位置、材料は数量、救助対象は独占、ベッドは利用枠を予約する。一括取得の一部だけ成功させない。担当者やJobが消えた予約は回収する。

## 7. ワールド・交易・任務・研究

```text
FactionState { id, def_id, relations_revision, name, relations{}, settlements[], trade_profile }
FactionRelation { goodwill, diplomatic_state, cause_records[] }
CaravanState { id, faction_id, pawn_ids[], item_container_id,
               world_tile_id, route[], edge_progress, mode,
               food_policy, transfer_nonce?, target_site_id? }
TradeOffer { id, buyer, seller, give_lines[], receive_lines[],
             quoted_revision, expires_tick, currency_balance }
QuestState { id, template_id, status, offered_tick, deadline_tick?,
             participants[], objectives[], flags{}, reward_bundle,
             reward_committed, linked_site_ids[], processed_event_ids[] }
ResearchState { project_id?, progress_by_def{}, completed_ids[], unlock_revision }
IncidentState { id, def_id, schedule_tick, scope_id, parameters,
                budget_cost, preconditions, status, resolved_tick? }
```

新しいマップが必要な遠征は、出発元を削除する前に到着先の準備と転送先の所有権を検証する。失敗時に住民と荷物を消さない。

## 8. インターフェース最小契約

```text
try_reserve_bundle(job_id, requests[]) -> Result<ReservationId[]>
release_job_reservations(job_id, reason) -> Unit
transfer(transaction_id, item_id, amount, source, destination,
         expected_revision) -> Result<TransferReceipt>
consume_and_produce(transaction_id, inputs[], outputs[], workpiece?) -> Result<Receipt>
request_path(pawn_id, goal_set[], movement_profile, map_revision) -> RequestId
cancel_job(job_id, reason, resume_allowed) -> CancelReceipt
apply_damage(damage_request) -> DamageResult
commit_trade(trade_id, expected_quote_revision) -> Result<Receipt>
begin_map_transfer(transfer_id, entity_ids[], destination) -> Result<Receipt>
make_snapshot(tick) -> ImmutableSnapshot
```

消費・生産・転送・取引・被弾など非冪等な変更は、必ず安定した操作IDを受け取って重複適用を防ぐ。予約取得は同じJobIdと要求集合なら既存予約を返し、取消・解放は何回呼んでも追加効果がないようにする。失敗時は理由コードを返す。巨大な万能Dictionary APIだけにせず、payloadのスキーマと必須項目を検証する。

## 9. 定義データの検証

起動時に、DefId重複、存在しない参照、循環研究、空のレシピ出力、負の数量、装備部位不一致、スタック上限ゼロ、範囲逆転、翻訳キー欠落を一覧で報告する。致命的な定義不整合があれば新規ゲームを開始しない。

Defに含めるのは設定と参照。互換性のない任意コードをセーブから注入できる構造は避ける。コンテンツパックは `id/version/dependencies/definition_hash` を持つ。

## 10. 受入テスト

| ID | Given / When | Then |
| --- | --- | --- |
| T-DAT-01 | 同じDefIdを2パックが定義 | 明示override指定なしなら起動検証で停止 |
| T-DAT-02 | 地面の10個中3個を所持品へ移す | 元7・先3、所有者重複なし。同じ転送IDの再送も追加消費なし |
| T-DAT-03 | 残量4に対して3個予約を2件同時要求 | 片方だけ成功し、合計予約が4を超えない |
| T-DAT-04 | 64bitの大きなEntityIdをJSON往復 | 文字列形式で元IDと一致 |
| T-DAT-05 | 建物撤去で部屋が分割 | 所属索引更新、保存の参照切れなし |
| T-DAT-06 | 入出力を同じtransaction_idで再実行 | 既存Receiptを返し資源は1回のみ変化 |
