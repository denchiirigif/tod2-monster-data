// ToD2 モンスター確認ページ。データは data/monsters.json（tools/build_monster_json.py で作る）
"use strict";
let D, cur = 0;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const isEmpty = v => v === undefined || String(v).trim() === "";

// 『データ』シートの列は並べ替えられることがあるので、列の位置ではなく見出し（区分＋名前）で探す
function col(label, group) {
  const i = D.columns.findIndex(c => c.label === label && (!group || c.group === group));
  return i;
}
function val(m, label, group) {
  const i = col(label, group);
  return i < 0 ? undefined : m.v[i];
}
const pct = v => (Number(v) > 0 ? "+" : "") + Number(v) + "%";

// 選べるモンスター（組ごとに No の順で出す。エルレイン(1)(2) はデータが同じなので 1 つ）
// RTA で戦う雑魚（2026-11-28 ユーザー指定。開発者モードだけのチェック「RTAで戦う雑魚」で絞る）。147 はページの名前では「バンデット」
const RTA_ZAKO = [9, 28, 96, 100, 71, 108, 39, 27, 149, 147, 62];
const TARGETS = [
  ["ボス", [167, 213, 142, 162, 161, 77, 43, 218, 35, 59, 106, 101, 2, 137, 143, 144, 48, 1, 203, 181]],
  ["イベント戦などで戦う敵", [51, 91, 99, 169, 189, 58, 11, 17, 186, 148, 20, 173, 174, 117, 159, 60, 37, 41, 102, 109]],   // 2026-11-28 ユーザー指定で 9 アスプ・28 ウェアラット・96 スナーク・100 スライム を外した（RTA_ZAKO へ）   // 2026-11-25 ユーザー指定でスライム(100)・センチュリオン(102)・ティアマット(109) を足した
];

// 選択欄の並び替え（2026-11-20 ユーザー指定）。[値, 表示]
// 2026-11-28 ユーザー指定: ボス・強制戦闘は「その中をストーリーで戦う順」にし、単独の「ストーリーで戦う順」は消した
const SORT_KEYS = [["boss", "ボスのみ：ストーリーで戦う順"], ["forced", "イベント戦闘：ストーリーで戦う順"], ["id", "ID"], ["kana", "５０音"]];
// 2026-11-28 ユーザー指定で作り替え（前は 優先度1～3 のプルダウン）。localStorage tod2mon_sel_v1 = {mode, by}
const SEL_KEY = "tod2mon_sel_v1";
// 版の選択（2026-12-17 ユーザー指定。ベルセリアの TP 拾得計画表と同じ形で右上に置く）。版ごとにデータのファイルを替え、選び直したらページを読み直す
const VER_KEY = "tod2mon_ver_v1";
const VERSIONS = [["ps2", "PS2_初期版", "data/monsters.json"], ["mega", "PS2_Megahits版", "data/monsters_mega.json"], ["psp", "PSP版", "data/monsters_psp.json"]];
let VER = "ps2";
try { const v = localStorage.getItem(VER_KEY); if (VERSIONS.some(([k]) => k === v)) VER = v; } catch (e) {}
const setVer = v => { try { localStorage.setItem(VER_KEY, v); } catch (e) {} location.reload(); };
// 版の違いの敵プリセット（2026-12-17 ユーザー指定。固定で、名前の変更・編集・削除はできない）。ver があるものは、選ぶとその版に切り替える
// 中身は notes/版の違い_PS2_2.01.md・notes/版の違い_PSP.md（PSP の追加は No 301～311 の仮の番号）
const VER_PRESETS = [
  {id: "v:pspnew", name: "PSP版で追加された敵", nos: [301, 302, 303, 304, 305, 306, 307, 308, 309, 310, 311], ver: "psp"},
  {id: "v:mega", name: "PS2_初期版→Megahits版 で変更のある敵", nos: [123]},
  {id: "v:psp", name: "PS2_初期版→PSP版 で変更のある敵", nos: [1, 25, 144, 147, 208]}];
const SEL_BY = [["story", "ストーリーで戦う順"], ["id", "ID順"], ["kana", "50音順"]];
let selMode = "all", selBy = "story";   // 既定: すべての敵・ストーリーで戦う順。selMode = 敵プリセットの id（"all" はすべての敵）
try { const v = JSON.parse(localStorage.getItem(SEL_KEY)); if (v && typeof v.mode === "string") selMode = v.mode; if (v && SEL_BY.some(([k]) => k === v.by)) selBy = v.by; } catch (e) {}
// 並べ替えのキー（同じなら No の順）。一覧の元の並びにも使う
const selKeys = () => selBy === "story" ? ["story", "id"] : selBy === "kana" ? ["kana", "id"] : ["id"];
// RTA で戦う順（2026-11-20 ユーザー指定）。/ で並べた敵は同じ順位（次の優先で並ぶ）。2 回出る敵は最初の方。
// ユーザーの表記からの読み替え: パーセキュータ → パーセキューター。エルレインは 2026-11-25 から 1・2 の 2 項目（ELREIN の所）。
// 表にあってページにいない敵は飛ばす（スライム・センチュリオン・ティアマットは 2026-11-25 にページに足した）。この表にないページの敵（マグナディウエス・リムル）は最後
const RTA_ORDER = [
  "オウルベア", "ブエル", "ヴァサーゴ",   /* 2026-11-28 ユーザー指定で ウェアラット/アスプ/スナーク/スライム を外した（RTA_ZAKO へ） */ "バルバトス1", "フォルネウステイル", "フォルネウス",
  "スケルトン/スペクター/ブルートリップ", "サブノック/オセ", "ヴェパール", "モンク/クレリック", "センチュリオン", "エルレイン1", "アラストル",
  "グラシャラボラス", "ガルム", "ダンタリオン/セージ", "HRX-2", "アヴェンジャー/メイガス", "ハルファス",
  "パーセキューター/インクイジター/ヘラルド/プロトタイプ", "バルバトス2", "ティアマット", "バルバトス3", "ガープ", "デッドジェネラル", "フェンリル",
  "インクイジター", "グラディエーター", "エンジェルナイト", "エルレイン2", "-フォルトゥナ-",
];
const RTA_RANK = new Map();
RTA_ORDER.forEach((g, k) => g.split("/").forEach(n => { if (!RTA_RANK.has(n)) RTA_RANK.set(n, k); }));
// 50 音: 名前の前後の記号（-フォルトゥナ- の -）を除いて、日本語の並びで比べる
const kanaKey = n => n.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
function sortVal(m, k) {
  // ボス／イベント戦闘の敵が先、その中はストーリーで戦う順（表にない敵は後ろ）、ほかの敵は次の優先度で並ぶ
  if (k === "boss") return TARGETS[0][1].includes(m.no) ? (RTA_RANK.get(m.name) ?? 998) : 9999;
  if (k === "forced") return TARGETS.some(([, nos]) => nos.includes(m.no)) ? (RTA_RANK.get(m.name) ?? 998) : 9999;
  if (k === "story") return RTA_RANK.get(m.name) ?? 999;   // ストーリーで戦う順（2026-11-28）
  if (k === "id") return m.no;
  return kanaKey(m.name);
}
function sortCmp(a, b, keys) {
  for (const k of keys) {
    const x = sortVal(a, k), y = sortVal(b, k);
    const c = typeof x === "string" ? x.localeCompare(y, "ja") : x - y;
    if (c) return c;
  }
  return a.no - b.no || (a.part || 0) - (b.part || 0);
}
// 項目の名前（URL の # と選択の保持に使う）。エルレインは 35-1・35-2
const mkey = m => m.part ? `${m.no}-${m.part}` : String(m.no);

// エルレイン 1 戦目と 2 戦目（2026-11-25 ユーザー指定で 2 項目に分けた。notes/モンスターデータ.md「エルレイン 1 戦目」。FPB 8946 で確認、実機は未確認）
// データは同じ敵（No.35）。1 戦目（[0x1BADDC] = 57）だけ:
// - 戦闘の始めに 攻撃 550・防御 250・知性 160 に書き換え（難易度の補正のあと。どの難易度でも同じ）
// - HP が 最大 HP × 72 ÷ 100 未満になると戦闘が終わる（時間切れと同じ終わり方）→ 削る量 = 最大 HP − その値 + 1
// - 詠唱中の鋼体なし
// - HP 72% までに成り立たない行動パターン（P2・P3・P5・P7・P8: HP<1/2・<1/4）は出ないので表から外す
// 1 と 2 で数値が違うパラメータ（HP・攻撃・防御・知性）は、どちらの項目でも値を黄色にする（ユーザー指定）
const ELREIN = {no: 35, gonePat: [2, 3, 5, 7, 8], stat1: {攻撃: "550", 防御: "250", 知性: "160"}, diffStats: ["HP", "攻撃", "防御", "知性"]};
function splitElrein(d) {
  const i = d.monsters.findIndex(m => m.no === ELREIN.no);
  if (i < 0) return;
  const e = d.monsters[i];
  d.monsters.splice(i, 1,
    {...e, name: "エルレイン1", part: 1, patterns: e.patterns.filter(r => !ELREIN.gonePat.includes(Number(r[0])))},
    {...e, name: "エルレイン2", part: 2});
}

// 種族（シートは 16 進）。名前はモンスター図鑑の表記。分かっていない値は ?（値）で出す
const RACE = {0x00: "人", 0x01: "亜人", 0x02: "飛翼", 0x03: "甲殻類", 0x04: "水棲生物", 0x05: "爬虫類", 0x06: "植物", 0x07: "獣", 0x08: "悪魔", 0x09: "精霊",
  0x0A: "不死者", 0x0B: "機械", 0x0C: "竜族", 0x0D: "精神体", 0x0E: "合成生物", 0x0F: "無機物", 0x10: "不定形・その他", 0x11: "神"};   // 02～07・09・0A・0C～0E は 2026-11-28 ユーザー指定
// 鋼体（2026-11-24 ユーザーの依頼。tools/tod2_enemy_armor.py → m.armor）。表記は「回数 (種類 / 属性)」。
// 属性のビット: 0 武（属性なし）・1 地・2 水・3 火・4 風・5 光・6 闇（推測。notes/モンスターデータ.md）。外れているのが 2 つまでなら「光以外」の形
const ARMOR_EL = "武地水火風光闇";
function armorElem(b) {
  b &= 0x7F;
  if (b === 0x7F) return "全属性";
  const on = [...ARMOR_EL].filter((_, k) => b >> k & 1), off = [...ARMOR_EL].filter((_, k) => !(b >> k & 1));
  return !on.length ? "なし" : off.length <= 2 ? off.join("・") + "以外" : on.join("・");
}
// 表記は「回数 (種類 の属性)」（2026-11-25 ユーザー指定。前は「回数 (種類：属性)」「回数 (技 / 武・風)」）。種類は 武攻・晶術・武・晶
// 0x20 は「武」（2026-11-25 ユーザー指定。前は「武攻」→「2 (武 の風)」）
const armorKind = b => ({0x20: "武", 0x40: "晶術", 0x60: "武・晶"})[b & 0x60] ?? "なし";
// 武攻だけの鋼体では「武」（bit0 = 属性のない攻撃）は書かない（「武攻 / 武・風」→「武攻：風」）。武だけなら「無属性」、武だけ外れていれば「無属性以外」
function armorElemOf(k, e) {
  if ((k & 0x60) === 0x40) e |= 1;   // 晶術だけの鋼体は 武 のビットを立てたものとして読む（武属性の晶術はないので。2026-11-25 ユーザー指定）
  const s = armorElem(e);
  if ((k & 0x60) !== 0x20) return s;
  if (s === "武") return "無属性";
  if (s === "武以外") return "無属性以外";
  return s.startsWith("武・") ? s.slice(2) : s;
}
// 「5 (晶術 の全属性)」のように助詞でつなぐ（2026-11-25 ユーザー指定。前は「5 (晶術：全属性)」）
const armorStr = (n, k, e) => `${n} (${armorKind(k)} の${armorElemOf(k, e)})`;
// 命令 30 の引数（hex 6 文字: 回数・種類・属性）→ 文字。回数 0 は鋼体を消す（「解除」）
function armorText(hex) {
  const n = parseInt(hex.slice(0, 2), 16) & 0x2F, k = parseInt(hex.slice(2, 4), 16), e = parseInt(hex.slice(4, 6), 16);
  return n ? armorStr(n, k, e) : "解除";
}
// ボス専用の処理（FPB 8946・8947・8945）が付ける鋼体。棒立ち鋼体がない敵だけなので「鋼体」の欄はこちらを出す（notes/モンスターデータ.md）
const BOSS_ARMOR = {
  35: m => m.part === 1 ? "" : `詠唱中 ${armorStr(curDiff() + 3, 0x60, 0x7F)}`,   // エルレイン（2 戦目だけ）: 詠唱中は 難易度の値 + 3（選んだ難易度で計算。0x607F）
  1: () => `飛翔中 ${armorStr(4, 0x20, 0x7F)}`,                // フォルトゥナ
  48: () => `HP75%未満・SP50超 ${armorStr(1, 0x40, 0x7F)}`,    // ガープ（当たって 0 になってもすぐ 1 に戻る）
};
// 一覧の「棒立ち鋼体」の列で、条件を外して出すボス（2026-11-28 ユーザー指定）。v = 表の文字（列ラベルと同じ色）、tip = ホバー
// SP の減り方は未調査（ユーザー指定の文言は「鋼体適用1回ごとにSPxx減少」。量が分かったら書き換える）
const LIST_ARMOR = {
  48: {v: armorStr(1, 0x40, 0x7F), tip: "・HP75%未満・SP50超 のとき限定。\n\n間隔を3f以上開けずに多段ヒットする晶術を当てると仰け反る。\n例：デルタレイ、プリズムフラッシャ、インブレイスエンド"},
};
const standArmor = m => { const n = m.armor?.stand ?? 0; return n ? armorStr(n, 0x20, 0x7F) : ""; };
// 画像の左のパラメータ欄だけ「武 の全属性：4」の形にする（2026-12-30 ユーザー指定）。一覧・攻撃行動の表は「4 (武 の全属性)」のまま
const PANE_ARMOR = {48: () => `HP75%未満・SP50超 のとき\n${armorStr(1, 0x40, 0x7F)}`};   // ガープは条件の後ろで改行
const paneArmor = m => ((PANE_ARMOR[m.no] ?? BOSS_ARMOR[m.no])?.(m) || standArmor(m) || "なし").replace(/(\d+) \((.+)\)$/, "$2：$1");
// 攻撃行動一覧の「行動付属鋼体」に、ボス専用の処理が付ける行動の鋼体も出す（2026-11-25 ユーザー指定）。黄色（c-yellow）、マウスを乗せると補足
// エルレイン: 晶術（種別 1）の詠唱中に 難易度の値 + 3（FPB 8946 の 0x3022C4。1 戦目（[0x1BADDC] = 57）では付かない）
const BOSS_ACT_ARMOR = {
  35: (spell, m) => spell && m.part !== 1 ? armorStr(curDiff() + 3, 0x60, 0x7F) : "",
};
const BOSS_ARMOR_TIP = "エルレイン2の詠唱付属の鋼体だけは『そのボス特有の、詠唱開始時に鋼体を得る処理』として設定されているようで、通常の行動付属鋼体とパラメータの置き場所が違う模様。\n戦い方への影響はないので、色だけ黄色にして、通常の行動付属鋼体と同様に表記で表に記載。";

// 状態異常耐性（シートは 16 進のビット）。表記はモンスター図鑑の 1 文字の略
const AILMENT = [[0x01, "毒"], [0x02, "衰"], [0x04, "麻"], [0x08, "凍"], [0x10, "鈍"], [0x20, "時"]];
const hexv = v => parseInt(v, 16);
const race = v => RACE[hexv(v)] ?? { unknown: `?（${v}）` };
const ailment = v => {
  const n = hexv(v);
  if (n === 0) return "なし";
  const s = AILMENT.filter(([b]) => n & b).map(([, t]) => t).join("・");
  return n & ~0x3F ? { unknown: `${s}・?（${v}）` } : s;
};

// 武耐性（敵データ +0x42）は、シートの値が 16 進の文字（00・1E・FC）なので符号付き 1 バイトとして読む（2026-11-25。前は 10 進で読んで ガープ 1E が NaN%）
// パラメータの表示。1 つの配列が 1 列。行は [表示名, 値を出す関数, 文字色の class]、null は空行
const f = (label, group, conv) => m => { const v = val(m, label, group); return isEmpty(v) || !conv ? v : conv(v); };
// ①長停止・③短停止の長さ（notes/敵の行動インターバル.md「計算式」。0x2DA800・0x2DB748）。難易度はパターン一覧の「難易度指定」に合わせる
// ①: (基本値 + rand()%幅 − 幅/2) × 難易度の倍率（EASY 10/8、それ以外 (9−難易度)/8）、その敵自身が SB 中ならさらに半分、最低 2
// ③: (+0x12 + rand()%n − n/2、n = +0x12/8) × (9−難易度)/8（EASY も 9/8）。SB では変わらない。晶術（種類 1）の +0x12 は詠唱時間なので出さない
const curDiff = () => Number($("pdiff").value);
const range = v => `${Math.min(...v)}～${Math.max(...v)}`;
const frameLabel = (value, unit = "f") => value === "" ? "" : `${value}${unit}`;
// 一覧の 長停止(最短)・長停止(最長)。k = 0 最短、1 最長（SB 中ではない値）
const waitEnd = (m, k) => { const r = wait1(m, false); return r ? `${r.split("～")[k]}F` : ""; };   // 「15F」（2026-11-28 ユーザー指定）
function wait1(m, sb) {
  const b = Number(val(m, "①長停止：基本値")), w = Number(val(m, "①長停止：乱数幅")), d = curDiff();
  if (isEmpty(val(m, "①長停止：基本値")) || isNaN(b)) return "";
  const v = [];
  for (let r = 0; r < Math.max(w, 1); r++) {
    let t = b + (w ? r - (w >> 1) : 0);
    t = Math.trunc(d === 0 ? t * 10 / 8 : t * (9 - d) / 8);
    if (sb) t = Math.trunc(t / 2);
    v.push(Math.max(t, 2));
  }
  return range(v);
}
function shortWaitFrames(a12, d) {
  const n = a12 >> 3, v = [];
  for (let r = 0; r < Math.max(n, 1); r++) v.push(Math.trunc((a12 + (n ? r - (n >> 1) : 0)) * (9 - d) / 8));
  return v;
}
const wait3 = a12 => range(shortWaitFrames(a12, curDiff()));
// 難易度による能力の補正（0x151298。敵を読み込むとき 0x1F3D60 + 難易度×6 の表 ÷10 をかけ、切り捨て。Lv は 255 で頭打ち）。
// 表の値は EASY～UNKNOWN の順（notes/モンスターデータ.md「難易度による敵の能力の補正」）。[0x1CEE08+0x170] が 0 でないときの追加の補正（0x151380～）は未読なので入れていない
const DIFF_STAT = {Lv: [8, 10, 10, 12, 13, 16], HP: [9, 10, 10, 12, 15, 20], 攻撃: [7, 10, 12, 14, 17, 25],
  知性: [7, 10, 12, 13, 16, 20], 命中: [8, 10, 11, 13, 16, 20], 回避: [9, 10, 10, 12, 13, 16]};
const byDiff = k => v => { const x = Math.trunc(Number(v) * DIFF_STAT[k][curDiff()] / 10); return String(k === "Lv" ? Math.min(x, 255) : x); };
const PARAMS = {
  status: [
    [["Lv", f("Lv", null, byDiff("Lv"))], ["HP", f("HP", null, byDiff("HP"))], ["攻撃", f("攻撃", null, byDiff("攻撃"))], ["防御", f("防御")],
     ["知性", f("知性", null, byDiff("知性"))], ["命中", f("命中", null, byDiff("命中"))], ["回避", f("回避", null, byDiff("回避"))], ["幸運", f("幸運")]],
    [["SP回復", f("SP回復")], ["TP回復", f("TP回復")], ["SP軽減", f("SP軽減")], ["TP軽減", f("TP軽減")],
     ["詠唱速度", f("詠唱速度")], ["クリティカル", f("CT"), "", "クリ"], ["EXP", f("EXP")], ["ガルド", f("ガルド")]],
  ],
  act: [
    [["移動速度：前", f("前", "移動速度"), "c-yellow k-move", "前歩"],
     ["移動速度：後", f("後", "移動速度"), "c-yellow k-move", "後歩"],
     ["移動速度：走", f("走", "移動速度"), "c-yellow k-move", "走"],
     null,
     ["離脱(④-a)", m => frameLabel(backTime(m)), "k-backt", "後歩きa", m => frameLabel(backTime(m), "F")],   // （2026-12-19 ユーザー指定）
     ["長停止(④-b)", m => frameLabel(wait1(m, false)), "k-wait", "長停止(最長)", m => waitEnd(m, 1)],
     ["長停止(④-b)：SB中", m => frameLabel(wait1(m, true)), "k-wait"],
     null,
     ["同一技補正：参照する直近の行動数", f("参照する履歴の数"), "c-orange k-hit", "行動参照数"],   // 2026-11-28 ユーザー指定で 参照履歴数 → さかのぼって見る行動の数
     ["同一技補正：重複1回ごとの命中率増減", f("命中率の減少補正", null, v => { const n = -Number(v); return n > 0 ? `+${n}` : String(n || 0); }), "c-orange k-hit", "命中補正値"],   // 2026-12-25 ユーザー指定: 命中減少値 → 命中率増減、データの正負を逆にして出す
     null,
     ["オートガードが解除されるSP", f("オートガード", null, v => String(100 - Number(v))), "c-cyan k-spp", "オートガードSP"],
     ["仰け反り1hitごとのSP増減", f("仰け反り時のSP増減", null, v => Number(v) > 0 ? `+${v}` : v), "c-cyan k-spp", "仰反時SP増減"],
    ],
  ],
  // 3 つ目の k-r-xxx は、カラーピッカーの「文字色(耐性関連1・2)」で項目ごとに文字色（項目名と値）を変えるための目印（2026-11-25 ユーザー指定）
  res: [
    [["種族", f("種族", null, race), "k-r-race"],["地耐性", f("地耐性", null, pct), "k-r-earth"], ["水耐性", f("水耐性", null, pct), "k-r-water"],
     ["火耐性", f("火耐性", null, pct), "k-r-fire"], ["風耐性", f("風耐性", null, pct), "k-r-wind"], ["光耐性", f("光耐性", null, pct), "k-r-light"],
     ["闇耐性", f("闇耐性", null, pct), "k-r-dark"]],
    [["特殊抵抗", f("状態異常耐性", null, ailment), "k-r-ail"],["防御回数", f("防御回数"), "k-r-grd"], ["防御軽減", f("軽減率"), "k-r-grdcut"],
     ["無耐性", f("無耐性(秘奥義)", null, pct), "k-r-none"], ["武耐性", f("武耐性", null, v => pct((parseInt(v, 16) << 24) >> 24)), "k-r-phys"], ["気絶耐性", f("気絶耐性"), "k-r-stun"],
     ["棒立ち鋼体", paneArmor, "k-r-armor", "棒立ち鋼体", m => LIST_ARMOR[m.no]?.v || BOSS_ARMOR[m.no]?.(m) || standArmor(m) || "なし"]],   // 2026-11-24: 棒立ち鋼体（AI +0x22）、ボスは専用の処理の鋼体
  ],
};

// 基礎ステータス・耐性の欄は、行動関連パラメータの欄と同じ高さにし、行の間を均等に広げて埋める（2026-11-25 ユーザー指定で組み直し。
// 前は空行の区切りがあり、余りの 70% だけ行の間へ足していた）。左右の列は 1 つの grid なので、行の高さがそろう
function params(m) {
  const el = $("params");
  // 数値は右下、項目名は従来どおり行の右側（2026-12-19 ユーザー指定）
  const bindTip = (cell, anchor, lines) => {
    cell.onmouseover = () => showTip(anchor, [], lines, false, cell.matches("dd") ? "right-bottom" : "right");
    cell.onmouseleave = ev => {
      const tip = $("backtip");
      if (tip && !intoTip(ev)) tip.hidden = true;
    };
  };
  el.style.height = "";
  el.innerHTML = kvHtml(m, "act");
  const h = el.offsetHeight;
  if ($("psel").value !== "act") {
    el.innerHTML = kvHtml(m, $("psel").value);
    const armor = el.querySelector("dt.k-r-armor");
    if (armor) bindTip(armor, armor.nextElementSibling, STAND_ARMOR_TIP);
    // ガルド: 欄の値はアイテムの所持数上限が15個のときの額。上限16個以上は データ × 25 ÷ (上限 + 10)（2026-12-27 ユーザー指定で補足）
    const gald = [...el.querySelectorAll("dt")].find(e => e.textContent === "ガルド"), gv = gald?.nextElementSibling;
    if (gv?.textContent) {
      const at = n => String(Math.trunc(Number(gv.textContent) * 25 / (n + 10)));
      const tip = ["グレードショップでアイテム数上限増加を引き継いでいると、貰えるガルドが減る。",
        "：最大所持数15個 → " + at(15), "：最大所持数20個 → " + at(20) + " (5/6倍)", "：最大所持数30個 → " + at(30) + " (5/8倍)"];
      bindTip(gald, gv, tip);
      bindTip(gv, gv, tip);
    }
    for (const cell of el.querySelectorAll("dd[title]")) {
      bindTip(cell, cell, [cell.title]);
      cell.removeAttribute("title");
    }
    if (h) el.style.height = h + "px";
  } else {
    // ④の項目名には行動周期、長停止の値には基本値と乱数幅を表示（2026-12-19 ユーザー指定）
    const back = el.querySelector("dt.k-backt"), wait = el.querySelector("dt.k-wait");
    const intro = ["D2の敵の行動1周期は以下のようになっている。", ""];
    const cycle = (i, mark = "ここの長さ") => [...intro, ...cycTip({[i]: mark})];
    // 移動速度の数値に、接敵範囲と同じ単位での移動距離を表示（2026-12-19 ユーザー指定）
    for (const cell of el.querySelectorAll("dt.k-move + dd")) {
      const speed = Number(cell.textContent);
      if (!cell.textContent.trim() || !Number.isFinite(speed)) continue;
      bindTip(cell, cell, [
        [["1fの移動距離 ＝ 移動速度 ÷ 16", "tipb"]],
        [["= ", "", String(speed / 16), "c-yellow k-move"]],
        [["1秒の移動距離 ＝ 移動速度 × 3.75", "tipb"]],
        [["= ", "", String(speed * 3.75), "c-yellow k-move"]],
      ]);
    }
    bindTip(back, back.nextElementSibling, cycle(4));
    bindTip(wait, wait.nextElementSibling, cycle(5));
    bindTip(wait.nextElementSibling, wait.nextElementSibling,
      ["基本値：" + val(m, "①長停止：基本値"), "乱数幅：" + val(m, "①長停止：乱数幅")]);
    const sb = el.querySelector("dt.k-wait ~ dt.k-wait");
    bindTip(sb, sb.nextElementSibling, cycle(5, "SB中のここの長さ"));
    // オートガードの有無と強調行（2026-12-19 ユーザー指定）
    const guard = el.querySelector("dt.k-spp");
    const guardLine = (step, state) => [[step, "guard-step", "⇦ オートガード" + state, state === "あり" ? "k-cyc" : ""]];
    bindTip(guard, guard.nextElementSibling, [...intro,
      guardLine("フレーム0：行動決定&特殊タゲ変    ", "あり"),
      guardLine("接敵(①)                                               ", "あり"),
      guardLine("短停止(②)                                           ", "あり"),
      guardLine("攻撃行動本体(③)                               ", "なし"),
      guardLine("離脱(④-a)                                            ", "なし"),
      guardLine("長停止(④-b)                                        ", "あり"),
    ]);
    const guardValue = guard.nextElementSibling;
    bindTip(guardValue, guardValue, [
      "SPがこの値以下になると、オートガードが解除される。",
      "：100 → 一切オートガードなし",
      "：0　 → ③～④-a を除いて、常時オートガード",
    ]);
  }
}
// ボスの専用処理（m.boss = {n, fpb, lines}）。データがない敵では右欄ごと隠す（2026-12-18 ユーザー指定）。
// 敵の AI の表 +0x04 の番号 n の処理を、戦闘中に毎フレーム呼ぶ。PS2 は FILE.FPB の 8935+n、PSP は本体の中の表（同じ番号）
// 文は data/boss_procs.json にまとめる。見出しの行の下に「→」の行（左に縦線）を並べる書き方（2026-12-24 ユーザー指定）
// 見出しの右に出す番号。PSP版は番号だけ（2026-12-30 ユーザー指定）。PSP の処理は本体 BOOT.BIN の中。文は、fpb がある敵は PS2_初期版の解析、ない敵は PSP版の解析がもと
const bossHead = m => m.boss ? `専用処理 ${m.boss.n} 番` + (m.boss.fpb == null || VER === "psp" ? "" : ` (FPB ${m.boss.fpb})`) : "";
function bossHtml(m) {
  const b = m.boss;
  if (!b) return "";
  // 番号は見出し「ボスの専用スクリプト」の右（bossHead。2026-12-30 ユーザー指定）
  return `<div class="bossproc">` +
    b.lines.map(t => {
      const cls = /^→/.test(t) ? "bp-sub" : "bp-line";
      // 「(※PSP版…)」の注記と「PS2_Megahits版 / PSP版」だけ青（2026-12-30・31 ユーザー指定）
      return `<div class="${cls}">${esc(t).replace(/\(※PSP版[^)]*\)|^PS2_Megahits版 \/ PSP版$/g, '<span class="bp-psp-note">$&</span>')}</div>`;
    }).join("") + `</div>`;
}
function kvCell(m, r, c) {
  const [name, get, cls] = r;   // 4 つ目以降は一覧の表で使う（LIST_GROUPS）
  let v = get(m), unk = false;
  if (v && typeof v === "object") { unk = true; v = v.unknown; }
  // エルレイン 1・2 で違う値（ELREIN）は黄色。1 戦目は書き換えた値、HP は終わるまでに削る量（括弧に最大 HP）
  const ediff = m.part && ELREIN.diffStats.includes(name);
  if (m.part === 1 && ELREIN.stat1[name]) v = ELREIN.stat1[name];
  if (m.part === 1 && name === "HP" && !isEmpty(v)) { const mx = Number(v); v = `${mx - Math.trunc(mx * 72 / 100) + 1} (最大${mx})`; }
  const vc = ediff ? "c-yellow k-ediff" : cls || "";
  const tip = m.part === 1 && name === "HP" ? ` title="HP が最大 HP の 72% 未満になると戦闘が終わる（最大 HP の 28% を超えて削る）"` : "";
  return `<dt class="kc${c} ${cls || ""}">${esc(name)}</dt><dd class="${vc} ${isEmpty(v) ? "empty" : ""} ${unk ? "unknown" : ""}"${tip}>${isEmpty(v) ? "" : esc(v)}</dd>`;
}
// PARAMS の列を 1 つの grid（項目名・値 × 列の数）に並べる。null は行動関連パラメータの組の間の細い間（1 列のときだけ）
function kvHtml(m, key) {
  const cols = PARAMS[key];
  if (cols.length === 1) return `<dl class="kv">` + cols[0].map(r => r ? kvCell(m, r, 0) : `<div class="gap"></div>`).join("") + `</dl>`;
  const cs = cols.map(c => c.filter(Boolean)), n = Math.max(...cs.map(c => c.length));
  let h = `<dl class="kv paired" style="grid-template-columns:${cs.map(() => "auto auto").join(" ")}">`;
  for (let i = 0; i < n; i++) cs.forEach((c, k) => { h += c[i] ? kvCell(m, c[i], k) : `<dt class="kc${k}"></dt><dd></dd>`; });
  return h + `</dl>`;
}

// htmlCols の列は、値が組み立て済みの HTML
// centerCols: 左右中央ぞろえにする列（class "c"）
function table(head, rows, numCols, htmlCols, centerCols) {
  if (!rows.length) return `<p class="muted empty">行がない</p>`;
  const h = head.map(x => {
    const phase = PHASE_HEADERS.get(x);
    return `<th${phase == null ? "" : ` class="phase-${phase}"`}>${esc(x)}</th>`;
  }).join("");
  const b = rows.map(r => `<tr class="${r.cls || ""}">` + head.map((_, i) => {
    const v = r[i];
    const cls = [isEmpty(v) ? "empty" : "", numCols && numCols.includes(i) ? "n" : "", centerCols && centerCols.includes(i) ? "c" : ""].join(" ");
    const html = htmlCols && htmlCols.includes(i);
    return `<td class="${cls}">${isEmpty(v) ? "" : html ? v : esc(v)}</td>`;
  }).join("") + "</tr>").join("");
  return `<table class="f"><thead><tr>${h}</tr></thead><tbody>${b}</tbody></table>`;
}

// 行動の名前（data/action_names.csv。分かっている敵だけ）。名前があれば名前だけ、なければ番号
// 行動の名前の文字色（2026-11-04 ユーザー指定: フォルトゥナの『飛翔』は黄色、『降下』は水色）
const ACT_CLS = {"『飛翔』": "c-yellow k-actfly", "『降下』": "c-cyan k-actdown"};
// FOE（場に張る効果を出す行動、m.foeActs）は紫で、攻略本の書き方「－名前－」にする（「」のせりふと名前のない「FOE（…）」はそのまま）。
// action_names.csv の「（FOE）」は付けたままでよい（ここで外す）。2026-11-04 ユーザー指定
// 行動名が番号のままのセルのホバー（2026-11-28 ユーザー指定の文言）
// 行動IDの説明のみ（2026-12-17 ユーザー指定）
const ACT_NONAME_TIP = ["・行動IDに対応した行動名がまだ分かっていないもの(攻略本の撮影をサボっているもの)は、行動IDをそのまま記載。"];
// 行動名の列ラベル用（2026-12-17 ユーザー指定）
const ACT_NAME_TIP = [
  "・行動名はファミ通の攻略本に書いてある呼称をそのまま記載。",
  "・行動IDに対応した行動名がまだ分かっていないもの(=攻略本の撮影をサボっているもの) は、行動IDをそのまま記載。",
];
const actLabel = (m, id) => {
  let n = m.actNames && m.actNames[id];
  if (!n) return `<span class="act-noname">${esc(id)}</span>`;   // 名前が分かっていない行動は番号（ホバーで説明。ACT_NONAME_TIP）
  if ((m.foeActs || []).includes(String(id))) {
    n = n.replace(/（FOE）$/, "");
    if (!/^[「F]/.test(n)) n = `－${n}－`;
    return `<span class="c-purple k-foe">${esc(n)}</span>`;
  }
  return ACT_CLS[n] ? `<span class="${ACT_CLS[n]}">${esc(n)}</span>` : esc(n);
};

// パターンを選ぶ優先度（0x2DA9F0～、notes/モンスターデータ.md「行動の選び方」）:
// 1. 種類 0 以外は、条件を満たした最初のもの（パターン番号の小さい順）をすぐに選ぶ
// 2. 当てはまらなければ種類 0 の中から、満たした条件のビットの値が最も大きいもの（同じならパターン番号の大きい方）
// 種類 2・3・15 は選ばれない（15 は「一度だけ」を使ったあとの印でもある）
// 種類 0 で、条件がまったく同じで番号の大きいパターンがあるものも選ばれない（没パターンと推測。フォルトゥナの P3 など）。
// ただし「一度だけ」付きは、大きい方を使ったあとに回ってくるので外す
// もう 1 つ: 前にある種類 0 以外のパターン Y が、HP・SP・TP・難易度・そのほかの条件のどれでも X を包むなら、X はいつも Y に先を取られる
// （フォルトゥナの P11 ⊂ P10、P14 ⊂ P13、P16 ⊂ P15。並べ間違いと推測）。Y が一度だけ・「次のどれか」なら外す
function deadPatterns(m) {
  const iKind = D.patternHead.findIndex(h => h.startsWith("種類(+00)"));
  const iCond = D.patternHead.findIndex(h => h.startsWith("条件(+04"));
  const iArg = D.patternHead.findIndex(h => h.startsWith("引数"));
  const dead = new Set();
  m.patterns.forEach((r, i) => {
    const cond = parseInt(r[iCond], 16) >>> 0, kind = Number(r[iKind]), arg = Number(r[iArg]);
    if ([2, 3, 15].includes(kind)) return;
    if (kind === 0 && !(cond & 0x20000000) &&
        m.patterns.some(q => q !== r && Number(q[iKind]) === 0 && parseInt(q[iCond], 16) >>> 0 === cond && Number(q[0]) > Number(r[0]))) { dead.add(i); return; }
    if (cond & 0x80000000) return;
    const rb = numBox(kind, arg, cond);
    if (m.patterns.some((q, j) => {
      const qk = Number(q[iKind]), qc = parseInt(q[iCond], 16) >>> 0, qa = Number(q[iArg]);
      if (!qk || [2, 3, 15].includes(qk) || (kind && j >= i) || qc & 0x20000000 || qc & 0x80000000) return false;
      if (needDiff(qc) > needDiff(cond) || !otherSubset(qk, qa, qc, kind, arg, cond)) return false;
      return !boxSub(rb, numBox(qk, qa, qc)).length;
    })) dead.add(i);
  });
  return dead;
}
// パターンの難易度の条件（+04 の 0x1 = HARD 以上、0x2 = MANIA 以上、0x4 = UNKNOWN）が求める難易度の値（0 EASY～5 UNKNOWN）。条件なしは 0
const DIFF_NAMES = ["EASY", "NORMAL", "SECOND", "HARD", "MANIA", "UNKNOWN"];
const needDiff = cond => cond & 0x4 ? 5 : cond & 0x2 ? 4 : cond & 0x1 ? 3 : 0;
// diff: 選んだ難易度。足りないパターンは「選ばれない」に回す
// sp: 選んだ SP の範囲（spRanges）。その範囲で成り立たないパターンも「選ばれない」に回し、範囲は sp の中で求める
// battle: 選んだ戦闘ID（[1BADD8]、種類 16 の引数と比べる）。−1 はどの種類 16 の引数とも違う戦闘
function patPriority(m, diff, sp, battle = -1) {
  const iArg = D.patternHead.findIndex(h => h.startsWith("引数"));
  const iKind = D.patternHead.findIndex(h => h.startsWith("種類(+00)"));
  const iCond = D.patternHead.findIndex(h => h.startsWith("条件(+04"));
  const dead = deadPatterns(m);
  const key = (r, i) => {
    const kind = Number(r[iKind]), cond = parseInt(r[iCond], 16) & 0x7FFFFFFF, no = Number(r[0]);
    if ([2, 3, 15].includes(kind) || dead.has(i) || needDiff(cond) > diff || boxEmpty(numBox(kind, Number(r[iArg]), cond, sp))) return [2, no];
    if (kind === 16 && Number(r[iArg]) !== battle) return [2, no];
    return kind ? [0, no] : [1, -cond, -no];
  };
  const order = m.patterns.map((r, i) => [key(r, i), i]).sort(([a], [b]) => {
    for (let k = 0; k < Math.max(a.length, b.length); k++) if ((a[k] ?? 0) !== (b[k] ?? 0)) return (a[k] ?? 0) - (b[k] ?? 0);
    return 0;
  });
  // 先に選ばれるパターン（優先順位が上）の HP・SP・TP の範囲を差し引いて、各パターンが実際に選ばれる範囲を求める。
  // 差し引くのは、条件の HP・SP・TP 以外の部分（自分の状態・味方の動きなど）が X に含まれる Y だけ（Y が成り立つとき必ず X より先）。
  // 一度だけの Y（使ったら消える）、「次のどれか 1 つ」の Y・X、すでに選ばれなくなった Y は使わない
  const live = order.filter(([k]) => k[0] !== 2).map(([, i]) => i);
  const boxes = new Map(), multis = new Map(), cutters = new Map(), unreachable = new Set();
  const used = [];
  for (const i of live) {
    const r = m.patterns[i], cond = parseInt(r[iCond], 16) >>> 0, kind = Number(r[iKind]);
    const cuts = [];
    if (!(cond & 0x80000000)) {
      let region = [numBox(kind, Number(r[iArg]), cond, sp)];
      for (const j of used) {
        // 種類 16（戦闘ID）は、ここに残っていれば今の戦闘で成り立つので、条件なし（種類 0）と同じに扱う
        const q = m.patterns[j], qc = parseInt(q[iCond], 16) >>> 0, qk = Number(q[iKind]) === 16 ? 0 : Number(q[iKind]);
        if (qc & 0x20000000 || qc & 0x80000000 || !otherSubset(qk, Number(q[iArg]), qc, kind, Number(r[iArg]), cond)) continue;
        const qb = numBox(qk, Number(q[iArg]), qc, sp);
        if (!region.some(b => !boxEmpty(boxAnd(b, qb)))) continue;
        region = region.flatMap(b => boxSub(b, qb));
        cuts.push(j);
      }
      cutters.set(i, cuts);
      if (!region.length) { unreachable.add(i); continue; }
      const one = boxSingle(region);   // 1 つの範囲で書けなければ null
      if (one) boxes.set(i, one);
      else if (region.length <= 3) multis.set(i, region);   // 2～3 個の範囲は「『…』 または 『…』」で書く（2026-11-04 ユーザー指定）
    }
    used.push(i);
  }
  // 前衛・後衛モード（0x8000・0x10000）の条件がないパターンでも、優先順位が上に「ほかは同じで前衛（後衛）モードだけ足したパターン」があれば、
  // そのパターンが外れたときにしか来ないので、実質は反対のモードが条件（セージの P1。2026-11-04 ユーザー指示）→ modes に足すビット。
  // 前衛・後衛の両方が上にあれば、どちらでも先に選ばれるので選ばれない（スケルトンの P2）。一度だけ・「次のどれか 1 つ」の上のパターンは使わない
  const POS = 0x8000 | 0x10000, modes = new Map();
  live.forEach((i, p) => {
    const r = m.patterns[i], cond = parseInt(r[iCond], 16) >>> 0;
    if (unreachable.has(i) || cond & (POS | 0x80000000)) return;
    const twins = live.slice(0, p).filter(j => {
      const q = m.patterns[j], qc = parseInt(q[iCond], 16) >>> 0;
      return !unreachable.has(j) && q[iKind] === r[iKind] && q[iArg] === r[iArg] && !(qc & (0x20000000 | 0x80000000))
        && (qc & POS) && (qc & POS) !== POS && ((qc & ~POS) >>> 0) === cond;
    });
    const bits = twins.reduce((s, j) => s | parseInt(m.patterns[j][iCond], 16) & POS, 0);
    if (bits === POS) { unreachable.add(i); cutters.set(i, twins); }
    else if (bits) modes.set(i, bits === 0x10000 ? 0x8000 : 0x10000);
  });
  // 同じ考えで「他の敵がいない」（0x20000）: 上に「ほかは同じで 0x20000 だけ足したパターン」があれば、実質は「他の敵が残っている」
  // （表示だけの印 OTHERS。フォルネウスの P0）。印 0x200000（0x400）も、反対の文がある敵（state_names.csv）なら NOT_STATE
  // （ヴェパールの P2「ハサミがもげる前」）。2026-11-04 ユーザー指示
  // FOE（0x4000「FOEが張られていない」）も同じ: 上に 0x4000 だけ足した組があれば実質「FOEが張られている」（FOE_ON。エンジェルナイトの P2、2026-11-04 ユーザー指定）
  for (const [bit, mark] of [[0x20000, OTHERS], [0x4000, FOE_ON], ...(m.stateNot ? [[0x400, NOT_STATE]] : [])]) live.forEach((i, p) => {
    const r = m.patterns[i], cond = parseInt(r[iCond], 16) >>> 0;
    if (unreachable.has(i) || cond & (bit | 0x80000000)) return;
    const twin = live.slice(0, p).some(j => {
      const q = m.patterns[j], qc = parseInt(q[iCond], 16) >>> 0;
      return !unreachable.has(j) && q[iKind] === r[iKind] && q[iArg] === r[iArg] && !(qc & (0x20000000 | 0x80000000)) && qc === (cond | bit) >>> 0;
    });
    if (twin) modes.set(i, (modes.get(i) ?? 0) | mark);
  });
  // 距離（種類 8・9）も同じ: 優先順位が上の距離のパターンが成り立つ間は選ばれないので、残りの距離だけが実質の条件になる（2026-12-25 ユーザー指定）。
  // 上のパターンの HP・SP・TP の範囲や前衛・後衛モードが一部だけ重なるときは、重なる分だけ when を付ける（ワイト P2・PSP版リオン P9）
  const dists = new Map();
  for (const i of live) {
    const r = m.patterns[i], cond = parseInt(r[iCond], 16) >>> 0, kind = Number(r[iKind]), arg = Number(r[iArg]);
    if (unreachable.has(i) || cond & 0x80000000) continue;
    const mine = multis.get(i) ?? [boxes.get(i) ?? numBox(kind, arg, cond, sp)], eff = (cond | (modes.get(i) ?? 0)) >>> 0;
    // [上のパターンが成り立たない距離の下限, 上限]。種類 8 は「距離 < 引数」、9 は「距離 > 引数」（0x2DB07C～）
    const d = {lo: kind === 9 ? arg : null, hi: kind === 8 ? arg : null, loIn: false, hiIn: false, when: ""}, cuts = [];
    for (const j of live.slice(0, live.indexOf(i))) {
      const q = m.patterns[j], qc = parseInt(q[iCond], 16) >>> 0, qk = Number(q[iKind]), qa = Number(q[iArg]);
      if (![8, 9].includes(qk) || unreachable.has(j) || qc & (0x20000000 | 0x80000000)) continue;
      if (qc & 0x10000 && eff & 0x20000) continue;   // 他の敵が居なければ後衛モードにはならない
      const extra = ((qc & OTHER_MASK) & ~(eff & OTHER_MASK)) >>> 0;
      if (extra && !(extra === 0x10000 && !(eff & 0x8000)) && !(extra === 0x8000 && !(eff & 0x10000))) continue;
      const qb = numBox(0, 0, qc, sp);
      if (!mine.some(b => !boxEmpty(boxAnd(b, qb)))) continue;
      // 場合付きの書き方は『外れる場合』 または 『当てはまる場合 で 距離』（2026-12-25 ユーザー指定）
      const rest = mine.flatMap(b => boxSub(b, qb)), short = b => boxLines(b, sp).map(([, t]) => t.replace(/^HP100% ～ /, "")).join(" で ");
      const other = [...rest.map(short).filter(Boolean), ...(extra ? [extra === 0x10000 ? "前衛モード" : "後衛モード"] : [])].map(t => `『${t}』`).join(" または ");
      const when = [...(mine.every(b => !boxSub(b, qb).length) ? [] : boxLines(qb, sp).map(([, t]) => t)), ...(extra ? [extra === 0x10000 ? "後衛モード" : "前衛モード"] : [])].join(" で ");
      cuts.push([qk, qa, when, other]);
    }
    // いつも効く制限から先に見る。場合付きの制限は、いつも効く制限がないときだけ書く
    for (const [qk, qa, when, other] of cuts.sort((a, b) => !!a[2] - !!b[2])) {
      if (!(qk === 9 ? d.hi == null || qa < d.hi : d.lo == null || qa > d.lo) || (when && (d.loIn || d.hiIn))) continue;
      if (qk === 9) { d.hi = qa; d.hiIn = true; } else { d.lo = qa; d.loIn = true; }
      d.when = when; d.other = other;
    }
    if (d.loIn || d.hiIn) dists.set(i, d);
  }
  const reach = live.filter(i => !unreachable.has(i));
  const rest = order.map(([, i]) => i).filter(i => !reach.includes(i)).sort((a, b) => Number(m.patterns[a][0]) - Number(m.patterns[b][0]));
  const rank = new Map();
  reach.forEach((i, p) => rank.set(i, String(p + 1)));
  rest.forEach(i => rank.set(i, "選ばれない"));
  return { order: [...reach, ...rest], rank, dead, boxes, multis, cutters, unreachable, modes, dists };
}

// HP・SP・TP の範囲（[下限, 下限を含む, 上限, 上限を含む]）。HP は %（0～100）、SP・TP は 0～上限なし
const DIMS = ["hp", "sp", "tp"];
const FULL = {hp: [0, true, 100, true], sp: [0, true, Infinity, true], tp: [0, true, Infinity, true]};
const NUM_KINDS = [11, 12, 13, 14];
// HP の条件は 0x10→0x20→0x40→0x80 の最初の 1 つだけ調べる（0x2DAA9C～）
function numBox(kind, arg, cond, sp = FULL.sp) {
  const b = {hp: [...FULL.hp], sp: [...sp], tp: [...FULL.tp]};
  const hpBit = [0x10, 0x20, 0x40, 0x80].find(x => cond & x);
  if (hpBit) b.hp = [0, true, HP_BIT[hpBit], false];
  if (cond & 0x8) b.hp = ivAnd(b.hp, [100, true, 100, true]);
  if (cond & 0x2000) b.tp = ivAnd(b.tp, [50, true, Infinity, true]);
  if (kind === 11) b.sp = ivAnd(b.sp, [arg, true, Infinity, true]);
  if (kind === 12) b.sp = ivAnd(b.sp, [0, true, arg, true]);
  if (kind === 13) b.tp = ivAnd(b.tp, [arg, true, Infinity, true]);
  if (kind === 14) b.tp = ivAnd(b.tp, [0, true, arg, true]);
  return b;
}
// HP・SP・TP・難易度・一度だけ・「次のどれか」以外の条件。Y のそれが X に含まれれば、Y が成り立つ範囲では X より先に Y が選ばれる
const OTHER_MASK = ~(0x7 | 0x8 | 0xF0 | 0x2000 | 0x20000000 | 0x80000000) >>> 0;
function otherSubset(yk, ya, yc, xk, xa, xc) {
  if (((yc & OTHER_MASK) & ~(xc & OTHER_MASK)) >>> 0) return false;
  if (yk && !NUM_KINDS.includes(yk)) return yk === xk && ya === xa;
  return true;
}
const ivEmpty = ([lo, lc, hi, hc]) => lo > hi || (lo === hi && !(lc && hc));
function ivAnd(a, b) {
  const lo = a[0] > b[0] ? [a[0], a[1]] : b[0] > a[0] ? [b[0], b[1]] : [a[0], a[1] && b[1]];
  const hi = a[2] < b[2] ? [a[2], a[3]] : b[2] < a[2] ? [b[2], b[3]] : [a[2], a[3] && b[3]];
  return [...lo, ...hi];
}
const boxAnd = (a, b) => Object.fromEntries(DIMS.map(d => [d, ivAnd(a[d], b[d])]));
const boxEmpty = b => DIMS.some(d => ivEmpty(b[d]));
// a から b を引いた残り（重ならない箱の並び）
function boxSub(a, b) {
  if (boxEmpty(boxAnd(a, b))) return [a];
  const out = [], cur = {...a};
  for (const d of DIMS) {
    const lower = ivAnd(cur[d], [-Infinity, true, b[d][0], !b[d][1]]);
    const upper = ivAnd(cur[d], [b[d][2], !b[d][3], Infinity, true]);
    if (!ivEmpty(lower)) out.push({...cur, [d]: lower});
    if (!ivEmpty(upper)) out.push({...cur, [d]: upper});
    cur[d] = ivAnd(cur[d], b[d]);
  }
  return out;
}
// 残りが 1 つの箱で書けるならその箱、書けなければ null
function boxSingle(region) {
  if (region.length === 1) return region[0];
  const hull = Object.fromEntries(DIMS.map(d => {
    const lo = region.reduce((m, b) => b[d][0] < m[0] || (b[d][0] === m[0] && b[d][1]) ? [b[d][0], b[d][1]] : m, [Infinity, false]);
    const hi = region.reduce((m, b) => b[d][2] > m[0] || (b[d][2] === m[0] && b[d][3]) ? [b[d][2], b[d][3]] : m, [-Infinity, false]);
    return [d, [...lo, ...hi]];
  }));
  let left = [hull];
  for (const b of region) left = left.flatMap(x => boxSub(x, b));
  return left.length ? null : hull;
}
// SP の指定の選択肢: そのボスの SP の条件（種類 11 SP≥a・12 SP≤a）の境目で 0～100 を区切る。高い方から並べる。
// 表記はユーザーの指定（「なし」、フォルトゥナ「SP100~55」「SP55~50」「SP50↓」）。境目を含むかは範囲の中に持つ
function spRanges(m) {
  const iKind = D.patternHead.findIndex(h => h.startsWith("種類(+00)")), iArg = D.patternHead.findIndex(h => h.startsWith("引数"));
  const cuts = new Map();   // 境目 → 下の区間が境目を含むか
  for (const r of m.patterns) {
    const k = Number(r[iKind]), a = Number(r[iArg]);
    if (k === 12) cuts.set(a, true); else if (k === 11 && !cuts.has(a)) cuts.set(a, false);
  }
  const out = [];
  let lo = 0, lc = true;
  for (const v of [...cuts.keys()].sort((a, b) => a - b)) { out.push([lo, lc, v, cuts.get(v)]); lo = v; lc = !cuts.get(v); }
  out.push([lo, lc, Infinity, true]);
  // 先頭に「なし」（SP を絞らない＝すべて表示）。SP の条件がないボスは「なし」だけ
  if (out.length === 1) return [{iv: FULL.sp, label: "なし"}];
  return [{iv: FULL.sp, label: "なし"}, ...out.reverse().map((iv, n, all) => ({iv,
    label: n === 0 ? `SP100~${iv[0]}` : n === all.length - 1 ? `SP${iv[2]}↓` : `SP${iv[2]}~${iv[0]}`}))];
}
// 範囲を文にする。HP は「HP50%未満 ～ HP25%以上」「HP100% ～ HP50%以上」、SP・TP は「SP50超 ～ SP55以下」
// sp: 選んだ SP の範囲。SP がその範囲のままなら SP の行は書かない
function boxLines(b, sp = FULL.sp) {
  const out = [];
  const [hl, hlc, hh, hhc] = b.hp;
  if (hl === 100 && hh === 100) out.push([0, "HP満タン"]);
  else if (!(hl === 0 && hlc && hh === 100 && hhc)) {
    const hiT = hh === 100 && hhc ? "HP100%" : `HP${hh}%${hhc ? "以下" : "未満"}`;
    const loT = hl > 0 || !hlc ? `HP${hl}%${hlc ? "以上" : "超"}` : "";
    out.push([0, loT ? `${hiT} ～ ${loT}` : hiT]);
  }
  for (const [d, nm] of [["sp", "SP"], ["tp", "TP"]]) {
    if (d === "sp" && b.sp.every((v, k) => v === sp[k])) continue;
    const [lo, lc, hi, hc] = b[d];
    const loT = lo > 0 || !lc ? `${nm}${lo}${lc ? "以上" : "超"}` : "";
    const hiT = hi !== Infinity ? `${nm}${hi}${hc ? "以下" : "未満"}` : "";
    if (loT || hiT) out.push([1, loT && hiT ? `${loT} ～ ${hiT}` : loT || hiT]);
  }
  return out;
}

// 条件を平易な文にする（種類＋引数 と 条件のビット +04 から作る。notes/モンスターデータ.md「行動の選び方」）
// HP の判定は「現在 HP < 最大 HP × 3/4」など（0x2DAA9C～、未満）。SP・TP の種類 11～14 は「以上・以下」
// モーション 22 はアイテム使用（0x2D0E20 で +0x278 の先 +0x1C にアイテムがあると 22 にする。notes/アイテム硬直.md）
// 条件 0x80000: ターゲットの X > [0x2FA0CE]（0x2E1318: 味方の X 最大 < 敵の X 最小ならその中間、でなければ敵の X 最小）。
//   ターゲットは味方なので、中間のときは成り立たない → 「ターゲットの X > 先頭の敵の X」と同じ（敵が 1 体なら自分の背後）。
//   文言はユーザーの指定（使うのは単独で出るバルバトス2 とマグナディエスだけ）
// モーション 10 は武器攻撃（攻略本のハルファス「武器攻撃に反応して使用」とユーザーの確認、2026-11-03）
// 戦闘ID（[1BADD8] = 敵の編成の番号。モンスターデータ.md）の分かっている名前
const BATTLE_NAME = {16: "ダンタリオン戦", 30: "NewGame直後のイベント戦闘", 460: "中層単騎"};   // 30・460 はユーザー指定（2026-11-04、オウルベア・デッドジェネラル）
// 晶術の番号（行動 +0x10・種類 10 の引数。敵と味方で同じ番号）→ 名前。攻略本の TP・詠唱時間で決めたもの（notes/モンスターデータ.md「敵の晶術番号」）。
// 15 リザレクションはマグナディウエスの攻略本「リザレクションの反撃で使用」= P2（2026-11-04 ユーザー指定）
const SPELL_NAME = {1: "ヴォルカニッククレイ", 6: "ネガティブゲイト", 7: "スラストファング", 8: "バーンストライク", 9: "プリズムフラッシャ",
  10: "ヴォルテックヒート", 14: "エアプレッシャー", 15: "リザレクション", 16: "スプラッシュ", 18: "イービルスフィア", 19: "エンシェントノヴァ",
  20: "クラッシュガスト", 21: "シャイニングスピア", 34: "ソルブライト", 24: "フィアフルストーム", 25: "インブレイスエンド", 26: "グランヴァニッシュ", 27: "ディバインセイバー",
  28: "エクセキューション", 52: "クレイジーコメット", 56: "ラスト・ヴァニッシャー", 103: "フレイムドライブ", 104: "ストーンザッパー",
  105: "ウィンドスラッシュ", 106: "シャドウエッジ", 107: "アクアスパイク", 108: "デルタレイ",
  109: "ヒール", 110: "キュア"};   // 109 はユーザーの見立て（2026-11-04）。15 がリザレクション（マグナディウエスの攻略本）なので、110 はキュア（2026-11-04 ユーザー指定）
const KIND_TEXT = {
  // 1 前に歩く・7 走る は記録済みの .bin の速さから推定（notes/モンスターデータ.md「味方のモーション」）
  1: a => a === 14 ? "『詠唱中』のキャラクターを認識" : a === 15 ? "『晶術発動モーション』のキャラクターを認識" : a === 10 ? "『攻撃モーション』中の味方を認識" : a === 22 ? "『アイテム使用硬直』中の味方を認識"
    : a === 12 ? "『仰け反り中』『ダウン中』『気絶中』のいずれかの味方を認識"   // モーション 12 は被弾で動けない状態（仰け反り・ダウン・気絶。2026-11-04 コードで確認）
    // 1・7 の文言は 2026-11-04 ユーザー指定（前は「前に歩いている味方がいる」「走っている味方がいる」）
    // 2・3 も 2026-11-04 ユーザー指定（モーション 2 = 後ろ歩き、3 = ガード）
    : a === 1 ? "前歩きしているキャラを認識" : a === 7 ? "ダッシュしているキャラを認識"
    : a === 2 ? "後歩き をしているキャラを認識" : a === 3 ? "『ガードモーション』のキャラを認識"
    : a === 6 ? "『ジャンプ』中のキャラクターを認識" : a === 4 ? "『バックステップ』中のキャラクターを認識"   // 6・4 はユーザーの見立て（2026-11-05、リムル。4 = ガード中の後ろ入力・受け身の成功）
    : `モーション ${a} の味方を認識`,
  4: a => a === 4 ? "自身が『バックステップ』をした後" : `自分の +0x244 が ${a}`, 5: () => "攻撃を受けている最中のキャラを認識",
  6: a => `先頭の敵との距離が ${a} 未満`, 7: a => `先頭の敵との距離が ${a} より遠い`,
  // ターゲットとの距離は「> 256」（黄）「< 256」（水色）の形（2026-11-04 ユーザー指定。色は lineCls）
  // 2026-11-04 ユーザー指定で「(近) xxx < ターゲットとの距離」「(遠) xxx > ターゲットとの距離」の形に（種類 8 = 距離が引数より近い、9 = 遠い。0x2DA9xx）
  8: a => `(近) ターゲットとの距離 < ${a}`, 9: a => `(遠) ターゲットとの距離 > ${a}`,   // 不等号は意味どおりに直した（2026-11-04 ユーザー了承）
  10: a => `${SPELL_NAME[a] ?? `晶術 ${a}`} を詠唱中の味方を認識`,
  11: a => `SP${a}以上`, 12: a => `SP${a}以下`, 13: a => `TP${a}以上`, 14: a => `TP${a}以下`,
  // 「戦闘ID16 (=ダンタリオン戦)」（2026-11-04 ユーザー指定）
  16: a => `戦闘ID${a}${BATTLE_NAME[a] ? ` (=${BATTLE_NAME[a]})` : ""}`, 17: a => `仲間の敵の値が ${a}`,
};
// 表示だけの印: 「他の敵がいない」のパターンが上にあって実質「他の敵が残っている」行（patPriority の modes。ゲームの条件のビットではない）
const OTHERS = 0x40000000, NOT_STATE = 0x10000000, FOE_ON = 0x08000000;   // FOE_ON は「FOEが張られている」（データにこのビットの条件はない）
// NOT_STATE は「印 0x200000 が立っていない」（文は stateNot）
// [ビット, 文, 並びの組]。組: 0 自分の HP、1 自分の SP・TP、2 自分の状態（印 0x200000。2026-11-04 に味方・ターゲットより前へ、ユーザー指定）、3 味方・ターゲット、5 そのほか（難易度など）
const COND_TEXT = [
  [0x1, "難易度HARD以上", 5], [0x2, "難易度MANIA以上", 5], [0x4, "難易度UNKNOWN", 5],
  [0x8, "HP満タン", 0], [0x10, "HP75%未満", 0], [0x20, "HP50%未満", 0], [0x40, "HP25%未満", 0], [0x80, "HP5%未満", 0],
  [0x100, "ターゲットのHP50%以上", 3], [0x200, "ターゲットのHP25%未満", 3], [0x400, null, 2],
  [0x800, "ターゲットのSP50未満", 3], [0x1000, "ターゲットのSP20未満", 3], [0x2000, "TP50以上", 1],
  [0x4000, "FOEが張られていない", 5], [FOE_ON, "FOEが張られている", 5], [0x8000, "前衛モードである", 5], [0x10000, "後衛モードである", 5],
  [0x20000, "他の敵が居ない", 5], [OTHERS, "他の敵が居る", 5], [NOT_STATE, null, 2], [0x40000, "イベントボイスON 且つ 最後まで再生済み", 5], [0x80000, "自身の背後 にキャラクターが居る", 3],
];
const KIND_GROUP = {11: 1, 12: 1, 13: 1, 14: 1, 1: 3, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 3};
// 条件を 1 行に 1 つずつ並べる（「かつ」でつながない）。並びは 自分の HP → SP・TP → 一度だけ → 味方・ターゲット → 自分の状態 → そのほか
// 「一度だけ」は行にせず、表で先頭に <一度だけ> を付ける。ほかに難易度しか条件がなければ、最初の行動になるので「開幕1回の確定行動」の行を足す
// box: 優先順位が上のパターンを差し引いた HP・SP・TP の範囲（patPriority）。あれば HP・SP・TP の行はその範囲で書く
// notes: 範囲で書けないときの添え書き（「（SP50以下なら優先順位 5 が先）」など）。最後に足す
const HP_BIT = {0x10: 75, 0x20: 50, 0x40: 25, 0x80: 5};
const NUM_BITS = 0x8 | 0xF0 | 0x2000;
// 優先順位で実質の距離制限が付く行の文。下限だけ (遠)、上限だけ (近)、両方 (中)（2026-12-25 ユーザー指定の書き方）
const distLine = d => d.when ? `${d.other} または 『${d.when} で ${distText(d)}』` : distText(d);
const distText = d => (d.lo != null && d.hi != null
  ? `(中) ${d.lo} ${d.loIn ? "≦" : "<"} ターゲットとの距離 ${d.hiIn ? "≦" : "<"} ${d.hi}`
  : d.lo != null ? `(遠) ターゲットとの距離 ${d.loIn ? "≧" : ">"} ${d.lo}` : `(近) ターゲットとの距離 ${d.hiIn ? "≦" : "<"} ${d.hi}`);
function condLines(m, kind, arg, cond, box, notes = [], sp = FULL.sp, dist = null) {
  if ([2, 3, 15].includes(kind)) return ["（選ばれない）"];
  const items = [];
  if (kind && !(box && NUM_KINDS.includes(kind))) items.push([KIND_GROUP[kind] ?? 5, dist && [8, 9].includes(kind) ? distLine(dist) : KIND_TEXT[kind] ? KIND_TEXT[kind](arg) : `種類 ${kind}（引数 ${arg}）`]);
  for (const [b, t, g] of COND_TEXT) if (cond & b && !(box && b & NUM_BITS))
    items.push([g, t ?? (b === NOT_STATE ? m.stateNot : m.stateText || (m.stateName ? `自身が『${m.stateName}』状態である` : "自身に印 0x200000 が立っている"))]);
  // 開幕1回の確定行動: 一度だけで、元の条件が難易度などの組 5 だけ（範囲の行を足す前に判定する）
  const opening = cond & 0x20000000 && !(cond & NUM_BITS) && !NUM_KINDS.includes(kind) && items.every(([g]) => g === 5);
  if (dist && ![8, 9].includes(kind)) items.push([3, distLine(dist)]);
  if (box && box.multi) {
    // 範囲が 2～3 個に分かれるとき: 『HP50%以上 で SP50超』 または 『HP50%未満 で SP55超』 (=4にも5にもならない)（2026-11-04・05 ユーザー指定）
    // 優先順位が 1 つなら「4にならない」、2 つ以上なら「4にも5にもならない」
    const notNote = n => { const a = String(n).split(","); return a.length > 1 ? a.map(x => `${x}にも`).join("") + "ならない" : `${a[0]}にならない`; };
    const short = t => t.replace(/^HP100% ～ /, "");
    const parts = box.multi.map(b => boxLines(b, sp).map(([, t]) => short(t)).join(" で ")).filter(Boolean);
    // この組み合わせだけHP範囲の表示を短縮（2026-12-19 ユーザー指定）
    if (box.note === "4,5,10" && parts.length === 2 && parts[0] === "HP50%以上 で SP50超" && parts[1] === "HP50%未満 ～ HP25%以上 で SP55超") {
      parts[1] = "HP50% ～ HP25% で SP55超";
    }
    // 前の「（～なら優先順位 k が先）」と同じく最後の行に。開幕1回の確定行動では書かない（前の書き方でも消していた）
    if (parts.length && !opening) items.push([9, parts.map(x => `『${x}』`).join(" または ") + (box.note ? ` (=${notNote(box.note)})` : "")]);
  } else if (box) {
    const bl = boxLines(box, sp);
    // 自分の SP の条件（種類 11・12）は、範囲が SP の指定と同じでも元の文で残す
    if ([11, 12].includes(kind) && !bl.some(([, t]) => t.startsWith("SP"))) bl.push([1, KIND_TEXT[kind](arg)]);
    items.push(...bl);
  }
  const known = COND_TEXT.reduce((s, [b]) => s | b, 0x20000000 | 0x80000000);
  if ((cond & ~known) >>> 0) items.push([5, `不明な条件 ${((cond & ~known) >>> 0).toString(16)}`]);
  items.sort((a, b) => a[0] - b[0]);   // 同じ組の中は表の順のまま（sort は安定）
  const lines = items.map(([, t]) => t);
  if (cond & 0x80000000 && lines.length > 1) lines.unshift("次のどれか 1 つ:");
  if (opening) { lines.unshift("(開幕1回の確定行動)"); notes = []; }   // 「(…)」の形はユーザー指定（2026-11-04）
  return [...(lines.length ? lines : ["なし (基本パターン)"]), ...notes];
}

// 行動パターンの表: 行動番号と重みを 1 行に 1 つずつ並べ、行動番号は名前にする。先頭に「優先」の列
// 「種類の意味」「条件の意味」の 2 列は、平易な文の「条件」1 列にまとめる
// 攻撃に入る距離（行動 +0x02 上限・+0x04 下限、単位はゲーム内の距離 ÷ 16）。②接敵でこの範囲に入ると攻撃・詠唱へ進む（0x2DB4D8）
// 上限が 0 なら距離を見ない
// 通常行とボス専用行で接敵範囲の表示を統一（2026-12-19 ユーザー指定）
const rangeHtml = value => value === "制限なし" ? '<span class="k-nolim">全域</span>' : esc(value);
function actDist(m, id) {
  const iHi = D.actionHead.findIndex(h => h.startsWith("距離 上限")), iLo = D.actionHead.findIndex(h => h.startsWith("距離 下限"));
  const a = m.actions.find(r => String(r[0]) === String(id));
  if (!a) return "";
  return Number(a[iHi]) ? `${a[iLo]}～${a[iHi]}` : "制限なし";
}
// 消費 TP（行動 +0x13）。行動を始めるとこの分 TP が減り、TP が足りない行動は飛ばす（notes/モンスターデータ.md）
// 行動後の後退（④離脱。notes/敵の行動インターバル.md）。行動のフラグ +0x08 で決まる:
//  0x800（晶術以外）: ④を飛ばしてすぐ①長停止（0x2DBC74。晶術の終わり 0x2DBC00 は見ないので晶術には効かない）
//  0x10・0x20: 初期位置（+0x252）より前に出ていれば、そこまで後退するあいだ④が終わらない（0x2DBD98。0x20 は走って戻ると推測）
//  0x10000: ふだんの④に加えて、背後に回られるとバックステップ（0x2DBE20。サブノック・ブエル・プロトタイプ）
//  それ以外: X < 2688 なら後ろ歩き、右端付近（X ≥ 2688）ならその場（0x2DBEF4）
function actBack(m, id) {
  const iF = D.actionHead.findIndex(h => h.startsWith("フラグ(+08"));
  const iK = D.actionHead.findIndex(h => h.startsWith("種類(+06"));
  const a = m.actions.find(r => String(r[0]) === String(id));
  if (!a) return {t: "", c: "", h: ""};
  const f = parseInt(a[iF], 16) >>> 0, spell = Number(a[iK]) === 1;
  // 表には記号だけ出す。説明はセルにマウスを乗せたときの大きな窓（BACK_LEGEND、showBackTip）。色は B だけオレンジ（2026-11-04、ユーザー指定）
  // k は凡例の項目。文言の \n は表で改行する（ほかの列は actLines の行数に合わせて空行を足す）
  // 表記は 2026-11-26 ユーザー指定で 後歩きA（前 A）・後歩きB（前 C）・ダッシュB（前 C (ダッシュ)）・後退しない（前 B）。
  // C（0x10）が左向きのままの後ろ歩きなのは 2026-11-26 のステート（コボルト）で確認（notes/敵の行動インターバル.md）
  if (f & 0x800 && !spell) return {t: "後退しない", c: "c-orange k-backb", k: "後退しない"};
  if (f & 0x20) return {t: "ダッシュb", c: "c-cyan k-backwb", k: "ダッシュb"};   // 後歩きB と同じ水色（2026-11-27 ユーザー指定）
  if (f & 0x10) return {t: "後歩きb", c: "c-cyan k-backwb", k: "後歩きb"};   // 水色（2026-11-26 ユーザー指定）
  // 0x40: 攻撃のあと段階 11（0x2DB7D0）で初期位置 +0x252 へワープし、段階 12 → 0（④なし）。フォルトゥナのワープ系（行動 1・2・5）だけ
  if (f & 0x40) return {t: "ワープ", c: "c-int k-backw", k: "ワープ"};   // ピンク（2026-11-20 ユーザー指定、前はオレンジ）
  if (f & 0x10000) return {t: "後歩きc", c: "c-yellow k-backbs", k: "後歩きc"};   // （2026-12-19 ユーザー指定）
  return {t: "後歩きa", c: "", k: "後歩きa"};
}
// 後歩きAの時間（④離脱のタイマー、0x2DBC90）= (200 − SP回復) × 30 ÷ 100 を 8～30 に収めたもの。敵ごと（行動ごとではない）。
// SP回復 は +0x194（モンスターデータ +0x28。2026-11-26 のステートでコボルトの +0x194 = 21 = データの SP回復 と一致）。スピリッツブラスター中は 8。
// 後退しない・ワープは④がないので「ー」（2026-11-26 ユーザー指定の列）
const backTime = m => { const v = Number(val(m, "SP回復")); return isNaN(v) ? "" : Math.max(8, Math.min(30, Math.trunc((200 - v) * 30 / 100))); };
// 行動のフラグ 0x20000（行動後に定位置を交換。notes/敵の行動インターバル.md 0x2DBD4C）
const actSwap = (m, id) => {
  const iF = D.actionHead.findIndex(h => h.startsWith("フラグ(+08"));
  const a = m.actions.find(r => String(r[0]) === String(id));
  return !!a && (parseInt(a[iF], 16) & 0x20000) !== 0;
};
// 「行動後の後退」の凡例。後歩きA・後歩きB・後退しない はいつも出し、ほかはそのセルにあるときだけ足す（文言は 2026-11-26 ユーザー案。
// 後歩きB の括弧内はコードの読みに合わせて直した: 着いたあとは普通の④（画面の左側なら後ろ歩きを続ける）、時間内に着かなければ④が延びる）
const BACK_LEGEND = [   // 文言は 2026-11-27 ユーザー指定。3 つ目は項目名の色（表の文字と同じクラス）
  ["後歩きa", "敵ごとのパラメータ『離脱(④-a) の時間』のフレーム数だけ後歩きを行う。\n(画面右側の約30%以内なら棒立ち。いずれにしても④の時間は一緒)"],
  ["後歩きb", "定位置に着くまで後歩き。\n → 定位置に着いたら、残りの時間は後歩きaと同じ動き。\n → 定位置に着くまで、後歩きaよりも長く時間がかかれば、定位置に着くまで④が延びる", "c-cyan k-backwb"],
  ["ダッシュb", "定位置までダッシュ（ヴェパールの水鉄砲だけ）\n(時間の扱いは後歩きbと同じ)", "c-cyan k-backwb"],
  ["後退しない", "後退しない\n → 内部的にも④の前半部分が省略され、周期が短くなる", "c-orange k-backb"],
  ["後歩きc", "基本的には後歩きa を行う\n → 右側への進行経路上に味方がいるときだけバックステップで右に回り込む", "c-yellow k-backbs"],
  ["ワープ", "行動後に右端へとワープ\n → -フォルトゥナ- だけ。④は丸ごと省略される。", "c-int k-backw"],
  ["定位置交換", "行動後に定位置を交換\n※定位置 = 戦闘開始時点の初期位置 (敵ごとの値)\n → 後歩きb / ダッシュb / ワープ の目的地となる。\n → 定位置交換の行動の後、背後にいる別の敵とこの値を交換してから、後退を行う。\n → ドーマウスなどの走って逃げまわる系の敵の動作調整用の仕様と思われる。", "c-purple k-fswap"],
];
// 行動後の後退のホバー（2026-12-16 ユーザー指定の文言。見出しは表の文字と同じ色、a/b は k-case、定位置は k-fswap）
const NB = " ";
const backHead = (name, cls, rest = "") => [["・", "tipb", name, `${cls} tipb`, ...(rest ? [rest, "tipb"] : [])]];
// 見出しは全項目、セルは該当項目だけ（2026-12-17 ユーザー指定）
// 列ラベルの区切り線の直後は空行なし（2026-12-17 ユーザー指定）
const DECISION_STEP = "フレーム0：行動決定";   // （2026-12-19 ユーザー指定）
const BACK_INTRO = [
  DECISION_STEP,
  "接敵(①)", "短停止(②)", "攻撃行動本体(③)", [["離脱(④-a) ⇦ ここでの動き", "k-cyc"]], "長停止(④-b)", "",
  "-------------------------------------------",
];
// 後歩きa・後歩きb・ダッシュb、場合分けは 分岐１ / 分岐２（2026-12-18 ユーザー指定）
const BACK_PARTS = {
  "後歩きa": [
    [["・", "tipb", "後歩きa", "tipb"]],   // （2026-12-18 ユーザー指定。下の空行は 2026-12-23 に削除）
    [["分岐１： 自身が画面右側の約30%以内に居るとき", "k-case tipb"]],
    "④-a(離脱) を棒立ちで過ごす。",
    "→ ④-b(長停止)に同じ見た目のまま移行。④-b開始の瞬間、基本ターゲット変動を行う。",
    "(見た目上ではただ棒立ちが長くなっただけに見える。)",
    "",
    [["分岐２： 自身が画面右側の約30%以内に居ないとき", "k-case tipb"]],
    "敵ごとのパラメータ『離脱(④-a) の時間』のフレーム数だけ後歩きを行う。",
    "※ 後歩き中は、分岐１の条件を満たすか(=画面右側の約30%以内か) の判定を、毎フレーム行う。",
    "→ 条件を満たした瞬間、即座に分岐１へと移行する。(④-aの残り時間を棒立ちで過ごす。)",
  ],
  "後歩きb": [
    backHead("後歩きb", "c-cyan k-backwb"),
    "定位置に着くまで延長しうる後歩き。 (定位置の初期値 = その敵の戦闘開始時の位置)",
    [["分岐１： 『離脱(④-a) の時間』fの後歩きで定位置まで辿り着いた場合", "k-case tipb"]],
    NB + "→ 『離脱(④-a) の時間』の残りフレームは後歩きaを行う。", "",
    [["分岐２： 『離脱(④-a) の時間』fの後歩きで定位置まで辿り着かなかった場合", "k-case tipb"]],
    NB + "→ 定位置に着くまで後歩き(④-a) が伸びる。",
  ],
  "ダッシュb": [
    backHead("ダッシュb", "c-cyan k-backwb", "（ヴェパールの水鉄砲だけ）"),
    "定位置に着くまでダッシュで後退する。",
  ],
  "後退しない": [
    backHead("後退しない", "c-orange k-backb"),
    "④-aを省略し、即座に④-bに移行する。", NB + "(内部的にも④-aは省略され、周期が短くなる。)",
  ],
  "後歩きc": [
    backHead("後歩きc", "c-yellow k-backbs"),
    "最初は確定で後歩きaを始める。",
    [["分岐１： 後歩きaの進行経路上で押し合いが発生し、且つ自身のSP5以上の場合", "k-case tipb"]],
    NB + "→ バックステップを使って右に回り込む。 (バクステモーション中も④-a扱い。バクステの最中に④-bに移行することも多い。)", "",
    [["分岐２： 後歩きaの進行経路上で押し合いが発生しない、または自身のSP5未満の場合", "k-case tipb"]],
    NB + "→ 『離脱(④-a) の時間』まで後歩きaを続ける。",
  ],
  "ワープ": [
    backHead("ワープ", "c-int k-backw", " ( -フォルトゥナ- だけ)"),
    "行動後に右端へとワープする。", "④-aは省略され、ワープ動作に置き換えられる。",
  ],
  "定位置交換": [
    backHead("定位置交換", "c-purple k-fswap"),
    [["行動後に別の敵と", "", "定位置", "k-fswap", "を交換し、その後に後退動作を行う。", ""]],   // （2026-12-19 ユーザー指定）
    "ドーマウスなどの走って逃げまわる系の敵の動作調整用の仕様と思われる。",
    [["※定位置", "k-fswap", " = 戦闘開始時点の初期位置 (= 後歩きb / ダッシュb / ワープ の目的地。)", ""]],
  ],
};
const BACK_TIP = [...BACK_INTRO, ...Object.values(BACK_PARTS).flatMap((part, i) => i ? ["", "", ...part] : part)];
// 条件 0x8000・0x10000（位置の条件、0x2DAC24。敵の並びの表 0x2FD180 は行動できる敵を X の小さい順＝味方に近い順に並べたもの）。
// 0x10000 = 表で自分のすぐ前の敵の X > ターゲットの X（後衛）、0x8000 = その逆（前衛）。文言と説明はユーザーの指定（2026-11-04）
const MODE_LEGEND = [
  ["前衛モード", "自身が最前衛である、またはターゲットが自身の目の前まで入り込んできている。"],
  ["後衛モード", "自身の前方に同陣営のキャラクターが居る。(＝ターゲットが目前まで入り込んで来ていない。)"],   // 2026-11-28 ユーザー指定の文言
];
// ⓪から始まる周期。marks の添字は段階番号に対応（2026-12-19 ユーザー指定）
const CYC_STEPS = [DECISION_STEP, "接敵(①)", "短停止(②)", "攻撃行動本体(③)", "離脱(④-a)", "長停止(④-b)"];
// 行動付属鋼体のホバー（2026-11-28 ユーザー指定の文言。③の行だけ k-cyc の色）
const HIT_F_TIP = "『全体Fのうち何フレーム目に最初の攻撃判定が出るか』を示す数値。\n\n(あくまで密着、最速で着弾すると仮定した場合の目安。)";   // 注記を変更（2026-12-17・12-29 ユーザー指定）
// 耐性欄と行動付属鋼体の周期説明（2026-12-19 ユーザー指定）
const armorCycle = actionLabel => [
  DECISION_STEP,
  [["接敵(①) ⇦ ", "", "棒立ち鋼体", "k-astand"]], [["短停止(②) ⇦ ", "", "棒立ち鋼体", "k-astand"]], [["攻撃行動本体(③) ⇦ ", "", actionLabel, "k-aact"]],
  [["離脱(④-a) ⇦ ", "", "鋼体なし", "k-anone"]], [["長停止(④-b) ⇦ ", "", "棒立ち鋼体", "k-astand"]], "",
];
const STAND_ARMOR_TIP = [
  ...armorCycle("行動付属鋼体"),
  "D2の敵の行動1周期は上記のようになっており、",
  "棒立ち鋼体は、④-bを敵が自発的に開始したときに、毎周期張り替えられる。",
];
// 行動付属鋼体の列ラベルの周期。矢印の位置をそろえ、フレーム0にも棒立ち鋼体（2026-12-23 ユーザー指定）
const armorStep = (step, text, cls) => [[step, "armor-step", "⇦ ", "", text, cls]];
const ARMOR_CYC_TIP = [
  "D2の敵は行動周期の中で鋼体のON/OFFを切り替え続けており、",   // 導入と下の3行の文言は 2026-12-29 ユーザー指定
  "以下の表にある通り、行動1周期の中で3回、鋼体を張り替えるタイミングがある。", "",
  armorStep(DECISION_STEP, "棒立ち鋼体", "k-astand"),
  armorStep("接敵(①)", "棒立ち鋼体", "k-astand"),
  armorStep("短停止(②)", "棒立ち鋼体", "k-astand"),
  armorStep("攻撃行動本体(③)", "ここで張られる鋼体", "k-aact"),
  armorStep("離脱(④-a)", "鋼体なし", "k-anone"),
  armorStep("長停止(④-b)", "棒立ち鋼体", "k-astand"),
  "",
  [["・③の1f目", "armor-when", "→ 毎周期、", "", "行動付属鋼体", "k-aact", "が新調される", ""]],
  [["・④-aの1f目", "armor-when", "→ 毎周期、", "", "鋼体なし", "k-anone", "になる", ""]],
  [["・④-bの1f目", "armor-when", "→ 毎周期、", "", "棒立ち鋼体", "k-astand", "が新調される", ""]]];
const cycTip = marks => CYC_STEPS.map((t, i) => {
  const m = marks[i];
  if (m == null) return t;
  const [txt, cls] = Array.isArray(m) ? m : [m, "k-cyc"];
  return [[`${t} ⇦ ${txt}`, cls]];
});
// 接敵手段のホバー。セルでは L の定義に上限値を添える（2026-12-19 ユーザー指定）
const approachTip = (hi, key) => {
  const parts = {
    "前歩きa": [
      // 2026-12-16 ユーザー指定の文言で 前歩き と ダッシュ を分けた
      [["・", "tipb", "前歩きa", "k-fwalk tipb"]], "長停止(④-b) の時間を消化完了し次第、前歩きで接敵する。",
      "※接敵経路上にて別の敵(=敵から見て味方) にぶつかった場合、そこで止まり②と③を省略し、離脱(④-a) に入る。",
      "この④-aでは後退をせず棒立ちで48フレーム(敵に関係なく固定値)を過ごし、そのまま長停止(④-b) へ進む。",   // （2026-12-28 ユーザー指定）
    ],
    "ダッシュa": [
      [["・", "tipb", "ダッシュa", "k-fdash tipb"]], "長停止(④-b) の時間を消化完了し次第、ダッシュで接敵する。", "ぶつかった場合は②と③を省略する。(前歩きaと同様。)",
    ],
    "すり抜ける": [
      [["・", "tipb", "前歩きb / ダッシュb", "c-cyan k-fthru tipb"]], "ターゲットとの間に別の敵が居ても、止まらずにすり抜ける。",
    ],
    // 表の項目名と同じ表記で見出しにも掲載（2026-12-17 ユーザー指定）
    "前方にワープ": [
      [["・ ", "tipb", "前方にワープ", "c-int k-fwarp tipb"]],
      "長停止(④-b) の時間を消化完了し次第、ターゲットの前方にワープする。",
    ],
    "後方にワープ": [
      [["・ ", "tipb", "後方にワープ", "c-int k-fwarp tipb"]],
      "長停止(④-b) の時間を消化完了し次第、ターゲットの後方にワープする。",
    ],
    "前歩きc": [   // 分岐１が後退、分岐２が接敵（2026-12-19 ユーザー指定）
      backHead("前歩きc", "k-ffront"),
      [["L = その行動の接敵範囲の上限" + (hi == null ? "" : `（${hi}）`), "k-distxx tipb", " として、", "tipb"]],
      [["分岐１： ターゲットが味方の最前衛でなく、", "k-case tipb", "最前衛との距離≧L", "k-distxx tipb", "であるとき", "k-case tipb"]],
      "→ ①と②と③を省略し、後歩きaで後退する。(④)",
      [["分岐２： ターゲットが味方の最前衛である、もしくは", "k-case tipb", "最前衛との距離<L", "k-distxx tipb", "のとき", "k-case tipb"]],
      "→ 前歩きaで接敵する (①)", "→ 短停止して攻撃行動 (②→③)",
      "※ 接敵中は分岐の判定を毎フレーム行う",
      [["→ 『", "", "最前衛との距離≧L", "k-distxx tipb", " 』を満たした場合、即座に分岐１へと移行する。(①②③を省略し後歩きを行う。)", ""]]],
  };
  if (key === "前歩きb" || key === "ダッシュb") return [backHead(key, "c-cyan k-fthru"), ...parts["すり抜ける"].slice(1)];
  if (key) return parts[key];
  return [...cycTip({1: "ここでの動き"}), "", "-------------------------------------------",
    ...Object.values(parts).flatMap((part, i) => i ? ["", ...part] : part)];
};
// 「条件」のセルに前衛・後衛モードの行があれば、その説明の窓を出す
function showModeTip(td) {
  const items = MODE_LEGEND.filter(([k]) => td.textContent.includes(k));
  if (!items.length) return false;
  showTip(td, items);
  return true;
}
// 折り返しと空行も含めて20行まで。段落間の余白は行数に含めない（2026-12-17 ユーザー指定）
const TIP_MAX_LINES = 20;
function tipHeightLimit(tip, available) {
  const lineHeight = parseFloat(getComputedStyle(tip).lineHeight);
  const box = tip.getBoundingClientRect();
  let remaining = TIP_MAX_LINES;
  for (const row of tip.children) {
    const rect = row.getBoundingClientRect();
    const lines = Math.max(1, Math.round(rect.height / lineHeight));
    if (lines >= remaining) {
      if (lines === remaining && !row.nextElementSibling) break;
      const end = lines === remaining ? rect.bottom : rect.top + remaining * lineHeight;
      const style = getComputedStyle(tip);
      return Math.min(available, Math.ceil(end - box.top + parseFloat(style.borderBottomWidth)));
    }
    remaining -= lines;
  }
  return available;
}
// ホバー内の基本・特殊ターゲット変動を各設定色で表示（2026-12-17 ユーザー指定）
const tipText = text => esc(text)
  .replaceAll("基本ターゲット変動", '<span class="k-base-target">基本ターゲット変動</span>')
  .replaceAll("特殊ターゲット変動", '<span class="k-special-target">特殊ターゲット変動</span>');
function showTip(td, items, note, gap, placement) {
  let tip = $("backtip");
  if (!tip) { tip = document.createElement("div"); tip.id = "backtip"; document.body.appendChild(tip); }
  // items の 3 つ目は見出しの文字の色のクラス。note は最後に足す 1 行
  tip.innerHTML = items.map(([k, v, c]) => `<div><b${c ? ` class="${c}"` : ""}>${tipText(k)}</b> = ${tipText(v).replace(/\n/g, "<br>")}</div>`).join("")
    + (gap && note ? `<div class="tipgap"></div>` : "")
    + [].concat(note ?? []).map(t => t === "" ? `<div class="tipgap"></div>` : `<div>${Array.isArray(t) ? t.map(seg => seg.reduce((h, x, k) => k % 2 ? h : h + (seg[k + 1] ? `<span class="${seg[k + 1]}">${tipText(x)}</span>` : tipText(x)), "")).join("<br>") : tipText(t).replace(/\n/g, "<br>")}</div>`).join("");   // note は 1 行の文字列か、その配列（\n で改行）
  tip.hidden = false;
  const r = td.getBoundingClientRect();
  tip.classList.remove("tscroll"); tip.style.maxHeight = ""; tip.scrollTop = 0;
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
  tip.style.left = "0px";
  // 上側の空きに合わせて高さを制限し、1行も入らない場合だけ横に置く（2026-12-17 ユーザー指定）
  const above = Math.min(vh - 16, Math.floor(r.top - 8));
  const style = getComputedStyle(tip);
  const oneLine = Math.ceil(parseFloat(style.lineHeight) + parseFloat(style.paddingTop) +
    parseFloat(style.paddingBottom) + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth));
  const below = Math.floor(vh - r.bottom - 8);
  const available = placement === "right-bottom" ? (below >= oneLine ? below : vh - 16)
    : placement !== "right" && above >= oneLine ? above : vh - 16;
  if (tip.getBoundingClientRect().height > tipHeightLimit(tip, available)) {
    tip.classList.add("tscroll");
    // スクロールバーで折り返しが変わるため、表示幅を確定してから再計算する。
    tip.style.maxHeight = tipHeightLimit(tip, available) + "px";
  }
  const {width: w, height: h} = tip.getBoundingClientRect();
  // 長停止の説明は項目名と数値のどちらからも行の右端に固定（2026-12-19 ユーザー指定）
  if (placement === "right" || placement === "right-bottom") {
    tip.style.left = Math.max(8, Math.min(r.right, vw - w - 8)) + "px";
    const top = placement === "right-bottom" ? r.bottom : r.top + (r.height - h) / 2;
    tip.style.top = Math.max(8, Math.min(top, vh - h - 8)) + "px";
    return;
  }
  if (above >= oneLine) {
    tip.style.left = Math.max(8, Math.min(r.left, vw - w - 8)) + "px";
    tip.style.top = (r.top - h + 1) + "px";
    return;
  }
  tip.style.left = (r.right + w <= vw - 8 ? r.right - 1 : Math.max(8, r.left - w + 1)) + "px";
  tip.style.top = Math.max(8, Math.min(r.top, vh - h - 8)) + "px";
}
const actLines = (m, id) => (actBack(m, id).t || "").split("\n").length;
// タゲ選択（行動 +0x0E。0x2DB360 で 0～6 の表 0x300FE0 に分岐。notes/敵の行動インターバル.md）。ひとまず番号のまま出す（2026-11-04 ユーザー指示）
function actTgt(m, id) {
  const i = D.actionHead.indexOf("+0E");
  const a = m.actions.find(r => String(r[0]) === String(id));
  return a ? String(a[i]) : "";
}
// タゲ選択の表示（文言・色・説明はユーザーの指定、2026-11-04。2026-11-25 説明に「を狙う」を足した）。[表の文字, 色のクラス, 説明]。5 はコードでは 1 と同じ（0x2DB4B0）
const APPROACH_COL = "接敵手段", BACK_COL = "離脱手段";   // （2026-12-19 ユーザー指定）
const TGT_COL = "特殊タゲ変";   // 上下の列ラベルを統一（2026-12-17 ユーザー指定）
// 同じ段階の見出しは上下の表で同じ色にする（2026-12-19 ユーザー指定）
const CUTOFF_COL = "分岐方式";   // （2026-12-27 ユーザー指定。前は 長停止の上書き → カウンター区分 → 抽選区分 → 抽選方式 → 周期進行。区分B = あり（+0x18 が 1・3）、区分A = なし）
// カウンターの区分ごとの、トリガー行動を認識する時間帯（2026-12-24 ユーザー指定の文言。「味方がどのフレームで行動していれば認識されるか」で書く＝敵の判定はその次のフレーム。中身は notes/敵の行動インターバル.md「カウンターを認識する区間」）
// 文言・行の色は 2026-12-27 ユーザー指定。色: k-noctr『カウンターを認識しない行』、k-cutb ④-b を打ち切る行。〇の項目名は太字（tipb）で、列の中の文字と同じ色
const ctrStep = (step, text, cls) => [[step, `ctr-step ${cls ?? ""}`.trim(), "⇨ " + text, `ctr-text ${cls ?? ""}`.trim()]];
const ctrSteps = rows => rows.map(([text, cls], i) => ctrStep(CYC_STEPS[i], text, cls));
const CTR_REPICK = "95フレームごとの行動再抽選の直前のフレームで認識する。仰け反った場合は復帰する直前のフレームでのみ認識する";
const CTR_HURT = "行動中は認識しない。仰け反るとすべてのフレームで認識するようになる。";
const CUTOFF_TIP = [
  "行動パターンへの分岐方式は、『通常分岐』『即時分岐』『カウンター行動』の3種類に分けられる。",
  [["〇通常分岐", "tipb", "：", ""]],
  "下記の行動周期表に忠実に動く、普通の行動パターン。",
  [["〇即時分岐", "k-imm tipb", "：", ""]],
  "このパターンが選ばれた瞬間、下記の④-bを打ち切る。",
  "カウンターとは違い、相手の行動/状態は一切見ず、自身の状態(残りSPなど)を見て選ぶ。",
  "-------------------------------------------",
  ...CYC_STEPS.slice(0, -1),
  [[CYC_STEPS.at(-1) + "　⇦ 即時分岐では、ここを打ち切る", "k-cutb"]],
  "-------------------------------------------",
  "",
  "敵のカウンター行動は、カウンターa/bの2区分に分けられる。",
  [["〇カウンターa", "c-aqua k-intr2 tipb", "：トリガーが引かれにくい方のカウンター", ""]],
  [["◇トリガー行動を認識する時間帯", "k-tip-time"]],
  ...ctrSteps([["認識しない"], [CTR_REPICK],
    ["認識しない", "k-noctr"], ["認識しない", "k-noctr"], ["認識しない", "k-noctr"], ["最後のフレームでのみ認識する", "k-noctr"]]),
  "",
  [["〇カウンターb", "c-orange k-intr tipb", "：トリガーが引かれやすい方のカウンター", ""]],
  [["◇トリガー行動を認識する時間帯", "k-tip-time"]],
  ...ctrSteps([["認識しない"], [CTR_REPICK],
    ["認識しない (短停止が始まった時点で次の③は確定扱いとなる。)", "k-noctr"], [CTR_HURT, "k-noctr"], [CTR_HURT, "k-noctr"], ["すべてのフレームで認識する。認識し次第④-bは打ち切られる。", "k-cutb"]]),
];
const PHASE_HEADERS = new Map([[TGT_COL, 0], ["接敵範囲", 1], [APPROACH_COL, 1], ["短停止", 2], ["全体F", 3], ["発生F", 3], ["行動付属鋼体", 3], ["派生攻撃", 3], [BACK_COL, 4], [CUTOFF_COL, 4]]);
const TGT_LEGEND = [
  ["なし", "k-none", "特殊ターゲット変動なし"],   // 派生攻撃の「なし」と共通色（2026-12-19 ユーザー指定）
  ["近距離狙い", "c-orange k-tnear", "最も近くの相手を狙う"],   // 2026-11-26 ユーザー指定で 近 → 近距離   // 近 はオレンジ（2026-11-04 ユーザー指定）
  ["遠距離狙い", "c-cyan k-tfar", "最も遠くの相手を狙う"],   // 2026-11-26 ユーザー指定で 遠 → 遠距離   // 遠 と 低HP の色は 2026-11-04 ユーザー指定で入れ替え
  ["低HP狙い", "c-far k-tlow", "HPが最も低い相手を狙う (割合ではなく値)"],
  ["高HP狙い", "c-green k-thigh", "HPが最も高い相手を狙う (割合ではなく値)"],   // 緑は HPxx未満 の行と同じ（2026-11-04 ユーザー指定）
  ["近距離狙い", "c-orange k-tnear", "最も近くの相手を狙う (オセのアクアスパイク、1と同じ。)"],   // 5。窓には出さない（2026-11-05 ユーザー指定）
  ["詠唱狙い", "c-yellow k-tcast", "詠唱中の相手を狙う (居なければ、最も近くの相手)"],   // 2026-11-25 ユーザー指定で 詠 → 詠唱中
];
// 特殊タゲの列ラベルに周期と6項目を表示。5は1と同じ近距離（2026-12-17 ユーザー指定）
const TGT_TIP = [   // 狙い方の一覧 → 行動周期表 → 説明 の順と文言は 2026-12-29 ユーザー指定
  [["・特殊ターゲット変動 の対象は", "", "フレーム0前半で選んだ行動", "k-act-pick", "によって決まる。", ""]],   // （2026-12-23 ユーザー指定）
  ...TGT_LEGEND.filter((_, i) => i !== 5).map(([key, cls, text]) =>
    [[key === "なし" ? "なし　" : key, cls + " tipb tgt-key", " = " + text, ""]]),
  "", "------------------------------",
  [["フレーム0の前半：", "", "③で行う行動を決定", "k-act-pick"]],
  [["フレーム0の後半：", "", "特殊ターゲット変動 その1", "k-special-target"]],
  "接敵(①)",
  [["短停止(②)       ⇦ 毎フレーム：", "tgt-timing", "特殊ターゲット変動 その2", "k-special-target", "   (仰け反り中/ガード中は起こらない)", "tgt-timing"]],
  "攻撃行動本体(③)",
  "離脱(④-a)",
  [["長停止(④-b)      ⇦ 1フレーム目：", "tgt-timing", "基本ターゲット変動", "tgt-bold", "   (棒立ちで④-bに入ったときだけ)", "tgt-timing"]],
  "", "------------------------------",
  "D2の敵のターゲット変動には『基本ターゲット変動』と『特殊ターゲット変動』の2種類がある。",
  "基本ターゲット変動は、④-bの開始時に最も近くの相手を狙い直すもの。(すべての敵共通)",
  "※ 特殊ターゲット変動ありの行動の後は基本ターゲット変動の代わりに、④-a・④-bで棒立ちしている間、毎フレームその行動の狙い方で選び直す。",
  "",
  "特殊ターゲット変動は、行動ごとに起こる/起こらないが登録されたターゲット変動で、抽選法則もその行動ごとに違う。",
  "変動の発生タイミングは決まっており、上記のように行動1周期内で主に2箇所ある。",
];
function tgtHtml(m, id, dashClass = "") {
  const v = actTgt(m, id), e = TGT_LEGEND[Number(v)];
  if (v === "" || !e) return esc(v);
  return `<span data-tgt="${Number(v)}" class="${e[1] || dashClass}">${esc(e[0])}</span>`;
}
function actTp(m, id) {
  const iTp = D.actionHead.findIndex(h => h.startsWith("必要TP"));
  const a = m.actions.find(r => String(r[0]) === String(id));
  return a ? String(a[iTp]) : "";
}

function patTable(m) {
  const H = D.patternHead, at = p => H.findIndex(h => h.startsWith(p));
  const iAct = at("行動番号"), iW = at("重み"), iKind = at("種類(+00)"), iArg = at("引数"), iCond = at("条件(+04");
  // 種類(+00)・引数(+02) は「条件」の文に入っているので出さない（+00 などは 1 パターン 0x1C バイトの中の位置）
  const iInt = at("割り込み");
  // 条件(+04 hex) も「条件」の文に入っているので出さない
  const drop = [at("種類の意味"), at("条件の意味"), iKind, iArg, iCond];
  const keep = H.map((_, i) => i).filter(i => i > 0 && !drop.includes(i));
  const name = i => i === iAct ? "行動" : i === iInt ? CUTOFF_COL : i === iW ? "選択率(%)" : H[i];
  const head = ["優先順", "ID", "条件", ...keep.map(name)];   // 2026-11-25 ユーザー指定で 優先順位 → 優先順、パターンID → ID
  // 割り込み: 1・3 なら①長停止のタイマーを待たずに行動する（3 は距離の確認つき）、0 は待つ（0x2DB174）
  // 3 の距離の確認は「通常周期の上書き」ではなく条件の欄に「距離xx以内で」（ピンク）として書く（2026-11-04 ユーザー指定）
  const INT = {0: "カウンターa", 1: "カウンターb", 3: "カウンターb", 4: "カウンターb"};   // 4 は PSP版 306 ルーティ P3 だけ（版の違い_PSP.md）   // カウンターでない行は「通常分岐」（2026-12-25 ユーザー指定。前は 通常）
  const diff = Number($("pdiff").value);
  // SP の指定の選択肢はボスごとに作り直す（同じボスのあいだは選んだものを残す）
  const sps = spRanges(m), psp = $("psp");
  if (psp.dataset.no !== mkey(m)) {
    psp.innerHTML = sps.map((x, n) => `<option value="${n}">${esc(x.label)}</option>`).join("");
    psp.value = "0";   // 既定は「なし」（2026-11-04 ユーザー指定。前は SP が最も低い範囲）
    psp.dataset.no = mkey(m);
    psp.disabled = sps.length === 1;
  }
  const sp = sps[Number(psp.value)]?.iv ?? FULL.sp;
  // 戦闘ID の指定: 種類 16（戦闘ID＝引数）のパターンがある敵だけ。引数ごとの選択肢と「それ以外」（−1）。既定は最初の戦闘ID
  const battles = [...new Set(m.patterns.filter(r => Number(r[iKind]) === 16).map(r => Number(r[iArg])))].sort((a, b) => a - b);
  const pb = $("pbattle");
  if (pb.dataset.no !== mkey(m)) {
    pb.innerHTML = [...battles.map(a => `<option value="${a}">戦闘ID${a}${BATTLE_NAME[a] ? `(=${BATTLE_NAME[a]})` : ""} の行動パターンを表示する</option>`),
      battles.length ? `<option value="-1">戦闘ID${battles.join("・")}以外の行動パターンを表示する</option>` : ""].join("");
    pb.dataset.no = mkey(m);
  }
  $("pbattle-w").hidden = !battles.length;
  const battle = battles.length ? Number(pb.value) : -1;
  const { order, rank, dead, boxes, multis, cutters, unreachable, modes, dists } = patPriority(m, diff, sp, battle);
  // SECOND 以上で限定のパターン（選んだ難易度で成り立つもの）は、難易度の条件と行動を紫の文字にする
  const limited = r => { const d = needDiff(parseInt(r[iCond], 16)); return d >= 2 && d <= diff; };
  // 表示の絞り込み: 自分の状態（条件 0x400、フォルトゥナは『飛翔』）の行、カウンター（味方の動きに反応する種類 1・5・10）とそれ以外、
  // 高 SP（種類 11 = SP 以上）・低 SP（種類 12 = SP 以下）の行。当てはまる行がないチェックボックスは押せなくする
  const isState = r => (parseInt(r[iCond], 16) & 0x400) !== 0;
  // カウンター（味方側の状態を見る行）: 味方の動きに反応する種類 1・5・10 と、味方側の状態の条件
  // （ターゲットの HP・SP 0x100・0x200・0x800・0x1000、自身の背後に味方 0x80000）が付いた行。割り込みの有無は問わない（2026-11-04、ユーザー指示）
  const isCounter = r => counterPattern(Number(r[iKind]), parseInt(r[iCond], 16), Number(r[iInt]));   // 2026-11-28 ユーザー指定で 割り込みありの行も（ウィッチ P0 など）
  // イベントボイス再生済み（条件 0x40000 = [2FD190] bit30 が 0）の行。フォルトゥナは自己強化の P1 だけ
  // 回数限定（条件 0x20000000 = 一度だけ）の行
  const isOnce = r => (parseInt(r[iCond], 16) & 0x20000000) !== 0;
  const isVoice = r => (parseInt(r[iCond], 16) & 0x40000) !== 0;
  // 自身単独のとき限定（条件 0x20000 = 他に敵がいない）の行。ダンタリオン・オセ・フォルネウスなど
  const isAlone = r => (parseInt(r[iCond], 16) & 0x20000) !== 0;
  $("pstate-l").textContent = m.stateText ? `${m.stateName}の行動` : m.stateName ? `${m.stateName}状態での行動` : "印 0x200000 の状態での行動";   // 2026-11-20 文言（例: 飛翔状態での行動）
  $("pstate-l").classList.toggle("lb-boss", ![218, 96].includes(m.no));   // 文言の背景は行と同じ（スナーク・ヴェパールの状態の行は通常の背景）
  $("pstate").disabled = !m.patterns.some(isState);
  $("ponce").disabled = !m.patterns.some(isOnce);
  $("pvoice").disabled = !m.patterns.some(isVoice);
  $("pcounter").disabled = !m.patterns.some(isCounter);
  // 非カウンター行動しかない敵では出さない（全部隠れるだけなので。2026-11-04 ユーザー指定）
  $("pnoncounter").disabled = !m.patterns.some(r => !isCounter(r)) || !m.patterns.some(isCounter);
  $("palone").disabled = !m.patterns.some(isAlone);
  // ダンタリオン（106）は「セージが居ないとき」「セージが居るとき」の 2 つ（2026-11-04 ユーザー指定）。ほかの敵は今までどおり「自身単独のとき限定」だけ
  const dant = m.no === 106;
  $("palone-l").textContent = dant ? "セージが居ないときの行動" : "自身単独のとき限定の行動";
  const isOthers = r => ((modes.get(m.patterns.indexOf(r)) ?? 0) & OTHERS) !== 0;   // 上に「他の敵が居ない」の組があって実質「他の敵が居る」の行
  $("pothers").disabled = !dant || !m.patterns.some(isOthers);
  const isNotState = r => ((modes.get(m.patterns.indexOf(r)) ?? 0) & NOT_STATE) !== 0;   // 上に印の組があって実質「印なし」の行（スナークは殻から出ている）
  // スナーク（96）「殻から出ているときの…」、ヴェパール（218）「ハサミがもげる前の…」（2026-11-04 ユーザー指定）
  const NOTSTATE_L = {96: "殻から出ているときの行動", 218: "ハサミがもげる前の行動"};
  $("pnotstate-l").textContent = NOTSTATE_L[m.no] ?? "";
  $("pnotstate").disabled = !NOTSTATE_L[m.no] || !m.patterns.some(isNotState);
  // ダンタリオンでは この 2 つをチェックボックスの欄の一番上の段に並べる（2026-11-04 ユーザー指定。grid の order）
  const own = ["pstate", "pnotstate", "pvoice", ...(dant ? ["palone", "pothers"] : [])];
  for (const id of ["pstate", "pnotstate", "pvoice", "palone", "pothers"]) $(id).closest("label").style.order = own.includes(id) ? -1 : "";
  $("pspacer").hidden = own.filter(id => !$(id).disabled).length % 2 === 0;
  const hide = (test, id) => r => test(r) && !$(id).checked;   // チェックを外すと隠す（2026-11-20 から。前はチェックで隠していた）
  const hidden = [hide(isState, "pstate"), hide(isVoice, "pvoice"), hide(isOnce, "ponce"), hide(isCounter, "pcounter"), hide(r => !isCounter(r), "pnoncounter"), hide(isAlone, "palone"), hide(isOthers, "pothers"), hide(isNotState, "pnotstate")];
  // 選んだ難易度・SP で選ばれない行のうち、ほかの難易度か SP の範囲なら選ばれる行は出さない。
  // どの難易度・SP でも選ばれない行（没パターン・種類 2/3/15 など）だけを灰色で残し、「没パターンらしきものも表示する」のチェックを外すと隠す（既定はチェックあり＝表示）
  const ranks = DIFF_NAMES.flatMap((_, d) => sps.flatMap(x => [...battles, -1].map(b => patPriority(m, d, x.iv, b).rank)));
  const never = new Set(m.patterns.map((_, i) => i).filter(i => ranks.every(rk => rk.get(i) === "選ばれない")));
  $("pdead").disabled = !never.size;
  // 押せないチェックボックスは出さない
  for (const id of ["pstate", "pvoice", "pcounter", "pnoncounter", "ponce", "pdead", "palone", "pothers", "pnotstate"]) $(id).closest("label").hidden = $(id).disabled;
  const out = i => rank.get(i) === "選ばれない" && !never.has(i);
  const shown = i => !hidden.some(h => h(m.patterns[i])) && !(never.has(i) && !$("pdead").checked) && !out(i);
  const idx = ($("psortby").value === "prio" ? order : m.patterns.map((_, i) => i)).filter(shown);
  const rows = idx.map(i => {
    const r = m.patterns[i], x = [...r];
    const ids = String(r[iAct]).split(/\s+/).filter(Boolean);
    // 行動ごとの欄を縦にそろえる: 「行動後の後退」が 2 行以上の行動は、ほかの列にも同じ数だけ空行を足す
    const pad = id => "<br>".repeat(Math.max(0, actLines(m, id) - 1));
    const join = f => ids.map((id, k) => f(id, k) + pad(id)).join("<br>");
    if (iAct >= 0) x[iAct] = join(id => actLabel(m, id));
    if (iAct >= 0 && limited(r)) x[iAct] = `<span class="c-purple k-lim">${x[iAct]}</span>`;
    // 単位: 選択率は「50%」、消費TPは「TP50」、TP を使わない行動は「ー」（2026-11-04、ユーザー指示）
    const ws = String(r[iW]).split(/\s+/).filter(Boolean);
    if (iW >= 0) x[iW] = join((id, k) => esc(ws[k] ?? "") + "%");
    const tpText = id => { const v = actTp(m, id); return Number(v) > 0 ? `TP${v}` : v === "" || v == null ? "" : "ー"; };
    // 晶術を撃たない行動（種類 1 でも命令 67 もない）なのに必要TP があるものは黄色（k-tpweap。2026-11-26 ユーザー指定）
    const tpWeap = id => { const a = m.actions.find(q => String(q[0]) === String(id)); return !!a && Number(actTp(m, id)) > 0 && Number(a[D.actionHead.findIndex(h => h.startsWith("種類(+06"))]) !== 1 && !m.armor?.spell?.[String(id)]; };
    const tpHtml = id => tpWeap(id) ? `<span class="k-tpweap">${esc(tpText(id))}</span>` : Number(actTp(m, id)) > 0 ? `<span class="k-tpspell">${esc(tpText(id))}</span>` : esc(tpText(id));   // 晶術の TPxx は k-tpspell（2026-12-16 ユーザー指定 #ffdf47）
    const tp = join(tpHtml);
    const tgt = join(id => tgtHtml(m, id));
    const distHtml = id => rangeHtml(actDist(m, id));
    const dist = join(distHtml);
    // 一番下の行動が TP を使うなら、TP が足りないときは下の空き枠（行動 0・重み 0）へ進み、行動 0 が出る（0x2DB1C8～）。
    // その行動 0 を注釈と同じ色（c-fb）で 1 行足し、選択率の欄に「TP{必要TP}未満」と書く
    const lastTp = Number(actTp(m, ids[ids.length - 1]));
    const fbLine = v => `<br><span class="c-fb k-tpfb">${v}</span>`;
    // TP不足時の行: 赤字（c-fb）は「行動」「選択率」の列だけ。消費TP から右は通常の色（2026-11-04、ユーザー指示）
    const fbPlain = v => `<br>${v}`;
    const backText = id => backHtml(m, id);
    const back = ids.map(backText).join("<br>");

    // 通常周期の上書きの文字色: 割り込みあり オレンジ（c-orange。2026-11-20 ユーザー指定、前はピンク c-int）、味方側の状態を見る行で割り込みなし 水色（c-aqua）、それ以外はそのまま
    if (iInt >= 0) {
      const t = esc(INT[r[iInt]] ?? r[iInt]), ic = !isCounter(r) ? "" : Number(r[iInt]) !== 0 ? "c-orange k-intr" : "c-aqua k-intr2";
      x[iInt] = ic ? `<span class="${ic}">${t}</span>` : Number(r[iInt]) !== 0 ? `<span class="k-imm">即時分岐</span>` : "通常分岐";   // 2026-12-25 ユーザー指定（前は 通常）
    }
    // 先に選ばれるパターンの条件（HP・SP・TP の部分）を「（～なら優先順位 k が先）」の形で書く
    const cutText = j => {
      const q = m.patterns[j], t = boxLines(numBox(Number(q[iKind]), Number(q[iArg]), parseInt(q[iCond], 16) >>> 0, sp), sp).map(([, x]) => x).join(" 且つ ");
      return t ? `（${t}なら優先順位 ${rank.get(j)} が先）` : `（優先順位 ${rank.get(j)} が先）`;
    };
    // 実質の前衛・後衛モード（patPriority の modes）は条件のビットに足して書く
    const kind = Number(r[iKind]), arg = Number(r[iArg]), cond = (parseInt(r[iCond], 16) | (modes.get(i) ?? 0)) >>> 0;
    const lines = dead.has(i) ? ["選ばれない。(没パターン？)"]
      : unreachable.has(i) ? [...condLines(m, kind, arg, cond, null), `（いつも優先順位 ${cutters.get(i).map(j => rank.get(j)).join("・")} が先に選ばれる）`]
      : boxes.has(i) ? condLines(m, kind, arg, cond, boxes.get(i), [], sp, dists.get(i))
      : multis.has(i) ? condLines(m, kind, arg, cond, {multi: multis.get(i), note: (cutters.get(i) ?? []).map(j => rank.get(j)).join(",")}, [], sp, dists.get(i))
      : condLines(m, kind, arg, cond, null, (cutters.get(i) ?? []).map(cutText), sp, dists.get(i));
    // カウンターの行は処理の順に並べる（2026-12-15 ユーザー指定。0x2DAA70～0x2DB2E0 で確認）:
    // 条件のビット（HP・SP・TP・ターゲットの HP/SP・難易度など）→ 種類の条件（モーションの認識など。認識したキャラをここでターゲットにする 0x2DAEB4）
    // → （行動を抽選）→ 割り込み 3 の距離（新しいターゲットとの距離 0x2DB258）。種類の条件の行を条件の最後（添え書き「（…）」の前）へ動かす
    if (isCounter(r) && !dead.has(i) && KIND_TEXT[kind]) {
      const kt0 = KIND_TEXT[kind](arg), j0 = lines.indexOf(kt0);
      if (j0 >= 0 && lines[0] !== "次のどれか 1 つ:") {
        lines.splice(j0, 1);
        let e = lines.findIndex(t => /^（/.test(t)); if (e < 0) e = lines.length;
        lines.splice(e, 0, kt0);
        // SP・TP の条件（種類 11～14）は、ほかの行と同じく実質の距離制限より前に書く（2026-12-25）
        const jd = NUM_KINDS.includes(kind) && dists.has(i) ? lines.indexOf(distLine(dists.get(i))) : -1;
        if (jd >= 0) lines.splice(lines.indexOf(kt0), 0, ...lines.splice(jd, 1));
      }
    }
    // 「一度だけ」は先頭に <一度だけ>（1 行なら同じ行、2 行以上なら見出しの行）
    const multi = lines.length > 1;
    // 文字色: 自分の HP の行は深い緑、自分の SP の行は水色。
    // SECOND 以上で限定の難易度の行は紫、『晶術発動モーション中』『晶術詠唱中』は明るいオレンジ、『攻撃モーション中』は TP不足時の行動と同じ色（c-fb、2026-11-04 ユーザー指定）、『アイテム使用モーション中』は黄色（その語だけ）
    // 自分の HP の行は長停止の値と同じ明るい緑（c-green）、「ターゲットとの距離 >」と後衛モードは SP と同じ水色、「<」と前衛モードは TP不足時の行動と同じ色 c-fb（2026-11-04 ユーザー指定）
    const lineCls = t => /^難易度/.test(t) && limited(r) ? "c-purple k-lim" : /^HP/.test(t) ? "c-green k-hp" : /^SP\d/.test(t) ? "c-cyan k-sp" : /^TP\d+未満/.test(t) ? "c-tpl k-tplt"
            : /^TP\d+以下/.test(t) ? "c-yellow k-tple" : /^TP\d/.test(t) ? "c-yellow k-tpge"
            : /^イベントボイスON/.test(t) ? "c-int k-voice" : /^FOEが張られていない$/.test(t) ? "c-purple k-foec0" : /^FOEが張られている$/.test(t) ? "c-purple k-foec1" : "";   // イベントボイスの行は「あり」と同じピンク（2026-11-04 ユーザー指定）
    const paint = t => {
      const h = esc(t).replace("『晶術発動モーション』", '<span class="c-lorange k-castm">『晶術発動モーション』</span>')
                           .replace("『詠唱中』", '<span class="c-lorange k-casting">『詠唱中』</span>')   // 2026-12-15 発動モーションと別の色に指定できるように k-casting
                           // 色の付いていなかった『』の語も、カラーピッカーで色を指定できるように印を付ける（初めは白のまま。2026-12-15 ユーザー指定）
                           .replace("『仰け反り中』", '<span class="k-m-hurt">『仰け反り中』</span>').replace("『ダウン中』", '<span class="k-m-down">『ダウン中』</span>')
                           .replace("『気絶中』", '<span class="k-m-stun">『気絶中』</span>').replace("『ガードモーション』", '<span class="k-m-guard">『ガードモーション』</span>')
                           .replace("『ジャンプ』", '<span class="k-m-jump">『ジャンプ』</span>').replace("『バックステップ』", '<span class="k-m-bstep">『バックステップ』</span>')
                           .replace("『攻撃モーション』", '<span class="c-fb k-atkm">『攻撃モーション』</span>')
                           .replace("『アイテム使用硬直』", '<span class="c-yellow k-itemm">『アイテム使用硬直』</span>')
                           .replace("『飛翔』", '<span class="c-yellow k-fly">『飛翔』</span>')   // 自身が『飛翔』状態である（2026-11-04 ユーザー指定）
                           // 回復の晶術（ヒール・リザレクション・キュア）を詠唱中の行は、その名前を通常周期の上書き「あり」と同じピンク（c-int）に（2026-11-04 ユーザー指定）
                           .replace(/^(ヒール|リザレクション|キュア)( を詠唱中の味方を認識)/, '<span class="c-int k-heal">$1</span>$2')
                           // それ以外の晶術の名前（インクイジターのデルタレイ・プリズムフラッシャ・ディバインセイバーなど）は黄色、
                           // 後衛モード・前衛モードは「である」を除いた語だけ色を付ける（2026-11-04 ユーザー指定）
                           .replace(/^(?!<)([^ ]+)( を詠唱中の味方を認識)$/, '<span class="c-yellow k-spellname">$1</span>$2')
                           .replace(/^後衛モード/, '<span class="c-cyan k-rear">後衛モード</span>').replace(/^前衛モード/, '<span class="c-fb k-front">前衛モード</span>')
                           // 距離の行は「(遠) xxx <」「(近) xxx >」の部分だけ色を付ける（遠 = 低HP と同じ c-far、近 = c-fb。2026-11-04 ユーザー指定）
                           .replace(/\((遠|近)\) (ターゲットとの距離) ((?:&lt;|&gt;|≦|≧) \d+)/, (_, a, b, c) => { const k = a === "遠" ? "c-far k-dfar" : "c-fb k-dnear"; return `<span class="${k}">(${a})</span> ${b} <span class="${k}">${c}</span>`; })
                           // 優先順位による実質の距離制限（2026-12-25）。下限は (遠)、上限は (近) と同じ色
                           .replace(/\(中\) (\d+ (?:&lt;|≦)) (ターゲットとの距離) ((?:&lt;|≦) \d+)/, '<span class="k-dmid">(中)</span> <span class="c-far k-dfar">$1</span> $2 <span class="c-fb k-dnear">$3</span>');
      const c = lineCls(t);
      return c ? `<span class="${c}">${h}</span>` : h;
    };
    const out = lines.map(paint);
    // 割り込み 3: ①の途中で選ばれても、ターゲットとの距離が行動 0 の距離の範囲（+0x04～+0x02）の外なら②へ移らない（0x2DB248。行動 0 の上限が 0 なら確認しない）。
    // 種類の条件の行（モーションの味方・ターゲットとの距離など）の頭に「距離xx以内で」をピンク（c-int）で付ける（2026-11-04 ユーザー指定）
    const pres = {}, preHtml = {};   // 行の番号 → 前に足す「距離xx以内」（一度だけの文用の文字 / 表の HTML）
    if ([3, 4].includes(Number(r[iInt])) && !dead.has(i)) {   // 4 は行動 0 ではなく選んだ行動の範囲で見る（PSP 0x49840～）
      const d0 = actDist(m, Number(r[iInt]) === 4 ? ids[0] : "0"), kt = KIND_TEXT[kind] ? KIND_TEXT[kind](arg) : null;
      const j = kt ? lines.indexOf(kt) : -1;
      if (d0 && d0 !== "制限なし" && j >= 0) {
        const [lo, hi] = d0.split("～");
        // 2026-11-28 ユーザー指定で 2 行に: 「① 距離96以内」「② (条件)」（前は「距離96以内で (条件)」の 1 行）
        const pre = Number(lo) ? `${lo} ≦ ターゲットとの距離 ≦ ${hi}` : `ターゲットとの距離 ≦ ${hi}`;   // 2026-12-15 ユーザー指定で「ターゲットとの」を足した   // 下限があるのはダンタリオンだけ（80～110）
        // 2026-12-14 ユーザー指定: 条件の行も (近) の距離なら、2 つの距離のうち緩い方を省く（同じターゲットとの距離なので、厳しい方だけで決まる）
        if (kind === 8 && !Number(lo)) {
          // arg ≤ hi+1 なら (近) の行だけで「距離hi以内」も満たすので、距離の行は足さない。
          // arg > hi+1（ガリアンソード P1: (近) 56・距離48）なら両方残す: (近) 56 を満たした時点で長停止は打ち切られ（周期上書き）、
          // 距離48以内で行動へ進む。前は (近) の行を置き換えていたが、周期上書きのきっかけが消えるのでやめた（2026-12-15）
          if (arg > Number(hi) + 1) { preHtml[j] = `<span class="c-int k-pre">${pre}</span>`; pres[j] = `${pre} `; }
        } else {
        preHtml[j] = `<span class="c-int k-pre">${pre}</span>`;   // 番号は下で付ける
        pres[j] = `${pre} `;
        }
      }
    }
    const once = (parseInt(r[iCond], 16) & 0x20000000) && ![2, 3, 15].includes(Number(r[iKind])) && !dead.has(i);
    // 一度だけ: 最初の条件の行をくるんで「<HP5%未満で一度だけ>」、開幕の行は「<開幕で一度だけ>」（行ぜんぶを一度だけの色 .once。2026-11-04 ユーザー指定）。
    // 条件の行がなければ「<一度だけ>」
    const onceTag = t => `<span class="once">&lt;${esc(t)}&gt;</span>`;
    if (once) {
      const j = lines.indexOf("(開幕1回の確定行動)");
      // 自身単独のとき限定（0x20000）の開幕の行は「<自身だけになってから一度だけ>」とし、「他の敵が居ない」の行は書かない（ダンタリオン P4。2026-11-04 ユーザー指定）
      const k = lines.indexOf("他の敵が居ない");
      if (j >= 0 && isAlone(r)) { out[j] = onceTag("自身だけになってから一度だけ"); if (k >= 0) out.splice(k, 1); }
      else if (j >= 0) out[j] = onceTag("開幕で一度だけ");
      else if (lines.length) { out[0] = onceTag(`${lines[0]}${pres[0] ? ` 且つ ${pres[0].trim()}` : ""}で一度だけ`); delete preHtml[0]; }
      else out.unshift(onceTag("一度だけ"));
    }
    // 現実的に起こらない TP不足時の行は書かない（2026-11-25 ユーザー指定）:
    // 開幕1回の確定行動（戦闘の初めは TP が満タン。バルバトス 1 のグランヴァニッシュ、マグナディウエスのラストヴァニッシャーなど）と、
    // 条件に「TPxx以上」「TPxx超」があり、一番下の行動の消費TP がその値以下のもの（ヴェパールの『詠唱中』カウンターのフレイムドライブ = TP50以上・TP15）。
    // 上の行動で TP が足りなくても一番下まで送られれば必ず足りるので、行動 0 には進まない
    const tpMin = Math.max(-1, ...lines.map(t => { const q = /^TP(\d+)(以上|超)/.exec(t); return q ? Number(q[1]) + (q[2] === "超" ? 1 : 0) : -1; }));
    // 「<HP満タンで一度だけ>」（バルバトス 1 のグランヴァニッシュ）も、最初に選ばれるのは戦闘の初めなので開幕と同じ扱い
    const fbNever = (lines.includes("(開幕1回の確定行動)") && !isAlone(r)) || (once && lines[0] === "HP満タン") || lastTp <= tpMin;
    const fb = ids.length && ids.length < 8 && lastTp > 0 && !fbNever && Number(r[iInt]) !== 4;   // 4 は TP 不足なら行動 0 に代えず何もしない（PSP 0x498C4～）
    // 条件の行を並べる（割り込み 3 の距離はその条件の前に 1 行）。カウンターの行は ①②③… を振る（2026-11-30 ユーザー指定）
    const items = out.flatMap((h, k) => preHtml[k] ? [h, preHtml[k]] : [h]);   // 距離の行は条件の行の後ろ（処理の順。2026-12-15 ユーザー指定）
    const CIRC = "①②③④⑤⑥⑦⑧⑨⑩";
    // 通常周期の上書きのきっかけになる条件（相手側を見る条件: 認識・ターゲット・背後・距離）の番号は「あり」と同じオレンジ（割り込みありの行だけ。2026-12-15 ユーザー指定）
    // 割り込み 3 の距離の行（k-pre）はきっかけではない: 条件を満たしてパターンが選ばれた時点で長停止のタイマーを 0 にし（0x2DB194）、
    // そのあとで距離を見て、範囲外なら①のまま（0x2DB258～）。なのでオレンジにしない（2026-12-15 ユーザー指摘）
    // 優先順位による実質の距離の行もきっかけではないので外す（2026-12-25）
    const implied = dists.has(i) && ![8, 9].includes(kind) ? distLine(dists.get(i)) : null;
    const texts = items.map(h => { const t = h.replace(/<[^>]+>/g, ""); return h.includes("k-pre") || (implied && t === esc(implied)) ? "" : t; });
    const intr = Number(r[iInt]) !== 0 && !dead.has(i);
    // オレンジは 1 つだけ（2026-12-15 ユーザー指定）: 認識の条件があればそれ（ターゲットの SP など相手側の状態の条件と並ぶ行は、認識の方を周期上書きのきっかけとする）、なければ相手側を見る最初の条件
    const trig = (() => { const r1 = texts.findIndex(t => /認識/.test(t)); return r1 >= 0 ? r1 : texts.findIndex(t => /ターゲット|背後|距離/.test(t)); })();
    const num = k => { const n = CIRC[k] ?? `(${k + 1})`; return intr && k === trig ? `<span class="c-orange k-intr">${n}</span>` : n; };
    const c = (isCounter(r) ? items.map((h, k) => `${num(k)} ${h}`) : items).join("<br>");
    if (fb) {
      if (iAct >= 0) x[iAct] += fbLine(actLabel(m, "0"));
      if (iW >= 0) x[iW] += fbLine("TP不足時用");
    }
    const y = keep.map(k => x[k]);
    y.splice(keep.indexOf(iW) + 1, 0, fb ? tp + fbPlain(tpHtml("0")) : tp, fb ? tgt + fbPlain(tgtHtml(m, "0")) : tgt, fb ? dist + fbPlain(distHtml("0")) : dist, fb ? back + fbPlain(backText("0")) : back);
    const row = [rank.get(i), x[0], c, ...y];
    // 行の背景: 選ばれない 灰色、ボス固有の条件（自分の状態・イベントボイス再生済み）黄色、カウンター オレンジ、通常抽選 そのまま
    // ヴェパール（218）の「ハサミがもげた後」・スナーク（96）の「殻に籠っている」の行は通常の背景（2026-11-04 ユーザー指定）
    row.cls = rank.get(i) === "選ばれない" ? "p-dead" : (isState(r) && ![218, 96].includes(m.no)) || isVoice(r) ? "p-boss" : isCounter(r) ? "p-counter" : "";
    if (once) row.cls += " p-once";   // 回数限定の行動の行（背景色はカラーピッカーの「回数限定の行動」。2026-11-25 ユーザー指定）
    return row;
  });
  head.splice(3 + keep.indexOf(iW) + 1, 0, "必要TP", TGT_COL, "接敵範囲", BACK_COL);
  // パターンの表にない、ボス専用の処理（FPB 8935+n）が出す行動を一番上に足す（m.special。2026-12-17 リムルのソルブライト）。
  // カウンター・回数限定のチェックを外すと隠す
  // s.once が true の行（リムル）は「回数限定」も要る。PSP版リオンは回数制限なし（2026-12-18 Codex の実測）なので「カウンター」だけ
  if (m.special?.length) $("pcounter").disabled = false, $("pcounter").closest("label").hidden = false;
  if (m.special?.some(s => s.once)) $("ponce").disabled = false, $("ponce").closest("label").hidden = false;   // 「カウンター」「回数限定」のチェックボックスを出す
  const specials = (m.special ?? []).filter(s => $("pcounter").checked && (!s.once || $("ponce").checked));
  if (specials.length) {
    rows.unshift(...specials.map(s => {
      const row = head.map(() => "");
      const set = (h, v) => { const k = head.indexOf(h); if (k >= 0) row[k] = v; };
      set("優先順", "最優先");
      set("ID", "ー");
      set("条件", s.cond.map((t, k) => k === 0 && /^</.test(t) ? `<span class="once">${esc(t)}</span>` : s.int && /^②/.test(t) ? `<span class="c-orange k-intr">②</span>${esc(t.slice(1))}` : esc(t)).join("<br>"));   // ① は予約の印を立てるだけ、② で行動を打ち切って出す（2026-12-25）
      set("行動", `<span class="k-special-act">${esc(s.act)}</span>${s.after ? `<br><span class="k-special-after">${esc(s.after)}</span>` : ""}`);
      set("選択率(%)", esc(s.rate ?? ""));
      set("必要TP", esc(s.tp ?? ""));
      set("接敵範囲", rangeHtml(s.dist ?? ""));
      set(TGT_COL, '<span class="k-none">なし</span>');
      set(BACK_COL, "ー");
      set(CUTOFF_COL, s.int ? `<span class="c-orange k-intr">${s.int === "あり" ? "カウンターb" : esc(s.int)}</span>` : "");
      row.cls = (s.once ? "p-counter p-once" : "p-counter") + " p-special";   // p-special = カラーピッカーの「最優先の行動パターン」（2026-12-25 ユーザー指定）
      return row;
    }));
  }   // 2026-11-26 ユーザー指定で 攻撃に入る距離 → 距離制限（攻撃行動一覧とそろえる）   // 2026-11-26 ユーザー指定で 消費TP → 必要TP（晶術以外は消費しない）
  const col = i => 3 + keep.indexOf(i);
  return table(head, rows, [0, 1, col(iW) + 3], [2, col(iAct), col(iW), col(iW) + 1, col(iW) + 2, col(iW) + 3, col(iW) + 4, head.indexOf(CUTOFF_COL)],
    [col(iW), col(iW) + 1, col(iW) + 2, col(iW) + 3, col(iW) + 4, head.indexOf(CUTOFF_COL)]);   // 条件は左ぞろえのまま（2026-12-14 中央ぞろえにしたのを戻した。右の余白だけ +2px、index.html）   // タゲ選択も中央ぞろえ   // 選択率・消費TP・行動後の後退・通常周期の上書きは中央ぞろえ（2026-11-04、ユーザー指示）
}

// 行動の表: 行動番号の右に名前の列を足す（名前が分かっている敵だけ）
// 行動の当たり判定（m.actHits[行動] = {total, anim, hits: [[時刻, 行, 属性, 種類(+0B), 威力, 命中補正, 効果, 確率, "anim"?], …]}。tools/tod2_enemy_hit.py）
// 2026-11-05 ユーザー指定で 属性・威力・命中補正・状態異常・全体フレーム・発生フレーム の列（+11 の代わり）
const ELEM_NAME = {1: "地", 2: "水", 3: "火", 4: "風", 5: "光", 6: "闇", 7: "無"};
const EFF_SHORT = {1: "毒", 2: "衰", 3: "麻", 4: "凍", 5: "鈍", 24: "気"};
const EFF_NAME = {6: "効果6", 7: "攻撃低下", 8: "防御低下", 9: "知性低下", 10: "命中低下", 11: "回避低下", 12: "運低下", 13: "SP回復力低下", 14: "TP回復力低下",
  15: "詠唱速度低下", 16: "地耐性低下", 17: "水耐性低下", 18: "火耐性低下", 19: "風耐性低下", 20: "光耐性低下", 21: "闇耐性低下", 22: "HP自動回復", 23: "状態異常防止",
  25: "HP回復", 26: "SP減少", 27: "TP減少", 29: "即死?"};
const uniq = a => [...new Set(a)];
// 属性: 属性の名前に、種類(+0B) が 3（晶術扱い）でなければ「武」（物理）を足す。例「光+武」「風」
// 上下の表で列見出しと各項目の説明を分ける（2026-12-17 ユーザー指定）
function hoverItem(ev, cell, selector) {
  const direct = ev.target.closest(selector);
  if (direct) return direct;
  // 行動が複数並ぶセルの余白では、ポインタに一番近い項目を選ぶ。
  let nearest, distance = Infinity;
  for (const item of cell.querySelectorAll(selector)) {
    const r = item.getBoundingClientRect();
    const d = Math.hypot(Math.max(r.left - ev.clientX, 0, ev.clientX - r.right),
                         Math.max(r.top - ev.clientY, 0, ev.clientY - r.bottom));
    if (d < distance) { nearest = item; distance = d; }
  }
  return nearest;
}
function showActionColumnTip(ev) {
  const cell = ev.target.closest("th, td");
  if (!cell) return false;
  const header = cell.tagName === "TH";
  const label = cell.closest("table").tHead.rows[0].cells[cell.cellIndex].textContent;
  // 上段の「行動」は下段の「行動名」と同じ説明。下段の「行動」は番号（2026-12-17 ユーザー指定）
  const name = label === "行動" && ev.currentTarget.id === "t-pat" ? "行動名" : label;
  // 共通の説明は列ラベルに移し、発生Fのセルには飛び道具の時刻だけ残す（2026-12-17 ユーザー指定）
  switch (name) {
    // 行動付属鋼体の共通説明は列ラベル、ボス専用の説明は該当セルのみ（2026-12-17 ユーザー指定）
    case "行動付属鋼体":
      if (header) showTip(cell, [], ARMOR_CYC_TIP);
      else if (cell.querySelector(".boss-armor")) showTip(cell, [], BOSS_ARMOR_TIP);
      else return false;
      break;
    case "派生攻撃": {
      if (header) showTip(cell, [], FLAG_TIP);
      else {
        const detail = cell.querySelector("[data-branch]")?.dataset.branch;
        if (!detail) return false;
        showTip(cell, [], [[[detail, "branch-lines"]]]);
      }
      break;
    }
    case "行動名":
      if (!header) return false;
      showTip(cell, [], ACT_NAME_TIP);
      break;
    case "短停止":
    case "全体F":
      if (!header) return false;
      showTip(cell, [], cycTip({[name === "短停止" ? 2 : 3]: "ここの長さ"}));
      break;
    case "発生F": {
      const projectile = cell.querySelector(".f-proj");
      if (!header && !projectile) return false;
      showTip(cell, [], header ? HIT_F_TIP : projectile.dataset.tip);
      break;
    }
    case "必要TP":
      if (!header) return false;
      showTip(cell, [], TP_TIP);
      break;
    // 種別・属性の全文は列ラベルに移し、近接bだけセルにも該当部分を残す（2026-12-17 ユーザー指定）
    case "種別":
      if (header) showTip(cell, KIND_LEGEND, KIND_NOTE);   // ガードと近接bの間は空行1つ（2026-12-17 ユーザー指定）
      else if (cell.querySelector(".k-kspell")) showTip(cell, [], KIND_NOTE.slice(1));
      else return false;
      break;
    case "属性":
      if (!header) return false;
      showTip(cell, [], ELEM_TIP);
      break;
    // 距離制限と指定の5項目は列ラベルだけで説明する（2026-12-17 ユーザー指定）
    case "接敵範囲": {
      if (!header) return false;
      showTip(cell, [], distTip());
      break;
    }
    case APPROACH_COL: {
      const hi = cell.querySelector("[data-hi]")?.dataset.hi;
      const label = cell.textContent;
      if (!header && (label === "前歩きa" || label === "ダッシュa")) return false;
      showTip(cell, [], header ? approachTip() : approachTip(hi, label));
      break;
    }
    case CUTOFF_COL:
      if (!header) return false;
      showTip(cell, [], CUTOFF_TIP);
      break;
    case BACK_COL: {
      if (header) showTip(cell, [], BACK_TIP);
      else {
        const key = hoverItem(ev, cell, "[data-k]")?.dataset.k;
        if (!key) return false;
        showTip(cell, [], BACK_PARTS[key]);
      }
      break;
    }
    case TGT_COL: {
      if (header) showTip(cell, [], TGT_TIP);
      else {
        const item = hoverItem(ev, cell, "[data-tgt]");
        if (!item) return false;
        const i = Number(item.dataset.tgt);
        const [key, cls, text] = TGT_LEGEND[i];
        if (["なし", "近距離狙い", "遠距離狙い"].includes(key)) return false;
        showTip(cell, [[key, text, cls]]);
      }
      break;
    }
    default: return false;
  }
  return true;
}

// 距離制限・必要TP のホバー（上下の表で共通。2026-12-16）
const DIST_CYCLE = cycTip({1: "ここの有無を決める間合いの範囲"});
const distTip = () => [...DIST_CYCLE, "", "-------------------------------------------",   // （2026-12-19 ユーザー指定）
  "フレーム0を通過した後、自身とターゲットとの距離判定が始まる。",   // 2026-12-29 ユーザー指定
  "この距離判定によって『①接敵～②短停止』での動きが以下のように分岐する。",
  [["分岐１： ターゲットとの距離が『接敵範囲』 の範囲内であるとき", "k-case tipb"]],
  "→ ①：完全に省略される。",
  "→ ②：その場で棒立ち。\u00a0(見た目上では④→②の切れ目は判別不可能だが、内部的には②を経る。)",
  "→ ③：攻撃行動",
  [["分岐２： ターゲットとの距離が『接敵範囲』 の範囲外であるとき", "k-case tipb"]],
  "→ ①：『接敵手段』の列にある動きを開始し、以降『接敵範囲』の中であるかの判定を毎フレーム行う",
  "→ ②：『接敵範囲』の範囲内にターゲットを認識し次第、②の棒立ち。\u00a0\u00a0\u00a0(ダッシュならスライディングモーションが入るが、これも②の時間消化に含む。)",
  "→ ③：攻撃行動",
  "",   // 右端の補足（2026-12-29 ユーザー指定）
  "※右端付近での押し込み攻撃によって、自発的に行ける限界より右側で④-bを終えたとき、距離の判定を飛ばす仕様がある。",
  "このとき、敵はターゲットとの位置関係を見ないため、当たらない素振りのような挙動を見せることがよくある。",
];
// 必要TP（行動 +0x13）: 晶術は発動（0x2D191C）で引かれる、晶術以外は選ぶとき（0x2DB210）に比べるだけ（2026-11-26 ユーザー指定の文言。ステート 10 のバルバトスで確認）
const TP_TIP = [   // （2026-12-19 ユーザー指定）
  [["晶術の必要TP", "k-tpspell"]],
  "= フレーム0での行動選択の候補となる条件",
  "→ ③での詠唱開始の条件 = 発動時の消費TP", "",
  [["武器攻撃の必要TP", "k-tpweap"]],
  "= フレーム0での行動選択の候補となる条件\u00a0\u00a0(TPが足りない場合は一つ下の行の攻撃になる)",
  "→ ③の開始時はTPを見ない\u00a0\u00a0(衰弱が入っていても影響なし)", "",
  "※なぜか武器攻撃であるにも関わらず必要TPが登録されている行動がある。",
  "例：バルバトス3の近接行動各種 (斬り / 払い / 斬り上げ / タックル / 三連殺)",
];
// 属性の欄のホバー（2026-12-16 ユーザー指定の文言）
const elemHead = t => [[...[...t].flatMap(c => ELEM_CLS_TIP[c] ? [c, `k-el k-r-${ELEM_CLS_TIP[c]} tipb`] : [c, "tipb"])]];   // 見出しは太字、地水火風光闇武 は耐性の文字色（2026-12-16 ユーザー指定）
const ELEM_CLS_TIP = {地: "earth", 水: "water", 火: "fire", 風: "wind", 光: "light", 闇: "dark", 武: "phys"};
const ELEM_TIP = [elemHead("・武 の単一属性"), " → 無属性の武器攻撃", "例：バルバトスの斬り、サブノックの太刀 など", "",
  elemHead("・地水火風光闇 の単一属性"), " → 8スロの属性攻撃 (耐性 = 軽減率)", "例：晶術各種", "",
  elemHead("・地水火風光闇 + 武 の複合属性"), " → 4スロの属性攻撃 (耐性の半分 = 軽減率)", "例：爆炎剣、ビーストロアーなどの、属性あり武器攻撃"];
// 攻撃行動表の属性の色は 耐性関連1～2 の文字色と同じ（2026-12-16 ユーザー指定）。span.k-el.k-r-xxx
const ELEM_CLS = {地: "earth", 水: "water", 火: "fire", 風: "wind", 光: "light", 闇: "dark", 無: "none", 武: "phys"};
const elemSpan = t => `<span class="k-el k-r-${ELEM_CLS[t]}">${t}</span>`;
const elemText = h => { const e = ELEM_NAME[h[2]], w = Number(h[3]) !== 3 ? "武" : ""; return e && w ? `${elemSpan(e)}+${elemSpan(w)}` : e ? elemSpan(e) : w ? elemSpan(w) : "ー"; };
// 状態異常の強さ = 敵の Lv（難易度の補正後）÷ 10（最低 1）。確率は攻撃データの値（運の差の補正は入れていない）
const effText = (m, h) => {
  const e = Number(h[6]);
  if (!e) return "";
  const b = e & 0x7F, lv = Math.max(1, Math.trunc(Number(byDiff("Lv")(m.lv ?? 0)) / 10));
  return `${e & 0x80 ? "自:" : ""}${EFF_SHORT[b] ?? EFF_NAME[b] ?? `効果${b}`}Lv${lv}: ${h[7]}%`;   // 「毒Lv4: 20%」コロンの後にスペース（2026-11-25 ユーザー指定）
};
// 行動IDがずれるPSP版を初期版の番号に対応させる（2026-12-20 ユーザー指定）
function timingId(no, id) {
  const inserted = VER === "psp" ? ({1: 3, 144: 1})[no] : undefined;
  return inserted == null || +id < inserted ? +id : +id === inserted ? -1 : +id - 1;
}
// 命令42の設定値。開始が1f以外なら [開始f, 長さ]（2026-12-20 ユーザー指定）
const INVINCIBLE = {
  1: {8: 80, 9: 40, 25: 250}, 35: {3: 56, 4: 56, 5: 56}, 43: {4: 120},
  106: {10: 120}, 142: {2: 240, 4: 180, 5: 180, 6: 48, 7: 48, 8: 48},
  143: {5: 64, 9: 48, 10: 88}, 144: {8: 78, 9: 78, 10: 116},
  181: {0: 64, 1: 96, 2: 64, 6: 64, 7: 64, 8: 64, 12: 170, 17: 120},
  301: {4: 30}, 302: {7: 64, 8: 180, 9: 78, 10: 78, 11: 116, 12: 48, 13: 180},
  303: {7: 30}, 304: {3: 10, 4: 20, 10: 40, 11: 40, 14: 40},
  305: {7: 64, 8: 180, 9: 78, 10: 78, 11: 116}, 306: {5: 20, 9: 40},
  307: {9: [5, 18], 12: 40}, 308: {6: [6, 70]},
  309: {9: 64, 10: 180, 11: 78, 12: 78, 13: 116}, 310: {10: 120},
};
function invincibleRange(no, id) {
  const entry = INVINCIBLE[no]?.[timingId(no, id)];
  return !entry ? null : Array.isArray(entry) ? entry : [1, entry];
}
function invincibleHtml(no, id) {
  const interval = invincibleRange(no, id);
  if (!interval) return "";
  const [start, duration] = interval;
  return `<span class="k-invincible">無敵 (${start}f~${start + duration - 1}f)</span>`;
}
// 条件を満たさず終わる経路のアニメ長。既存の全体Fと異なるものだけ補う（2026-12-20 ユーザー指定）
const BASE_FRAMES = {
  1: {0: 57, 3: 49}, 48: {0: 68}, 56: {2: 36}, 59: {0: 36, 1: 76},
  77: {0: 31, 1: 60, 3: 60}, 82: {2: 36}, 134: {0: 54},
  142: {1: 49}, 143: {1: 49}, 144: {1: 49}, 181: {2: 52}, 190: {0: 54}, 213: {0: 88},
};
// 攻撃行動一覧と行動検索で、飛び道具の扱いと派生前の数値を共通化（2026-12-20 ユーザー指定）
function hitData(m, id, kind) {
  const a = (m.actHits || {})[id];
  // 晶術（1）は敵ファイルの攻撃データを使わない。ガード系（4）はガードの動き（+0F のアニメを使うかは未確認）なので出さない
  if ([1, 4].includes(Number(kind)) || !a) return null;
  // 特殊（3）は命令 +0xD6 = 16 の動きで、+0F のアニメのコマの当たり判定を使うかは未確認 → アニメのコマの分は数えない（スクリプト・飛び道具の分だけ）
  const hs = Number(kind) === 3 ? a.hits.filter(h => h[8] !== "anim") : a.hits;
  const own = hs.filter(h => h[8] !== "proj"), pr = hs.filter(h => h[8] === "proj");
  const fv = own.length ? own[0][0] + 1 : pr.length ? pr[0][0] + 1 : 0;
  const total = BASE_FRAMES[m.no]?.[timingId(m.no, id)] ?? a.total;
  return {hs, own, pr, fv, total};
}
function hitCells(m, id, kind, data = hitData(m, id, kind)) {
  if (!data) return ["ー", "ー", "ー", "ー", "ー", "ー"];
  const {hs, own, pr, fv, total} = data;
  const j = f => { const v = uniq(hs.map(f)).filter(x => x !== ""); return v.length ? v.join(" / ") : "ー"; };
  const hit = h => { const v = Number(h[5]); return v > 0 ? `+${v}` : String(v); };
  // 発生: 攻撃（段階 8）の始まりから最初の当たり判定まで。アニメは段階 8 の 1 フレーム後から始まる（記録で確認）ので +1
  // 飛び道具（proj）は判定が出る時刻で、相手に届くまでの時間は入らないので「飛」を付ける。アニメ・命令の当たり判定があればそちらを優先
  // 飛び道具だけの行動はセルにホバーの文を持たせる（2026-11-28 ユーザー指定。「(飛)」の印はそのまま）
  // 発生F の色（2026-12-15 ユーザー指定）: 20～26 = k-hf20、14～19 = k-hf14、13 以下 = k-hf13
  const hfc = v => v <= 13 ? "k-hf13" : v <= 19 ? "k-hf14" : v <= 26 ? "k-hf20" : "";
  const first = own.length ? (hfc(fv) ? `<span class="${hfc(fv)}">${fv}</span>` : String(fv)) : pr.length ? `<span class="f-proj ${hfc(fv)}" data-tip="${pr[0][9] != null ? `${pr[0][9] + 1}f：飛び道具のアニメーションに切り替え\n → \n` : ""}${pr[0][9] != null && pr[0][9] === pr[0][0] ? "同" : ""}${pr[0][0] + 1}f：攻撃判定発生">${pr[0][0] + 1}(飛)</span>` : "ー";
  // 属性は段の順に「 → 」でつなぐ（2026-12-16 ユーザー指定。例: 地 → 火+武）
  const jo = f => { const v = uniq(hs.map(f)).filter(x => x !== ""); return v.length ? v.join(" → ") : "ー"; };
  return [jo(elemText), j(h => String(h[4])), j(hit), j(h => effText(m, h)), total == null ? "ループ" : String(total), first];
}
// 行動 +06 の種別（0x2DBB48。notes/モンスターデータ.md）。2 はデータにない
const ACT_KIND = {0: "近接", 1: "晶術", 3: "特殊", 4: "ガード"};   // 2026-11-25 ユーザー指定で「ガード系」→「ガード」
// 種別のホバーの下に足す文（2026-11-26 ユーザー指定の文言）
// 2026-12-16 ユーザー指定の文言: 近接b の説明。先頭の空行は列ラベル用。
const KIND_NOTE = ["", [["近接b", "k-kspell tipb", " = ", ""]],
  // 説明と各例の間に空行を入れず、例の行だけに色を付ける（2026-12-17 ユーザー指定）
  [["近接用のスクリプトを通すために、晶術であるのにも関わらず、近接として登録されている行動。", ""],
   ["例1：グラシャラボラスのバーンストライク", "k-kspell-example"],
   ["→ ファイアブレスを連携前の行動として登録するため。", ""],
   ["例2：エルレイン2のインディグネイトジャッジメント", "k-kspell-example"],
   ["→ 詠唱中の鋼体と、直前の払いモーションを登録するため。", ""],
   ["例3：ティアマットのネガティブゲイト、マグナディウエスの各種晶術", "k-kspell-example"],
   ["→ 詠唱中の鋼体を付与するため", ""]]];
const KIND_LEGEND = [
  ["近接", "普通の攻撃。動作前に短停止(②)を経由する。", "k-kmelee"],   // 2026-12-15 ユーザー指定の文言
  ["晶術", "普通の晶術。短停止(②)を経由せずに詠唱する。", "k-kcast"],   // （2026-12-19 ユーザー指定）
  ["特殊", "ステータス上昇 / 威嚇 / 遠吠えなどの非攻撃行動", "k-kspecial"],   // 2026-12-15 ユーザー指定の文言。見出しの色は欄と同じ（近接は近接A）
  ["ガード", "プレスガード / バックステップ", "k-kguard"],   // 2026-11-05 ユーザー指定（+10 が 11 プレスガード・10 バックステップ）
];
// 行動ごとの「見られる最低の難易度」（2026-11-25 ユーザー指定）: その行動を含む行動パターン（種類 2・3・15 以外）の難易度の条件（needDiff）の最小。
// パターンにない行動は、スクリプトの打ち切り（cut）で派生する晶術ならその難易度、ほかは 0（いつも出す）。行動 0 は TP不足時に出るので 0
function actMinDiff(m) {
  const iAct = D.patternHead.findIndex(h => h.startsWith("行動番号")), iCond = D.patternHead.findIndex(h => h.startsWith("条件(+04"));
  const iKind = D.patternHead.findIndex(h => h.startsWith("種類(+00)")), iSp = D.actionHead.findIndex(h => h.startsWith("晶術番号"));
  const md = {"0": 0};
  for (const r of m.patterns) {
    if ([2, 3, 15].includes(Number(r[iKind]))) continue;
    const d = needDiff(parseInt(r[iCond], 16) >>> 0);
    for (const id of String(r[iAct]).split(/\s+/).filter(Boolean)) md[id] = Math.min(md[id] ?? 9, d);
  }
  for (const [, sp] of Object.values(m.armor?.cut || {})) {
    if (sp == null) continue;
    const a = m.actions.find(r => Number(r[iSp]) === sp);
    if (a && md[a[0]] == null) md[a[0]] = Math.min(...Object.values(m.armor.cut).filter(c => c[1] === sp).map(c => c[0]));
  }
  return id => md[String(id)] ?? 0;
}
// 使われていない行動（2026-11-26 ユーザー指定。攻撃行動一覧で行の背景を没パターンと同じ灰色 p-dead にする）:
// どの難易度・SP帯・戦闘ID でも選ばれない行動パターン（没パターン・種類 2/3/15 など）にしか出てこない行動。
// 行動 0（TP不足時に出る）と、スクリプトの打ち切りで派生する晶術（cut）は使われる扱い。連携攻撃・追加晶術で出る行動は分かっていないので数えていない
function unusedActs(m) {
  const iAct = D.patternHead.findIndex(h => h.startsWith("行動番号")), iKind = D.patternHead.findIndex(h => h.startsWith("種類(+00)"));
  const iArg = D.patternHead.findIndex(h => h.startsWith("引数")), iSp = D.actionHead.findIndex(h => h.startsWith("晶術番号"));
  const sps = spRanges(m), battles = [...new Set(m.patterns.filter(r => Number(r[iKind]) === 16).map(r => Number(r[iArg])))];
  const ranks = DIFF_NAMES.flatMap((_, d) => sps.flatMap(x => [...battles, -1].map(b => patPriority(m, d, x.iv, b).rank)));
  const used = new Set(["0"]);
  m.patterns.forEach((r, i) => { if (!ranks.every(rk => rk.get(i) === "選ばれない")) String(r[iAct]).split(/\s+/).filter(Boolean).forEach(id => used.add(id)); });
  for (const [, sp] of Object.values(m.armor?.cut || {})) { const a = m.actions.find(r => Number(r[iSp]) === sp); if (a) used.add(String(a[0])); }
  return new Set(m.actions.map(r => String(r[0])).filter(id => !used.has(id)));
}
// 上下の表で後退の表示を共用。定位置交換は後退の前に表示する（2026-12-19 ユーザー指定）
function backHtml(m, id) {
  const b = actBack(m, id);
  if (!b.t) return "";
  const swap = b.k !== "後退しない" && actSwap(m, id)
    ? '<span class="c-purple k-fswap" data-k="定位置交換">定位置交換</span> → ' : "";
  return swap + `<span class="${b.c}" data-k="${esc(b.k)}">${esc(b.t).replace(/\n/g, "<br>")}</span>`;
}
// 種別と文字色を攻撃行動一覧・行動検索で共用（2026-12-20 ユーザー指定）
const KIND_COLORS = new Map(KIND_LEGEND.map(([label,,cls]) => [label, cls]));
KIND_COLORS.set("近接b", "k-kspell");
function actionKind(m, id, kind) {
  return Number(kind) === 0 && m.armor?.spell?.[id] ? "近接b" : ACT_KIND[kind] ?? kind;
}
function kindHtml(label) {
  const cls = KIND_COLORS.get(label);
  return cls ? `<span class="${cls}">${esc(label)}</span>` : esc(label);
}
function actTable(m) {
  const H = D.actionHead, at = p => H.findIndex(h => h.startsWith(p));
  const iS = at("③短停止 ノーマル"), iB = at("③短停止 基本値"), iK = at("種類(+06"), iTp = at("必要TP");
  const iHi = at("距離 上限"), iLo = at("距離 下限"), iC = H.indexOf("+0C"), iE = H.indexOf("+0E"), iSp = at("晶術番号");
  // 2026-11-05 ユーザー指定: +0C（ボイス番号）・晶術番号(+10) は出さない、+0E は「タゲ選択」（行動パターン一覧と同じ表示）、
  // 距離 上限・下限はまとめて「距離」（下限～上限。上限 0 は「制限なし」）、種類(+06) は「種別」。
  // +12 は分けて「短停止」（晶術以外。選んだ難易度での幅だけ）と「詠唱時間」（晶術。EASY は ×13/10、0x2DB6E8）、そのあと「必要TP」（必要TP +13）
  const drop = [iC, iLo, iSp, iS, iB, iTp, H.indexOf("+11")];   // +11（攻撃データの行）は 属性・威力… の列に置き換え
  const cols = H.map((h, i) => i).filter(i => !drop.includes(i));
  const iF = at("+0F");   // +0F は攻撃中のアニメ番号（2026-11-05 記録で確認、ユーザー指定で「アニメ番号」）
  const iFl = at("フラグ(+08");   // 行動フラグ +08 は「特殊フラグ」として文言で出す（2026-11-20 ユーザー指定。flagHtml）
  const name = i => i === iK ? "種別" : i === iE ? TGT_COL : i === iHi ? "接敵範囲" : i === iF ? "アニメ番号" : i === iFl ? "派生攻撃" : H[i];   // 2026-11-26 ユーザー指定で 特殊処理フラグ → 派生攻撃（連携攻撃・追加晶術・難易度での派生だけ。ほかのビットは接敵手段・行動後の後退へ）   // 2026-11-25 ユーザー指定で 距離 → 距離制限、特殊フラグ → 特殊処理フラグ
  // 種別: 攻撃のスクリプトに命令 67（晶術を出す）がある種類 0 の行動は「近接」を赤字（k-kspell。2026-11-26 ユーザー指定。m.armor.spell は tod2_enemy_armor.py）
  // 2026-12-15: 色を指定できるように ふつうの近接 = k-kmelee（近接A）、晶術 = k-kcast にも印
  const cell = (r, i) => i === iK ? kindHtml(actionKind(m, r[0], r[iK])) : i === iE ? tgtHtml(m, r[0], "k-dash") : i === iHi ? rangeHtml(actDist(m, r[0])) : i === iFl ? flagHtml(r[i], Number(r[iK]) === 1 || !!m.armor?.spell?.[r[0]], cutText(m, r[0]), m.armor?.hit?.[r[0]], m.armor?.hp?.[r[0]], branchDetail(m, r[0])) : r[i];
  const spell = r => Number(r[iK]) === 1;
  const cast = v => curDiff() === 0 ? Math.trunc(Number(v) * 13 / 10) : Number(v);
  const one = t => { const [lo, hi] = String(t).split("～"); return lo === hi ? lo : t; };   // 幅が 0 なら値だけ（2026-11-05 ユーザー指定）
  // 攻撃中の鋼体（命令 30、2026-11-24）。ボス専用の処理の鋼体（BOSS_ACT_ARMOR）は黄色で出す（2026-11-25）
  const armorCell = r => {
    const b = BOSS_ACT_ARMOR[m.no]?.(spell(r), m);
    const armor = b ? `<span class="c-yellow boss-armor">${esc(b)}</span>`
      : m.armor?.acts?.[r[0]]?.map(x => armorText(x[3])).join(" → ");
    return [armor, invincibleHtml(m.no, r[0])].filter(Boolean).join("<br>") || "ー";
  };
  const extra = r => [approachHtml(r[iFl], r[iHi]), ...hitCells(m, r[0], r[iK]), spell(r) ? "ー" : one(wait3(Number(r[iB]))), spell(r) ? String(cast(r[iB])) : "ー", r[iTp], armorCell(r), backHtml(m, r[0]), nameHtml(r)];
  const head = [...cols.map(name), APPROACH_COL, "属性", "威力倍率", "命中補正", "状態異常の付与", "全体F",
                                 "発生F", "短停止", "詠唱時間", "必要TP", "行動付属鋼体", BACK_COL, "行動名"];
  // 選んだ難易度では見られない行動は出さない（ガープのエンシェントノヴァは MANIA 以上だけ）。HARD 以上でしか見られない行動の名前は紫 #c58af9（k-hardact。2026-11-25 ユーザー指定）
  const minD = actMinDiff(m);
  const nameHtml = r => {
    const n = m.actNames?.[r[0]];
    if (!n) return actLabel(m, r[0]);
    return minD(r[0]) >= 3 ? `<span class="c-purple k-hardact">${esc(n)}</span>` : esc(n);
  };
  const shownActs = m.actions.filter(r => minD(r[0]) <= curDiff()), unused = unusedActs(m);
  const rows = shownActs.map(r => [...cols.map(i => cell(r, i)), ...extra(r)]);
  // 行動の段階順に並べる。「行動」「行動名」「行動付属鋼体」は完全一致で区別（2026-12-19 ユーザー指定）
  const ren = h => h === "行動" ? "行動ID" : h.startsWith("攻撃番号") ? "スクリプト番号" : h;
  const hd = head.map(ren);
  const idx = ACTION_ORDER.map(o => hd.indexOf(o)).filter(k => k >= 0);
  hd.forEach((_, k) => { if (!idx.includes(k)) idx.push(k); });   // 並びに入れていない列は末尾に（今はない）
  const head2 = idx.map(k => hd[k]), rows2 = rows.map(r => idx.map(k => r[k]));
  rows2.forEach((x, k) => { if (unused.has(String(shownActs[k][0]))) x.cls = "p-dead"; });   // 使われていない行動は灰色の行
  const p = s => head2.indexOf(s);
  // 数の列は右ぞろえ（行動・スクリプト番号・アニメ番号）。種別・タゲ選択・距離と 属性～TP は中央
  const num = ["行動ID", "スクリプト番号", "アニメ番号"].map(p).filter(k => k >= 0);
  const center = ["種別", APPROACH_COL, BACK_COL, "派生攻撃", TGT_COL, "接敵範囲", "属性", "状態異常の付与", "威力倍率", "命中補正", "短停止", "全体F", "発生F", "詠唱時間", "必要TP", "行動付属鋼体"].map(p);
  return table(head2, rows2, num, [p("行動名"), p("種別"), p("接敵範囲"), p(APPROACH_COL), p(BACK_COL), p(TGT_COL), p("派生攻撃"), p("行動付属鋼体"), p("発生F"), p("属性")].filter(k => k >= 0), center)
    .replace(/>ー<\/td>/g, '><span class="k-dash">ー</span></td>')
    .replace(/>ループ<\/td>/g, '><span class="k-loop">ループ</span></td>');   // 色の印（2026-12-15）   // 「ー」だけのセルに色の印（2026-12-15）   // 3 つ目の引数は HTML のまま出す列
}
// 攻撃のスクリプトの命令 56・57（難易度の値 < 引数 ならそこで終わる）を持つ行動の文言（2026-11-25）。
// 続きが命令 67（晶術を出す）なら「HARD以上でネガティブゲイトに派生」（晶術の名前は、同じ敵の晶術番号が同じ行動の名前）、ほかは「HARD以上で続きの攻撃あり」
// スクリプトに命令 56 はあるが、条件の印にアニメが届かず実行されない行動（2026-12-16 実測。notes/モンスターデータ.md）。{敵の No: [行動, …]}
// PSP版の払いも対象。共通の敵は初期版の行動IDで照合（2026-12-21 ユーザー指定）
const CUT_UNREACHABLE = {143: ["1"], 144: ["1"], 302: ["1"], 305: ["1"], 309: ["1"]};
function unreachableCut(m, act) {
  return CUT_UNREACHABLE[m.no]?.includes(String(timingId(m.no, act)));
}
function cutText(m, act, diff = curDiff()) {
  const c = m.armor?.cut?.[String(act)];
  if (!c || unreachableCut(m, act)) return "";
  const [n, sp] = c;
  if (diff < n) return "";   // その難易度より下では出さない（2026-11-25 ユーザー指定）
  const label = `${DIFF_NAMES[n]}以上で派生攻撃`;   // 列ラベルの説明に合わせる（2026-12-17 ユーザー指定）
  if (sp == null) return {label};   // 2026-12-16 ユーザー指定で「続きの攻撃あり」から
  const iSp = D.actionHead.findIndex(h => h.startsWith("晶術番号"));
  const a = m.actions.find(r => Number(r[iSp]) === sp);
  const nm = a && m.actNames?.[a[0]];
  // ネガティブゲイトの派生先はセルのホバーに表示（2026-12-17 ユーザー指定）
  if (n === 3 && nm === "ネガティブゲイト") return {label, detail: "派生攻撃 = ネガティブゲイト"};
  return {label: `${DIFF_NAMES[n]}以上で${nm || `晶術${sp}`}に派生`};
}
// 攻撃行動一覧の見出しの難易度の右の表記（2026-11-25 ユーザー指定、薄い文字）。SECOND より上の難易度で行動が変わるか:
// 行動パターンの難易度の条件（needDiff）・行動の連携/追加晶術のフラグ（0x4000 HARD・0x8000 MANIA。0x2000 = NORMAL 以上は低難易度側なので数えない）・スクリプトの打ち切り（cut）。
// 能力値や停止時間など、どの敵でも難易度で変わる数値は数えない
function diffNote(m) {
  const iCond = D.patternHead.findIndex(h => h.startsWith("条件(+04"));
  const iFl = D.actionHead.findIndex(h => h.startsWith("フラグ(+08"));
  const t = new Set();
  m.patterns.forEach(r => { const d = needDiff(parseInt(r[iCond], 16)); if (d >= 2) t.add(d); });
  m.actions.forEach(r => { const f = parseInt(r[iFl], 16); if (f & 0x8000) t.add(4); else if (f & 0x4000) t.add(3); });
  Object.entries(m.armor?.cut || {}).forEach(([id, [n]]) => { if (n >= 2 && !unreachableCut(m, id)) t.add(n); });
  const ds = [...t].sort((a, b) => a - b).map(d => DIFF_NAMES[d]);
  if (!ds.length) return "高難易度での行動変化なし";   // 2026-11-25 ユーザー指定（前は「高難易度パターンなし」）
  if (ds.length === 1) return `${ds[0]}以上で行動変化あり`;   // 2026-11-27 ユーザー指定で 変化 → 行動変化
  return ds.map((x, k) => `${x}で${k ? "更に" : ""}行動変化`).join(" / ");
}
// 派生攻撃の列ラベル。項目名はセルと同じ色で太字、追加晶術に例を追加（2026-12-17 ユーザー指定）
const FLAG_TIP = [
  [["・追加晶術", "c-purple k-faddsp tipb"]],
  "エルレインのシャイニングスピア、マグナさまの具現結晶など", "",
  [["・HPxx以下で派生攻撃", "k-fhp tipb"]],
  "スネークバイト、サブノックの太刀、穴子の払い→斬りなど", "",
  [["・難易度xx以上で派生攻撃", "c-purple k-fcut tipb"]],
  "サブノックのネガティブゲイト、グラディエーターの連続斬りなど", "",
  [["・命中したら派生攻撃", "k-fhit tipb"]],
  "エルレインの斬り、穴子のハッハァ、グラシャラボラスの頭突きなど",
];
// 攻撃行動一覧の「特殊フラグ」（行動 +08 のビット。2026-11-20 ユーザー指定の文言。意味は notes/モンスターデータ.md「行動のフラグ」と引き継ぎ.md の 2026-11-20）
// 0x10・0x20・0x40・0x10000 は行動パターン一覧の「行動後の後退」に出すのでここには書かない。0x80 は意味が未確定なので書かない。
// 該当なしは「なし」。複数あれば改行して並べる。セルにマウスを乗せると元の値（hex）
// 攻撃行動一覧の「接敵手段」（2026-11-26 ユーザー指定。前は特殊処理フラグに書いていた 0x1・0x2・0x4・0x1000・0x200 をここへ移した）。
//  0x4 タゲの後方にワープ・0x2 タゲの前方にワープ（段階 4、0x2DB7D0）、0x1 ダッシュ（②接敵 0x2DB548）、0x1000 すり抜ける（決めたとき +0xE6 に 0x20 = 押し合わない）、なければ前歩き。
//  0x1 と 0x1000 の両方（28 行動）は「すり抜けるダッシュ」。
//  0x200（2026-12-15 コードと実測で確認、notes/引き継ぎ.md）: ②接敵中に毎フレーム「ターゲットと味方の最前衛（X 最大 [0x2FD0BC]）の距離」を距離制限の上限と比べ、
//  上限未満なら前歩き、上限以上なら後退して④（0x2DB594）。文言は 2026-12-15 ユーザー指定。hi = 距離制限の上限
function approachInfo(hex) {
  const f = parseInt(hex, 16) >>> 0;
  if (f & 0x200) return ["前歩きc", "k-ffront"];
  return f & 0x4 ? ["後方にワープ", "c-int k-fwarp"] : f & 0x2 ? ["前方にワープ", "c-int k-fwarp"]
    : f & 0x1000 ? [f & 0x1 ? "ダッシュb" : "前歩きb", "c-cyan k-fthru"]
    : f & 0x1 ? ["ダッシュa", "k-fdash"] : ["前歩きa", "k-fwalk"];
}
function approachHtml(hex, hi) {
  const [t, c] = approachInfo(hex);
  if (c === "k-ffront") return `<span class="k-ffront" data-hi="${esc(String(hi))}">前歩きc</span>`;
  const out = [c ? `<span class="${c}">${t}</span>` : t];
  return out.join("<br>");
}
// 近接b（晶術を撃つ近接）の連携も「追加晶術」。命令60は現在HPが整数化した閾値と等しくても続行（2026-12-21 ユーザー指定）
function branchFlags(hex, spell, cutTxt, hitOp, hpArgs, diff) {
  // 文言と文字色は 2026-11-20 ユーザー指定: ワープ・後方ワープ = ピンク（c-int）、行動後に定位置を交換・行動後に後退しない = 紫（c-purple）、
  // 行動前に右端へと移動 = 黄色（c-yellow）、ダッシュで接敵・前の敵をすり抜けて接敵・連携攻撃 = 水色（c-cyan）、追加晶術 = 紫（c-purple。2026-11-25 ユーザー指定、前はオレンジ）。近すぎると後退して再抽選 は色なし
  const f = parseInt(hex, 16) >>> 0, out = [];
  // 0x800（行動後に後退しない）は行動後の後退の「後退しない」と同じなので書かない（2026-11-26 ユーザー指定）
  const lv = f & 0x8000 ? "MANIA以上" : f & 0x4000 ? "HARD以上" : f & 0x2000 ? "NORMAL以上" : "";   // 連携: 0x2000 = EASY 以外、0x4000 = HARD 以上、0x8000 = MANIA 以上
  // 選んだ難易度がその難易度より下なら出さない（2026-11-25 ユーザー指定。下の cutTxt も同じ）
  const lvN = f & 0x8000 ? 4 : f & 0x4000 ? 3 : f & 0x2000 ? 1 : 0;
  if (lv && diff >= lvN) out.push(spell ? [`追加晶術(${lv})`, "c-purple k-faddsp", "faddsp"] : [`連携攻撃(${lv})`, "c-cyan k-fchain", "fchain"]);
  // 0x20000（行動後に定位置を交換）は行動後の後退の列に「& 定位置交換」で出す（2026-11-26 ユーザー指定）
  // 0x20（定位置までダッシュ）は行動後の後退の「ダッシュB」と同じビットなので、特殊処理フラグには書かない（2026-11-26 ユーザー指定。前は「行動前に右端へと移動」と誤って書いていた。0x20 を見るのは④の 0x2DBD98・0x2DBDE0 だけ）
  const hpv = [...new Set((hpArgs || []).filter(v => v < 100))].sort((a, b) => b - a);
  if (hpv.length) out.push([`HP${hpv.join("%・")}%以下で派生攻撃`, "k-fhp", "fhp"]);
  if (cutTxt) out.push([cutTxt.label, "c-purple k-fcut", "fcut"]);
  // 命中したときだけ続きがある（攻撃のスクリプトの命令 13・14・32。当てた相手 +0x04 が 0 なら打ち切り。2026-12-15 ユーザー指定の文言）
  if (hitOp) out.push(["命中したら派生攻撃", "k-fhit", "fhit"]);   // （2026-12-17 ユーザー指定）
  return out;
}
function flagHtml(hex, spell, cutTxt, hitOp, hpArgs, branchText) {
  return branchHtml(hex, branchFlags(hex, spell, cutTxt, hitOp, hpArgs, curDiff()), branchText || cutTxt?.detail);
}
function branchHtml(hex, out, detail) {
  const html = out.map(([t, c]) => c ? `<span class="${c}">${esc(t)}</span>` : esc(t)).join("<br>");
  const attr = detail ? `data-branch="${esc(detail)}"` : `title="+08 = ${esc(String(hex))}"`;
  return `<span ${attr}>${out.length ? html : `<span class="k-none">なし</span>`}</span>`;
}
// 派生攻撃のHP条件は結果と同じ行に、再命中の条件は全角コロンで表示（2026-12-19 ユーザー指定）
// ③の先頭を1fとし、その段で派生を終えた場合の区間を元のbranchの行順に保持。
// 条件待ち、着地、晶術などで終端を特定できない行は空ける（2026-12-20 ユーザー指定）
const BRANCH_FRAMES = {
  1: {0: [[53,109]], 1: [[22,78]], 3: [[50,98]]},
  35: {0: [[50,65]]},
  48: {0: [[49,84]]},
  59: {0: [[37,63]], 1: [[71,146],[141,216]]},
  60: {4: [[56,97],[71,112]]},
  77: {0: [[17,53],[32,78],[61,111],[78,124]], 1: [[48,98]], 3: [[33,79]]},
  91: {2: [[65,126]]},
  142: {1: [[22,82]]},
  143: {1: [[22,82]], 4: [[19,77]]},
  144: {1: [[22,82]], 4: [[19,77]], 6: [null,[136,194]]},
  203: {0: [[23,54],[41,66],null,null,[23,59]], 4: [[24,121]]},
  213: {0: [[41,86]], 1: [[51,112]]},
  218: {3: [[72,101],[96,131]], 4: [[57,92]]},
};
const frameNote = ([start, end]) => ` (フレーム${start}~${end})`;
// 初段と各追撃は印7まで44f。最後の追撃だけ末尾16fまで再生（2026-12-20 ユーザー指定）
function snakeDetail(title) {
  const lines = [title];
  for (const [hp, count] of [[80,2],[60,3],[50,4],[40,5],[30,6],[10,8]]) {
    const start = (count === 8 ? 6 : count - 1) * 44 + 1;
    const second = count >= 3 ? "  ※2回目の無敵 (フレーム89~152)" : "";
    lines.push(` → HP${hp}%以下で${count}回` + frameNote([start, count * 44 + 16]) + second);
  }
  return lines.join("\n");
}
function branchDetail(m, id) {
  if (m.no === 181 && +id === 2 && m.branch?.[id]?.length) return snakeDetail(m.branch[id][0]);
  const frames = BRANCH_FRAMES[m.no]?.[timingId(m.no, id)];
  const name = m.actNames?.[id];
  return m.branch?.[id]?.map((t, k) => {
    // フォルトゥナの派生先（2026-12-20 ユーザー指定）
    if (m.no === 1 && name === "火の弾" && t === "・HP40%未満なら：続けてもう1発、別の弾を撃つ")
      t = "・HP40%未満なら『火の弾・追尾型』を続けて撃つ";
    if (m.no === 1 && name === "ワープ→地の弾" && t === "・命中したら：続けてもう1発、別の弾を撃つ")
      t = "・命中したら：『風の弾』を続けて撃つ";
    if (m.no === 213 && name === "頭突き" && t === "・HP50%未満なら：2回目の頭突きを出す")
      t = "・HP50%未満なら続けて2段目 (アッパー)";
    if (m.no === 218 && name === "アッパー" && t === "・命中したら：続けて2撃目を出す")
      t = "・命中したら：ビームで追撃";
    if (m.no === 59 && name === "レインボウブレス") {
      if (t === "・HP50%未満なら：もう1発ブレスを吐く") t = "・HP50%未満なら2回目のブレスを吐く";
      if (t === " → 更にHP10%未満なら：もう1発ブレスを吐く") t = "   → HP10%未満なら3回目のブレスを吐く";
    }
    if (m.no === 142 && name === "払い" && t === "・HP75%未満なら：2振り目の払いを出す")
      t = "・HP75%未満なら斬りで追撃";
    if (t === "・命中したら：つかんだ相手を投げる")
      t = "・命中したら：叩きつけて追撃";
    if (t === "・HP50%未満なら：2振り目の払いを出す")
      t = "・HP50%未満なら滑る斬りで追撃";
    if (t === " → スクリプトにはHARD以上の3振り目もあるが、実際には出ない")
      return "※スクリプトにはHARD以上の3振り目もあるが、実際には出ない。";
    if (t === "・『裂砕断』が命中したら：「これぞ我が奥義・三連殺」でとどめの一撃")
      t = "・『裂砕断』が命中したら：更に追撃し、画面上に「これぞ我が奥義・三連殺」と出る。";
    // 生成データの文言を整えた後、命令60の引数に一致するHP条件だけを直す（2026-12-21 ユーザー指定）
    const line = t.replace(/HP(\d+)%未満/g, (s, hp) => m.armor?.hp?.[id]?.includes(+hp) ? `HP${hp}%以下` : s)
      .replace(/(HP\d+%(?:未満|以下)なら)：/g, "$1").replaceAll("：", "\n → ")
      .replace(/^ → 更に命中したら/, " ：更に命中したら");
    return (k && /^・/.test(t) ? "\n" : "") + line + (frames?.[k] ? frameNote(frames[k]) : "");
  }).join("\n");
}

function rawTable(m) {
  const rows = D.columns.map((c, i) => {
    const v = m.v[i];
    const unk = c.label === "" || c.label === "?";
    return `<tr><td>${esc(c.col)}</td><td>${esc(c.group)}</td><td class="${unk ? "unknown" : ""}">${esc(c.label || "（見出しなし）")}</td>` +
      `<td>${esc(c.hex)}</td><td class="n ${isEmpty(v) ? "empty" : ""}">${isEmpty(v) ? "" : esc(v)}</td></tr>`;
  }).join("");
  return `<table class="f"><thead><tr><th>列</th><th>区分</th><th>名前</th><th>位置(hex)</th><th>値</th></tr></thead><tbody>${rows}</tbody></table>`;
}

// 敵の画像の大きさ: 枠の高さ（左のパラメータ欄と同じ）から姿勢のプルダウンの分を引いた高さと、横幅の上限 PIC_MAX_W に収まる、いちばん大きい倍率 PIC_K に拡大する。
// ドット絵なので、半端な倍率だと 1 ドットの幅がばらつく。1.5 倍（1px・2px が交互）まではユーザーが許容（2026-11-03）。等倍でも収まらないときだけ縮める
// 倍率はその敵の姿勢（左向き・正面・ガード）すべての画像で求めた倍率のうち最小にそろえる（1 つだけ大きく映らないように。2026-11-03）
const PIC_MAX_W = 480, PIC_K = [2, 1.5, 1];   // 倍率は 2 倍まで（2026-12-30 ユーザー指定。前は 3 倍まで）
const PIC_GROUND = 0.1;   // 画像の欄（姿勢のプルダウンより上）の下から 10% の線を地面とし、画像の下端をそろえる（2026-12-30 ユーザー指定。前は上下中央）。
// 背が高くて上の余白が下の余白より狭くなる画像（上端 10% に入る画像）だけは上下中央にする。画像 1 枚ごとに決める（2026-12-30 ユーザー指定）
function fitPic() {
  const img = $("pic").querySelector("img");
  $("pic-zoom").textContent = "";
  if (!img || !img.naturalWidth) return;
  const pane = $("params").parentElement, pad = 22;   // 枠の上下の余白（10px ずつ）と線（1px ずつ）
  const top = $("poserow").offsetHeight + 8;   // 画像の下の姿勢のプルダウンと、その上の間（#pic の margin-bottom 8px。2026-11-04 にプルダウンを下へ移した）
  // 画像の幅で枠が決まるため、現在の枠幅ではなく行の空き幅から倍率を求める（2026-12-18 ユーザー指定）
  const row = pane.parentElement, gap = parseFloat(getComputedStyle(row).columnGap);
  const left = matchMedia("(max-width:650px)").matches ? 0 : pane.offsetWidth + gap;
  const right = !$("bosspane").hidden && matchMedia("(min-width:961px)").matches ? 210 + gap : 0;
  const maxH = pane.offsetHeight - pad - top, maxW = Math.min(PIC_MAX_W, row.clientWidth - left - right - 26);
  if (maxW <= 0 || maxH <= 0) return;
  const kOf = ([w, h]) => { const fit = Math.min(maxH / h, maxW / w); return PIC_K.find(x => x <= fit) ?? fit; };
  const sizes = Object.keys(POSE_DIR).map(pose => PIC_SIZE.get(picUrl(D.monsters[ORDER[cur]], pose))).filter(Boolean);
  const k = Math.min(kOf([img.naturalWidth, img.naturalHeight]), ...sizes.map(kOf));
  img.style.width = Math.round(img.naturalWidth * k) + "px";
  img.style.height = Math.round(img.naturalHeight * k) + "px";
  img.style.marginBottom = Math.max(0, Math.floor(Math.min(maxH * PIC_GROUND, (maxH - Math.round(img.naturalHeight * k)) / 2))) + "px";
  $("pic-zoom").textContent = Math.round(k * 100) + "%";   // 開発者モードだけ見える（2026-12-30 ユーザー指定）
}
// 姿勢: 左向き（図鑑の絵 img/NNN.png）、正面（戦闘のアニメ 12 の最初のコマ img/front/）、ガード（アニメ 3 の最初のコマ img/guard/）。
// 正面・ガードは tools/enemy_sprite/export_pose.py で C:\PS2\ToD2_モンスター画像\正面・ガード に書き出したもの。ない敵は「画像なし」
// 2026-11-04 に 前歩き（アニメ 1）・後歩き（2）・ダッシュ（11）・仰け反り（4）・ダウン（5）を足した（ユーザーの依頼。export_pose.py の書き出し）
// 2026-11-20 詠唱（アニメ 6）・発動（アニメ 7）を足した（ユーザーの依頼）。記録済みの .bin 6 本で、敵のモーション 14（詠唱）→ アニメ 6、15（発動）→ アニメ 7 と確認。
// 晶術の行動（種類 1）を持つ敵だけ書き出した（ほかの敵のアニメ 6・7 は別の動きの可能性があるため）。ない敵は「画像なし」
const POSE_DIR = {side: "", front: "front/", guard: "guard/", walk: "walk/", back: "back/", dash: "dash/", hurt: "hurt/", down: "down/", cast: "cast/", release: "release/"};
const POSE_V = "20261230a";   // 正面・ガードの絵を書き出し直したら上げる（ブラウザのキャッシュ対策）
const picUrl = (m, pose) => pose === "side" && !m.img ? null : `img/${POSE_DIR[pose]}${String(m.no).padStart(3, "0")}.png${pose === "side" ? "" : "?v=" + POSE_V}`;
// 画像の URL → [幅, 高さ]（ない画像は null）。fitPic でほかの姿勢の大きさを見るために、3 つとも先に読んでおく
const PIC_SIZE = new Map();
// 開き直しても残す選択（2026-12-24 ユーザー指定）: 姿勢・敵・難易度・左上の表示パラメーター。localStorage tod2mon_view_v1 = {pose, mon, diff, psel}
const VIEW_KEY = "tod2mon_view_v1";
let VIEW = {};
try { const v = JSON.parse(localStorage.getItem(VIEW_KEY)); if (v && typeof v === "object" && !Array.isArray(v)) VIEW = v; } catch (e) {}
const viewSave = (k, v) => { if (VIEW[k] === v) return; VIEW[k] = v; try { localStorage.setItem(VIEW_KEY, JSON.stringify(VIEW)); } catch (e) {} };
// プルダウンに保存した値を入れる（その項目が今も無ければ初めの値のまま）
const viewLoad = (k, id) => { const s = document.getElementById(id); if ([...s.options].some(o => o.value === VIEW[k])) s.value = VIEW[k]; };
viewLoad("pose", "pose"); viewLoad("diff", "pdiff"); viewLoad("psel", "psel");
let picWant = null;   // ユーザーが選んだ姿勢（正面がない敵で左向きに切り替えても、次の敵では選んだ姿勢に戻す）
function picture(m) {
  if (picWant == null) picWant = $("pose").value;   // 最初は画面の選択（正面）を覚える
  const pose = picWant;
  $("pose").value = pose;
  for (const ps of Object.keys(POSE_DIR)) {
    const u = picUrl(m, ps);
    if (!u || PIC_SIZE.has(u)) continue;
    PIC_SIZE.set(u, null);
    const im = new Image();
    im.onload = () => { PIC_SIZE.set(u, [im.naturalWidth, im.naturalHeight]); fitPic(); };
    im.src = u;
  }
  const none = `<div class="missing" style="padding:40px 20px">画像なし</div>`;
  $("pic").innerHTML = !picUrl(m, pose) ? none : `<img src="${picUrl(m, pose)}" alt="${esc(m.name)}">`;
  const img = $("pic").querySelector("img");
  $("pic-zoom").textContent = "";
  if (!img) return;
  img.onerror = () => {
    const side = picUrl(m, "side");
    if (pose === "front" && side) { $("pose").value = "side"; img.onerror = () => { $("pic").innerHTML = none; }; img.onload = fitPic; img.src = side; }   // 正面がなければ左向き（2026-12-14）
    else $("pic").innerHTML = none;
  };
  img.complete && img.naturalWidth ? fitPic() : img.onload = fitPic;
}

// 画像の窓（2026-11-04 ユーザー指定）。保存は選んだ拡大率で（100% なら等倍）。ドット絵なので拡大は最近傍（ぼかさない）
// すべて表示の並び。[名前, 姿勢, 左右反転]
const POP_ALL = [[["左向き", "side"], ["左正面", "front"], ["右正面", "front", true], ["右向き", "side", true]],
  [["前歩き", "walk"], ["後歩き", "back"], ["ガード", "guard"], ["ダッシュ", "dash"]],
  [["仰け反り", "hurt"], ["ダウン", "down"], ["詠唱", "cast"], ["発動", "release"]]];
function openPop() {
  $("pop-pose").value = "all";   // 窓は「すべて表示」から（2026-11-28 ユーザー指定。前は画像の枠の姿勢）
  $("picpop").hidden = false;
  popLoad();
}
// 窓の画像を、いまのモンスター・姿勢のものにする（ない姿勢は「画像なし」）
function popLoad() {
  const m = D.monsters[ORDER[cur]], u = picUrl(m, $("pop-pose").value), img = $("pop-img");
  $("pop-title").textContent = `${String(m.no).padStart(3, "0")} ${m.name}`;
  const all = $("pop-pose").value === "all";
  $("pop-all").hidden = !all; $("pop-one").hidden = all;
  if (all) {   // すべて表示: ない姿勢は「画像なし」。保存は 1 枚ずつのときだけ
    $("pop-save").disabled = false;   // すべて表示も 1 枚の画像にして保存する（2026-12-15。前は保存できなかった）
    $("pop-cap").hidden = false;
    $("pop-all").innerHTML = POP_ALL.flat().map(([t, ps, flip]) => { const uu = picUrl(m, ps);
      return `<figure><figcaption>${esc(t)}</figcaption>${uu ? `<img src="${esc(uu)}" alt="" class="${flip ? "flip" : ""}" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'missing',textContent:'画像なし'}))">` : `<div class="missing">画像なし</div>`}</figure>`; }).join("");
    $("pop-all").querySelectorAll("img").forEach(im => { const f = () => popScaleOne(im); im.complete && im.naturalWidth ? f() : im.addEventListener("load", f); });
    return;
  }
  $("pop-cap").hidden = true;   // 区分名のボタンは すべて表示のときだけ
  const none = v => { img.hidden = v; $("pop-none").hidden = !v; $("pop-save").disabled = v; };
  if (!u) { none(true); return; }
  img.onload = () => { none(false); popScale(); };
  img.onerror = () => none(true);
  img.src = u;
  if (img.complete && img.naturalWidth) { none(false); popScale(); }
}
function popScaleOne(img) { const k = Number($("pop-scale").value); if (!img.naturalWidth) return; img.style.width = Math.round(img.naturalWidth * k) + "px"; img.style.height = Math.round(img.naturalHeight * k) + "px"; }
function popScale() {
  $("pop-all").querySelectorAll("img").forEach(popScaleOne);
  const img = $("pop-img"), k = Number($("pop-scale").value);
  if (!img.naturalWidth) return;
  img.style.width = Math.round(img.naturalWidth * k) + "px";
  img.style.height = Math.round(img.naturalHeight * k) + "px";
}
function closePop() { $("picpop").hidden = true; }
// すべて表示の保存: 窓の中の並び（位置・大きさ・左右反転・区分名）をそのまま 1 枚の PNG に描く。背景は透明（2026-12-15）
function popSaveAll(m, k) {
  const box = $("pop-all"), br = box.getBoundingClientRect();
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(box.scrollWidth); cv.height = Math.ceil(box.scrollHeight);
  const cx = cv.getContext("2d");
  cx.imageSmoothingEnabled = false;
  const at = el => { const r = el.getBoundingClientRect(); return [r.left - br.left, r.top - br.top, r.width, r.height]; };
  const text = el => {
    const cs = getComputedStyle(el), [x, y, w, h] = at(el);
    cx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; cx.fillStyle = cs.color; cx.textAlign = "center"; cx.textBaseline = "middle";
    cx.fillText(el.textContent, x + w / 2, y + h / 2);
  };
  box.querySelectorAll("figure").forEach(fg => {
    const im = fg.querySelector("img"), cap = fg.querySelector("figcaption"), miss = fg.querySelector(".missing");
    if (im && im.naturalWidth) {
      const [x, y, w, h] = at(im);
      cx.save();
      if (im.classList.contains("flip")) { cx.translate(x + w, y); cx.scale(-1, 1); cx.drawImage(im, 0, 0, w, h); }
      else cx.drawImage(im, x, y, w, h);
      cx.restore();
    }
    if (miss) text(miss);
    if (cap && getComputedStyle(cap).visibility !== "hidden") text(cap);
  });
  const pct = Math.round(k * 100);
  return [cv, `${String(m.no).padStart(3, "0")}_${m.name}_すべて${pct === 100 ? "" : `_${pct}%`}.png`];
}
function popSave() {
  const m = D.monsters[ORDER[cur]], img = $("pop-img"), k = Number($("pop-scale").value);
  if ($("pop-pose").value === "all") {
    const [cv, nm] = popSaveAll(m, k);
    cv.toBlob(b => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = nm.replace(/[\\/:*?"<>|]/g, "_");
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, "image/png");
    return;
  }
  if (!img.naturalWidth) return;
  const cv = document.createElement("canvas");
  cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
  const cx = cv.getContext("2d");
  cx.imageSmoothingEnabled = false;
  cx.drawImage(img, 0, 0, cv.width, cv.height);
  // 名前: NNN_名前_姿勢.png（100% 以外は _150% などを足す）
  const pct = Math.round(k * 100);
  const name = `${String(m.no).padStart(3, "0")}_${m.name}_${$("pop-pose").selectedOptions[0].text}${pct === 100 ? "" : `_${pct}%`}.png`.replace(/[\\/:*?"<>|]/g, "_");
  cv.toBlob(b => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, "image/png");
}

// cur は ORDER（選べるモンスターの並び）の中の位置。ORDER の中身は D.monsters の添字
let ORDER = [];
// ---- カウンター検索（2026-12-14 ユーザー指定）: 一覧タブで「そのカウンターを持つ敵」だけを残す ----
// 印の名前と並び（ユーザー指定の順。そのあとに残りのカウンターの種類、最後に距離）
const CTR_MOTION = {6: "ジャンプ", 1: "前歩き", 2: "後歩き", 7: "ダッシュ", 3: "ガードモーション", 14: "詠唱", 15: "発動モーション",
  10: "攻撃モーション", 22: "アイテム使用硬直", 12: "仰け反り・ダウン・気絶", 4: "バックステップ"};
const CTR_FIRST = ["ジャンプ", "前歩き", "後歩き", "ダッシュ", "ガードモーション", "詠唱", "発動モーション", "攻撃モーション", "アイテム使用硬直", "仰け反り・ダウン・気絶", "バックステップ",
  "晶術名指定の詠唱", "攻撃を受けている最中", "背後にキャラクター", "ターゲットのHP", "ターゲットのSP"];
const CTR_TAGS = new Map();   // mkey → Set(印)
const CTR_PATS = new Map();   // mkey → Map(印 → [パターン ID])（一覧の「検索結果」の列。2026-12-15）
// 行動パターン一覧・カウンター検索・行動検索で共用（2026-12-20 ユーザー指定）
function counterPattern(kind, cond, interrupt) {
  // 割り込みあり（+0x18 ≠ 0）でも、相手側（味方の行動・状態、距離 = 種類 6～9）を見ない行はカウンターにしない = 周期進行の「即時分岐」（2026-12-27 ユーザー指定）
  return [1, 5, 10].includes(kind) || (cond & 0x81B00) !== 0 || (interrupt !== 0 && [6, 7, 8, 9].includes(kind));
}
function ctrTags(m) {
  const k = mkey(m); if (CTR_TAGS.has(k)) return CTR_TAGS.get(k);
  const H = D.patternHead, at = p => H.findIndex(h => h.startsWith(p));
  const iKind = at("種類(+00)"), iArg = at("引数"), iCond = at("条件(+04"), iInt = at("割り込み");
  const dead = deadPatterns(m), all = new Set(), pats = new Map();
  m.patterns.forEach((r, i) => {
    const tags = {add: t => { all.add(t); if (!pats.has(t)) pats.set(t, []); const l = pats.get(t); if (!l.includes(r[0])) l.push(r[0]); }};
    const kind = Number(r[iKind]), arg = Number(r[iArg]), cond = parseInt(r[iCond], 16) >>> 0, int = Number(r[iInt]);
    if (dead.has(i) || [2, 3, 15].includes(kind)) return;
    if (!counterPattern(kind, cond, int)) return;
    if (kind === 1) tags.add(CTR_MOTION[arg] ?? `モーション ${arg}`);
    if (kind === 10) tags.add("晶術名指定の詠唱");
    if (kind === 5) tags.add("攻撃を受けている最中");
    if (cond & 0x80000) tags.add("背後にキャラクター");
    if (cond & 0x300) tags.add("ターゲットのHP");
    if (cond & 0x1800) tags.add("ターゲットのSP");
    // 距離: 割り込み 3 の距離（行動 0 の距離制限）と (近) の距離。重なるときは厳しい方（表の書き方と同じ）
    const d0 = int === 3 ? actDist(m, "0") : int === 4 ? actDist(m, String(r[at("行動番号")]).split(/\s+/)[0]) : "";
    const [lo, hi] = d0 && d0 !== "制限なし" ? d0.split("～").map(Number) : [0, 0];
    if (lo) tags.add(`${lo} ≦ ターゲットとの距離 ≦ ${hi}`);
    else if (kind === 8 && hi && arg > hi + 1) tags.add(`ターゲットとの距離 ≦ ${hi}`);
    else if (kind === 8) tags.add(`ターゲットとの距離 < ${arg}`);
    else if (hi) tags.add(`ターゲットとの距離 ≦ ${hi}`);
  });
  CTR_TAGS.set(k, all); CTR_PATS.set(k, pats); return all;
}
const ctrNum = t => { const q = /^(?:(\d+) ≦ )?ターゲットとの距離 [<≦] (\d+)/.exec(t); return q ? Number(q[1] ?? q[2]) : -1; };
let ctrSel = "";   // 選んだ印（"" = 指定なし）
try { const v = JSON.parse(localStorage.getItem("tod2mon_sel_v1")); if (v && typeof v.ctr === "string") ctrSel = v.ctr.replace(/^ターゲットとの距離(\d+)～(\d+)$/, "$1 ≦ ターゲットとの距離 ≦ $2").replace(/^(ターゲットとの距離)(\d+)以内$/, "$1 ≦ $2").replace(/^(ターゲットとの距離)(\d+)未満$/, "$1 < $2"); } catch (e) {}
const inListTab = () => document.body.classList.contains("tab-all");
let onTab = null;   // 一覧タブ ⇔ 1 体ずつ の切り替えで呼ぶ（init で入れる）
function show(p) {
  cur = (p + ORDER.length) % ORDER.length;
  const m = D.monsters[ORDER[cur]];
  $("mon").value = $("mon2").value = cur;
  params(m);
  const boss = bossHtml(m);
  $("bosspane").hidden = !boss;
  $("bosshead").textContent = bossHead(m);
  $("bossbody").innerHTML = boss;   // パラメータと同時に右欄へ表示（2026-12-18 ユーザー指定）
  $("bossbody").scrollTop = 0;
  picture(m);
  $("t-pat").innerHTML = patTable(m);
  $("t-act").innerHTML = actTable(m);
  $("pdiff2-note").textContent = diffNote(m);
  $("t-raw").innerHTML = rawTable(m);
  history.replaceState(null, "", "#" + mkey(m));
  viewSave("mon", mkey(m));
  listMark();
}
// 一覧タブで、◀ ▶・プルダウンで選んだ敵の行に印を付ける（2026-12-14）
function listMark(scroll = true) {
  const mi = ORDER[cur], k = mi === undefined ? null : mkey(D.monsters[mi]);   // 絞り込みで ORDER が短くなった直後は cur が外れていることがある
  let on = null;
  $("list").querySelectorAll("tr[data-k]").forEach(tr => { const b = tr.dataset.k === k; tr.classList.toggle("lon", b); if (b) on = tr; });
  // 一覧では選んだ敵の行を目立たせない・動かさない（2026-12-15 ユーザー指定。tr.lon の印だけ残す）
}

// 一覧（2026-11-25 ユーザー指定で、出す敵を 行の表示/非表示 で選べるようにした）: ボスだけ / ボス + 強制戦闘での敵 / すべての敵（初め）。
// 並びは「敵の並び順」と同じ。1 体ずつに出る敵（ORDER にある = ボス・強制戦闘）の行だけ、押すとその敵の 1 体ずつを開く
const LIST_ROWS_KEY = "tod2mon_listRows_v1";
// 一覧の列ラベルでの並べ替え。初めは No（ID）の小さい順（2026-11-28 ユーザー指定）。ユーザーが並べ替えたら localStorage（tod2mon_lsort_v1）に覚えて次も同じ並び
const LIST_SORT_KEY = "tod2mon_lsort_v1";
let listSort = {col: "No", dir: 1};
try { const v = JSON.parse(localStorage.getItem(LIST_SORT_KEY)); if (v && typeof v.col === "string" && (v.dir === 1 || v.dir === -1)) listSort = v; } catch (e) {}
// 一覧の列の並び（見出しの名前の配列。2026-11-28 ユーザー指定）。空なら元の並び
const LIST_ORDER_KEY = "tod2mon_lorder_v1";
let listColOrder = [];
try { const v = JSON.parse(localStorage.getItem(LIST_ORDER_KEY)); if (Array.isArray(v)) listColOrder = v; } catch (e) {}   // 一覧の列ラベルでの並べ替え（ページを開いている間だけ）
const listRows = () => { try { const v = localStorage.getItem(LIST_ROWS_KEY); return ["boss", "forced", "all"].includes(v) ? v : "all"; } catch (e) { return "all"; } };
// 検索結果の「パターンX」にホバーしたときの、行動パターン一覧のその 1 行（2026-12-15 ユーザー指定）。
// 1 体ずつの表と同じ patTable で作る（難易度・列の表示/非表示も同じ。行の表示/非表示のチェックは一時的に全部入れる）。
// patTable は 1 体ずつの欄（SP・戦闘ID の選択など）を書き換えるので、作ったあと元に戻す（1 体ずつに戻ると描き直される）
const PAT_TIP = new Map();
const ROW_CBS = ["pstate", "pvoice", "pcounter", "pnoncounter", "ponce", "pdead", "palone", "pothers", "pnotstate"];
function patRowHtml(m, pid) {
  const key = `${mkey(m)}|${pid}|${$("pdiff").value}|${localStorage.getItem("tod2mon_pcol_v1")}`;
  if (PAT_TIP.has(key)) return PAT_TIP.get(key);
  const sel = ["psp", "pbattle"].map(id => { const e = $(id); return [e, e.innerHTML, e.value, e.dataset.no, e.disabled]; });
  const cbs = ROW_CBS.map(id => { const e = $(id); return [e, e.checked]; });
  cbs.forEach(([e]) => e.checked = true);
  // いまの難易度で出ない行（難易度HARD以上の行など）は、その行が出る一番低い難易度で作る（2026-12-15）
  const pd = $("pdiff"), pd0 = pd.value;
  let html = "";
  try {
    for (const dv of [pd0, "0", "1", "2", "3", "4", "5"]) {
      pd.value = dv; html = patTable(m);
      const tt = document.createElement("template"); tt.innerHTML = html;
      if ([...tt.content.querySelectorAll("tbody tr")].some(r => r.cells[1]?.textContent === String(pid))) break;
    }
  }
  finally {
    pd.value = pd0;
    sel.forEach(([e, h, v, no, dis]) => { e.innerHTML = h; e.value = v; if (no === undefined) delete e.dataset.no; else e.dataset.no = no; e.disabled = dis; });
    cbs.forEach(([e, c]) => e.checked = c);
  }
  const t = document.createElement("template"); t.innerHTML = html;
  const ths = [...t.content.querySelectorAll("thead th")].map(x => x.textContent);
  let hide = {}; try { hide = JSON.parse(localStorage.getItem("tod2mon_pcol_v1")) || PCOLS.defHide || {}; } catch (e) {}
  const gone = PCOLS.filter(([l]) => hide[l] || (l === "接敵範囲" && hide["距離制限"])).map(([, h]) => ths.indexOf(h)).filter(k => k >= 0);
  const tr = [...t.content.querySelectorAll("tbody tr")].find(r => r.cells[1]?.textContent === String(pid));
  let out = "";
  // 列ラベルも付ける（2026-12-15 ユーザー指定）。隠している列は見出しも外す
  const hr = t.content.querySelector("thead tr");
  if (tr) { [tr, hr].forEach(row => [...row.cells].filter((c, k) => gone.includes(k)).forEach(c => c.remove())); out = `<table class="f"><thead>${hr.outerHTML}</thead><tbody>${tr.outerHTML}</tbody></table>`; }
  PAT_TIP.set(key, out);
  return out;
}
function patTipShow(el) {
  const m = D.monsters.find(x => mkey(x) === el.dataset.k), tip = $("patTip");
  const h = m ? patRowHtml(m, el.dataset.p) : "";
  if (!h) { tip.hidden = true; return; }
  tip.innerHTML = h; tip.hidden = false;
  const r = el.getBoundingClientRect(), w = tip.offsetWidth, hh = tip.offsetHeight;
  // 「パターンX」の下に、中央をそろえて出す（2026-12-15 ユーザー指定。下・右 → 下・左 → 下・中央）。画面からはみ出す分だけ左右にずらす、下にはみ出すなら上に
  let x = Math.max(8, Math.min((r.left + r.right) / 2 - w / 2, innerWidth - w - 8)), y = r.bottom + 4;
  if (y + hh > innerHeight - 8) y = Math.max(8, r.top - hh - 4);
  tip.style.left = x + "px"; tip.style.top = y + "px";
}
function list() {
  // 出す敵はバーの 敵プリセット・カウンター検索 で絞った ORDER（並びも 表示順）。2026-12-14 ユーザー指定で ボスのみ等のチェックをやめた
  let idx = ORDER.slice();
  const pcols = LIST_GROUPS.flatMap(g => g.items);   // パラメータ欄の項目（[名前, 値を出す関数, …]）
  // カウンター検索で何か選んでいるときは、右端に「検索結果」の列（そのカウンターのパターン。2026-12-15 ユーザー指定）
  const ctrCol = !!ctrSel && inListTab(), off = ctrCol ? 1 : 0;
  const ctrPats = m => { ctrTags(m); return CTR_PATS.get(mkey(m))?.get(ctrSel) ?? []; };
  const head = ["No", "名前", ...(ctrCol ? ["検索結果"] : []), "パターン数", "行動数", ...pcols.map(listHead)];
  // 列ラベルで並べ替え（2026-11-28 ユーザー指定）。listSort = {col: 見出し, dir: -1 大きい順 / 1 小さい順}
  if (listSort && head.includes(listSort.col)) {
    const k = head.indexOf(listSort.col);
    const cellOf = mi => { const m = D.monsters[mi]; if (k === 0) return m.no; if (k === 1) return m.name; if (ctrCol && k === 2) return ctrPats(m).map(x => `パターン${x}`).join(" ");
      if (k - off === 2) return m.patterns.length; if (k - off === 3) return m.actions.length;
      const r = pcols[k - off - 4]; let v = (r[4] || r[1])(m); if (v && typeof v === "object") v = v.unknown; return isEmpty(v) ? "" : String(v); };
    const numOf = v => { const t = String(v).replace(/[−－]/g, "-").match(/[-+]?\d+(\.\d+)?/); return t ? Number(t[0]) : NaN; };
    const order = new Map(idx.map((mi, i) => [mi, i]));
    idx.sort((a, b) => {
      const va = cellOf(a), vb = cellOf(b);
      if (va === "" || vb === "") return (va === "") - (vb === "") || order.get(a) - order.get(b);
      const na = numOf(va), nb = numOf(vb);
      const c = !isNaN(na) && !isNaN(nb) ? na - nb : String(va).localeCompare(String(vb), "ja");
      return c * listSort.dir || order.get(a) - order.get(b);
    });
  }
  // 列の並び（2026-11-28 ユーザー指定: 列ラベルのドラッグ＆ドロップで入れ替え）。覚えた並びにない列は元の位置の順で後ろに足す
  const perm = [...listColOrder.map(h => head.indexOf(h)).filter(i => i >= 0), ...head.map((_, i) => i).filter(i => !listColOrder.includes(head[i]))];
  if (ctrCol) { perm.splice(perm.indexOf(2), 1); perm.push(2); }   // 検索結果の列はいつも右端（2026-12-15 ユーザー指定。前は名前の右）
  const rows = idx.map(mi => {
    const m = D.monsters[mi], p = ORDER.indexOf(mi);
    const pv = r => { let v = (r[4] || r[1])(m); if (v && typeof v === "object") v = v.unknown; return isEmpty(v) ? "" : String(v); };
    const tds = [`<td class="c">${m.no}</td>`, `<td class="c lname"><a href="#${mkey(m)}">${esc(m.name)}</a></td>`,   // 押せるのは名前のセルだけ（2026-11-28 ユーザー指定）
      ...(ctrCol ? [`<td class="c ctrc">${ctrPats(m).map(x => `<span class="ctrp" data-k="${mkey(m)}" data-p="${esc(x)}">パターン${esc(x)}</span>`).join("<br>")}</td>`] : []),
      `<td class="c ${m.patterns.length ? "" : "empty"}">${m.patterns.length}</td>`,
      `<td class="c ${m.actions.length ? "" : "empty"}">${m.actions.length}</td>`,
      ...pcols.map(r => { const v = pv(r); const la = r[2] === "k-r-armor" && LIST_ARMOR[m.no]; return la ? `<td class="c k-r-armor" data-tip="${esc(la.tip)}">${esc(v)}</td>` : `<td class="c">${esc(v)}</td>`; })];
    // 2026-12-15 ユーザー指定: 行のどこを押しても その敵の 1 体ずつ（セルの中身を <a href="#キー"> で包む。右クリックの「新しいタブで開く」も効く）
    const href = `#${mkey(m)}`;
    const wrap = td => td.replace(/^(<td[^>]*>)([\s\S]*)(<\/td>)$/, (_, a, b, c) => `${a}<a class="rowa" href="${href}">${b.replace(/^<a href="[^"]*">([\s\S]*)<\/a>$/, "$1")}</a>${c}`);
    return `<tr data-k="${mkey(m)}">${perm.map(i => wrap(tds[i])).join("")}</tr>`;   // 中身は白（パラメータ欄の文字色は列ラベルに。2026-11-28 ユーザー指定）
  }).join("");
  const hcls = ["", "", ...(ctrCol ? ["th-ctr"] : []), "", "", ...pcols.map(r => r[2] === "k-r-armor" ? "" : r[2] || "")].map(   /* 棒立ち鋼体の列ラベルは白（2026-11-28 ユーザー指定。ガープのセルの色はそのまま） */(c, i) => [c, "lsort", listSort && head[i] === listSort.col ? (listSort.dir < 0 ? "sort-d" : "sort-a") : ""].filter(Boolean).join(" "));
  $("list").innerHTML = `<table class="f"><thead><tr>${perm.map(i => `<th draggable="true"${hcls[i] ? ` class="${hcls[i]}"` : ""}>${head[i]}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>`;
  // 列ラベルのドラッグ＆ドロップで列を入れ替える。落とした列ラベルの左半分なら その左、右半分なら その右へ。並びは localStorage（tod2mon_lorder_v1）
  const thr = $("list").querySelector("thead tr");
  let dragH = null;
  const side = (th, e) => { const r = th.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? "l" : "r"; };
  const clearMark = () => thr.querySelectorAll(".drop-l, .drop-r").forEach(t => t.classList.remove("drop-l", "drop-r"));
  thr.addEventListener("dragstart", e => { const th = e.target.closest("th"); if (!th) return; dragH = th.textContent; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", dragH); th.classList.add("dragging"); });
  thr.addEventListener("dragover", e => { const th = e.target.closest("th"); if (!th || dragH == null) return; e.preventDefault(); clearMark(); if (th.textContent !== dragH) th.classList.add("drop-" + side(th, e)); });
  thr.addEventListener("dragleave", e => { if (!thr.contains(e.relatedTarget)) clearMark(); });
  thr.addEventListener("dragend", () => { clearMark(); thr.querySelectorAll(".dragging").forEach(t => t.classList.remove("dragging")); dragH = null; });
  thr.addEventListener("drop", e => {
    const th = e.target.closest("th"); if (!th || dragH == null) return;
    e.preventDefault();
    const to = th.textContent, cur = perm.map(i => head[i]);
    if (to !== dragH) {
      cur.splice(cur.indexOf(dragH), 1);
      cur.splice(cur.indexOf(to) + (side(th, e) === "r" ? 1 : 0), 0, dragH);
      listColOrder = cur;
      try { localStorage.setItem(LIST_ORDER_KEY, JSON.stringify(cur)); } catch (err) {}
    }
    dragH = null; list();
  });
  listMark(false);
  $("list-n").textContent = `（${idx.length} 体）`;
  // ホバー（ガープの棒立ち鋼体など、data-tip のあるセル。2026-11-28）
  $("list").onmouseover = e => {
    const cp = e.target.closest(".ctrp"); if (cp) { patTipShow(cp); return; }
    $("patTip").hidden = true;
    const td = e.target.closest("td[data-tip]"), tip = $("backtip"); if (td) showTip(td, [], td.dataset.tip); else if (tip) tip.hidden = true; };
  $("list").onmouseleave = e => { $("patTip").hidden = true; if (typeof intoTip === "function" && intoTip(e)) return; const tip = $("backtip"); if (tip) tip.hidden = true; };
  // 列ラベルを押すと並べ替え: 大きい順 → 小さい順 → 元の並び
  $("list").querySelectorAll("thead th").forEach(th => th.onclick = () => {
    const c = th.textContent;
    listSort = !listSort || listSort.col !== c ? {col: c, dir: -1} : {col: c, dir: -listSort.dir};
    try { localStorage.setItem(LIST_SORT_KEY, JSON.stringify(listSort)); } catch (e) {}   // ▶ → ▼ → ▲ → ▼ …（一度押した列は ▶ に戻らない。2026-11-28 ユーザー指定）
    list();
  });
  $("list").onclick = e => {
    const tr = e.target.closest("tbody tr[data-k]");   // 行のどこでも（2026-12-15。前は名前のセルだけ）
    if (tr && (e.button || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey)) return;   // Ctrl・Shift などはブラウザに任せる（新しいタブ・窓で開く）
    if (tr) e.preventDefault();
    if (tr) { const k = tr.dataset.k; tab("one"); show(Math.max(0, ORDER.findIndex(mi => mkey(D.monsters[mi]) === k))); }
  };
}
// 一覧の ボスのみ / ボス + イベント戦闘の敵のみ のチェックと 行の表示/非表示 の選択は 2026-12-14 にやめた（バーの 敵プリセット で選ぶ）

// 敵Noごとに行動ID順で区切った命令番号。PSP版は差分のみ。codex/action_ops.py で生成（2026-12-20 ユーザー指定）
const ACTION_OPS = {
  "1": "0,1,3,8,51,60,69;0,3,8,11,13,51,60;0,3,8,51;0,3,8,41,51,60;0,3,8,20,30,51;0,3,8,20,30,51;0,3,8,51;0,1,8,10,51;0,42,45,51;0,41,42,45;0,10,48,51,53;0,10,48,51,53;0,10,48,51,53;0,10,48,51,53;;;;;;;;51,67;;;;42,51,67",
  "2": "0,1,9;0,1,8;0,7,10;0,1,7;0,1,3,4,8,9,17;0,3,10,30,53;0,3,10,30,53;3,7,9,10,30,67,71;10,30,67",
  "3": "0,9;0,8;0,5,7;38,44;",
  "4": "0,9;0,8;0,5,7;38,44;",
  "5": "0,1,3,9,41;0,1,3,8,41;0,7,41;0,1,3,8,41;0,1,3,41;",
  "6": "0,1,8,22,48;0,1,4,8,22,48;0,7,48;0;",
  "7": "0,1,3,9,41;0,1,3,8,41;0,7,41;0,1,3,8,41;0,1,3,41;",
  "8": "0,1,9,22;0,1,8,22;0,1,8,22;0,7,22;38,44",
  "9": "0,9;0,9;0,48",
  "10": "0,1,8,41;0,9,17;0,8;0,1,8;0,4,9",
  "11": "0,8;0,1,8,27;0,8,17,49;0,3,8",
  "12": "0,1,8;0,1,8;0,7;0,1,3,8;",
  "13": "0,9,51;0,9,51;0,10,41,48,51,53;23,38,41;;;;",
  "14": "0,9;0,1,8;0,8;0,10,53;;",
  "15": "0,9;0,1,3,4,8,17,26,50;0,1,8;0,8;0,4;",
  "16": "0,1,9,18,22,48;0,1,9,18,22,48;0,1,8,18,22,48;0,1,8,18,22,48,49;",
  "17": "0,8;0,1,8,27;0,8,17;0,3,8;0,1,30;0,4",
  "18": "0,9;0,8;0,8;0,7;;",
  "19": "0,1,2,7;0,1,2,7;0,7,48;0,7;38",
  "20": "0,1,9;0,1,8;0,7;0,1,3,4,8,9,17;",
  "21": "0,1,9,22;0,1,9,22;0,1,8,22;",
  "22": "0,1,9,48,51;0,1,9,48,51;0,1,8,48,51;0,1,8,48,51;0,1,4,9,48,49,51;0,1,3,4,8,9,17,48,51;0,3,23,41,46,48,51;0,4,8,10,48,51;",
  "23": "0,7;0,7;0,1,8;0,8,48,49;;;;",
  "24": "0,1,9,22,51;0,7,41,51;0,7,51,54;67;67;67;67",
  "25": "0,1,2,7;0,1,2,7;0,7,48;0,7;38",
  "26": "0,1,2,9;0,1,8,17;0,1,8,17;0,1,8,17;0,1,8,17;0,1,2,8;0,1,2,3,8,17,41;0,1,3,8,17,27;0,1,2,4,8,10,17,36;",
  "27": "0,1,8;0,1,8;38,44,48",
  "28": "0,9;0,1,8;0,8",
  "29": "0,1,8,17;0,8,17;0,1,8;0,1,3,8,17,41;0,7;0,1,41",
  "30": "0,1,2,9;0,1,8,17;0,1,8,17;0,1,8,17;0,1,8,17;0,1,2,8;0,1,2,3,8,17,41;0,1,2,4,8,10,17,36;",
  "31": "0,9;0,9;0,8,17,20,30;0,1,4,8,17,27;0,1,8,17;;0,1,3,8,10,17,20",
  "32": "0,8;0,9;0,23,45;0,8;0,8;;0,23,45",
  "33": "0,1,8,22;0,1,8,22;;10,38,53",
  "34": "0,8;0,8,17;0,8,48,49;0,7,48;0,8,23,48;",
  "35": "0,1,3,4,8,11,13,17,48,51;0,3,8,17,48;0,1,3,8,17,27,44,48,51;0,10,42,48,53;0,10,42,48,53;0,10,42,48,53;;;;3,8,17,20,48,51,67;;;;;",
  "36": "0,4,9;0,8,17;0,8;0,7;",
  "37": "0,1,8,22;0,1,8,22;;10,38,53",
  "38": "0,9;0,9;0,8,17,20,30;0,1,4,8,17,27;0,1,8,17;",
  "39": "0,9;0,8;;38,44",
  "40": "0,9;0,1,8;0,1,3,4,8,17,18,35;0,1,3",
  "41": "0,1,9;0,8;0,8;0,4,48;",
  "42": "0,1,8,22,48;0,1,4,8,22,48;0,7,48;0;",
  "43": "0,7,10;0,7,10;;;1,3,38,42,65",
  "44": "0,1,2,8;0,1,2,8;0,8;0,7;38,44;",
  "45": "0,8,48;0,1,2,3,7,44;0,1,2,3,4,8,44;0,48;0,1,9",
  "46": "0,1,9;0,1,8;0,1,3,4,8,9,11,13,17;0,1,3,4,5,8,9,11,13,17;;;",
  "47": "0,1,9,18,22,48;0,1,9,18,22,48;0,1,8,18,22,48;0,1,8,18,22,48,49;",
  "48": "0,1,3,4,8,20,22,51,60;0,1,3,8,22,51;0,3,8,51;0,3,8,20,22,51;0,1,3,8,41,51;0,8,10,51;0,8,10,51;;;;;;",
  "49": "0,1,9;0,1,9;0,1,9;0,1,8;0,1,8;0,1,8;0,8;8,38;8,38",
  "50": "0,8;0,9;0,1,8,26;0,8,17;0,8;0,6,8,23,46;0,1,3,4,7,8,9,11,17,32,41,56",
  "51": "0,1,8;0,1,8;10,38,44,48,53;;38,44,48",
  "52": "0,1,9;0,8;0,8,54;0,7;0,4,41",
  "53": "0,1,8,22;0,8,22;0,1,8,22;0,1,8,22;3,38,44;3,23,38,44;",
  "54": "0,1,8,27;0,1,8;0,9,17,27;0,4,41",
  "55": "0,1,2,8;0,1,2,8;0,8;0,7;38,44;",
  "56": "0,8;0,1,8,27;0,4,8,11,17,27,32;0,7;;0,9,23;",
  "57": "0,1,8;0,1,8;0,8;0,1,5,9;0,8",
  "58": "0,7,48,51;0,1,9,50,51;0,7,48,51;0,7,10,48,49,51;",
  "59": "0,1,9,11,14,17;0,4,8,60;8,67;0,1,3,9,17,59;7,60,67;0,7,10,30;0,1,2,3,4,7,8,30,44,59;",
  "60": "0,9,48,51;0,8,48,51;0,7,8,27,48,51;0,8,27;0,1,3,8,9,11,13,17,20,21,30,41,48,49,51,56,69;0,51;0,8,23,41,48,51;0,8,17,20,30,41,48,49,51",
  "61": "0,9;0,8;0,7,45;;0,4,7;0,7;38,44",
  "62": "0,1,9,22;0,1,9,22;0,1,8,22;",
  "63": "0,8;0,9;0,1,8,26;0,8,17;0,8;0,6,8,23,46;0,1,3,4,7,8,9,11,17,32,41,56",
  "64": "0,9;0,4,7;0,1,3,41;0,1,3,41;7,17,38,44",
  "65": "0,1,8,22,48;0,1,4,8,22,48;0,7,48;0;",
  "66": "0,9;0,7;0,1,9;9,23,38,44;",
  "67": "0,1,8;0,1,8;38,44,48;0,4,7",
  "68": "0,7,17;0,8,10,37,53;;",
  "69": "0,1,8;0,1,8;0,8;0,1,5,9;;0,8;0,30",
  "70": "0,1,9,54;0,8,48;0,1,9;0,4,8,23;0,4,8",
  "71": "0,1,9;0,8;0,1,8;0,1,3,8,9;38",
  "72": "0,1,8;0,8,48,49;0,1,2,3,8,44,48;0,1,2,3,4,8,44,50;0,4",
  "73": "0,9,17;0,8;0,8,17;0,1,4,8,17;0,1,8,17;23,38,44,46",
  "74": "0,9,51;0,1,8,51;0,1,8,20,51;0,1,9,17,51;0,1,8,51;0,1,8,20,51;0,51;0,41",
  "75": "0,1,2,8;0,7,48;;0,23",
  "76": "0,9,41,48;0,1,8,48;0,1,8,17,20,48;0,8,10,17,48;38,44",
  "77": "0,1,3,8,9,10,17,26,30,48,50,51,60;0,1,3,8,17,18,21,26,48,51,60;8,10,30,51,56,67;0,1,3,8,10,20,26,30,48,51,60;",
  "78": "0,9,51;0,9,51;0,8,48,51;0,8,48,51;0,10,41,48,51,53",
  "79": "0,7,48;0,8,48;0,7;",
  "80": "0,1,8,17;0,1,8;0,8,41;;0,1,3,4,8,17",
  "81": "0,1,9,41;0,7;",
  "82": "0,8;0,1,8,27;0,4,8,11,17,27,32;0,7;;0,9,23;",
  "83": "0,9;0,4,7;0,1,3,41;0,1,3,41;7,17,38,44",
  "84": "0,1,2,8;0,7,48;0;0,23",
  "85": "0,8,41,48;0,1,8;0,1,8,17,41;0,10,30,48,53;0,10,30,48,53;0,10,30,48,53;0,10,30,48,53;0,10,30,48,53;0,10,30,48,53;0,10,30,53;0,10,30,53;0,8,27,48;10,30,67;30,67",
  "86": "0,8;0,8,17;0,8,48,49;0,7,48;0,8,23,48;",
  "87": "0,1,9;0,8;0,8;0,1,4,8,17;0,4,48;",
  "88": "0,1,8,27;0,1,8;0,9,17,27;0,1,3,8,9,11,14,17,27,32;0,4,41",
  "89": "0,1,8,41;0,9;0,8;0,1,8;0,4,9;",
  "90": "0,1,9;0,1,9;0,1,8,17;0,1,5,8,17,27",
  "91": "0,1,9;0,1,8;0,1,3,4,8,9,11,13,17;;;",
  "92": "0,1,8;0,1,9,17;0,1,8;38,44;",
  "93": "0,1,2,8;0,7,48;0;0,23",
  "94": "0,9;0,9;0,8,17,27;0,48",
  "95": "0,1,9,18,22,48;0,1,9,18,22,48;0,1,8,18,22,48;0,1,8,18,22,48,49;0,4,23;",
  "96": "0,8;0,9;0,45;0,8;0,8;;0,45",
  "97": "0,7,48;0,7,48;0,7,54;0,7;0,1,8;;",
  "98": "0,8,22;0,7,10;0,7,22;",
  "99": "0,1,8,22;0,1,8,22;0,8,22;0,8;;23,38,44;38,44",
  "100": "0,4,9;0,8,17;0,8;0,7;",
  "101": "0,7,48,51;0,7,48,51;0,1,9,50,51;0,7,48,51;0,7,10,48,49,51;0,7,10,48,51;",
  "102": "0,9,48,51;0,8,48,51;0,7,8,27,48,51;0,8,27;0,1,3,8,9,11,13,17,21,48,51;0,51;0,8,23,41,48,51",
  "103": "0,1,2,7;0,1,2,7;0,7,48;0,7;38",
  "104": "0,9;0,8;0,8;0,9,23,41;0,3,8,11,13,17,27;38,44;0,3,8,9,17,20;",
  "105": "0,9,17;0,8;0,8,17;0,1,4,8,17;0,1,8,17;;23,38,44,46",
  "106": "0,1,8,51;0,1,8,51;;;;;;;;;10,42,53,67",
  "107": "0,1,8;0,8;0,8;0,8,30;0,8;10,38,53;",
  "108": "0,8,48;0,1,2,3,7,44;0,1,2,3,4,8,44;0,48;0,1,9",
  "109": "0,8,17;0,8,17;0,7,48;0,7,48;0,7,48;0,1,3,8;3,7,10,38,44;10,30,67;7,10,30,38,44,48,53;7,30,38,44,48",
  "110": "0,9,17;0,8,41;0,8;0,7;0,8,27,48;0,1,3,4,8,9,11,13,17,48,49;3,10,38,44,53;3,10,38,44,53;0,1,30,41;0,1,3,9,17,30,41;30,67",
  "111": "0,8;0,8;0,7,48;0,7,30,48;0,7,48,49;0,1,3,8;0,3,7,10,30,41,48",
  "112": "0,1,8;0,1,8,20;0,1,9,17;0,1,3,8;0,1,3,8,20;0,1,3,4,8,17;38,44;",
  "113": "0,1,9,22;0,1,8,22,41;0,7,22;0,1,7,22",
  "114": "0,9;0,8;0,9,54;0,7;0,3,4,8,9",
  "115": "0,1,9,22;0,1,9,22;0,8,9;0,8,9;23,38,44,46;",
  "116": "0,9,41,48;0,1,8,48;0,1,8,17,20,48;0,8,10,17,48;38,44",
  "117": "0,9;0,8;23,38,44;0,7,17,27;",
  "118": "0,9;0,8;23,38,44;0,7,17,27;",
  "119": "0,8,22;0,8,22;0,4,8;38,44;3,23,38,41,44;;",
  "120": "0,9;0,8;;10,30,67",
  "121": "0,9;0,1,8;0,8;",
  "122": "0,1,8,27;0,1,8;0,9,17,27;0,1,3,8,9,11,14,17,27,32;0,4,41",
  "123": "0,9,50;0,9,50;0,4,8,50;0,8,48,49;0,4,6,23,41,46;;0,1,3,4,8,9,11,13,17,50;",
  "124": "0,1,9;0,1,8;0,1,3,4,8,9,11,13,17;0,1,3,4,5,8,9,11,13,17;;",
  "125": "0,1,9,22;0,1,8,22,41;0,1,7,22",
  "126": "0,1,9;0,7;0,1,2,3,4,9,11,13,17,32,41,54;",
  "127": "0,7,22;0,8,22;3,23,38;",
  "128": "0,1,9,22;0,1,9,22;0,1,8,22;",
  "129": "0,9;0,7;0,1,9;9,23,38,44;",
  "130": "0,8,17;0,8;0,7;0,7;0,3,44;",
  "131": "0,8,22;0,8,22;0,4,8;38,44;3,23,38,41,44;",
  "132": "0,1,9;0,1,8;0,7,48;0,7;0,7,10,48,53;0,7,10,48,53;",
  "133": "0,1,9;0,8;0,1,8;0,1,3,8,9;38",
  "134": "0,1,3,4,8,22,34,57;0,7;0,7,54;0,1,3,4,8,22;0,1,3,4,8,22;0",
  "135": "0,9;0,8;0,8;0,7,54;;",
  "136": "0,8,17;0,8;0,7;0,7;0,3,44;",
  "137": "0,4,8,10,27,30,37;0,8,30;0,1,8,17,30;0,7,17,27,41,48;0,7,10,17,20,27,41;0,1,5,8,30;0,1,3,4,8,17,29,30;0,1,8,30;0,8,10;0,10,53",
  "138": "0,9,51;0,1,8,51;0,1,9,17,51;0,1,8,51;0,51;0,41",
  "139": "0,9,51;0,1,8,51;0,1,8,20,51;0,1,9,17,51;0,1,8,51;0,1,8,20,51;0,51;0,41",
  "140": "0,1,9;0,8,48;0,1,9;0,4,8,23;0,4,8",
  "141": "0,1,9,54;0,8,48;0,1,9;0,4,8,23;0,4,8",
  "142": "0,1,8,48,51;0,1,3,8,29,48,51,60;42,67;;10,42,67;10,42,67;0,10,42,51,53;10,42,67;10,42,67",
  "143": "0,1,8,20,30,48,51;0,1,3,8,20,29,30,48,51,56,60;0,1,17,20,30;0,1,48,51;0,1,3,11,13,17,21,30,41,49,51;0,1,3,10,20,30,36,42;;;;0,10,42,51,53;10,42,67",
  "144": "0,1,8,20,48,51;0,1,3,8,20,29,30,48,51,56,60;0,1,17,20,30;0,1,48,51;0,1,3,11,13,17,21,30,41,49,51;0,1,8,10,20,30,48,51;0,1,3,7,8,10,11,13,17,21,29,30,41,49,51;;10,42,67;10,42,67;10,42,51,67",
  "145": "0,7,48;0,7,48;0,7,48;0,1,8;0,1,8,10,53",
  "146": "0,8;0,9;0,1,8,26;0,8,17;0,8;0,6,8,23,46;0,1,3,4,7,8,9,11,17,32,41,56",
  "147": "0,8,51;0,8,51;0,3,4,8,17,51;0,3,4,7,8,11,13,17,21,49,51,56;0,7,51;38,44,51;0,1,7,8,44,46,48,51,65;0,1,51;0,1,3,7,51",
  "148": "0,7,48;0,7;0,7;0,7",
  "149": "0,1,9,48,51;0,1,8,48,51;0,1,4,9,48,49,51;0,1,3,4,8,9,48,51",
  "150": "0,4,7;0,8;0,4,7;0,4,41",
  "151": "0,9;0,9;0,8,17,20,30;0,1,4,8,17,27;0,1,8,17;",
  "152": "0,1,9,50,51;0,1,8,50,51;0,1,8,50,51;0,1,3,8,9,26,50,51;0,8,9,10,20,30,41,48,51;0;",
  "153": "0,1,8,17;0,8,17;0,1,8;0,1,3,8,17,41;0,7;0,1,41",
  "154": "0,1,8,22;0,8,22;0,1,8,22;0,1,8,22;3,38,44;3,23,38,44;",
  "155": "0,8,48;0,1,2,3,7,44;0,1,2,3,4,8,44;;0,1,9",
  "156": "0,9;0,8;8,38,44;0,7;9,38,44;",
  "157": "0,1,8,54;0,8;0,8;0,8,30;0,8;",
  "158": "0,1,8,22;0,1,8,22,41;0,1,7,22;;",
  "159": "0,1,8,17;0,8,49;0,8;;0,8;0,7,10;",
  "160": "0,9,17;0,8,41;0,8;0,7;0,8,27,48;0,5,8,9,17,26,48,54;0,1,3,4,8,9,11,13,17,48,49;3,23,38,44;0,1,30,41;0,1,3,9,17,30,41;",
  "161": "0,8,10;;;;;;0,9,26;0,8,10,30;0,8,10,30,41;0,8,10,23,30",
  "162": ";0,8;0,8;0,8;0,8",
  "163": "0,1,9,48,51;0,1,9,48,51;0,1,8,48,51;0,1,8,48,51;0,1,4,9,48,49,51;0,1,3,4,8,9,48,51;0,3,23,41,46,48,51;",
  "164": "0,9;0,8;8,38,44;0,7;9,38,44;",
  "165": "0,1,8,22;0,1,8,22,41;0,1,7,22;;",
  "166": "0,1,8,17;0,1,8,17;0,8,49,54;0,8,49,54;0,8;;;0,7,10;",
  "167": "0,1,8;0,1,8;0,1,3,4,8,17,26;0,8,17;0,8;0,8;0,1,3,7,41,48",
  "168": "0,1,8;0,1,8;0,7;0,1,3,8;0,10,53;",
  "169": "0,7,17;0,8,10,37,53;;",
  "170": "0,4,9;0,8,17;0,8;0,7;",
  "171": "0,1,9,50,51;0,1,8,50,51;0,1,8,50,51;0,1,3,8,9,26,50,51;0,8,9,10,20,30,41,48,51;",
  "172": "0,7,48,51;0,1,9,50,51;0,7,48,51;0,7,10,48,51;",
  "173": "0,1,8;0,1,8;0,1,3,4,8,17,26;0,8,17;0,8",
  "174": "0,7;0,7,22;0,7,22,48;23,38,44",
  "175": "0,7,30;0,7,30;0,7,30;0,1,7,10,30;0,1,3,4,7,11,13,30,56;0,3,9,23,41,44;",
  "176": "0,8;0,1,8,27;0,8,17,49;0,3,8;0,1,30;0,8",
  "177": "0,9,17;0,8,41;0,8;0,7;0,8,27,48;0,1,3,4,8,9,11,13,17,48,49;3,10,38,44,53;3,23,38,44;0,1,30,41;0,1,3,9,17,30,41;10,67",
  "178": "0,1,9,22;0,1,8,22,41;0,7,22;0,1,7,22",
  "179": "0,1,9;0,8;0,1,8;0,1,3,8,9;38;",
  "180": "0,9;0,8;0,9,54;0,7;0,3,4,8,9;0,3,4,8,9",
  "181": "0,1,8,10,41,42,48,51;0,1,2,8,10,41,42,48,51;0,3,10,17,42,48,51,60;0,8,10,23,41,48,51;;3,38,51;0,10,42,51,53;0,10,42,51,53;0,10,42,51,53;3,10,23,38,51;30,51,67;30,51,67;8,10,42,51,67;30,51,67;30,51,67;30,51,67;30,51,67;8,10,42,51,67",
  "182": "0,1,9,22,51;0,7,41,51;0,7,51,54;67;67;67;67",
  "183": "0,8;0,8,17;0,7,48;0,9;38,44",
  "184": "0,9;0,1,3,4,8,17,26,50;0,1,8;0,8;0,4;",
  "185": "0,8;0,8,17;0,7,48;0,9;38,44",
  "186": "0,7;0,7;0,1,8;0,8,48,49;;",
  "187": "0,9;0,1,8,17;0,8,17;0,1,3,4,8,9,11,13,17,26,56;0,7;",
  "188": "0,1,3,8,18,41;0,1,3,8,18,34,41;0,7,48;0,8,48;0,7;",
  "189": "0,1,9,50,51;0,1,8,50,51;0,1,8,50,51;0,1,3,8,9,26,50,51;0;",
  "190": "0,1,3,4,8,22,34,57;0,7;0,7;0,1,3,4,8,22;0,1,3,4,8,22;0",
  "191": "0,1,9;0,8;0,8;0,7;0,4,41",
  "192": "0,9;0,9;0,1,8,49;0,8;0,8;0",
  "193": "0,9;0,1,8,17;0,8,17;0,1,3,4,8,9,11,13,17,26,56;0,7;",
  "194": "0,1,8,22;0,7,10;0,7,10;0,7,10;0,7,10;0,7,22;",
  "195": "0,1,8,41;0,9,17;0,8;0,1,8;0,4,9",
  "196": "0,1,9,22;0,1,9,22;",
  "197": "0,9,50;0,9,50;0,4,8,50;0,4,6,23,41,46;;0,1,3,4,8,9,11,13,17,50;0,1,3,4,8,9,11,13,17,50",
  "198": "0,9,50;0,9,50;0,4,8,50;0,8,48,49;0,4,6,23,41,46;;",
  "199": "0,1,8,17;0,1,8;0,8,41;;0,1,3,4,8,17",
  "200": "0,9;0,8;0,8;0,9,23,41;0,3,8,11,13,17,27;;38,44;0,3,8,9,17,20;",
  "201": "0,1,9;0,1,8;0,1,9;0,8;8,38",
  "202": "0,1,9;0,1,9;0,1,8,17;0,1,5,8,17,27",
  "203": "0,1,3,7,8,10,11,17,30,32,35,48,50,51,55,60,66,67;0,1,3,8,11,17,20,26,30,32,41,51,55,60;1,3,20,41,51,67;0,1,8,10,17,30,50,51;0,1,3,7,8,10,11,17,30,32,35,48,50,51,55,60,66;0,1,2,3,8,10,20,30,41,48,51;0,1,23;;;;",
  "204": "0,1,8,22;0,8,22;0,7,22,48;0,8,48,49;0,4,41",
  "205": "0,1,8;0,8,48,49;0,1,2,3,8,44,48;0,1,2,3,4,8,44,50;0,4",
  "206": "0,8,51;0,8,51;0,3,4,8,17,51;0,3,4,7,8,11,13,17,21,49,51;0,7,51;38,44,51;0,1,51;0,1,3,7,51;",
  "207": "0,1,9;0,1,8;0,7,48;0,7;0,7,10,48,53;0,7,10,48,53;",
  "208": "0,7,30;0,7,30;0,7,30;0,1,7,10,30;0,1,3,4,7,11,13,30,56;0,3,9,23,41,44;",
  "209": "0,1,9,22,48;0,1,8,22,48;0,1,8,22,48;0,7,22,48",
  "210": "0,9;0,9;0,1,8,49;0,8;0,8;0",
  "211": "0,1,8,22;0,1,8,22;0,8,22;0,8;;23,38,44;38,44",
  "212": "0,1,8,22;0,8,22;0,7,22,48;0,8,48,49;0,4,41",
  "213": "0,1,3,4,8,11,17,60;0,3,4,8,10,11,13,30,60;0,3,7,10,30;0,3,7,10,30",
  "214": "0,1,9,22,48;0,1,8,22,48;0,1,8,22,48;0,7,22,48;38,44,48",
  "215": "0,4,7;0,8;0,4,7;0,4,41",
  "216": "0,1,8,51,54;0,1,8,17,51;0,1,8,48,49,51;0,4,8,51;0,8,51;1,2,3,18,30,38,41,51;67",
  "217": "0,1,8,51,54;0,1,8,51,54;0,1,8,17,51;0,1,8,48,49,51;0,1,8,48,49,51;0,4,8,51;0,8,51;1,2,3,18,30,38,41,51;67",
  "218": "0,8,41;0,8,41;0,1,8,10,41;0,1,3,8,10,11,13,17,30,48;0,3,8,11,13,17,27,48;0,8;0,8,10;0,8,10;0,8,10"
};
const PSP_OPS = {
  "1": "0,1,3,8,51,60,69;0,3,8,11,13,51,60;0,3,8,51;0,3,8,10,51;0,3,8,41,51,60;0,3,8,20,30,51;0,3,8,20,30,51;0,3,8,51;0,1,8,10,51;0,42,45,51;0,41,42,45;0,10,48,51,53;0,10,48,51,53;0,10,48,51,53;0,10,48,51,53;;;;;;;;51,67;;;;42,51,67",
  "25": "38,75;0,1,2,7,75;0,1,2,7,75;0,7,48,75;0,7,75",
  "144": "0,1,8,20,48,51;0,1,8,10,20,48,51;0,1,3,8,20,29,30,48,51,56,60;0,1,17,20,30;0,1,48,51;0,1,3,11,13,17,21,30,41,49,51;0,1,8,10,20,30,48,51;0,1,3,7,8,10,11,13,17,21,29,30,41,49,51;;10,42,67;10,42,67;10,42,51,67",
  "301": "0,1,3,8,9,10,17,26,30,48,50,51,60;0,1,3,8,17,18,21,26,48,51,59,60;8,10,30,51,56,67;0,1,3,8,10,20,26,30,42,48,51,60;0,1,3,8,10,20,26,30,42,48,51,60;",
  "302": "0,1,8,20,48,51;0,1,3,8,20,29,30,48,51,56,60;0,1,17,20,30;0,1,48,51;0,1,3,11,13,17,21,30,41,49,51;0,1,8,10,20,30,48,51;0,1,3,7,8,10,11,13,17,21,29,30,41,49,51;0,1,3,10,20,30,36,42;10,42,67;10,42,67;10,42,67;10,42,51,67;10,42,67;10,42,67",
  "303": "0,1,2,3,8,10,11,13,17,37,51,60,69,75;0,1,2,3,8,10,11,13,17,37,51,60,69,75;0,1,3,4,5,6,8,10,11,13,17,27,29,32,41,51,58,60,61,69,74,75;0,1,3,4,5,6,8,10,11,13,17,27,29,32,41,51,58,60,61,69,74,75;0,1,2,3,4,8,10,11,13,17,51,60,69,75;0,1,2,3,4,8,10,11,13,17,51,60,69,75;0,1,2,3,4,8,10,11,13,17,20,21,27,32,42,51,59,60,61,66,69,75;0,1,3,4,8,17,20,21,27,42,51,60,61,75;0,1,2,3,8,10,11,15,20,27,29,32,41,51,66,75;0,1,2,3,8,10,17,37,51;0,1,4,8,10,51;0,1,4,8,10,51;0,1,3,4,5,6,8,10,11,17,27,29,32,41,51,58,61,74,75;0,1,8,10,51;0,1,7,10,11,27,41,51;0,1,3,4,7,8,10,11,27,41,51,69;0,1,3,8,11,13,29,72,75;0,23,37,51,75",
  "304": "0,1,8,51,75;1,8,51,67,75;0,1,3,8,11,51,75;0,1,2,3,8,10,17,42,51,61;0,1,2,3,8,10,17,42,51,61;;;;51,67;51,67;0,1,3,8,10,11,17,26,27,29,31,32,41,42,51,55,58;0,1,3,8,10,11,17,26,27,29,31,32,41,42,51,55,58;0,1,3,8,10,11,17,26,27,29,31,32,41,51,55,58;0,1,3,5,8,10,11,13,17,29,31,47,48,60,72;0,1,3,8,10,11,42,51;10,38,44,53;0,72;0",
  "305": "0,1,8,20,48,51;0,1,3,8,20,29,30,48,51,56,60;0,1,17,20,30;0,1,48,51;0,1,3,11,13,17,21,30,41,49,51;0,1,8,10,20,30,48,51;0,1,3,7,8,10,11,13,17,21,29,30,41,49,51;0,1,3,10,20,30,36,42;10,42,67;10,42,67;10,42,67;10,42,51,67",
  "306": "0,8,51,75;0,1,3,8,21,27,51,61,75;0,1,2,3,8,10,11,13,17,26,29,37,41,51,59,66,69,75;0,1,2,3,4,8,10,11,17,20,26,27,29,32,37,51,66,69,74,75;0,1,2,3,8,10,17,26,29,51,59;0,1,2,3,8,10,17,26,29,42,51,59,69;0,1,2,3,8,10,37,41,51,59;0,3,4,8,10,11,27,51;0,1,2,3,4,8,10,11,17,29,32,37,51,74,75;0,3,11,13,29,42,72,75;;;0,23,37,75",
  "307": "0,3,7,50,51,75;0,1,3,4,8,11,13,17,48,51,75;0,1,3,4,8,11,13,48,51,75;0,8,17,20,26,48,51,75;0,1,2,3,4,8,10,11,13,17,27,29,37,41,51,61,75;0,1,8,10;0,1,2,3,4,8,10,17,27,29,37,41,51,61;0,1,3,4,8,10,18,19,29,34,41,51,59,61,75;0,8,10,29,41,51;0,1,2,3,4,5,6,8,10,17,18,19,41,42,51,59,64,73;0,1,3,5,6,8,10,41,51;0,1,2,3,4,5,6,8,10,11,13,17,27,29,37,41,51,61,69,75;0,1,11,13,29,42,72,75;0,23,37,75;;;",
  "308": "0,8,10,41,51;0,23,75;0,48,51,75;0,3,4,11,13,29,48,51,75;0,3,4,11,13,29,48,51,75;0,3,8,10,51,75;0,4,8,10,42,51;0,8,10,41,51;;;;;;;;0,72",
  "309": "0,1,8,20,48,51;0,1,3,8,20,29,30,48,51,56,60;0,1,17,20,30;0,1,48,51;0,1,3,11,13,17,21,30,41,49,51;0,1,8,10,20,30,48,51;0,1,8,10,20,30,48,51;0,4,51,75;0,1,3,7,8,10,11,13,17,21,29,30,41,49,51;0,1,3,10,20,30,36,42;10,42,67;10,42,67;10,42,67;10,42,51,67;67",
  "310": "0,1,8,51;0,1,8,51;;;;;;;;;10,42,53,67",
  "311": "0;;"
};

// 行動検索は敵プリセット・難易度にかかわらず選択版の全行動を対象にする（2026-12-20 ユーザー指定）
const SEARCH_BRANCH = {
  faddsp: "追加晶術", fchain: "連携攻撃", fhp: "HPxx以下で派生攻撃",
  fcut: "難易度xx以上で派生攻撃", fhit: "命中したら派生攻撃"
};
// 攻撃スクリプト命令一覧_20261220.md の確認済みの処理。用途未確認は番号のみ（2026-12-20 ユーザー指定）
const OP_DESCRIPTION = {
  0: "スクリプト終了",
  1: "+0x10、+0x12、+0x1Aなどを更新。47と処理を共有",
  2: "+0x18、+0x1Aを更新",
  3: "アニメを切り替える",
  4: "アニメの指定位置に移る",
  5: "+0x130を更新し0x18F9A8を呼ぶ",
  6: "0x18F9A8を呼び+0x12Fをクリア",
  7: "飛び道具・エフェクトを生成",
  8: "飛び道具・エフェクトを生成",
  9: "0x2CC230を呼び、判定に使うデータを設定",
  10: "画面に文字列を70f表示（技名と推定）",
  11: "命中判定に使う+0x04をクリアし+0xE6を更新",
  13: "命中していなければスクリプト終了",
  14: "命中していなければスクリプトとアニメを終了",
  16: "第2引数の攻撃データ行で当たり判定を出す",
  17: "攻撃データの+0x12を上書き",
  18: "+0xE6の指定ビットを立てる",
  19: "+0xE6の指定ビットを下げる",
  20: "エフェクト生成処理を呼び+0xEEなどを更新",
  21: "ガード硬直の元になる値を上書き",
  22: "+0x22Cを更新",
  23: "効果を適用。自分への能力上昇など",
  24: "+0xEEを更新",
  25: "攻撃属性を上書き",
  26: "威力を引数×10に上書き",
  27: "攻撃データの+0x0Cを上書き",
  28: "攻撃データの+0x13を上書き",
  29: "攻撃データの行を丸ごと差し替える",
  30: "行動付属鋼体の回数・種類・属性を設定",
  31: "+0x110を更新",
  32: "命中していなければ指定位置へ分岐",
  33: "条件付きで共通ファイルのスクリプトへ分岐",
  34: "+0xF0の符号を反転",
  35: "+0xF0を設定。引数0なら計算して設定",
  36: "+0x118のビット0x80000を反転",
  37: "+0x152を更新",
  38: "スクリプトとアニメを終了",
  41: "アニメ進行値+0x290に符号付き引数×256を加算",
  42: "無敵タイマー+0xDCに引数のフレーム数を設定",
  44: "+0x29Aと引数を比較して処理を分ける",
  45: "行動条件0x400が参照するフラグを切り替える",
  46: "+0x134を更新",
  47: "1と処理を共有",
  48: "0x2EDF78を呼ぶ",
  49: "攻撃データの+0x16を上書き",
  50: "0x2EE118を呼ぶ",
  51: "0x2ED158・0x2ED248を呼ぶ処理",
  52: "0x2ED0D8を呼ぶ",
  53: "場に張る効果を設定。すでに使用者がいる場合は設定しない",
  54: "効果番号と発生確率を上書き",
  55: "命中補正を上書き",
  56: "難易度が指定値未満なら終了",
  57: "難易度が指定値未満なら終了しアニメを打ち切る",
  58: "+0x152を更新する処理",
  59: "+0xE2を更新",
  60: "自身の残りHPで続行を判定。整数化した閾値と同値でも続行",
  61: "0x2C9B00を呼ぶ",
  62: "+0xE6を更新",
  63: "+0x0C、+0x14、+0x1Cを更新",
  64: "+0x08、+0x0A、+0x0Cを更新",
  65: "撃破数に関わる値を増やす。退場と推定",
  66: "ガードされた場合に指定位置へ分岐",
  67: "晶術へ連携。第3バイトが晶術番号、第4バイトが詠唱フレーム数",
  68: "+0x0Eを更新",
  69: "指定位置へ無条件に移る",
  70: "+0x154を更新",
  71: "撃破数に関わる値を増やす。退場と推定",
};
// 難易度ごとの乱数を列挙し、取り得ない中間値は検索から除く（2026-12-20 ユーザー指定）
function shortWaitText(values) {
  const groups = [];
  for (const n of values) {
    const last = groups.at(-1);
    if (last && last[1] + 1 === n) last[1] = n;
    else groups.push([n,n]);
  }
  return groups.map(([a,b]) => a === b ? a : a + "～" + b).join(" / ") || "ー";
}
// 行動ID → 分岐方式（通常分岐・即時分岐・カウンターa・カウンターb。A か B なら「カウンター」も）。行動検索の絞り込み用（2026-12-27 ユーザー指定で、カウンターのチェックボックスから変更）
// 専用処理は行動名が一致するものだけ、カウンターb とする（2026-12-20 ユーザー指定）
function actionCycles(m) {
  const at = p => D.patternHead.findIndex(h => h.startsWith(p));
  const kind = at("種類(+00"), cond = at("条件(+04"), interrupt = at("割り込み"), act = at("行動番号");
  const ids = new Map(), dead = deadPatterns(m);
  const add = (id, ...names) => { if (!ids.has(id)) ids.set(id, new Set()); names.forEach(n => ids.get(id).add(n)); };
  m.patterns.forEach((r, i) => {
    const k = Number(r[kind]), int = Number(r[interrupt]);
    if (dead.has(i) || [2,3,15].includes(k)) return;
    const names = counterPattern(k, parseInt(r[cond], 16), int) ? ["カウンター", int ? "カウンターb" : "カウンターa"] : [int ? "即時分岐" : "通常分岐"];
    for (const id of String(r[act]).split(/\s+/).filter(Boolean)) add(id, ...names);
  });
  for (const s of m.special || []) {
    for (const [id, name] of Object.entries(m.actNames || {})) if (name === s.act) add(id, "カウンター", "カウンターb");
  }
  return ids;
}
function searchActions() {
  const at = p => D.actionHead.findIndex(h => h.startsWith(p));
  const kind = at("種類(+06"), flags = at("フラグ(+08"), upper = at("距離 上限");
  const animation = at("+0F"), wait = at("③短停止 基本値");
  const diff = DIFF_NAMES.length - 1;
  return D.monsters.flatMap(m => {
    const minDiff = actMinDiff(m);
    const cycles = actionCycles(m);
    const codes = ((VER === "psp" ? PSP_OPS[m.no] : null) ?? ACTION_OPS[m.no]).split(";");
    return m.actions.map(r => {
      const id = r[0], hex = r[flags], data = hitData(m, id, r[kind]);
      const [, , , , total, first] = hitCells(m, id, r[kind], data);
      const spell = Number(r[kind]) === 1 || !!m.armor?.spell?.[id];
      const cut = cutText(m, id, diff), hit = m.armor?.hit?.[id], hp = m.armor?.hp?.[id];
      const parts = branchFlags(hex, spell, cut, hit, hp, diff);
      const back = actBack(m, id).k, retreat = [back];
      if (back !== "後退しない" && actSwap(m, id)) retreat.push("定位置交換");
      const inv = invincibleHtml(m.no, id);
      const frames = Number(r[kind]) === 1 ? [] : DIFF_NAMES.flatMap((_, d) =>
        d < minDiff(id) ? [] : shortWaitFrames(Number(r[wait]), d));
      const short = [...new Set(frames)].sort((a,b) => a-b);
      const type = actionKind(m, id, r[kind]);
      return {
        enemy: [mkey(m)], kind: [type], weapon: !!data?.own.length, projectile: !!data?.pr.length, spell, cycle: [...(cycles.get(String(id)) ?? [])],
        armor: !!BOSS_ACT_ARMOR[m.no]?.(Number(r[kind]) === 1, m) ||
          !!m.armor?.acts?.[id]?.some(x => (parseInt(x[3].slice(0,2), 16) & 0x2F) !== 0),
        anim: [String(r[animation])], short,
        op: codes[id] ? codes[id].split(",") : [],
        target: [TGT_LEGEND[Number(actTgt(m, id))]?.[0]],
        approach: [approachInfo(hex)[0]], retreat,
        branch: parts.length ? parts.map(([, , type]) => type) : ["none"],
        first: data?.fv || null, total: data?.total, inv,
        name: m.actNames?.[id] || id, duration: invincibleRange(m.no, id)?.[1],
        branchLabel: parts.map(([t]) => t).join(" / ") || "なし",
        cells: [mkey(m), m.name, id, r[animation], actLabel(m, id), kindHtml(type), tgtHtml(m, id), approachHtml(hex, r[upper]), shortWaitText(short),
          first, total, inv || "ー", branchHtml(hex, parts, branchDetail(m, id) || cut?.detail), backHtml(m, id)]
      };
    });
  });
}

// 一覧と同じく別の列は降順から。同値の行は元の順、数値のない行は末尾（2026-12-20 ユーザー指定）
const SEARCH_COLUMNS = [
  ["No.", r => r.cells[0]], ["敵名", r => r.cells[1]], ["行動ID", r => +r.cells[2]],
  ["アニメ番号", r => +r.anim[0]], ["行動名", r => r.name], ["種別", r => r.kind[0]],
  [TGT_COL, r => r.target[0]], [APPROACH_COL, r => r.approach[0]], ["短停止", r => r.short[0]],
  ["発生F", r => r.first], ["全体F", r => r.total], ["無敵時間", r => r.duration],
  ["派生攻撃", r => r.branchLabel], [BACK_COL, r => [...r.retreat].reverse().join(" → ")],
  ["命令番号", r => r.op.join(", ") || null]
];
const searchCollator = new Intl.Collator("ja", {numeric:true});
let searchRows, searchSort = {index:0, dir:1};
function sortActionRows(rows) {
  const key = SEARCH_COLUMNS[searchSort.index][1];
  rows.sort((a,b) => {
    const x = key(a), y = key(b);
    if (x == null || y == null) return (x == null) - (y == null);
    return searchSort.dir * (typeof x === "number" && typeof y === "number" ? x-y : searchCollator.compare(x,y));
  });
}
function initActionSearch() {
  const form = $("actionFilters"), fields = form.elements;
  searchRows = searchActions();
  const options = (key, entries) => {
    const sel = fields[key];
    sel.add(new Option("指定なし", "", true, true));
    for (const [value, label, cls] of entries) {
      const opt = new Option(label, value);
      opt.className = cls || "";
      sel.add(opt);
    }
  };
  options("enemy", D.monsters.map(m => [mkey(m), mkey(m) + " " + m.name]));
  options("kind", ["近接","晶術","近接b"].map(t => [t,t,KIND_COLORS.get(t)]));
  options("op", Array.from({length: VER === "psp" ? 76 : 72}, (_, i) =>
    [i, OP_DESCRIPTION[i] ? i + "　" + OP_DESCRIPTION[i] : i]));
  options("anim", [...new Set(searchRows.flatMap(r => r.anim))].sort((a,b) => a-b).map(n => [n,n]));
  options("target", [...new Map(TGT_LEGEND.map(([t,c]) => [t,c]))].map(([t,c]) => [t,t,c]));
  options("approach", [0,0x1000,0x200,1,0x1001,2,4].map(n => {
    const [t,c] = approachInfo(n.toString(16));
    return [t,t,c];
  }));
  options("retreat", ["後歩きa","後歩きb","後歩きc","ダッシュb","ワープ","後退しない","定位置交換"].map(t => [t,t,BACK_LEGEND.find(v => v[0] === t)?.[2]]));
  options("cycle", [["通常分岐","通常分岐"], ["即時分岐","即時分岐","k-imm"], ["カウンター","カウンターa・b"], ["カウンターa","カウンターa","c-aqua k-intr2"], ["カウンターb","カウンターb","c-orange k-intr"]]);
  const colors = {faddsp:"c-purple", fchain:"c-cyan", fcut:"c-purple"};
  options("branch", [["none","なし","k-none"], ...Object.entries(SEARCH_BRANCH).map(([k,t]) => [k,t,((colors[k] || "") + " k-" + k).trim()])]);
  form.oninput = drawActionSearch;
  form.onreset = () => queueMicrotask(drawActionSearch);
  form.onsubmit = e => e.preventDefault();
  const box = $("actionResults");
  const sortColumn = e => {
    const th = e.target.closest("th.lsort");
    if (!th) return;
    const index = th.cellIndex;
    searchSort = {index, dir: searchSort.index === index ? -searchSort.dir : -1};
    if ($("backtip")) $("backtip").hidden = true;
    drawActionSearch();
    if (e.type === "keydown") box.querySelectorAll("th")[index].focus({preventScroll:true});
  };
  box.onclick = sortColumn;
  box.onkeydown = e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sortColumn(e); }
  };
  if (reloadSearch?.version === VER) {
    const sort = reloadSearch.sort;
    if (SEARCH_COLUMNS[sort?.index] && [1,-1].includes(sort.dir)) searchSort = sort;
    for (const el of fields) {
      const value = reloadSearch.values[el.name];
      if (el.type === "checkbox") el.checked = value === "on";
      else if (value && (el.type === "number" || [...el.options].some(o => o.value === value))) el.value = value;
    }
  }
  drawActionSearch();
}

// 同じタブを再読み込みしたときだけ行動検索を復元する（2026-12-20 ユーザー指定）
const reloadSearch = performance.getEntriesByType("navigation")[0]?.type === "reload" && history.state?.actionSearch;
function saveSearch() {
  const values = Object.fromEntries(new FormData($("actionFilters")));
  history.replaceState({actionSearch: {version: VER, values, sort: searchSort}}, "");
}
function drawActionSearch() {
  const form = $("actionFilters"), f = form.elements, box = $("actionResults");
  if (document.body.classList.contains("tab-search")) saveSearch();
  const checks = [...form.querySelectorAll("input[type=checkbox]:checked")].map(el => el.name);
  // 武器攻撃・飛び道具・晶術は、複数にチェックがあればどれかに当てはまる行動を出す。ほかのチェック欄は「すべて満たす」（2026-12-28）
  // 武器攻撃 = 飛び道具でない当たり判定がある、晶術 = 種別が 晶術 か 近接b（晶術を出す近接）
  const TYPES = ["weapon", "projectile", "spell"], types = checks.filter(k => TYPES.includes(k)), others = checks.filter(k => !TYPES.includes(k));
  const filters = [...form.querySelectorAll("select")].filter(s => {
    s.className = s.selectedOptions[0]?.className || "";
    s.classList.toggle("active", !!s.value);
    s.title = s.value ? s.selectedOptions[0].text : "";
    return s.value;
  });
  const ranges = ["short","first","total"].map(k => [k, f[k+"Min"].valueAsNumber, f[k+"Max"].valueAsNumber]);
  const error = !form.checkValidity() ? "フレーム数は0以上の整数で指定してください。" :
    ranges.some(([,lo,hi]) => lo > hi) ? "最小値が最大値を超えています。" : "";
  const matches = error ? [] : searchRows.filter(r =>
    (!types.length || types.some(key => r[key])) && others.every(key => r[key]) && filters.every(s => r[s.name].includes(s.value)) &&
    ranges.every(([k,lo,hi]) => {
      if (isNaN(lo) && isNaN(hi)) return true;
      const within = v => Number.isFinite(v) && (isNaN(lo) || v >= lo) && (isNaN(hi) || v <= hi);
      return k === "short" ? r.short.some(within) : within(r[k]);
    })
  );
  $("searchCount").textContent = error || matches.length + " / " + searchRows.length + " 行動";
  const head = SEARCH_COLUMNS.map(([label]) => label);
  sortActionRows(matches);
  const rows = matches.map(r => [...r.cells, r.op.map(n => n === f.op.value ? "<mark>"+n+"</mark>" : n).join(", ") || "ー"]);
  box.innerHTML = rows.length ? table(head, rows, [0,2,3], [4,5,6,7,9,11,12,13,14], [5,6,7,8,9,10,11,12,13]) :
    (error ? "" : '<p class="muted">条件に合う行動がありません。</p>');
  box.querySelectorAll("th").forEach((th,i) => {
    th.tabIndex = 0;
    th.classList.add("lsort");
    if (i !== searchSort.index) return;
    th.classList.add(searchSort.dir === 1 ? "sort-a" : "sort-d");
    th.setAttribute("aria-sort", searchSort.dir === 1 ? "ascending" : "descending");
  });
  box.scrollTop = 0;
}

function tab(name) {
  $("tab-search").classList.toggle("hidden", name !== "search");
  document.body.classList.toggle("tab-search", name === "search");
  if ($("backtip")) $("backtip").hidden = true;
  document.querySelectorAll("nav.tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === name));
  $("tab-one").classList.toggle("hidden", name !== "one");
  $("tab-all").classList.toggle("hidden", name !== "all");
  document.body.classList.toggle("tab-all", name === "all");   // 行・列の表示/非表示のポップアップの中身を一覧用に（2026-11-25 ユーザー指定）
  // 敵を選ぶバーは 1 体ずつ・一覧 で共通（2026-12-14 ユーザー指定）。一覧では上部へ動かす
  const bar = $("monBar");
  if (name === "all") $("tab-all").prepend(bar); else $("monBarHome").after(bar);
  if (name === "search") {
    if (!searchRows) initActionSearch();
    else saveSearch();
  } else if (onTab) onTab();
}

// データは作り直しても URL が変わらないので、ブラウザのキャッシュをそのまま使わず毎回サーバーに確かめる（no-cache。変わっていなければ 304 で軽い）
$("ver").innerHTML = VERSIONS.map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join("");
$("ver").value = VER;
$("ver").onchange = () => setVer($("ver").value);
fetch(VERSIONS.find(([k]) => k === VER)[2], {cache: "no-cache"}).then(r => { if (!r.ok) { $("built").textContent = `${VERSIONS.find(([k]) => k === VER)[1]}のデータはまだありません。`; throw new Error(r.status); } return r.json(); }).then(d => {
  D = d;
  // データ作成 = 最初の公開（2026-11-28 06:55、tod2-monster-data の最初のコミット）、最終更新 = JSON の built（2026-12-21 ユーザー指定）
  $("built").textContent = "データ作成: 2026-11-28 06:55（" + d.monsters.length + " 体） /  最終更新: " + d.built;
  splitElrein(d);
  // 同じ名前の行動が 2 つ以上ある敵は、行動番号の順に名前の末尾へ a・b・c… を付ける（「泡狙撃a」「泡狙撃b」。2026-11-25 ユーザー指定）。
  // 「（FOE）」で終わる名前は、その前に付ける
  for (const m of d.monsters) {
    const an = m.actNames || {}, cnt = {};
    Object.values(an).forEach(n => cnt[n] = (cnt[n] || 0) + 1);
    const used = {};
    for (const id of Object.keys(an).sort((a, b) => Number(a) - Number(b))) {
      const n = an[id];
      if (cnt[n] < 2) continue;
      const ch = String.fromCharCode(97 + (used[n] = (used[n] ?? -1) + 1));
      an[id] = /（FOE）$/.test(n) ? n.replace(/（FOE）$/, ch + "（FOE）") : n + ch;
    }
  }
  // 選択欄の並び（2026-11-20 ユーザー指定）: 優先 1・2・3 のプルダウンで決める。前は「ボス」「イベント戦などで戦う敵」の組ごとに No の順（optgroup）だった
  const nos = new Set(TARGETS.flatMap(([, n]) => n));
  $("sortby").innerHTML = SEL_BY.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join("");
  $("sortby").value = selBy;
  // 敵プリセット（2026-11-30 ユーザー指定）: すべての敵 / 保存したプリセット / (新規作成)。項目の右クリックで 名前を変更・編集・削除。
  // 保存は localStorage tod2mon_presets_v1 = [{id, name, nos}]（保存がなければ初めの 3 つ）。すべての敵は変えられない
  const PRESET_KEY = "tod2mon_presets_v1";
  // 初めのプリセット（2026-12-14 ユーザーの Edge の保存 tod2mon_presets_v1 から登録）
  const PRESET_DEF = [{id: "boss", name: "ボスのみ", nos: TARGETS[0][1]}, {id: "forced", name: "ボス＋イベント戦闘", nos: TARGETS.flatMap(([, n]) => n)},
    {id: "rta", name: "地下～夜道のエンカウント", nos: [9, 27, 28, 39, 62, 71, 96, 100, 108, 147, 149]},
    {id: "pmxn8hao8", name: "エレベーター勢", nos: [17, 20, 148, 174, 186]},
    {id: "pmxn8isri", name: "アクラビフレンズ", nos: [16, 50, 68, 90, 123, 126, 128, 151, 166, 209]}];
  let presets = PRESET_DEF.map(p => ({...p, nos: [...p.nos]}));
  try { const v = JSON.parse(localStorage.getItem(PRESET_KEY)); if (Array.isArray(v)) presets = v.filter(p => p && p.id && typeof p.name === "string" && Array.isArray(p.nos)); } catch (e) {}
  const presetSave = () => { try { localStorage.setItem(PRESET_KEY, JSON.stringify(presets)); } catch (e) {} };
  const presetOf = id => VER_PRESETS.find(p => p.id === id) || presets.find(p => p.id === id);
  if (selMode !== "all" && !presetOf(selMode)) selMode = "all";
  let monW = 0;
  const buildOrder = () => {
    const keys = selKeys();
    const keepNo = ORDER.length ? mkey(d.monsters[ORDER[cur]]) : null;
    const pset = selMode === "all" ? null : new Set(presetOf(selMode)?.nos || []);
    const ctrOn = ctrSel && inListTab();   // カウンター検索は一覧タブだけ（2026-12-14）
    ORDER = d.monsters.map((m, i) => i).filter(i => (!pset || pset.has(d.monsters[i].no)) && (!ctrOn || ctrTags(d.monsters[i]).has(ctrSel))).sort(   /* 2026-11-28 ユーザー指定: 1 体ずつに全員（前はボス・イベント戦の敵 nos だけ。画像が全 218 体そろったため） */(a, b) => sortCmp(d.monsters[a], d.monsters[b], keys));
    const html = ORDER.map((mi, p) => `<option value="${p}">${String(d.monsters[mi].no).padStart(3, "0")} ${esc(d.monsters[mi].name)}</option>`).join("");
    $("mon").innerHTML = $("mon2").innerHTML = html;
    if (!monW) {   // すべての敵の名前を入れた選択欄の幅を一度だけ測って、両方の選択欄の最小幅にする
      const t = document.createElement("select"); t.className = $("mon").className; t.style.cssText = "position:absolute;visibility:hidden;left:-9999px";
      t.innerHTML = d.monsters.map(mm => `<option>${String(mm.no).padStart(3, "0")} ${esc(mm.name)}</option>`).join(""); document.body.appendChild(t);
      monW = t.offsetWidth; t.remove();
      $("mon").style.minWidth = $("mon2").style.minWidth = monW + "px";
    }
    return keepNo;
  };
  buildOrder();
  // 並び順の窓（#sortDlg）は 2026-11-28 ユーザー指定で廃止。並び順のプルダウン（#sortby）と 出す敵のチェック（#sm-boss・#sm-forced）を選択欄の横に置いた
  // 一覧 (全画面)（2026-11-28 ユーザー指定）: 敵の名前を画面いっぱいに段組みで並べ、押すとその敵を開く。並び・絞り込みは選択欄（ORDER）と同じ。
  // 段は上から下へ（CSS の columns）。広い画面で 7 段、狭いと減らす。× ・Esc・名前を押すと閉じる
  // 2026-11-28 ユーザー指定: モーダルにしない（右端の 行・列の表示/非表示 ボタンと窓を手前に出し、開いたままチェックやプルダウンを操作できるように）。
  // 窓の外の 入力欄・ラベル・ボタン・ほかの窓 以外（空いた所）を押すと閉じる。Esc でも閉じる。並び・絞り込みを変えたら中身を描き直す
  const monAllFill = () => {
    $("monAllList").innerHTML = `<div class="cols">` + ORDER.map((mi, p) => `<button type="button" data-p="${p}"${p === cur ? ' class="on"' : ""}>${String(D.monsters[mi].no).padStart(3, "0")} ${esc(D.monsters[mi].name)}</button>`).join("") + `</div>`;
    $("monAllN").textContent = `（${ORDER.length} 体）`;
  };
  $("monAllBtn").onclick = () => {
    const d = $("monAll");
    if (d.open) { d.close(); return; }
    { const cs = getComputedStyle($("sortby")); $("monAllSort").style.fontSize = cs.fontSize; $("monAllSort").style.height = cs.height; }   // バーの並び順と同じ大きさ（2026-12-14）
    monAllFill(); d.show();
    const on = $("monAllList").querySelector(".on"); if (on) { on.scrollIntoView({block: "nearest"}); on.focus(); }
  };
  document.addEventListener("click", e => {
    const d = $("monAll");
    if (!d.open || d.contains(e.target) || e.target.closest("input, label, select, button, a, dialog, #sideBtns")) return;
    d.close();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && $("monAll").open) $("monAll").close(); });
  $("monAllList").onclick = e => { const b = e.target.closest("button[data-p]"); if (!b) return; $("monAll").close(); show(Number(b.dataset.p)); };
  $("monAll").querySelector(".pop-x").onclick = () => $("monAll").close();

  // 出す敵（敵プリセット）や並び順が変わったとき
  const selChanged = () => {
    try { localStorage.setItem(SEL_KEY, JSON.stringify({mode: selMode, by: selBy, ctr: ctrSel})); } catch (e) {}
    const keepNo = buildOrder();
    list();
    show(Math.max(0, ORDER.findIndex(mi => mkey(d.monsters[mi]) === keepNo)));
    if ($("monAll").open) monAllFill();   // すべての敵一覧が開いていれば描き直す
    ctrFill();
  };
  // カウンター検索のプルダウン: 敵プリセットで絞った敵の中の数（2026-12-14 ユーザー指定）
  const ctrFill = () => {
    const pset = selMode === "all" ? null : new Set(presetOf(selMode)?.nos || []);
    const ms = d.monsters.filter(mm => !pset || pset.has(mm.no)), cnt = new Map();
    for (const mm of ms) for (const t of ctrTags(mm)) cnt.set(t, (cnt.get(t) ?? 0) + 1);
    const all = [...new Set([...d.monsters.flatMap(mm => [...ctrTags(mm)])])];
    const rank = t => { const i = CTR_FIRST.indexOf(t); return i >= 0 ? i : ctrNum(t) >= 0 ? 1000 : 500; };
    all.sort((a, b) => rank(a) - rank(b) || ctrNum(a) - ctrNum(b) || a.localeCompare(b, "ja"));
    $("ctrSel").innerHTML = `<option value="">指定なし</option>` + all.map(t => `<option value="${esc(t)}"${cnt.get(t) ? "" : " disabled"}>${esc(t)} (${cnt.get(t) ?? 0}体)</option>`).join("");
    $("ctrSel").value = all.includes(ctrSel) ? ctrSel : "";
    $("ctrSel").classList.toggle("on", !!$("ctrSel").value);   // 選んでいるときは紫の背景（2026-12-15 ユーザー指定）
  };
  $("ctrSel").onchange = () => { ctrSel = $("ctrSel").value; selChanged(); };
  onTab = () => selChanged();
  ctrFill();
  // ---- 敵プリセットのプルダウン（自前。右クリックのメニューを出すため）----
  const presetLabel = () => { $("presetBtn").textContent = selMode === "all" ? "すべての敵" : presetOf(selMode)?.name ?? "すべての敵"; };   // 「敵プリセット :」は前の固定の文言（2026-12-14）
  const menuClose = () => { $("presetMenu").hidden = true; $("presetCtx").hidden = true; };
  const menuDraw = () => {
    $("presetMenu").innerHTML = [`<button type="button" data-id="all"${selMode === "all" ? ' class="on"' : ""}>すべての敵</button>`,
      ...presets.map(p => `<button type="button" data-id="${esc(p.id)}"${selMode === p.id ? ' class="on"' : ""}>${esc(p.name)}</button>`),
      `<button type="button" data-id="__new" class="pnew">(新規作成)</button>`,
      // 版別の3項目は新規作成より下（2026-12-17 ユーザー指定）
      ...VER_PRESETS.map(p => `<button type="button" data-id="${esc(p.id)}" class="pver${selMode === p.id ? " on" : ""}">${esc(p.name)}</button>`)].join("");
  };
  presetLabel();
  $("presetBtn").onclick = e => { e.stopPropagation(); if (!$("presetMenu").hidden) { menuClose(); return; } menuDraw(); const r = $("presetBtn").getBoundingClientRect(), pm = $("presetMenu"); pm.hidden = false; pm.style.left = r.left + "px"; pm.style.top = (r.bottom + 2) + "px"; $("presetCtx").hidden = true; };   // 枠に切られないよう画面に固定して出す
  $("presetMenu").onclick = e => {
    const b = e.target.closest("button[data-id]"); if (!b) return;
    menuClose();
    if (b.dataset.id === "__new") { presetEdit(null); return; }
    selMode = b.dataset.id;
    const vp = VER_PRESETS.find(p => p.id === selMode);
    if (vp?.ver && vp.ver !== VER) { try { localStorage.setItem(SEL_KEY, JSON.stringify({mode: selMode, by: selBy, ctr: ctrSel})); } catch (e) {} setVer(vp.ver); return; }
    presetLabel(); selChanged();
  };
  let ctxId = null;
  $("presetMenu").oncontextmenu = e => {   // 右クリック: すべての敵・(新規作成) 以外で 名前を変更 / 編集 / 削除
    const b = e.target.closest("button[data-id]"); e.preventDefault();
    if (!b || b.dataset.id === "all" || b.dataset.id === "__new" || b.dataset.id.startsWith("v:")) { $("presetCtx").hidden = true; return; }
    ctxId = b.dataset.id;
    const c = $("presetCtx"), r = b.getBoundingClientRect(), w = $("presetWrap").getBoundingClientRect();
    c.hidden = false; c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px";
  };
  $("presetCtx").onclick = e => {
    const b = e.target.closest("button[data-act]"); if (!b) return;
    const p = presetOf(ctxId); menuClose(); if (!p) return;
    if (b.dataset.act === "rename") {
      const n = prompt("プリセットの名前", p.name); if (n == null || !n.trim()) return;
      p.name = n.trim(); presetSave(); presetLabel();
    } else if (b.dataset.act === "edit") presetEdit(p);
    else if (b.dataset.act === "del") {
      if (!confirm(`「${p.name}」を削除しますか？`)) return;
      presets = presets.filter(q => q !== p); presetSave();
      if (selMode === p.id) { selMode = "all"; presetLabel(); selChanged(); }
    }
  };
  document.addEventListener("click", e => { if (!e.target.closest("#presetWrap")) menuClose(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") menuClose(); });
  addEventListener("scroll", menuClose, true); addEventListener("resize", menuClose);   // 画面に固定して出しているので、動いたら閉じる
  // 編集の窓: 名前と、出す敵のチェック（ID 順。名前で絞り込める）。p = null なら新規作成
  let editing = null;
  function presetEdit(p) {
    editing = p;
    $("peTitle").textContent = p ? "敵プリセットの編集" : "敵プリセットの新規作成";
    $("peName").value = p ? p.name : "";
    $("peFind").value = "";
    const on = new Set(p ? p.nos : []);
    const seen = new Set();
    $("peList").innerHTML = d.monsters.map(mm => ({no: mm.no, name: mm.part ? mm.name.replace(/[12]$/, "") : mm.name})).filter(x => !seen.has(x.no) && seen.add(x.no))
      .sort((a, b) => a.no - b.no)
      .map(x => `<label data-n="${esc(x.name)}"><input type="checkbox" data-no="${x.no}"${on.has(x.no) ? " checked" : ""}> ${String(x.no).padStart(3, "0")} ${esc(x.name)}</label>`).join("");
    peCount(); $("presetDlg").showModal(); $("peName").focus();
  }
  const peCount = () => { $("peN").textContent = `（${$("peList").querySelectorAll("input:checked").length} 体）`; };
  $("peList").onchange = peCount;
  $("peFind").oninput = () => { const q = $("peFind").value.trim(); $("peList").querySelectorAll("label").forEach(l => l.hidden = !!q && !l.dataset.n.includes(q)); };
  $("peNone").onclick = () => { $("peList").querySelectorAll("input").forEach(x => x.checked = false); peCount(); };
  $("peCancel").onclick = () => $("presetDlg").close();
  $("peSave").onclick = () => {
    const name = $("peName").value.trim(); if (!name) { $("peName").focus(); return; }
    const sel = [...$("peList").querySelectorAll("input:checked")].map(x => Number(x.dataset.no));
    if (editing) { editing.name = name; editing.nos = sel; }
    else { editing = {id: "p" + Date.now().toString(36), name, nos: sel}; presets.push(editing); }
    presetSave(); $("presetDlg").close();
    selMode = editing.id; presetLabel(); selChanged();
  };
  // すべての敵一覧の見出しの並び順（#sortby と同じ。2026-11-30 ユーザー指定）
  $("monAllSort").innerHTML = $("sortby").innerHTML; $("monAllSort").value = selBy;
  $("monAllSort").onchange = () => { selBy = $("monAllSort").value; $("sortby").value = selBy; selChanged(); };
  $("sortby").onchange = () => { selBy = $("sortby").value; $("monAllSort").value = selBy; selChanged(); };
  [].forEach(el => el.onchange = () => {   // 前の 優先度1～3 の処理（使わない）
    const keepNo = buildOrder();
    list();
    show(Math.max(0, ORDER.findIndex(mi => mkey(d.monsters[mi]) === keepNo)));
  });
  // 行動の表の見出しの右にも同じ選択欄と ◀ ▶（mon2・prev2・next2。2026-11-04 ユーザー指示）
  $("mon").onchange = e => show(Number(e.target.value));
  $("psel").onchange = () => { viewSave("psel", $("psel").value); params(D.monsters[ORDER[cur]]); fitPic(); };
  $("pose").onchange = () => { picWant = $("pose").value; viewSave("pose", picWant); picture(D.monsters[ORDER[cur]]); };
  // 2 つのプルダウンの ◀ ▶: 前後の項目へ（端は回り込む。モンスター選択の ◀ ▶ と同じ。2026-11-04 ユーザー指定）
  const step = (id, d) => { const s = $(id), n = s.options.length; s.selectedIndex = (s.selectedIndex + d + n) % n; s.dispatchEvent(new Event("change")); };
  $("psel-prev").onclick = () => step("psel", -1); $("psel-next").onclick = () => step("psel", 1);
  $("pose-prev").onclick = () => step("pose", -1); $("pose-next").onclick = () => step("pose", 1);
  // 画像枠のみホイールで姿勢を切り替える（2026-12-19 ユーザー指定）
  $("picpane").addEventListener("wheel", ev => {
    if (ev.ctrlKey || !ev.deltaY) return;
    ev.preventDefault();
    step("pose", Math.sign(ev.deltaY));
  }, { passive: false });
  // 画像の枠をクリックすると、いまの姿勢の画像を大きく出す窓を開く（拡大率のプルダウン・画像を保存）
  $("pic").onclick = () => openPop();   // 画像なしでも開く（2026-12-14 ユーザー指定）
  $("pop-scale").onchange = popScale;
  $("pop-pose").innerHTML = `<option value="all">すべて表示</option>` + $("pose").innerHTML;   // 先頭に すべて表示（2026-11-28）   // 窓の姿勢のプルダウンは画像の枠のものと同じ項目。選ぶと画像の枠の姿勢も変わる
  $("pop-pose").onchange = () => { if ($("pop-pose").value !== "all") { $("pose").value = $("pop-pose").value; $("pose").dispatchEvent(new Event("change")); } popLoad(); };
  $("pop-pose-prev").onclick = () => step("pop-pose", -1); $("pop-pose-next").onclick = () => step("pop-pose", 1);
  $("pop-scale-prev").onclick = () => step("pop-scale", -1); $("pop-scale-next").onclick = () => step("pop-scale", 1);
  $("pop-save").onclick = popSave;
  // 区分名の表示/非表示（2026-12-15 ユーザー指定）。ハイライトあり = 区分名を出す（初め）、押すとハイライトと区分名が消える。localStorage tod2mon_popcap_v1
  const capSet = on => { $("pop-cap").classList.toggle("on", on); $("pop-all").classList.toggle("nocap", !on); try { localStorage.setItem("tod2mon_popcap_v1", on ? "1" : "0"); } catch (e) {} };
  try { capSet(localStorage.getItem("tod2mon_popcap_v1") !== "0"); } catch (e) { capSet(true); }
  $("pop-cap").onclick = () => capSet(!$("pop-cap").classList.contains("on"));
  $("pop-close").onclick = closePop;
  $("picpop").onclick = e => { if (e.target === $("picpop")) closePop(); };
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("picpop").hidden) closePop(); });
  window.addEventListener("resize", fitPic);
  $("t-pat").addEventListener("mouseover", ev => {
    if (showActionColumnTip(ev)) return;
    const td = ev.target.closest("td"), tip = $("backtip");
    const ths = td ? [...td.closest("table").querySelectorAll("thead th")].map(t => t.textContent) : [];
    if (td && td.querySelector(".act-noname")) showTip(td, [], ACT_NONAME_TIP);   // 行動名が番号のまま（2026-11-28）
    else if (td && td.cellIndex === ths.indexOf("条件") && showModeTip(td)) return;
    else if (tip) tip.hidden = true;
  });
  $("t-pat").addEventListener("mouseleave", ev => { if (intoTip(ev)) return; const tip = $("backtip"); if (tip) tip.hidden = true; });
  for (const box of [$("t-act"), $("actionResults")]) {
    box.addEventListener("mouseover", ev => {
      if (showActionColumnTip(ev)) return;
      const td = ev.target.closest("td"), tip = $("backtip");
      if (td && td.querySelector(".act-noname")) showTip(td, [], ACT_NONAME_TIP);   // 2026-12-16: 上の表と同じ
      else if (tip) tip.hidden = true;
    });
    box.addEventListener("mouseleave", ev => { if (intoTip(ev)) return; const tip = $("backtip"); if (tip) tip.hidden = true; });
  }
  for (const id of ["psortby", "pstate", "pvoice", "pcounter", "pnoncounter", "ponce", "pdead", "palone", "pothers", "pnotstate", "psp", "pbattle"]) $(id).onchange = () => { $("t-pat").innerHTML = patTable(D.monsters[ORDER[cur]]); }
  // 難易度は長停止（パラメータ欄）と短停止（行動の表）にも効く
  $("pdiff").onchange = () => { viewSave("diff", $("pdiff").value); $("pdiff3").value = $("pdiff2").value = $("ldiff").value = $("pdiff").value; list(); /* 一覧の難易度もそろえる（2026-11-28） */ const m = D.monsters[ORDER[cur]]; $("t-pat").innerHTML = patTable(m); $("t-act").innerHTML = actTable(m); params(m); fitPic(); };
  $("prev").onclick = () => show(cur - 1);
  // 攻撃行動一覧の見出しの ◀ ▶・選択欄・難易度: 上の表の高さが変わってもボタンが画面の同じ位置に残るように、ずれた分だけページをスクロールする（2026-11-25 ユーザー指定。連打用）
  const keepAt = (el, fn) => { const y = el.getBoundingClientRect().top; fn(); const dy = el.getBoundingClientRect().top - y; if (dy) window.scrollBy(0, dy); };
  $("prev2").onclick = e => keepAt(e.currentTarget, () => show(cur - 1));
  // 攻撃行動一覧の見出しの難易度（pdiff2・◀ ▶）は行動パターン一覧の難易度指定（pdiff）と同じ値にそろえる（2026-11-05 ユーザー指定。端は回り込む）
  $("pdiff2").innerHTML = $("pdiff").innerHTML;
  $("pdiff2").value = $("pdiff").value;
  $("mon2").onchange = e => keepAt(e.target, () => show(Number(e.target.value)));
  $("pdiff2").onchange = e => keepAt(e.target, () => { $("pdiff").value = $("pdiff2").value; $("pdiff").dispatchEvent(new Event("change")); });
  $("pdiff2-prev").onclick = () => step("pdiff2", -1); $("pdiff2-next").onclick = () => step("pdiff2", 1);
  // 行動パターン一覧の見出しの難易度（2026-12-15 ユーザー指定）。pdiff と同じ値
  $("pdiff3").innerHTML = $("pdiff").innerHTML; $("pdiff3").value = $("pdiff").value;
  $("pdiff3").onchange = e => keepAt(e.target, () => { $("pdiff").value = $("pdiff3").value; $("pdiff").dispatchEvent(new Event("change")); });
  $("pdiff3-prev").onclick = () => step("pdiff3", -1); $("pdiff3-next").onclick = () => step("pdiff3", 1);
  // 一覧の上部の難易度（2026-11-28 ユーザー指定）。行動パターン一覧の難易度指定（pdiff）と同じ値
  $("ldiff").innerHTML = $("pdiff").innerHTML; $("ldiff").value = $("pdiff").value;
  $("ldiff").onchange = () => { $("pdiff").value = $("ldiff").value; $("pdiff").dispatchEvent(new Event("change")); };
  $("ldiff-prev").onclick = () => step("ldiff", -1); $("ldiff-next").onclick = () => step("ldiff", 1);
  $("next").onclick = () => show(cur + 1);
  $("next2").onclick = e => keepAt(e.currentTarget, () => show(cur + 1));
  document.querySelectorAll("nav.tabs button").forEach(b => b.onclick = () => tab(b.dataset.tab));
  list();
  // URL の #番号 でその敵を開く（例: #35）
  // #35 のように番号だけなら、その番号の最初の項目（エルレインは 1）
  const hashPos = () => { const h = location.hash.slice(1); const p = ORDER.findIndex(mi => mkey(d.monsters[mi]) === h); return p >= 0 ? p : ORDER.findIndex(mi => String(d.monsters[mi].no) === h); };
  const fromHash = () => {
    const p = hashPos();
    if (p >= 0 && p !== cur) show(p);
  };
  window.addEventListener("hashchange", fromHash);
  const first = hashPos();
  // # がなければオウルベア（No.41）から開く（2026-11-28 ユーザー指定。前は並びの先頭）
  const owl = ORDER.findIndex(mi => d.monsters[mi].no === 51);   // 2026-11-28 ユーザー指定でガルム（No.51）に変更（前はオウルベア No.41）
  // URL に #番号 があればその敵を優先し、なければ前に開いていた敵（2026-12-24 ユーザー指定）
  const last = ORDER.findIndex(mi => mkey(d.monsters[mi]) === VIEW.mon);
  show(first >= 0 ? first : last >= 0 ? last : Math.max(0, owl));
  if (reloadSearch) tab("search");
});

// 行動パターン一覧・攻撃行動一覧の「縦に畳む」と「縦幅を縮める」（2026-11-20 ユーザー指定。calc-console-ui の雛形の一部を移したもの）
// - 右上の ∧ で畳む（.win-head の行だけ残る）。もう一度押すと広げる（広げたときは縮めた高さも解除＝雛形と同じ）
// - ホイール: 上下幅が最大のときはページ。縮めているときはウィンドウ内で、一番上・一番下まで行ったらページをスクロール（閉じ込めない。2026-11-20 ユーザー指定）
// - 枠の下端（上下 5px）をドラッグすると表の部分（.win-body）の高さを 1px 単位で縮める・戻す。縮めた中はホイールでスクロール、表の見出しの行は上に残る
// - 続きがあるときは下端に帯（横線と矢印）。畳んだ状態・縮めた高さは localStorage（tod2mon_win_v1）に保存
(() => {
  const KEY = "tod2mon_win_v1";
  const FOLD_SVG = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10l4.5-4.5 4.5 4.5"/></svg>';
  const MORE_SVG = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="10"><path d="M10 0v18.5"/><path d="M5.5 13l4.5 6 4.5-6"/></svg>';
  let st = {};
  try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { st = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  document.querySelectorAll(".panel.win").forEach(win => {
    const k = win.dataset.win, body = win.querySelector(".win-body"), s = st[k] || (st[k] = {});
    const btns = win.querySelector(".win-btns");
    btns.innerHTML = `<button type="button" class="wb wb-fold">${FOLD_SVG}</button>`;
    const fb = btns.firstChild;
    // 表のない枠（行の表示/非表示・列の表示/非表示）は畳むだけ
    if (!body) {
      const apply0 = () => { win.classList.toggle("folded", !!s.folded); const t = s.folded ? "ウィンドウを広げる" : "ウィンドウを縦に畳む"; fb.title = t; fb.setAttribute("aria-label", t); };
      fb.onclick = () => { s.folded = !s.folded; save(); apply0(); };
      apply0();
      return;
    }
    const band = document.createElement("div");
    band.className = "more-band";
    band.innerHTML = `<div class="more-line"></div><div class="more-ic">${MORE_SVG}</div>`;
    const edge = document.createElement("div");
    edge.className = "win-edge";
    edge.title = "ドラッグで縦幅を縮める・戻す";
    win.append(band, edge);
    const more = () => {
      const can = body.classList.contains("shrunk") && body.scrollHeight > body.clientHeight + 1;   // ウィンドウ内で縦にスクロールできるか
      body.classList.toggle("can-scroll", can);
      win.classList.toggle("more-on", can && body.scrollTop + body.clientHeight < body.scrollHeight - 1);
    };
    const apply = () => {
      win.classList.toggle("folded", !!s.folded);
      const t = s.folded ? "ウィンドウを広げる" : "ウィンドウを縦に畳む";
      fb.title = t; fb.setAttribute("aria-label", t);
      body.style.maxHeight = s.h ? s.h + "px" : "";
      body.classList.toggle("shrunk", !!s.h);
      more();
    };
    fb.onclick = () => { s.folded = !s.folded; if (!s.folded) delete s.h; save(); apply(); };
    body.addEventListener("scroll", more);
    new MutationObserver(more).observe(body, {childList: true, subtree: true});
    window.addEventListener("resize", more);
    // 下端のドラッグ: 最小は表の見出しの行 + 1 行ぶんくらい（60px）、最大は中身の高さ（そこまで戻すと縮めていない状態）
    edge.addEventListener("pointerdown", ev => {
      ev.preventDefault();
      const sy = ev.clientY, h0 = body.clientHeight, nat = body.scrollHeight;
      document.body.classList.add("edge-resize");
      const mv = e => {
        const h = Math.max(Math.min(60, nat), Math.min(nat, h0 + e.clientY - sy));
        if (h >= nat - 0.5) delete s.h; else s.h = Math.round(h);
        apply();
      };
      const up = () => { document.body.classList.remove("edge-resize"); removeEventListener("pointermove", mv); removeEventListener("pointerup", up); save(); };
      addEventListener("pointermove", mv); addEventListener("pointerup", up);
    });
    apply();
  });
})();

// 「列の表示/非表示」（2026-11-20 ユーザー指定）。[チェックボックスの文言, 表の見出し]。チェックを外すとその列を隠す。
// 行動パターン一覧（PCOLS、localStorage tod2mon_pcol_v1）と、線の下に攻撃行動一覧（ACOLS、tod2mon_acol_v1。2026-11-25 ユーザー指定。属性・行動名はいつも出す）
const PCOLS = [["優先順", "優先順"], ["ID", "ID"], ["選択条件", "条件"], ["接敵範囲", "接敵範囲"], ["必要TP", "必要TP"]];
const ACTION_ORDER = ["行動ID", "スクリプト番号", "アニメ番号", "行動名", "種別",
  TGT_COL, "接敵範囲", APPROACH_COL, "短停止", "全体F", "発生F", "行動付属鋼体", "派生攻撃", BACK_COL,
  "属性", "命中補正", "威力倍率", "状態異常の付与", "詠唱時間", "必要TP"];
const ACOLS = ACTION_ORDER.filter(h => h !== "行動名" && h !== "属性").map(h => [h, h]);
// 一覧の表の列（LCOLS、tod2mon_lcol_v1。2026-11-25 ユーザー指定。一覧を開いているときの 列の表示/非表示 に出る）
// 2026-11-28 ユーザー指定: 画像・空欄の数（データ）・棒立ち鋼体 を外し、パラメータ欄の 4 つのまとまりを足した。まとまりは横線で区切り、
// まとまりごとに全項目をまとめて切り替えるチェックボックスと、項目ごとのチェックボックスを出す
const LIST_GROUPS = [
  {name: "基礎ステータス①", items: PARAMS.status[0]}, {name: "基礎ステータス②", items: PARAMS.status[1]},
  {name: "耐性関連①", items: PARAMS.res[0]}, {name: "耐性関連②", items: PARAMS.res[1]},
  // 行動関連（2026-11-28 ユーザー指定の短縮名。長停止：SB中 は指定になかったので入れない）
  // 一覧は左上の並べ替えにかかわらず長停止を先頭、後退を最後にする（2026-12-19 ユーザー指定）
  {name: "行動関連", items: [
    ["長停止(最短)", m => waitEnd(m, 0), "k-wait", "長停止(最短)"],
    PARAMS.act[0].find(r => r?.[3] === "長停止(最長)"),
    ["長停止(幅)", m => { const r = wait1(m, false); if (!r) return ""; const [lo, hi] = r.split("～").map(Number); return `${hi - lo}F`; }, "k-wait", "長停止(幅)"],
    ...PARAMS.act[0].filter(r => r?.[3] && r[3] !== "長停止(最長)" && r[3] !== "後歩きa"),
    PARAMS.act[0].find(r => r?.[3] === "後歩きa"),
  ]},
];
const listHead = r => r[3] || r[0];
const LCOLS = ["No", "名前", "パターン数", "行動数"].map(x => [x, x]);
// 既定で隠す列（保存がないとき。2026-11-28 ユーザーの Edge の保存（tod2mon_lcol_v1）から: 行動数・基礎ステータス①②・耐性関連①。行動関連は出す）
LCOLS.defHide = Object.fromEntries(["行動数", "SP回復", "TP回復", "SP軽減", "TP軽減", "EXP", "ガルド", "地耐性", "水耐性", "火耐性", "風耐性", "光耐性", "闇耐性", "Lv", "幸運", "防御回数", "無耐性", "武耐性", "気絶耐性", "種族", "防御", "特殊抵抗", "防御軽減", "前歩", "後歩", "走", "行動参照数", "命中補正値", "オートガードSP", "仰反時SP増減", "命中"].map(l => [l, true]));   // 2026-11-28 ユーザーの Edge の保存（3 回目）
LCOLS.groups = LIST_GROUPS.map(g => ({name: g.name, cols: g.items.map(r => [listHead(r), listHead(r)])}));
[[PCOLS, "tod2mon_pcol_v1", "pcols", "t-pat"], [ACOLS, "tod2mon_acol_v1", "acols", "t-act"], [LCOLS, "tod2mon_lcol_v1", "lcols", "list"]].forEach(([COLS, KEY, boxId, tId]) => {
  let hide = {};
  try { hide = JSON.parse(localStorage.getItem(KEY)) || COLS.defHide || {}; } catch (e) { hide = {}; }
  // 旧列名で保存された非表示設定を引き継ぐ（2026-12-17 ユーザー指定）
  if (COLS === ACOLS) for (const key of ["全体f", "発生f"]) {
    if (hide[key]) hide[key.toUpperCase()] = true;
    delete hide[key];
  }
  if (COLS === ACOLS || COLS === PCOLS) {
    for (const [old, name] of [["距離制限", "接敵範囲"], ["接敵の手段", APPROACH_COL], ["後退の手段", BACK_COL]]) {
      if (hide[old]) hide[name] ??= true;
      delete hide[old];
    }
  }
  if (COLS === ACOLS && hide["TP"]) {
    hide["必要TP"] ??= true;
    delete hide["TP"];
  }
  if (COLS === ACOLS) for (const old of ["タゲ選択", "特殊タゲ"]) {
    if (hide[old]) hide[TGT_COL] ??= true;
    delete hide[old];
  }
  if (COLS === LCOLS && hide["後歩きA"]) {
    hide["後歩きa"] = true;
    delete hide["後歩きA"];
  }
  const box = document.getElementById(boxId), tp = document.getElementById(tId);
  if (!box || !tp) return;
  const ALL = [...COLS, ...(COLS.groups || []).flatMap(g => g.cols)];   // まとまりの項目も含めた全部（番号 data-i はこの並び）
  const cb = (l, i) => `<label><input type="checkbox" data-i="${i}" autocomplete="off"${hide[l] ? "" : " checked"}> ${esc(l)}</label>`;
  let n0 = COLS.length;
  box.innerHTML = `<div class="pcolgrid">${COLS.map(([l], i) => cb(l, i)).join("")}</div>` + (COLS.groups || []).map((g, gi) => {
    const h = `<hr class="pop-hr"><label class="pop-sub pgrp"><input type="checkbox" data-g="${gi}" autocomplete="off"> ${esc(g.name)}</label>` +
      `<div class="pcolgrid">${g.cols.map(([l], k) => cb(l, n0 + k)).join("")}</div>`;
    n0 += g.cols.length;
    return h;
  }).join("");
  // まとまりのチェックボックス: 全部出ていればチェック、一部だけなら中間の表示
  const syncGroups = () => (COLS.groups || []).forEach((g, gi) => {
    const on = g.cols.filter(([l]) => !hide[l]).length, el = box.querySelector(`input[data-g="${gi}"]`);
    el.checked = on === g.cols.length; el.indeterminate = on > 0 && on < g.cols.length;
  });
  syncGroups();
  const style = document.createElement("style");
  document.head.appendChild(style);
  // 表を描き直すたびに、隠す列の番号を見出しから求めて CSS で隠す（cellIndex は変わらないので、ホバーの窓などはそのまま動く）
  const applyCols = () => {
    const ths = [...tp.querySelectorAll("table thead th")].map(t => t.textContent);
    style.textContent = ALL.filter(([l]) => hide[l]).map(([, h]) => ths.indexOf(h)).filter(k => k >= 0)
      .map(k => `#${tId} table tr > :nth-child(${k + 1}){display:none}`).join(" ");
  };
  box.addEventListener("change", ev => {
    if (ev.target.dataset.g != null) {   // まとまりをまとめて切り替え
      COLS.groups[Number(ev.target.dataset.g)].cols.forEach(([l]) => { if (ev.target.checked) delete hide[l]; else hide[l] = true; });
      box.querySelectorAll("input[data-i]").forEach(x => x.checked = !hide[ALL[Number(x.dataset.i)][0]]);
    } else {
      const l = ALL[Number(ev.target.dataset.i)][0];
      if (ev.target.checked) delete hide[l]; else hide[l] = true;
    }
    syncGroups();
    try { localStorage.setItem(KEY, JSON.stringify(hide)); } catch (e) {}
    applyCols();
  });
  new MutationObserver(applyCols).observe(tp, {childList: true});
  applyCols();
});

// 行の表示/非表示・列の表示/非表示 のポップアップ（2026-11-25 ユーザー指定。前は常設の枠で、横幅の変更・ドラッグでの配置変更があった）。
// 画面の右端の追従ボタンで開く・閉じる。モーダルにしない。見出しをつかんで動かす。× と Esc で閉じる。
// 位置は画面の右端からの距離で決める（2026-11-25 ユーザー指定）: 1 体ずつ ⇔ 一覧 で中身の幅が変わっても右端にくっついたまま。
// 縦は 行 = 下端（右端のボタンの上に出すので、高さが変わってもボタンとの間が変わらない）、列 = 上端 を基準にする。
// 動かした位置は各自のブラウザ（localStorage tod2mon_popPos_v1 の {rowDlg: {r: 右端からの距離, v: 下端/上端からの距離}, …}）に覚える
(() => {
  const KEY = "tod2mon_popPos_v1";
  let pos = {}; try { pos = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { pos = {}; }
  // 2026-11-25 より前の形（[left, top] の配列）は捨てる。残っていると Object.assign で r・v が配列に付いて JSON に残らず、動かした位置が保存されなかった（2026-11-28 に Edge の保存データで判明）
  ["rowDlg", "colDlg"].forEach(id => { if (Array.isArray(pos[id])) delete pos[id]; else if (pos[id] && typeof pos[id].r === "number" && !pos[id].top) { delete pos[id].r; delete pos[id].v; } });   // 2026-11-28 に上端基準へ変えたので、印（top）のない前の位置は捨てる
  // 既定の大きさ（2026-11-28 ユーザーの Edge の保存から。1 体ずつのときの横幅）
  const POP_DEF_POS = {colDlg: {r: 0, v: 318}};   // 行の窓の既定（下端から 669px）は上端基準にしたので外した（右端のボタンの上）   // 既定の位置（ユーザーが窓を置き直したら Edge の保存から入れる。空なら右端のボタン基準）
  const POP_DEF_SIZE = {rowDlg: {one: {w: 440}, all: {w: 371, h: 140}}, colDlg: {one: {w: 441}, all: {w: 371}}};   // 2026-11-28 2 回目の Edge の保存
  // 画面の幅・高さはスクロールバーを除いた分（right・bottom の基準と同じ）
  const VW = () => document.documentElement.clientWidth, VH = () => document.documentElement.clientHeight;
  const place = (d, bottom, r, v) => {   // r = 右端からの距離、v = 下端（bottom）/上端からの距離。はみ出さないように詰める
    const w = d.offsetWidth, h = d.offsetHeight;
    r = Math.max(0, Math.min(VW() - w, r)); v = Math.max(0, Math.min(VH() - Math.min(h, VH()), v));   // 窓全体を画面に収める（2026-11-28。前は 60px 見えていればよく、下端基準の行の窓が画面の低いブラウザで上にはみ出した）
    d.style.left = "auto"; d.style.right = r + "px";
    if (bottom) { d.style.top = "auto"; d.style.bottom = v + "px"; } else { d.style.bottom = "auto"; d.style.top = v + "px"; }
    return {r, v};
  };
  [["rowDlg", "rowBtn"], ["colDlg", "colBtn"]].forEach(([id, bid], k) => {
    const d = document.getElementById(id), btn = document.getElementById(bid), h = d.querySelector("h3"), bottom = false;   // 2026-11-28 ユーザー指定: 行の窓も上端基準（前は下端基準で、画面の低いブラウザや 1 体ずつ で上にはみ出した）
    const cur = () => { const b = d.getBoundingClientRect(); return {r: VW() - b.right, v: bottom ? VH() - b.bottom : b.top}; };
    btn.onclick = () => {
      if (d.open) { d.close(); return; }
      d.show();   // 2 つ同時にも開ける（2026-11-25 ユーザー指定。いちど同時に開かないようにしたのを戻した）
      // 2026-11-28 ユーザー指定: 閉じて開き直したときは、前に開いていた位置（動かした位置。pos[id].r・v）で開く。まだ動かしていなければ初めの位置
      applySize();
      if (pos[id] && typeof pos[id].r === "number") place(d, bottom, pos[id].r, pos[id].v);
      else if (POP_DEF_POS[id]) place(d, bottom, POP_DEF_POS[id].r, POP_DEF_POS[id].v);
      else {   // 初めの位置（2026-11-25 ユーザー指定）: 画面の右端にそろえ、行 = 右端のボタンの並びのすぐ上、列 = 列のボタンのすぐ下
        const s = document.getElementById("sideBtns").getBoundingClientRect(), b = btn.getBoundingClientRect();
        // ボタンをドラッグで上下に動かせるので（2026-11-28）、入らない側には出さない: 行は上に入らなければボタンの並びの下、列は下に入らなければボタンの上
        applySize();   // 覚えた横幅で高さが変わるので、先に大きさを決めてから高さを測る
        const h = d.offsetHeight;
        if (!k) place(d, false, 6, s.top - 16 >= h ? s.top - 16 - h : s.bottom + 16);   // 行: 右端のボタンの上（入らなければ下）
        else place(d, false, 6, b.bottom + 8 + h <= VH() ? b.bottom + 8 : Math.max(0, b.top - 8 - h));
      }
    };
    d.addEventListener("close", () => btn.classList.remove("on"));
    new MutationObserver(() => btn.classList.toggle("on", d.open)).observe(d, {attributes: true, attributeFilter: ["open"]});
    d.querySelector(".pop-x").onclick = () => d.close();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(pos)); } catch (e) {} };
    const savePos = () => { const c = cur(); pos[id] = Object.assign(pos[id] || {}, {r: Math.round(c.r), v: Math.round(c.v), top: 1}); save(); };   // 位置と大きさを覚える（2026-11-28 にもう一度覚えるように戻した）
    let sx = 0, sy = 0, s0 = null, on = false;
    h.addEventListener("pointerdown", e => { if (e.target.closest(".pop-x")) return; on = true; sx = e.clientX; sy = e.clientY; s0 = cur(); h.setPointerCapture(e.pointerId); e.preventDefault(); });
    h.addEventListener("pointermove", e => { if (on) place(d, bottom, s0.r - (e.clientX - sx), bottom ? s0.v - (e.clientY - sy) : s0.v + (e.clientY - sy)); });
    h.addEventListener("pointerup", () => { if (!on) return; on = false; savePos(); });
    // 大きさ（2026-11-25 ユーザー指定）: 左端のドラッグで横幅（右端は動かない）、行 = 上端・列 = 下端のドラッグで縦幅（基準の端は動かない）。
    // ダブルクリックで中身に合わせた大きさに戻す。1 体ずつ と 一覧 で中身が違うので、大きさはそれぞれ覚える（pos[id].size.one / .all = {w, h}）。
    // 縦幅は中身の高さより大きくしない（中身が増えても決めた高さまで）
    const mode = () => document.body.classList.contains("tab-all") ? "all" : "one";
    const applySize = () => {
      const s = pos[id]?.size?.[mode()] || POP_DEF_SIZE[id]?.[mode()];   // 保存がなければ既定の大きさ
      d.style.width = s && s.w ? s.w + "px" : ""; d.style.maxWidth = s && s.w ? "none" : "";
      d.style.height = "";
      if (s && s.h) { const nat = d.offsetHeight; if (s.h < nat) d.style.height = s.h + "px"; }
    };
    const edge = (cls, axis) => {
      const el = document.createElement("div"); el.className = "pop-edge " + cls; el.title = "ドラッグで大きさを変える（ダブルクリックで元の大きさ）"; d.appendChild(el);
      el.addEventListener("dblclick", () => { pos[id] = pos[id] || {}; pos[id].size = pos[id].size || {}; pos[id].size[mode()] = {}; applySize(); save(); });   // {} = 中身に合わせる（既定の大きさも使わない）
      el.addEventListener("pointerdown", ev => {
        if (ev.button !== 0) return; ev.preventDefault(); ev.stopPropagation();
        const b = d.getBoundingClientRect(), ex = ev.clientX, ey = ev.clientY, c0 = cur();
        document.body.classList.add(axis === "x" ? "edge-x" : "edge-y");
        const mv = e => {
          pos[id] = pos[id] || {}; pos[id].size = pos[id].size || {}; const s = pos[id].size[mode()] = pos[id].size[mode()] || {};
          if (axis === "x") s.w = Math.round(Math.max(200, Math.min(VW() - c0.r, b.width - (e.clientX - ex))));
          else s.h = Math.round(Math.max(80, Math.min(VH(), b.height + (bottom ? -(e.clientY - ey) : e.clientY - ey))));
          applySize(); place(d, bottom, c0.r, c0.v);
        };
        const up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); document.body.classList.remove("edge-x", "edge-y"); savePos(); };
        addEventListener("pointermove", mv); addEventListener("pointerup", up);
      });
    };
    { const body = document.createElement("div"); body.className = "pop-body"; [...d.children].filter(c => c !== h).forEach(c => body.appendChild(c)); d.appendChild(body); }   // 見出しの下を 1 つにまとめてスクロールさせる（端のつまみがスクロールで動かないように）
    edge("pop-el", "x"); edge(bottom ? "pop-et" : "pop-eb", "y");
    new MutationObserver(() => { if (d.open) { applySize(); refit(); } }).observe(document.body, {attributes: true, attributeFilter: ["class"]});   // 1 体ずつ ⇔ 一覧 で高さが変わったら画面に収め直す（2026-11-28）
    const show0 = btn.onclick;
    btn.onclick = () => { show0(); if (d.open) { applySize(); refit(); } };
    // 中身（敵ごとのチェックボックス・1 体ずつ ⇔ 一覧）や画面の大きさが変わっても、右端・基準の端からの距離はそのままで、はみ出す分だけ詰める
    const refit = () => { if (d.open) { const c = cur(); place(d, bottom, c.r, c.v); } };
    new ResizeObserver(refit).observe(d);
    addEventListener("resize", refit);
  });
  document.addEventListener("keydown", ev => {
    if (ev.key !== "Escape") return;
    const ds = ["rowDlg", "colDlg"].map(id => document.getElementById(id)).filter(d => d.open && d.contains(document.activeElement));
    ds.forEach(d => { ev.preventDefault(); d.close(); });
  });
  try { localStorage.removeItem("tod2mon_layout_v1"); } catch (e) {}   // 前の常設の枠の並び・幅
})();

// 開発者モード（Ctrl+Alt+D。2026-11-25 ユーザーの依頼で calc-console-ui の雛形から移した）: ホバーの説明（#backtip）にポインタを乗せられ、
// 文字を選べる。クリックすると説明を丸ごとコピー（文字を選んでいるときはコピーしない）。左下に「開発者モード」。localStorage tod2mon_dev_v1
const tipHold = () => document.body.classList.contains("dev") || !!$("backtip")?.classList.contains("tscroll");   // 窓にポインタを乗せられるとき
const intoTip = ev => tipHold() && !!ev.relatedTarget?.closest?.("#backtip");
(() => {
  const KEY = "tod2mon_dev_v1";
  // 前回の状態を覚えるのはローカル版だけ。公開版は開くたびにオフ（2026-12-30 ユーザー指定）
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/.test(location.hostname);
  const badge = document.createElement("div"); badge.className = "dev-badge"; badge.textContent = "開発者モード"; badge.hidden = true;
  document.body.appendChild(badge);
  const setDev = on => {
    document.body.classList.toggle("dev", on); badge.hidden = !on;
    if (!LOCAL) return;
    try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch (e) {}
  };
  try { setDev(LOCAL && localStorage.getItem(KEY) === "1"); } catch (e) {}
  document.addEventListener("keydown", ev => {
    if (ev.ctrlKey && ev.altKey && !ev.shiftKey && ev.code === "KeyD") { ev.preventDefault(); setDev(!document.body.classList.contains("dev")); }
  });
  // 説明から出たら消す（表のセルへ戻るときは、セルの mouseover が出し直す）
  document.addEventListener("mouseout", ev => {
    const tip = ev.target.closest?.("#backtip");
    if (!tip || !tipHold() || ev.relatedTarget?.closest?.("#backtip")) return;
    if (!ev.relatedTarget?.closest?.("#t-pat, #t-act, #actionResults")) tip.hidden = true;
  });
  const flash = window.flashCopied = (x, y) => {
    const f = document.createElement("div"); f.className = "copy-flash"; f.textContent = "コピーしました";
    f.style.left = (x + 12) + "px"; f.style.top = (y - 28) + "px"; document.body.appendChild(f);
    setTimeout(() => f.remove(), 1000);
  };
  document.addEventListener("click", ev => {
    if (!document.body.classList.contains("dev")) return;
    const box = ev.target.closest?.("#backtip"); if (!box) return;
    ev.preventDefault(); ev.stopPropagation();
    const sel = getSelection();
    if (sel && !sel.isCollapsed && box.contains(sel.anchorNode)) return;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.innerText.trim()).then(() => flash(ev.clientX, ev.clientY), () => {});
  }, true);
})();

// 配色の調整（カラーピッカー。2026-11-25 ユーザーの依頼で calc-console-ui の雛形から移した。中身は雛形と同じ）。
// 開発者モード（Ctrl+Alt+D）のときだけ、画面の右端の中央に「カラーピッカー」ボタン。COLOR_ITEMS の項目の色をその場で変えて試す。
// 「決定」で localStorage（tod2mon_Colors_v2）に保存、「変更をコピー」の内容を Claude に送ると CSS に書き込む。項目はユーザーの頼みで足す
(() => {
const APP = "tod2mon_";
// { tab: "名前" } から次の tab までが 1 つのタブ（このページで足した書き方）。def = その要素がいまの敵の表にないときの初めの色（CSS の値）
const COLOR_ITEMS = [
  { tab: "背景色(全体)" },
  { name: "ページ全体1", var: "--bg" },
  { name: "ウィンドウ1", var: "--pn" },
  { name: "ウィンドウ2", var: "--pn2" },   // ボスの専用スクリプトのウィンドウ（2026-12-30 ユーザー指定）
  { name: "表の見出し", var: "--hd" },
  { name: "ホバーの説明", sel: "#backtip", prop: "background-color", def: "#1b2028" },
  { name: "入力欄・ボタン", sel: "input:not(#pkHex), select:not(#psortby, #pdiff, #psp, #pbattle), button:not(#bgDlg button, #bgBtn, nav.tabs button)", prop: "background-color", def: "#0f1115" },
  { name: "強調したプルダウン", sel: "#psortby, #pdiff, #psp, #pbattle", prop: "background-color", def: "#2c3a52" },
  { name: "枠線", var: "--ln" },
  { tab: "背景色(表の行)" },
  { name: "カウンター行動", sel: "table.f tr.p-counter:where(:not(.p-special, .p-once)) td, .lb-counter", prop: "background-color", def: "#0a1e23" },
  { name: "飛翔（黄色の行）", sel: "table.f tr.p-boss td, .lb-boss", prop: "background-color", def: "#03140a" },
  { name: "選ばれないパターン", sel: "table.f tr.p-dead td, .lb-dead", prop: "background-color", def: "#2b2d31" },
  { name: "回数限定の行動", sel: "table.f tr.p-once:where(:not(.p-special)) td, .lb-once", prop: "background-color", def: "#160926" },
  { name: "最優先の行動パターン", sel: "table.f tr.p-special td", prop: "background-color", def: "#160926" },   // 回数限定より後ろに置く（両方の行ではこちらの色。2026-12-25 ユーザー指定）
  { tab: "表の列ラベル" },   // （2026-12-19 ユーザー指定）
  { name: "⓪の列ラベル", sel: "table.f th.phase-0, #actionFilters .cap-target", prop: "background-color", def: "#49376a" },
  { name: "①の列ラベル", sel: "table.f th.phase-1, #actionFilters .cap-approach", prop: "background-color", def: "#175458" },
  { name: "②の列ラベル", sel: "table.f th.phase-2, #actionFilters .cap-short", prop: "background-color", def: "#604820" },
  { name: "③の列ラベル", sel: "table.f th.phase-3, #actionFilters .cap-branch, #actionFilters .cap-first, #actionFilters .cap-total", prop: "background-color", def: "#321f64" },   // （2026-12-20 ユーザー指定）
  { name: "④の列ラベル", sel: "table.f th.phase-4, #actionFilters .cap-retreat, #actionFilters .cap-cycle", prop: "background-color", def: "#64354d" },
  { tab: "文字色(汎用)" },
  { group: "全体" },
  { name: "通常の文字色", var: "--fg" },
  { name: "薄文字", var: "--mut" },
  { name: "一覧の並べ替えの印 ▶ (並べ替えていない列)", var: "--sortn" },   // 2026-11-28 ユーザー指定で向きごとの色
  { name: "一覧の並べ替えの印 ▲ (小さい順)", var: "--sorta" },
  { name: "一覧の並べ替えの印 ▼ (大きい順)", var: "--sortd" },
  { name: "表の見出しの文字", var: "--hdfg" },
  { name: "ページの題名", sel: "h1", prop: "color" },
  { name: "選ばれないパターンの文字", sel: "table.f tr.p-dead td", prop: "color", def: "#8a8f98" },
  { group: "上部のパラメータ" },
  { name: "長停止", sel: ".k-wait, #list th.k-wait, dl.kv .k-backt", prop: "color", def: "#aef8a1" },
  { name: "移動速度", sel: ".k-move, #list th.k-move", prop: "color", def: "#ffd966" },
  { name: "同一技補正", sel: ".k-hit, #list th.k-hit", prop: "color", def: "#f6b26b" },
  { name: "オートガード・仰け反りのSP", sel: ".k-spp, #list th.k-spp", prop: "color", def: "#76d7ea" },
  { name: "離脱(④-a) の時間", sel: "dl.kv .k-backt, #list th.k-backt", prop: "color", def: "#aef8a1" },
  { name: "エルレイン1・2で違う値", sel: ".k-ediff", prop: "color", def: "#ffd966" },
  { tab: "文字色(行動パターン表)" },
  { name: "FOE", sel: ".k-foe", prop: "color", def: "#bcff5c" },
  { name: "難易度で限定の行動・条件", sel: ".k-lim", prop: "color", def: "#bb73fc" },
  { name: "TP不足時の行動", sel: ".k-tpfb", prop: "color", def: "#df91b5" },
  { name: "HARD以上でしか見られない行動", sel: ".k-hardact", prop: "color", def: "#c58af9" },
  { name: "行動名『飛翔』", sel: ".k-actfly", prop: "color", def: "#ffd966" },
  { name: "行動名『降下』", sel: ".k-actdown", prop: "color", def: "#76d7ea" },
  { name: "回数限定 <…>", sel: ".once", prop: "color", def: "#c86e9a" },
  { name: CUTOFF_COL + ": カウンターb", sel: ".k-intr", prop: "color", def: "#fb5c5c" },
  { name: CUTOFF_COL + ": カウンターa", sel: ".k-intr2", prop: "color", def: "#b7dbff" },
  { name: CUTOFF_COL + ": 即時分岐", sel: ".k-imm", prop: "color", def: "#d695d9" },   // 2026-12-27
  { name: "必要TP: 晶術", sel: ".k-tpspell", prop: "color", def: "#ffdf47" },   // 2026-12-16 追加
  { name: "必要TP: 武器攻撃", sel: ".k-tpweap", prop: "color", def: "#df91b5" },
  { name: "離脱手段: 後歩きb", sel: ".k-backwb", prop: "color", def: "#76d7ea" },
  { name: "離脱手段: 後歩きc", sel: ".k-backbs", prop: "color", def: "#dfd55b" },
  { name: "離脱手段: 後退しない", sel: ".k-backb", prop: "color", def: "#f6b26b" },
  { name: "離脱手段: ワープ", sel: ".k-backw", prop: "color", def: "#fe66f6" },
  { tab: "文字色(条件1)" },
  { name: "HPxx", sel: ".k-hp", prop: "color", def: "#43cb07" },
  { name: "SPxx", sel: ".k-sp", prop: "color", def: "#76d7ea" },
  { name: "TPxx以上", sel: ".k-tpge", prop: "color", def: "#ffd900" },
  { name: "TPxx以下", sel: ".k-tple", prop: "color", def: "#ffd900" },
  { name: "TPxx未満", sel: ".k-tplt", prop: "color", def: "#ffd900" },
  { name: "イベントボイスON", sel: ".k-voice", prop: "color", def: "#ec5bf9" },
  // 2026-11-26 ユーザー指定で 2 項目に分けた（前は「FOEが張られて(いない/いる)」.k-foec 1 つ）
  { name: "FOEが張られていない", sel: ".k-foec0", prop: "color", def: "#c1ff68" },
  { name: "FOEが張られている", sel: ".k-foec1", prop: "color", def: "#e99bff" },
  { name: "ターゲットとの距離 ≦ xx", sel: ".k-pre", prop: "color", def: "#ec5bf9" },
  { name: "前衛モード", sel: ".k-front", prop: "color", def: "#df91b5" },
  { name: "後衛モード", sel: ".k-rear", prop: "color", def: "#76d7ea" },
  { tab: "文字色(条件2)" },
  { name: "『飛翔』", sel: ".k-fly", prop: "color", def: "#ffd966" },
  { name: "『詠唱中』", sel: ".k-casting", prop: "color", def: "#ffb366" },   // 2026-12-15 『晶術発動モーション』と分けた（前は 1 つの項目）
  { name: "『晶術発動モーション』", sel: ".k-castm", prop: "color", def: "#ffb366" },
  { name: "『攻撃モーション』", sel: ".k-atkm", prop: "color", def: "#df91b5" },
  { name: "『アイテム使用硬直』", sel: ".k-itemm", prop: "color", def: "#ffd966" },
  { name: "『仰け反り中』", sel: ".k-m-hurt", prop: "color", def: "#ececec" },
  { name: "『ダウン中』", sel: ".k-m-down", prop: "color", def: "#ececec" },
  { name: "『気絶中』", sel: ".k-m-stun", prop: "color", def: "#ececec" },
  { name: "『ガードモーション』", sel: ".k-m-guard", prop: "color", def: "#ca8eff" },
  { name: "『ジャンプ』", sel: ".k-m-jump", prop: "color", def: "#fff652" },
  { name: "『バックステップ』", sel: ".k-m-bstep", prop: "color", def: "#ffbc86" },
  { name: "回復晶術（を詠唱中）", sel: ".k-heal", prop: "color", def: "#ec5bf9" },
  { name: "ほかの晶術（を詠唱中）", sel: ".k-spellname", prop: "color", def: "#ffd966" },
  { name: "(遠) 距離 > xx", sel: ".k-dfar", prop: "color", def: "#5f96f0" },
  { name: "(近) 距離 < xx", sel: ".k-dnear", prop: "color", def: "#df9191" },
  { name: "(中)", sel: ".k-dmid", prop: "color", def: "#efdb26" },   // 2026-12-25 ユーザー指定
  { tab: "文字色(攻撃行動表)" },
  { name: "接敵手段: ダッシュa", sel: ".k-fdash", prop: "color", def: "#efb25f" },
  { name: "接敵手段: タゲの前方・後方にワープ", sel: ".k-fwarp", prop: "color", def: "#d087fe" },
  { name: "接敵手段: 前歩きb / ダッシュb", sel: ".k-fthru", prop: "color", def: "#76d7ea" },
  { name: "接敵手段: 前歩きa", sel: ".k-fwalk", prop: "color", def: "#ececec" },   // 2026-12-15 ユーザー指定で追加
  { name: "接敵手段: 前歩きc", sel: ".k-ffront", prop: "color", def: "#dfd55b" },   // 2026-12-15
  { name: "接敵範囲: 全域", sel: ".k-nolim", prop: "color", def: "#ececec" },   // 抜けていた分（2026-12-15）
  { name: "全体F: ループ", sel: ".k-loop", prop: "color", def: "#ececec" },
  { name: "行動後に後退しない", sel: ".k-fnoback", prop: "color", def: "#c58af9" },
  { name: "離脱手段: 定位置交換", sel: ".k-fswap", prop: "color", def: "#359a41" },
  { name: "ボス専用の行動付属鋼体", sel: ".boss-armor", prop: "color", def: "#ffd966" },
  { tab: "文字色(攻撃行動表2)" },   // 2026-12-15 ユーザー指定。{ col2: true } から右の列
  { name: "追加晶術", sel: ".k-faddsp", prop: "color", def: "#f583fe" },   // （2026-12-17 ユーザー指定）
  { name: "連携攻撃", sel: ".k-fchain", prop: "color", def: "#3bb0e8" },
  { name: "難易度で派生・続きの攻撃", sel: ".k-fcut", prop: "color", def: "#ba7cff" },   // （2026-12-17 ユーザー指定）
  { name: "命中したら派生攻撃", sel: ".k-fhit", prop: "color", def: "#e46d6d" },
  { name: "HPxx%以下で派生攻撃", sel: ".k-fhp", prop: "color", def: "#3bb0e8" },
  { name: "近接A（ふつうの近接）", sel: ".k-kmelee", prop: "color", def: "#e39f58" },
  { name: "近接B（晶術を撃つ近接）", sel: ".k-kspell", prop: "color", def: "#ff5b5b" },   // 前の名前「種別: 晶術を撃つ近接」
  { name: "晶術", sel: ".k-kcast", prop: "color", def: "#ffdf47" },
  { name: "特殊", sel: ".k-kspecial", prop: "color", def: "#6fe9ff" },   // 2026-12-15 追加
  { name: "ガード", sel: ".k-kguard", prop: "color", def: "#ca8eff" },   // 2026-12-16 追加
  { col2: true },
  { name: "\"なし\" の色", sel: ".k-none", prop: "color", def: "#acacac" },
  { name: "\"ー\" の色", sel: ".k-dash", prop: "color", def: "#ececec" },
  { name: "発生F：20～26", sel: ".k-hf20", prop: "color", def: "#e8dd1d" },
  { name: "発生F：14～19", sel: ".k-hf14", prop: "color", def: "#f09836" },
  { name: "発生F：13以下", sel: ".k-hf13", prop: "color", def: "#e848e8" },
  { name: "無敵時間", sel: ".k-invincible", prop: "color", def: "#b498df" },   // （2026-12-20 ユーザー指定）
  { name: "版固有の処理: 青文字の注記", sel: ".bp-psp-note", prop: "color", def: "#3bb0e8" },
  { tab: "文字色(耐性関連1)" },   // 耐性関連パラメータの左の列（項目名と値。2026-11-25 ユーザー指定）
  { name: "種族", sel: "dl.kv .k-r-race, #list th.k-r-race", prop: "color", def: "#14a7ff" },
  { name: "地耐性", sel: "dl.kv .k-r-earth, #list th.k-r-earth, span.k-el.k-r-earth", prop: "color", def: "#cd8f0a" },
  { name: "水耐性", sel: "dl.kv .k-r-water, #list th.k-r-water, span.k-el.k-r-water", prop: "color", def: "#66c4ff" },
  { name: "火耐性", sel: "dl.kv .k-r-fire, #list th.k-r-fire, span.k-el.k-r-fire", prop: "color", def: "#f85994" },
  { name: "風耐性", sel: "dl.kv .k-r-wind, #list th.k-r-wind, span.k-el.k-r-wind", prop: "color", def: "#4ab538" },
  { name: "光耐性", sel: "dl.kv .k-r-light, #list th.k-r-light, span.k-el.k-r-light", prop: "color", def: "#fcff4c" },
  { name: "闇耐性", sel: "dl.kv .k-r-dark, #list th.k-r-dark, span.k-el.k-r-dark", prop: "color", def: "#c25ef1" },
  { tab: "文字色(耐性関連2)" },   // 耐性関連パラメータの右の列
  { name: "特殊抵抗", sel: "dl.kv .k-r-ail, #list th.k-r-ail", prop: "color", def: "#b17bff" },
  { name: "防御回数", sel: "dl.kv .k-r-grd, #list th.k-r-grd", prop: "color", def: "#7fd0fa" },
  { name: "防御軽減", sel: "dl.kv .k-r-grdcut, #list th.k-r-grdcut", prop: "color", def: "#7ffa95" },
  { name: "無耐性", sel: "dl.kv .k-r-none, #list th.k-r-none, span.k-el.k-r-none", prop: "color", def: "#b4b4b4" },
  { name: "武耐性", sel: "dl.kv .k-r-phys, #list th.k-r-phys, span.k-el.k-r-phys", prop: "color", def: "#8674a2" },
  { name: "気絶耐性", sel: "dl.kv .k-r-stun, #list th.k-r-stun", prop: "color", def: "#df5e1c" },
  { name: "鋼体", sel: "dl.kv .k-r-armor, #list th.k-r-armor, #list td.k-r-armor", prop: "color", def: "#a3c5ff" },
  { tab: "文字色(特殊タゲ変)" },   // （2026-12-17 ユーザー指定）
  { name: "近距離狙い", sel: ".k-tnear", prop: "color", def: "#f6b26b" },
  { name: "遠距離狙い", sel: ".k-tfar", prop: "color", def: "#4e8cd9" },
  { name: "低HP狙い", sel: ".k-tlow", prop: "color", def: "#76d7ea" },
  { name: "高HP狙い", sel: ".k-thigh", prop: "color", def: "#93c47d" },
  { name: "詠唱狙い", sel: ".k-tcast", prop: "color", def: "#ffd966" },
  { tab: "文字色(ホバー用語)" },   // ホバーの説明だけに出る用語（2026-12-23 ユーザー指定）。表にも出る色は元のタブのまま
  { group: "周期・ターゲット変動" },
  { name: "行動の周期の注記（ここの長さ など）", sel: ".k-cyc", prop: "color", def: "#aef8a1" },
  { name: "タゲ変のホバー: 行動の決定", sel: ".k-act-pick", prop: "color", def: "#f3b9ff" },   // 2026-12-23 追加
  { name: "基本ターゲット変動", sel: ".k-base-target", prop: "color", def: "#76d7ea" },   // （2026-12-17 ユーザー指定）
  { name: "特殊ターゲット変動", sel: ".k-special-target", prop: "color", def: "#aef8a1" },   // （2026-12-17 ユーザー指定）
  { group: "分岐・接敵範囲" },
  { name: "分岐１/分岐２", sel: ".k-case", prop: "color", def: "#fb90ad" },   // （2026-12-18 ユーザー指定）
  { name: "接敵範囲L", sel: ".k-distxx", prop: "color", def: "#219a30" },   // L の定義と比較式（2026-12-19 ユーザー指定）
  { group: "鋼体" },
  { name: "鋼体のホバー: 棒立ち鋼体", sel: ".k-astand", prop: "color", def: "#a3c5ff" },
  { name: "鋼体のホバー: 行動付属鋼体", sel: ".k-aact", prop: "color", def: "#aef8a1" },
  { name: "鋼体のホバー: 鋼体なし", sel: ".k-anone", prop: "color", def: "#f3b9ff" },   // 2026-12-16 追加。耐性関連2 へ移した（ユーザー指定）
  { group: CUTOFF_COL },
  { name: "◇トリガー行動を認識する時間帯", sel: ".k-tip-time", prop: "color", def: "#a6e481" },   // 2026-12-23 追加
  { name: "カウンターを認識しない行", sel: ".k-noctr", prop: "color", def: "#abb9f0" },   // 周期進行のホバー（2026-12-27 ユーザー指定）
  { group: "種別" },
  { name: "近接bの例", sel: ".k-kspell-example", prop: "color", def: "#86b0da" },   // （2026-12-17 ユーザー指定）
];
const BG_KEY = APP + "Colors_v2", BG_POS_KEY = APP + "ColorsDlgPos_v1";
const BG_ITEMS = COLOR_ITEMS.filter(it => it.name && (it.var || (it.sel && it.prop)));
let BG_USER = {};
try { BG_USER = JSON.parse(localStorage.getItem(BG_KEY) || "{}") || {}; } catch (e) { BG_USER = {}; }
// 列名の変更前に保存した色と履歴を引き継ぐ（2026-12-19 ユーザー指定）
const methodColorNames = BG_ITEMS.flatMap(({ name }) => {
  if (name === "HPxx%以下で派生攻撃") return [["HPxx%未満で追加攻撃", name]];
  if (name === "◇トリガー行動を認識する時間帯") return [["◇認識する時間帯", name], ["◇トリガーを認識する時間帯", name]];   // 2026-12-23・24 改名
  if (name === "同一技補正") return [["命中補正", name], ["同技補正", name]];   // 2026-12-28 改名
  if (name === "ターゲットとの距離 ≦ xx") return [["距離xx以内で", name]];
  if (name === "(遠) 距離 > xx") return [["(遠) xxx <", name]];
  if (name === "(近) 距離 < xx") return [["(近) xxx >", name]];
  if (name === "離脱(④-a) の時間") return [["後退(④-a) の時間", name], ["④-aの時間", name], ["後歩きAの時間", name]];
  if (name.startsWith(CUTOFF_COL + ": カウンター")) return ["長停止の上書き", "④-bの打ち切り", "通常周期の上書き", "長停止の打ち切り"].map(old => [old + (name.endsWith("b") ? ": あり" : ": なし（味方を見る行）"), name]).concat(["カウンター区分", "抽選区分", "抽選方式", CUTOFF_COL].map(old => [`${old}: 区分${name.slice(-1).toUpperCase()}`, name])).concat([["周期進行: カウンター" + name.slice(-1).toUpperCase(), name], ["周期進行: カウンター" + name.slice(-1), name]]);
  if (name === CUTOFF_COL + ": 即時分岐") return [["周期進行: 即時分岐", name]];   // 2026-12-24 改名
  if (name.startsWith("接敵手段: ")) return [[name.replace("接敵手段:", "接敵の手段:"), name]];
  if (name === "離脱手段: 後歩きc") return [["離脱手段: 後歩きd", name],
    ...["離脱手段", "後退の手段", "行動後の後退"].map(old => [old + ": バクステ", name])];
  if (name.startsWith("離脱手段: ")) return ["後退の手段:", "行動後の後退:"].map(old => [name.replace("離脱手段:", old), name]);
  if (name === "接敵範囲: 全域") return [["接敵範囲: 制限なし", name], ["距離制限: 制限なし", name]];
  if (name.startsWith("接敵範囲")) return [[name.replace("接敵範囲", "距離制限"), name]];
  return [];
});
const approachColorNames = [   // 接敵手段の改名（2026-12-19 ユーザー指定）
  ["接敵手段: 前歩き", "接敵手段: 前歩きa"],
  ["接敵手段: ダッシュ", "接敵手段: ダッシュa"],
  ["接敵手段: すり抜ける前歩き", "接敵手段: 前歩きb / ダッシュb"],
  ["接敵手段: ターゲットが最前衛なら前歩き", "接敵手段: 前歩きc"],
];
// 項目名変更前の保存色を引き継ぐ（2026-12-18 ユーザー指定）
for (const [old, name] of [["行動後の後退: 後歩きB", "行動後の後退: 後歩きb"], ["場合分け(A/B)", "分岐１/分岐２"], ["距離制限xx", "距離制限L"], ...["近距離", "遠距離", "低HP", "高HP"].map(n => [n, n + "狙い"]), ["詠唱中", "詠唱狙い"], ...approachColorNames, ...methodColorNames]) {
  if (BG_USER[old]) { BG_USER[name] ??= BG_USER[old]; delete BG_USER[old]; }
}
if (BG_USER["接敵手段: 近すぎると後退して再抽選"]) { BG_USER["接敵手段: ターゲットが後衛なら後退"] ??= BG_USER["接敵手段: 近すぎると後退して再抽選"]; delete BG_USER["接敵手段: 近すぎると後退して再抽選"]; }   // 2026-12-15 改名
if (BG_USER["命中時、追加攻撃"]) { BG_USER["命中時に追加攻撃"] ??= BG_USER["命中時、追加攻撃"]; delete BG_USER["命中時、追加攻撃"]; }
if (BG_USER["命中時に追加攻撃"]) { BG_USER["命中したら追加攻撃"] ??= BG_USER["命中時に追加攻撃"]; delete BG_USER["命中時に追加攻撃"]; }   // 2026-12-16 改名   // 2026-12-15 改名
if (BG_USER["命中したら追加攻撃"]) { BG_USER["命中したら派生攻撃"] ??= BG_USER["命中したら追加攻撃"]; delete BG_USER["命中したら追加攻撃"]; }   // 改名（2026-12-17 ユーザー指定）
if (BG_USER["種別: 晶術を撃つ近接"]) { BG_USER["近接B（晶術を撃つ近接）"] ??= BG_USER["種別: 晶術を撃つ近接"]; delete BG_USER["種別: 晶術を撃つ近接"]; try { localStorage.setItem(BG_KEY, JSON.stringify(BG_USER)); } catch (e) {} }   // 2026-12-15 改名
{ const old = "『詠唱中』『晶術発動モーション』";   // 2026-12-15 に 2 つの項目に分けた。前に決めた色は両方に引き継ぐ
  if (BG_USER[old]) { BG_USER["『詠唱中』"] ??= BG_USER[old]; BG_USER["『晶術発動モーション』"] ??= BG_USER[old]; delete BG_USER[old]; try { localStorage.setItem(BG_KEY, JSON.stringify(BG_USER)); } catch (e) {} } }
const bgSave = () => { try { localStorage.setItem(BG_KEY, JSON.stringify(BG_USER)); } catch (e) {} };
let bgTry = null;   // 仮に反映している [項目名, 色]
const bgStyle = document.createElement("style"); document.head.appendChild(bgStyle);
const bgTarget = it => it.var ? it.var : `${it.sel} { ${it.prop} }`;
function bgPaint() {   // 変えた項目(と仮の色)をページに反映。変えていない項目は雛形の CSS のまま
  const st = document.documentElement.style, rules = [];
  BG_ITEMS.forEach(it => {
    const c = bgTry && bgTry[0] === it.name ? bgTry[1] : BG_USER[it.name];
    if (it.var) { if (c) st.setProperty(it.var, c); else st.removeProperty(it.var); }
    else if (c) rules.push(`${it.sel} { ${it.prop}: ${c} !important; }`);
  });
  bgStyle.textContent = rules.join("\n");
}
const toHex = c => { const m = String(c).match(/[\d.]+/g); if (!m || (m.length > 3 && Number(m[3]) === 0)) return null; return "#" + m.slice(0, 3).map(x => ("0" + Math.round(Number(x)).toString(16)).slice(-2)).join(""); };
function bgDefOf(it) {   // 初めの色 = 変える前にページに出ている色(調整中の上書きを一時的に外して読む)
  const st = document.documentElement.style, saved = BG_ITEMS.filter(x => x.var).map(x => [x.var, st.getPropertyValue(x.var)]);
  saved.forEach(x => st.removeProperty(x[0])); bgStyle.disabled = true;
  let c = null;
  if (it.var) { const v = getComputedStyle(document.documentElement).getPropertyValue(it.var).trim(); c = /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : toHex(v); }
  else {
    let el = document.querySelector(it.sel);
    while (el && !(c = toHex(getComputedStyle(el)[it.prop.replace(/-([a-z])/g, (m, x) => x.toUpperCase())])) && /background/.test(it.prop)) el = el.parentElement;   // 背景が透明なら親の背景
  }
  saved.forEach(x => { if (x[1]) st.setProperty(x[0], x[1]); }); bgStyle.disabled = false;
  return c || it.def || "#000000";
}
const bgColorOf = it => BG_USER[it.name] || bgDefOf(it);
const bgItem = name => BG_ITEMS.find(it => it.name === name);
const bgRowEl = name => [...$("bgList").querySelectorAll(".bgrow")].find(r => r.dataset.a === name);
function bgRowUpd(it) {   // 名前の ● = 初めの色から変えた
  const r = bgRowEl(it.name); if (!r) return;
  r.querySelector(".nm").textContent = it.name; r.querySelector(".nm").title = it.name + "\n" + bgTarget(it);   // 名前が … で省略されても、マウスを乗せると全部見える
  r.querySelector(".mk").textContent = BG_USER[it.name] ? "●" : "";
  r.querySelector(".sw").style.background = bgColorOf(it);
}
// 3番目に「表の列ラベル」を追加。旧設定は番号を補正し、以後はタブ名で保存（2026-12-19 ユーザー指定）
const BG_TABS = [];
COLOR_ITEMS.forEach(it => { if (it.tab) BG_TABS.push({ name: it.tab, items: [] }); else if (it.col2) BG_TABS[BG_TABS.length - 1].col2 = BG_TABS[BG_TABS.length - 1].items.length; else if (BG_TABS.length) BG_TABS[BG_TABS.length - 1].items.push(it); });
let bgTab = 0;
try {
  const savedName = localStorage.getItem(APP + "ColorsTab_v2");
  const saved = BG_TABS.findIndex(t => t.name === (savedName === "文字色(特殊タゲ)" ? "文字色(特殊タゲ変)" : savedName));
  const old = Number(localStorage.getItem(APP + "ColorsTab_v1"));
  if (saved >= 0) bgTab = saved;
  else if (Number.isInteger(old) && old >= 0 && old < BG_TABS.length - 1) bgTab = old >= 2 ? old + 1 : old;
} catch (e) { bgTab = 0; }
const bgTabsDraw = () => { $("bgTabs").innerHTML = BG_TABS.map((t, k) => `<button type="button" class="bgtab${k === bgTab ? " on" : ""}" data-k="${k}">${esc(t.name)}${t.items.some(it => BG_USER[it.name]) ? " ●" : ""}</button>`).join(""); };
$("bgTabs").addEventListener("click", ev => {
  const b = ev.target.closest(".bgtab"); if (!b) return;
  pkCancel(); bgTab = Number(b.dataset.k);
  try { localStorage.setItem(APP + "ColorsTab_v2", BG_TABS[bgTab].name); } catch (e) {}
  bgFill();
});
let bgQuery = "";
function bgFill() {
  $("bgPk").hidden = true; $("bgMain").prepend($("bgPk"));
  bgTabsDraw();
  const q = bgQuery.trim().toLowerCase();
  const COLOR_ITEMS = q ? BG_TABS.flatMap(t => { const hit = t.items.filter(it => BG_ITEMS.includes(it) && it.name.toLowerCase().includes(q)); return hit.length ? [{group: t.name}, ...hit] : []; })
    : BG_TABS[bgTab].items;   // 一覧は選んだタブの項目だけ（検索中は全タブの一致した項目）
  $("bgList").innerHTML = COLOR_ITEMS.map(it => it.group ? `<div class="bggrp"></div>` : BG_ITEMS.includes(it) ? `<div class="bgrow"><span class="nm"></span><b class="mk"></b><button type="button" class="sw" title="色を選ぶ"></button><button type="button" class="rs">初期色に戻す</button></div>` : "").join("");
  // 2 列に分けるタブ（col2 = 右の列の最初の項目の番号。2026-12-15）: 縦に並べて、col2 から右の列
  const t2 = !q && BG_TABS[bgTab].col2, L = $("bgList");
  if (t2) { const n = Math.max(t2, COLOR_ITEMS.length - t2); L.style.gridAutoFlow = "column"; L.style.gridTemplateRows = `repeat(${n}, auto)`; L.style.gridTemplateColumns = "repeat(2, minmax(300px, 1fr))";
    for (let k = t2; k < n; k++) L.children[t2 - 1].after(Object.assign(document.createElement("div"), {className: "bgpad"})); }
  else { L.style.gridAutoFlow = L.style.gridTemplateRows = L.style.gridTemplateColumns = ""; }
  const rows = [...$("bgList").children].filter(el => !el.classList.contains("bgpad")); let i = 0;
  COLOR_ITEMS.forEach(it => { if (it.group) rows[i++].textContent = it.group; else if (BG_ITEMS.includes(it)) rows[i++].dataset.a = it.name; });
  COLOR_ITEMS.filter(it => BG_ITEMS.includes(it)).forEach(bgRowUpd);
}
// カラーピッカーの項目名検索（Ctrl+F。2026-11-28 ユーザー指定）
(() => {
  const fi = document.createElement("input");
  fi.id = "bgFind"; fi.type = "search"; fi.placeholder = "項目名で検索（Ctrl+F）"; fi.autocomplete = "off"; fi.spellcheck = false; fi.hidden = true;
  $("bgList").before(fi);
  const run = () => { bgQuery = fi.value; bgFill(); if (typeof bgFitH === "function") bgFitH(); };
  fi.addEventListener("input", run);
  fi.addEventListener("keydown", ev => { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); fi.value = ""; fi.hidden = true; run(); } });
  document.addEventListener("keydown", ev => {
    if (!(ev.ctrlKey || ev.metaKey) || ev.key.toLowerCase() !== "f" || !$("bgDlg").open) return;
    ev.preventDefault(); fi.hidden = false; fi.focus(); fi.select(); if (typeof bgFitH === "function") bgFitH();
  }, true);
})();
const bgAskShow = on => { $("bgAsk").hidden = !on; $("bgMain").hidden = on; };
function bgPlace(x, y) {   // 画面からはみ出さないように置く
  const d = $("bgDlg");
  d.style.left = Math.max(0, Math.min(x, innerWidth - d.offsetWidth)) + "px"; d.style.top = Math.max(0, Math.min(y, innerHeight - d.offsetHeight)) + "px";
}
function bgSavePos() {   // [左, 上, 決めた高さ, 決めた横幅(0 = 中身に合わせる)]
  const d = $("bgDlg"), r = d.getBoundingClientRect(); if (!r.width) return;
  try { localStorage.setItem(BG_POS_KEY, JSON.stringify([Math.round(r.left), Math.round(r.top), Math.round(bgWantH || r.height), Math.round(parseFloat(d.style.width) || 0)])); } catch (e) {}
}
// 枠の大きさ(2026-11-25 ユーザー指定): 右辺のドラッグで横幅、下辺のドラッグで縦幅。
// 高さは決めた高さ(bgWantH)と中身の高さの小さい方(中身より下には伸ばせない)。中身が変わるたびに合わせ直す。横幅はタブが 3 行になる幅には縮めない
let bgWantH = 0;
function bgNatH() { const d = $("bgDlg"), s = d.style.height; d.style.height = ""; const n = d.offsetHeight; d.style.height = s; return n; }
function bgFitH() {
  const d = $("bgDlg"); if (!d.open) return;
  const n = Math.min(bgNatH(), innerHeight), h = bgWantH ? Math.min(bgWantH, n) : n;
  d.style.height = h < n - 0.5 ? h + "px" : "";
}
function bgTabRows() { return new Set([...document.querySelectorAll("#bgTabs .bgtab")].map(b => b.offsetTop)).size; }
function bgEdgeDrag(el, axis) {
  el.addEventListener("pointerdown", ev => {
    if (ev.button !== 0) return;
    ev.preventDefault(); ev.stopPropagation();
    const d = $("bgDlg"), r = d.getBoundingClientRect(), sx = ev.clientX, sy = ev.clientY;
    let okW = r.width;
    document.body.classList.add("bg-resizing"); document.body.style.cursor = axis === "x" ? "ew-resize" : "ns-resize";
    const mv = e => {
      if (axis === "x") {
        const w = Math.max(360, Math.min(innerWidth - r.left, r.width + e.clientX - sx));
        d.style.width = w + "px";
        if (bgTabRows() > 2 || $("bgList").scrollWidth > $("bgList").clientWidth + 1) d.style.width = okW + "px"; else okW = w;   // タブが 3 行・一覧がはみ出す幅にはしない
        bgFitH();
      } else { bgWantH = Math.max(160, Math.min(innerHeight - r.top, r.height + e.clientY - sy)); bgFitH(); }
    };
    const up = () => {
      removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      document.body.classList.remove("bg-resizing"); document.body.style.cursor = ""; bgSavePos();
    };
    addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  });
}
bgEdgeDrag($("bgDlg").querySelector(".bg-edge-r"), "x");
bgEdgeDrag($("bgDlg").querySelector(".bg-edge-b"), "y");
{ let q = 0; const later = () => { if (!q) q = requestAnimationFrame(() => { q = 0; bgFitH(); }); };
  new MutationObserver(later).observe($("bgDlg"), { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "class"] });
  addEventListener("resize", later); }
$("bgBtn").addEventListener("click", () => {
  if ($("bgDlg").open) { $("bgDlg").close(); return; }
  bgAskShow(false); bgFill();
  let pos = null; try { pos = JSON.parse(localStorage.getItem(BG_POS_KEY) || "null"); } catch (e) { pos = null; }
  const d = $("bgDlg");
  d.style.height = ""; d.style.width = pos && pos[3] ? pos[3] + "px" : ""; d.show();   // モーダルにしない(開いたままページを触って見比べられる)
  if (bgTabRows() > 2) d.style.width = "";   // 覚えた横幅でタブが 3 行になるなら中身に合わせる
  bgWantH = pos && pos[2] ? pos[2] : Math.round(innerHeight * .7);   // 覚えた高さ・初めは画面の 7 割。ただし中身より高くはしない(bgFitH)
  bgFitH();
  if (pos) bgPlace(pos[0], pos[1]); else bgPlace((innerWidth - d.offsetWidth) / 2, 80);
});
(() => {   // 見出しをつかんで動かす
  const h = $("bgTitle"); let dx = 0, dy = 0, on = false;
  h.addEventListener("pointerdown", e => { if (e.target.closest(".bg-x")) return; const r = $("bgDlg").getBoundingClientRect(); on = true; dx = e.clientX - r.left; dy = e.clientY - r.top; h.setPointerCapture(e.pointerId); e.preventDefault(); });
  h.addEventListener("pointermove", e => { if (on) bgPlace(e.clientX - dx, e.clientY - dy); });
  h.addEventListener("pointerup", () => { if (on) { on = false; bgSavePos(); } });
})();
if (window.ResizeObserver) new ResizeObserver(() => { if ($("bgDlg").open) bgSavePos(); }).observe($("bgDlg"));
// ピッカー
let PK = { h: 0, s: 0, v: 0 }, pkArea = null;
const hexRgb = x => { const m = /^#?([0-9a-f]{6})$/i.exec(String(x).trim()); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const rgbHex = r => "#" + r.map(x => ("0" + Math.round(x).toString(16)).slice(-2)).join("");
function rgbHsv(c) {
  const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx };
}
function hsvRgb(h, s, v) {
  const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c, k = Math.floor(h / 60) % 6;
  return [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][k].map(y => (y + m) * 255);
}
const pkHex = () => rgbHex(hsvRgb(PK.h, PK.s, PK.v));
function pkDraw(keepHex) {
  $("pkSv").style.backgroundColor = `hsl(${PK.h},100%,50%)`;
  $("pkSvK").style.left = (PK.s * 100) + "%"; $("pkSvK").style.top = ((1 - PK.v) * 100) + "%";
  $("pkHK").style.left = (PK.h / 360 * 100) + "%";
  const hx = pkHex(); $("pkPv").style.background = hx; if (!keepHex) $("pkHex").value = hx;
}
function pkSet(hex) { const c = hexRgb(hex); if (c) { PK = rgbHsv(c); pkDraw(); } }
// 試した色の履歴(2026-11-25 ユーザー指定): 項目ごとに、その項目で「決定」した色を新しい順に 16 色まで(同じ色は先頭へ)。押すとその色をピッカーに入れる(決定は別)。
// 前は全項目共通だった(ColorsHist_v1)。{ 項目名: [色, …] } を ColorsHist_v2 に覚える
const BG_HIST_KEY = APP + "ColorsHist_v2", BG_HIST_MAX = 16;
let BG_HIST = {}; try { BG_HIST = JSON.parse(localStorage.getItem(BG_HIST_KEY) || "{}") || {}; } catch (e) { BG_HIST = {}; }
if (Array.isArray(BG_HIST) || typeof BG_HIST !== "object") BG_HIST = {};
for (const [old, name] of [["場合分け(A/B)", "分岐１/分岐２"], ["距離制限xx", "距離制限L"], ...["近距離", "遠距離", "低HP", "高HP"].map(n => [n, n + "狙い"]), ["詠唱中", "詠唱狙い"], ...approachColorNames, ...methodColorNames]) {   // 改名前の色履歴も引き継ぐ（2026-12-19 ユーザー指定）
  if (!Array.isArray(BG_HIST[old])) continue;
  BG_HIST[name] ??= BG_HIST[old];
  delete BG_HIST[old];
}
try { localStorage.removeItem(APP + "ColorsHist_v1"); } catch (e) {}
function histAdd(a, c) { BG_HIST[a] = [c].concat((BG_HIST[a] || []).filter(x => x !== c)).slice(0, BG_HIST_MAX); try { localStorage.setItem(BG_HIST_KEY, JSON.stringify(BG_HIST)); } catch (e) {} }
function histDraw(a) { $("pkHist").innerHTML = (BG_HIST[a] || []).map(c => `<button type="button" data-c="${c}" title="${c}" style="background:${c}"></button>`).join(""); }
$("pkHist").addEventListener("click", ev => { const c = ev.target.dataset && ev.target.dataset.c; if (c) { pkSet(c); pkLive(); } });
function pkLive() { if (pkArea !== null) { bgTry = [pkArea, pkHex()]; bgPaint(); } }
function pkOpen(name) { pkArea = name; bgRowEl(name).after($("bgPk")); pkSet(bgColorOf(bgItem(name))); histDraw(name); $("bgPk").hidden = false; }
function pkCancel() { if (!$("bgPk").hidden) { $("bgPk").hidden = true; pkArea = null; bgTry = null; bgPaint(); } }
function pkDrag(el, fn) {
  el.addEventListener("pointerdown", e => { el.setPointerCapture(e.pointerId); fn(e); e.preventDefault(); });
  el.addEventListener("pointermove", e => { if (el.hasPointerCapture(e.pointerId)) fn(e); });
}
pkDrag($("pkSv"), e => { const r = $("pkSv").getBoundingClientRect(); PK.s = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); PK.v = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height)); pkDraw(); pkLive(); });
pkDrag($("pkH"), e => { const r = $("pkH").getBoundingClientRect(); PK.h = Math.max(0, Math.min(359.9, (e.clientX - r.left) / r.width * 360)); pkDraw(); pkLive(); });
$("pkHex").addEventListener("input", ev => { ev.stopPropagation(); const c = hexRgb($("pkHex").value); if (c) { PK = rgbHsv(c); pkDraw(true); pkLive(); } });
$("pkNo").addEventListener("click", pkCancel);   // キャンセル(決定せずに閉じる。ピッカーの外を押したときと同じ)
$("pkHex").addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); $("pkOk").click(); } });
$("bgList").addEventListener("click", ev => {
  const row = ev.target.closest(".bgrow"); if (!row) return;
  const a = row.dataset.a;
  if (ev.target.classList.contains("sw")) { const same = pkArea === a && !$("bgPk").hidden; pkCancel(); if (!same) pkOpen(a); }
  else if (ev.target.classList.contains("rs")) { pkCancel(); delete BG_USER[a]; bgSave(); bgPaint(); bgRowUpd(bgItem(a)); bgTabsDraw(); }
});
document.addEventListener("pointerdown", ev => {   // ピッカーの外を押したら、決定せずに閉じる(開いている行の色の見本は上の click で閉じる)
  if ($("bgPk").hidden || $("bgPk").contains(ev.target)) return;
  const row = ev.target.closest && ev.target.closest(".bgrow");
  if (row && row.dataset.a === pkArea && ev.target.classList.contains("sw")) return;
  pkCancel();
}, true);
$("pkOk").addEventListener("click", () => {
  const a = pkArea; if (a === null) return;
  const it = bgItem(a), c = pkHex();
  delete BG_USER[a]; bgPaint();   // 初めの色と同じなら「変更なし」
  if (c !== bgDefOf(it)) BG_USER[a] = c;
  histAdd(a, c);
  bgSave(); bgTry = null; bgPaint(); $("bgPk").hidden = true; pkArea = null; bgRowUpd(it); bgTabsDraw();
});
$("bgDlg").addEventListener("close", () => { bgSavePos(); $("bgPk").hidden = true; pkArea = null; bgTry = null; bgPaint(); bgAskShow(false); });
document.addEventListener("keydown", ev => {   // Esc: ピッカーが開いていればピッカーだけ閉じる、無ければポップアップを閉じる
  if (ev.key !== "Escape" || !$("bgDlg").open) return;
  ev.preventDefault();
  if (!$("bgPk").hidden) pkCancel(); else $("bgDlg").close();
});
$("bgCopy").addEventListener("click", () => {   // 変えた項目だけを、項目名・新しい色・元の色・変える先 の形でコピー
  const ks = BG_ITEMS.filter(it => BG_USER[it.name]);
  const txt = ks.length ? ks.map(it => `${it.name}: ${BG_USER[it.name]}   (元 ${bgDefOf(it)})   [${bgTarget(it)}]`).join("\n") : "(変更なし)";
  const r = $("bgCopy").getBoundingClientRect();
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => flashCopied(r.left, r.top), () => {});
});
$("bgAll").addEventListener("click", () => { pkCancel(); bgAskShow(true); });
$("bgYes").addEventListener("click", () => { BG_USER = {}; bgSave(); bgTry = null; bgPaint(); bgFill(); bgAskShow(false); });
// 覚えた色が、いまの初めの色(CSS に書き込んだ後の色)と同じなら「変更なし」に戻す(CSS に書き込んだ変更が「変更をコピー」に残らないように)
{ let ch = false; for (const a of Object.keys(BG_USER)) { const it = bgItem(a); if (!it || BG_USER[a] === bgDefOf(it)) { delete BG_USER[a]; ch = true; } } if (ch) bgSave(); }
$("bgNo").addEventListener("click", () => bgAskShow(false));
$("bgClose").addEventListener("click", () => $("bgDlg").close());
$("bgDlg").querySelector(".bg-x").addEventListener("click", () => $("bgClose").click());   // 右上の ×（閉じるボタンと同じ）
bgPaint();
})();

// 右端のボタンの並び（#sideBtns）をドラッグで上下に動かす（2026-11-28 ユーザーの依頼）。右端にくっつけたまま縦だけ動かす。
// 位置は画面の高さに対する割合（並びの中心）で localStorage tod2mon_sideBtns_v1 に覚える。4px 以上動かしたときだけドラッグで、そのあとのクリックは無視
(() => {
  const KEY = "tod2mon_sideBtns_v1", el = document.getElementById("sideBtns");
  if (!el) return;
  const VH = () => document.documentElement.clientHeight;
  const put = f => {   // f = 中心の位置（画面の高さに対する割合）。並びがはみ出さないように詰める
    const h = el.offsetHeight / 2, y = Math.max(h + 4, Math.min(VH() - h - 4, f * VH()));
    el.style.top = y + "px";
  };
  let frac = 0.329;   // 既定（2026-11-28 ユーザーの Edge の保存 0.2560…）
  try { const v = Number(localStorage.getItem(KEY)); if (v > 0 && v < 1) frac = v; } catch (e) {}
  put(frac);
  addEventListener("resize", () => put(frac));
  let y0 = 0, t0 = 0, on = false, moved = false;
  el.addEventListener("pointerdown", e => {
    if (e.button !== 0 || !document.body.classList.contains("dev")) return;   // 動かせるのは開発者モードだけ（2026-11-28 ユーザー指定）
    on = true; moved = false; y0 = e.clientY; t0 = el.getBoundingClientRect().top + el.offsetHeight / 2;
  });   // ポインターはドラッグが始まってから捕まえる（押したときに捕まえると、クリックがボタンに届かず窓が開かない）
  el.addEventListener("pointermove", e => {
    if (!on) return;
    if (!moved && Math.abs(e.clientY - y0) < 4) return;
    if (!moved) el.setPointerCapture(e.pointerId);
    moved = true; el.classList.add("dragging");
    frac = (t0 + e.clientY - y0) / VH(); put(frac);
  });
  el.addEventListener("pointerup", () => {
    if (!on) return;
    on = false; el.classList.remove("dragging");
    if (moved) { frac = (el.getBoundingClientRect().top + el.offsetHeight / 2) / VH(); try { localStorage.setItem(KEY, String(frac)); } catch (e) {} }
  });
  el.addEventListener("click", e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);   // ドラッグの後のクリックで窓を開かない
})();

