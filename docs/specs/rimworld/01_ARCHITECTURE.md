# 01 — シミュレーション全体設計

状態: **DRAFT**。Godot・方法BのみCONFIRMED。以下の内部設計はGrit Land独自案。  
関連: [データ契約](02_DATA_CONTRACTS.md)、[仮定数](18_BALANCE_AND_FIXTURES.md)、[保存](14_SAVE_MODS_TESTS_PERFORMANCE.md)

## 1. 設計の主眼

生活、仕事、戦闘、経済が互いに同じ状態を参照する。表示ノードの有無によって住民が空腹にならなくなる、といった分裂を防ぐため、**SimulationStateを唯一の正本**とする。GodotのNode、AnimationPlayer、物理ボディは表示・入力アダプターであって、資源数量や生命状態の所有者にしない。

```text
入力/UI → CommandQueue → Simulation（唯一の書き込み主体）
                            ↓
                     CommitされたEvent
                     ↙              ↘
                ViewModel         記録/セーブ
                    ↓
            Godot World3D + UI
```

ランタイムに生成AIサービスを呼ぶ必要はない。住民AI・イベント制御はローカルのルールと状態機械で実装する。AIがコードを書くことと、プレイ中にLLMを動かすことを混同しない。

## 2. モジュールの所有権

| モジュール | 書き込みを所有する状態 | 他モジュールからの入口 |
| --- | --- | --- |
| SimulationClock | tick、速度、停止 | SetSpeed / Pause |
| WorldService | ワールド地理、移動中集団 | GenerateWorld / Travel |
| MapService | セル、占有、地形、地物 | Place / Remove / TerrainChange |
| TopologyService | 部屋、領域、屋根支持、経路版番号 | MapChangedを受け再計算 |
| EntityStore | EntityIdの発行・存在 | Spawn / Despawn |
| InventoryService | アイテム所有、数量、予約の数量検証 | Transfer / Consume / Split / Merge |
| ReservationService | 作業・数量・場所の予約 | TryReserveBundle / Release |
| PawnService | 属性・技能・欲求・社会関係 | 各サブシステムの確定結果 |
| HealthService | 身体部位・傷病・生死 | ApplyDamage / Tend / Operate |
| JobService | 作業候補、担当、実行状態 | Assign / Cancel / Interrupt |
| PathService | 経路要求、探索途中状態 | RequestPath / Invalidate |
| ProductionService | レシピ、製作指示、仕掛品 | StartBill / CommitOutput |
| CombatService | 攻撃状態、投射物、被弾要求 | DraftOrder / Attack |
| EconomyService | 派閥評価、取引 | ValidateTrade / CommitTrade |
| QuestService / Director | 任務、事件、予算、履歴 | AcceptQuest / ScheduleIncident |
| SaveService | スナップショットと移行 | RequestSave / Load |

他サービスの辞書を直接変更しない。例: 戦闘から `pawn.hp -= ...` ではなく、DamageRequestをHealthServiceへ渡す。木が破壊されたら、MapServiceが撤去し、関連予約・経路・部屋を同じ確定手順で無効化する。

## 3. 時計と時間単位

試作定数は[18](18_BALANCE_AND_FIXTURES.md)に集約する。提案: 1倍速で30論理Tick/実秒、ゲーム内1日30,000Tick、1年60日。**RimWorldの値を示していない。** FPSやGodotの物理更新周波数と同一視しない。

- すべての寿命・締切・作業進捗は整数Tickで保存する。
- `real_delta` は何Tick進めるかを決める外側のアキュムレーターだけに使う。
- 早送りはTickの回数を増やす。1Tickで4倍の量を処理してイベントを飛ばさない。
- 重いときは現実時間に対して進行が遅くなってよい。未処理Tickを捨てて住民の時間を飛ばさない。
- 停止中もUI・カメラ・選択は動作するが、住民状態・乱数・期限は進まない。
- ニーズなど低頻度更新は `elapsed_ticks` を掛ける。更新を間引いただけで空腹速度が変わらないよう、端数蓄積器を保存する。

## 4. Tickの確定順序

以下の順序を固定する。サービスの内部で未確定イベントを即座に別サービスへ再帰配信しない。

1. 当該TickのCommandを `(scheduled_tick, sequence_id)` 順で検証・適用。
2. 前Tickからの地形変更を反映し、必要な部屋・屋根・領域・経路版番号を更新。
3. 気温・天候・火災・植物・傷病・欲求を、決めた対象ID順で更新。
4. 既存Jobの対象喪失・危険・能力喪失を検査し、中断と予約解放を確定。
5. 意思決定対象の住民を選び、Job候補生成→一括予約→担当割当。
6. 固定探索予算で経路を進め、移動提案を作り、セル競合を解決。
7. 作業、社交、攻撃の進捗を進め、完了候補を生成。
8. ダメージ、死亡、消費・生産・取引を、安定順のトランザクションとして確定。
9. QuestとDirectorが確定済みイベントを処理し、将来Tickへ事件を登録。
10. 不変条件の検査、イベント通し番号の発行、スナップショット要求処理、ViewModel更新。

フェーズ途中に死亡判定が必要な場合は `pending_incapacitated` を立て、当該Tickの以後の行動を禁止する。実体の削除とID整理は確定点まで遅らせ、走査中に配列を壊さない。

## 5. コマンドとイベント

```text
Command {
  id: CommandId, scheduled_tick: Tick, sequence_id: Int64,
  actor_faction: FactionId, type: CommandType,
  target_ids: EntityId[], payload: PlainData,
  expected_revisions?: Map<EntityId, Int64>
}
CommandResult { id, accepted: Bool, reason_code?, related_ids[] }
DomainEvent { id: EventId, tick, type, subject_ids[], payload }
```

- UIは予測表示をしても、数量や工事完成を勝手に確定しない。
- 二重クリック・ロード後再送信はCommandIdで重複排除する。
- 検証失敗は `TARGET_MISSING` / `NOT_OWNED` / `NO_PATH` / `INSUFFICIENT_RESOURCE` 等で返す。
- イベントは既に起きた事実。イベント購読者が同じ報酬を再付与しないようEventIdと処理済み位置を保存する。
- 各UIメッセージはreason_codeから翻訳し、内部判定で日本語文字列比較をしない。

## 6. 乱数・再現性

`world_generation`、`incidents`、`combat`、`health`、`social` のストリームを分離する。アニメーション・音・粒子用乱数はシミュレーション乱数に触れない。

GodotのRNGにはseed/stateがあるが、内部実装をバージョン間で固定された契約と見なさない。[S27] **試作では固定したビルド内の再現性**を検証し、保存に `rng_algorithm_id`・状態を含める。将来の厳密な長期リプレイには、アルゴリズムを固定した独自ラッパーと移行手順を導入する。

- 辞書走査順やworker完了順で乱数消費順を変えない。
- 論理値は整数・固定小数を基本とし、乗除算の丸め方向を共通化する。
- 同一ビルド・同一定義・同一seed・同一Command列の状態ハッシュ一致を目標とする。
- OS/CPU/Godot版をまたぐ完全一致は、検証前に保証しない。

## 7. 空間と複数マップ

論理座標は `Cell(x,z)` とセル内固定小数位置。標高はセル属性であり、初期版で上下階建築を自動採用しない。

```text
world_x = (cell_x + subcell_x / POS_SCALE) * cell_size
world_z = (cell_z + subcell_z / POS_SCALE) * cell_size
world_y = terrain_visual_height + animation_offset
```

`cell_size=1.0` は描画規約の案で、現実の1mやキャラの身長を確定しない。移動可能性・射線・室内外は論理データから計算し、視点を回しても戦闘結果が変わらない。

同時に有効なマップは共通Clockで更新する。画面外だから事件・病気が停止する構成にしない。未訪問ワールドタイルは抽象状態のみ。詳細マップを生成する条件・破棄条件をWorldServiceで管理し、プレイヤー住民や未清算報酬が存在するマップを自動破棄しない。

## 8. 並列化と負荷分散

最初は単一シミュレーションスレッドで正しさを作る。必要時だけ不変スナップショットに対する経路探索等をworkerへ出す。Godotの稼働中SceneTreeをworkerから直接操作しない。[S24]

workerの結果には `request_id, map_revision, start_tick` を付け、適用時に版番号を検証する。結果到着タイミングが挙動を変えないよう、固定Tickの適用点と順序を設け、未完成なら同じ決定規則で待つ。性能最適化と決定性を両立できない段階では非同期版を採用しない。

## 9. 不変条件

- 実体は1つのEntityIdを持ち、削除済みIDを再利用しない。
- アイテムは地面・所持品・容器・輸送中の**どれか1か所だけ**に存在する。
- `sum(reserved_quantity) <= available_quantity`。
- 死亡した住民は新しいJobを取らない。死亡後の生産完了を防ぐ。
- 支払いと報酬、消費と生産はそれぞれ一括確定し、途中状態をセーブしない。
- カメラ、FPS、画質変更は論理結果を変えない。

## 10. 受入テスト

| ID | Given / When | Then |
| --- | --- | --- |
| T-ARC-01 | 同一seed・Command列を2回実行 | 各1000Tickの論理ハッシュが一致 |
| T-ARC-02 | 同じセーブで表示30FPS/144FPSを切替 | 同Tick時点の数量・健康・位置が一致 |
| T-ARC-03 | 1000Tick停止してカメラだけ動かす | シミュレーションTick・RNG stateが不変 |
| T-ARC-04 | 低頻度更新間隔を変え同じ経過Tickを与える | 欲求等の累積変化が端数許容内で一致 |
| T-ARC-05 | 同じCommandIdを2回投入 | 1回だけ反映、重複結果を返す |
| T-ARC-06 | 同Tickに担当者死亡と製作品完成が競合 | 定義された優先順で1結果のみ確定 |
