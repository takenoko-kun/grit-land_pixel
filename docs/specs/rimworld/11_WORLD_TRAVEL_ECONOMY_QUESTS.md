# 11 — 派閥、交易、遠征、複数マップ、クエスト

状態: **DRAFT**。依存: [02](02_DATA_CONTRACTS.md)、[03](03_WORLD_ENVIRONMENT.md)、[07](07_ITEMS_LOGISTICS_PRODUCTION.md)、[12](12_EVENTS_RESEARCH_PROGRESSION.md)。

## 1. 参照機能

RW-REF: ワールド上の移動・任務はAlpha17、派閥間の関係や贈与等はBeta19の説明に含まれる。[S02][S03] 1.6の無料更新はキャラバン周りも対象である。[S11][S12] Royalty固有の依頼やOdysseyの飛行拠点を、基本的なクエスト/遠征と混同しない。[S15][S19]

## 2. 派閥

`FactionDef`は文化/技術段階、敵対傾向、取引品、集団構成、命名規則を持つ。`FactionState`は拠点、所属者、関係、記録を持つ。

外交状態は `Hostile / Neutral / Allied` 等の明示状態と好感度数値を併用する。数値のしきい値を越えただけで恒久敵対勢力まで同盟にしない。原因記録は贈与、救助、捕虜解放、攻撃、略奪、任務成功等を別イベントで保存する。

派閥所属と一時的敵対を分ける。中立商人への誤射から関係が変わった場合、取引窓や経路の敵対フィルターも同じrevisionへ更新する。

## 3. 交易

取引は `Quote → EditOffer → Revalidate → Commit → Close`。

価格案: 基準価格×品質/耐久/素材×買売係数×交渉補正×需要補正。**独自式**であり原作の価格係数ではない。通貨の種類と経済バランスは未確定。

- 見積もり時の在庫とrevisionを保存する。
- 売り物の所属・輸送可能性・予約・数量を確認する。
- キャラバン/商人/収納から渡す実体を特定し、取引全体を一括確定する。
- 支払後に商品だけ生成失敗しない。受取容量/配送位置が確保できない場合は取引を成立させない。
- 贈与は商品と対価の非対称な取引＋外交イベントとして扱う。
- 価格計算の端数丸めを往復で悪用できないよう、売買の表示額と確定額を一致させる。

商人の滞在時間、在庫更新、護衛、襲撃遭遇は訪問グループとして保存する。商人が去った後も開いたUIから購入できないようにする。

## 4. キャラバン編成

参加者、荷駄、囚人/患者、食料、寝具相当、売り物、装備を選択する画面を用意する。荷物量、移動速度、食糧持続日数、経路、温度/病気リスクを見積もる。

```text
Planning → Gathering → Packing → Ready → ExitingMap
→ Traveling ↔ Resting → Encounter / Destination → EnteringMap
```

- 集合と荷造りは実際のJob。指定品を瞬間的に在庫から消してよいわけではない。
- 行方不明/重傷/徴兵/精神状態のメンバーは未完理由を表示する。
- 荷造り取消、積む品の変更、準備途中の出発をそれぞれCommandとして設ける。
- 出発時に容量と食料を再検査する。予定にある品と実際に積んだ品を区別する。

## 5. 広域移動

ワールドグラフの各辺は距離、道路補正、地形、天候、渡河等のコストを持つ。速度は最も遅い参加者・負傷・積載等から算出する独自モデル。

旅の経過中も、食料消費、休息、腐敗、病気、妊娠等の採用済み状態を更新する。地図上の毎セル歩行を再現する必要はないが、平均消費と残余を保存し、早送りで餓死処理が抜けないようにする。

食糧見積もりは将来の不確実性を含むため「推定」と表示する。荷駄の死亡、食料の腐敗、加入者の増加で再計算する。

## 6. 遭遇・一時拠点

道中の商人、襲撃、救難、遺跡、休憩キャンプをSiteDefとして扱う。遭遇を詳細戦闘へ移す場合は一時Mapを生成し、参加者と荷物を移す。

一時マップには `persistence_policy, expires_tick, hostile_presence, player_assets` を持つ。退出しても生きたプレイヤー住民や拘束者、未清算の輸送がある場合は自動削除しない。地図保持と廃棄条件を、見た目が非表示になったことから判断しない。

## 7. マップ間転送の契約

```text
prepare destination capacity and placement
validate all source entities still owned by source
record TransferIntent(id, source, destination, entity_ids)
commit locations + spatial indexes as one operation
mark intent committed
notify quests / UI after commit
```

転送中は出発元と到着先の両方に実体をSpawnしない。ロード時に未完TransferIntentがあれば元または先のどちらかへ確定的に収束させる。分割キャラバンや合流も同じAPIを使う。

複数集落を同時に持てる数は製品未確定。データには複数Mapを許容するが、初期UIは1本拠点＋一時遠征マップから実装できる。

## 8. クエスト

```text
QuestTemplate {
 eligibility, offer_text_keys, parameter_rules,
 objectives[], reward_generators[], failure_rules,
 site_templates[], faction_effects[], deadline_rule
}
Objective = ReachSite | DeliverItems | DefeatGroup | RescuePawn
          | KeepAlive | BuildTarget | SurviveUntil | ReturnWithItem
QuestState: Offered → Accepted → Active → SuccessPending → Rewarded
                      ↘ Failed / Expired / Abandoned
```

同時に複数条件を要求するAND、どれかで満たすOR、順序付き工程を表現する。目標と報酬の生成後はseedとパラメータを保存し、ロードで好都合な報酬へ引き直さない。

- 受諾前から期限が進むか、受諾後開始かをTemplateごとに定義する。
- 納品はItemFilterに合う数量を実際に消費する。
- 救助対象が死亡/別勢力加入/捕縛された場合の分岐を用意する。
- 成功通知と報酬受け取りを分け、`reward_committed`で二重付与を防ぐ。
- 発生時点で到達不能な場所や、使用不可DLC/未採用機能を必須にする任務は生成しない。
- プレイヤーが任務に失敗しても、関係・負傷・資産などの結果は世界へ残る。

## 9. 遠隔通信・輸送の中世対応

参照版の遠隔取引や高速輸送に相当する機能領域は残すが、通信機/輸送ポッドを中世版へ当然に置かない。使者、定期商隊、荷馬車、船などの置換は候補であり未採用。到着遅延・危険・輸送容量まで設計が変わるため、外観だけ置換して完成としない。

## 10. 受入テスト

| ID | Given / When | Then |
| --- | --- | --- |
| T-WLD-01 | 取引編集後に商人が退出 | 確定を拒否し資産は不変 |
| T-WLD-02 | 同じTradeIdを再送 | 支払いと受取は1回のみ |
| T-WLD-03 | 荷造り途中で取消 | 積み済み品を保持し予約解放、欠品なし |
| T-WLD-04 | 出発直前に参加者が倒れる | 容量/搬送可否/速度を再検査 |
| T-WLD-05 | マップ転送の前後を保存して復元 | 参加者・荷物がどちらか一方にのみ存在 |
| T-WLD-06 | 一時マップに生存住民を残す | マップを自動廃棄しない |
| T-WLD-07 | 同じ任務完了Eventを再処理 | 報酬と外交変化が1回のみ |
| T-WLD-08 | 期限切れと納品が同Tick | 定めたTick順で一意に成功/失敗を決める |
| T-WLD-09 | 遠征中に食料腐敗 | 在庫と食糧予測が更新される |
| T-WLD-10 | 無効な機能パックを要する任務 | 生成候補から除外、理由を記録 |
