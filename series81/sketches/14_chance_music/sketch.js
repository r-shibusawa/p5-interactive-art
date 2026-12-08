// ============================================
// 14 規則と偶然の音楽 🔊 ─ サイコロ（乱数）で次の小節の和音を選び、和音と音階の規則にそってメロディーを決める。
// 規則：① 和音は決まった進み方の中からサイコロで選ぶ（I → IV・V・vi など）② 強い拍（1 拍めと 3 拍め）は和音の音
// ③ 弱い拍は音階の音で、前の音から 1〜2 段だけ動く（ときどき休む）。鳴った音を楽譜のように描く。音量は小さめ
// （次の状態を確率で選ぶマルコフ連鎖はシリーズ 65 の 08 へ）
// クリック / スペース 再生 ⇔ 停止（音が出る）/ 1 2 3 音階 / ← → テンポ / N 新しい種 / R 最初から
// ============================================

const SCALES = [[0, 2, 4, 5, 7, 9, 11], [0, 2, 4, 7, 9], [0, 2, 3, 5, 7, 9, 10]];   // ★ 音階（ド = 0 からの半音の数）
const SNAMES = ['長音階（ドレミファソラシ）', '五音音階（ドレミソラ）', 'ドリア旋法（レから始まる白い鍵盤の並びをドに）'];
const NEXT = { 0: [3, 4, 5], 3: [0, 4], 4: [0, 5], 5: [3, 4] };   // ★ 和音の進み方（音階の何番めの音の上の和音か：0 = I、3 = IV、4 = V、5 = vi）
const CHNAME = { 0: 'I', 3: 'IV', 4: 'V', 5: 'vi' };
const TEMPOS = [72, 90, 110, 132];         // ★ テンポ（1 分あたりの拍の数）
const ROOT = 60, NBAR = 64, REST_P = 0.15;  // ★ ド（MIDI 60 = 真ん中のド）、小節の数、休む確率
let seed14 = 1, sc14 = 0, tpI = 1, song14 = null, play14 = true, head14 = 0, lastStep14 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  song14 = makeSong(seed14, sc14);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function degToMidi(sc, d) { let n = sc.length, o = Math.floor(d / n), k = d - o * n; return ROOT + 12 * o + sc[k]; }   // 音階の d 段め → MIDI の番号
function midiFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function chordDegs(sc, ch) { let n = sc.length, r = ch % n; return [r, r + 2, r + 4]; }   // 和音 = 音階の 1 つおきの 3 音（五音音階では ch を音階の中に折り返す）
function makeSong(s, si) {                // 小節 = { ch, mel: 8 つの八分音符（段 or null）, bass }
  seedRng(s);
  let sc = SCALES[si], out = [], ch = 0, prev = 7;
  for (let b = 0; b < NBAR; b++) {
    if (b > 0) { let opts = NEXT[ch]; ch = opts[rndInt(opts.length)]; }     // サイコロで次の和音
    let tones = chordDegs(sc, ch), mel = [];
    for (let k = 0; k < 8; k++) {
      let r1 = rnd(), r2 = rnd(), r3 = rnd(), d;                            // いつも 3 つ引く（順番がずれないように）
      if (k % 4 === 0) {                                                    // 強い拍：前の音にいちばん近い和音の音（上下のオクターブも候補）
        let cand = []; for (let o of [0, 1]) for (let t of tones) cand.push(t + o * sc.length);
        cand.sort((a, c) => Math.abs(a - prev) - Math.abs(c - prev) || a - c);
        d = cand[r1 < 0.7 ? 0 : 1];
      } else if (r2 < REST_P) d = null;                                     // 休む
      else d = clampv(prev + [-2, -1, 1, 2][Math.floor(r3 * 4)], 0, 2 * sc.length);   // 1〜2 段だけ動く
      if (d !== null) prev = d;
      mel.push(d);
    }
    out.push({ ch, mel, bass: (ch % sc.length) - sc.length });             // 低いほうの根音
  }
  return out;
}
function songHash(sg) { return hashNums(sg.flatMap((b) => [b.ch, b.bass].concat(b.mel.map((d) => (d === null ? -99 : d))))); }

function draw() {
  paperBoard();
  hudTitle('規則と偶然の音楽 🔊：サイコロで次の和音を選び、規則にそってメロディーを決める', 'クリック / スペース 再生 ⇔ 停止（音が出る。音量は小さめ）　1 2 3 音階　← → テンポ　N 新しい種　R 最初から');
  let sc = SCALES[sc14], spb = 60 / TEMPOS[tpI] / 2;   // 八分音符 1 つの秒数
  if (play14) head14 += deltaTime / 1000 / spb;          // 再生位置（八分音符の数）
  let step = Math.floor(head14) % (NBAR * 8);
  if (play14 && step !== lastStep14) {                    // 新しい八分音符に入ったら鳴らす
    lastStep14 = step;
    let bar = song14[Math.floor(step / 8)], d = bar.mel[step % 8];
    if (d !== null) playTone(midiFreq(degToMidi(sc, d)), 0.5, spb * 1.6, 'triangle');
    if (step % 8 === 0) playTone(midiFreq(degToMidi(sc, bar.bass)), 0.35, spb * 7, 'sine');
  }
  // ---- 楽譜（横 = 時間、縦 = 音の高さ）。いまの小節が左から 2 番めに来るように流す
  let x0 = 60, y0 = 140, bw = 280, ph = 300, nv = 4, first = Math.max(0, Math.floor(step / 8) - 1);
  let Y = (m) => y0 + ph - ((m - 46) / (86 - 46)) * ph;
  noStroke(); fill(...PANEL); rect(x0 - 20, y0 - 40, nv * bw + 40, ph + 80);
  stroke(...INK); strokeWeight(1); for (let m of [64, 67, 71, 74, 77]) line(x0, Y(m), x0 + nv * bw, Y(m));       // ト音記号の 5 本線（ミ ソ シ レ ファ）
  stroke(...LINEC); for (let m of [43, 47, 50, 53, 57]) if (Y(m) < y0 + ph + 30) line(x0, Y(m), x0 + nv * bw, Y(m));
  for (let j = 0; j < nv; j++) {
    let b = first + j; if (b >= NBAR) break;
    let bar = song14[b], bx = x0 + j * bw;
    stroke(...INK); strokeWeight(1.5); line(bx, Y(77), bx, Y(64));
    memo(CHNAME[bar.ch] + '（' + (b + 1) + ' 小節）', bx + 6, y0 - 16, bar.ch === 0 ? RED : TEAL, 15);
    let tones = chordDegs(sc, bar.ch);
    noStroke(); fill(...TEAL, 40); for (let o of [0, 1]) for (let t of tones) { let m = degToMidi(sc, t + o * sc.length); rect(bx, Y(m) - 3, bw, 6); }   // 和音の音（うすい帯）
    bar.mel.forEach((d, k) => {
      let x = bx + 18 + k * ((bw - 30) / 8), now = b * 8 + k === step && play14;
      if (d === null) { stroke(...DIMC); strokeWeight(2); line(x - 4, Y(71), x + 4, Y(71)); return; }
      let m = degToMidi(sc, d); noStroke(); fill(...(now ? RED : k % 4 === 0 ? INK : [70, 80, 110])); ellipse(x, Y(m), now ? 18 : 13, now ? 14 : 10);
      stroke(...INK); strokeWeight(1); line(x + 6, Y(m), x + 6, Y(m) - 30);
    });
    let bm = degToMidi(sc, bar.bass); noStroke(); fill(...OCHRE); ellipse(bx + 18, Y(bm), 16, 11);
  }
  let cx = x0 + (Math.floor(step / 8) - first) * bw + 18 + (step % 8) * ((bw - 30) / 8);
  stroke(...RED, 120); strokeWeight(2); line(cx, y0 - 30, cx, y0 + ph + 30);
  // ---- 下：規則と数
  let ty = y0 + ph + 80;
  memo('音階：' + SNAMES[sc14] + '　テンポ ' + TEMPOS[tpI] + '　種 ' + seed14 + '　曲の指紋 ' + hex8(songHash(song14)), 60, ty, INK, 16);
  memo('和音の進み方（サイコロで選ぶ）：I → IV・V・vi　IV → I・V　V → I・vi　vi → IV・V', 60, ty + 30, INK, 15);
  memo('黒 = 強い拍（和音の音）　紺 = 弱い拍（1〜2 段だけ動く）　横棒 = 休み（確率 ' + REST_P + '）　黄土色 = 低い根音　青緑の帯 = 和音の音', 60, ty + 56, DIMC, 14);
  let cnt = {}; for (let b of song14) cnt[b.ch] = (cnt[b.ch] || 0) + 1;
  memo('この曲の和音の数：' + Object.keys(CHNAME).map((k) => CHNAME[k] + ' ' + (cnt[k] || 0)).join('　') + '（全 ' + NBAR + ' 小節）', 60, ty + 82, DIMC, 14);
  memo(audioCtx && audioCtx.state === 'running' ? (play14 ? '♪ 再生中' : '停止中') : 'クリックかスペースで音が出る（音量は小さめ）', 60, ty + 112, play14 ? TEAL : RED, 16);
  drawSelfTest();
}
function mousePressed() { startAudio(); }
function keyPressed() {
  startAudio();
  if (key === ' ') play14 = !play14;
  if (key >= '1' && key <= '3') { sc14 = +key - 1; song14 = makeSong(seed14, sc14); }
  if (key === RIGHT_ARROW) tpI = Math.min(TEMPOS.length - 1, tpI + 1);
  if (key === LEFT_ARROW) tpI = Math.max(0, tpI - 1);
  if (key === 'n' || key === 'N') { seed14++; song14 = makeSong(seed14, sc14); head14 = 0; lastStep14 = -1; }
  if (key === 'r' || key === 'R') { head14 = 0; lastStep14 = -1; }
  return false;
}

// やってみよう
// 1. 1 2 3 で音階を変えて、同じ種の曲を聞きくらべよう。和音の進み方は同じなのに、雰囲気が変わる
// 2. NEXT を書きかえて、V → I しか選べないようにすると？ 曲はどう変わる？
// 3. REST_P を 0.5 にすると、休みが多い曲になる
// 4. 強い拍も音階の音から自由に選ぶようにすると（規則をゆるめると）、どう聞こえる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okS = true, okC = true, okT = true, nNote = 0;
  for (let si = 0; si < 3; si++) for (let s = 1; s <= 3; s++) {
    let sc = SCALES[si], sg = makeSong(s, si);
    sg.forEach((b, i) => {
      if (i > 0 && !NEXT[sg[i - 1].ch].includes(b.ch)) okT = false;
      let tones = chordDegs(sc, b.ch).map((d) => sc[((d % sc.length) + sc.length) % sc.length]);
      for (let k = 0; k < 8; k++) {
        let d = b.mel[k]; if (d === null) continue; nNote++;
        let pc = (((degToMidi(sc, d) - ROOT) % 12) + 12) % 12;
        if (!sc.includes(pc)) okS = false;
        if (k % 4 === 0 && !tones.includes(pc)) okC = false;
      }
      if (!sc.includes((((degToMidi(sc, b.bass) - ROOT) % 12) + 12) % 12)) okS = false;
    });
  }
  check('3 つの音階 × 3 つの種で、鳴る音（' + nNote + ' 個）と低い根音はすべて選んだ音階の音', okS && nNote > 3 * 3 * NBAR * 4);
  check('強い拍（1 拍め・3 拍め）の音はすべて、その小節の和音の音', okC);
  check('和音の進み方は、いつも決めた進み方（NEXT）の中から', okT);
  check('同じ種なら同じ曲（指紋が同じ）、種を変えると違う曲', songHash(makeSong(5, 0)) === songHash(makeSong(5, 0)) && songHash(makeSong(5, 0)) !== songHash(makeSong(6, 0)));
  check('音の高さ：MIDI 69 = 440 Hz、1 オクターブ上（81）= 880 Hz、真ん中のド（60）≈ 261.63 Hz', near(midiFreq(69), 440, 1e-12) && near(midiFreq(81), 880, 1e-9) && near(midiFreq(60), 261.6256, 1e-3));
  reportSelfTest();
}

// ==================================================
// ここから下は「ペンと方眼紙の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（方眼紙とペン：うすいクリーム色の紙、紺に近い黒のインク、プロッタの赤と青緑）
const BG = [246, 243, 234];              // 紙の色
const INK = [30, 36, 58];                // インク（紺に近い黒）
const RED = [206, 58, 46], TEAL = [14, 122, 126], OCHRE = [190, 132, 20], PLUM = [118, 70, 140], SKYB = [52, 110, 190];
const DIMC = [98, 104, 120], PANEL = [252, 250, 244], LINEC = [178, 188, 202], GRIDC = [218, 228, 238];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function memo(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let paperBuf = null;
function paperBoard() {                 // 紙にうすい方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.pixelDensity(1); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...GRIDC, x % 100 === 0 ? 255 : 120); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...GRIDC, y % 100 === 0 ? 255 : 120); paperBuf.line(0, y, width, y); }
  }
  image(paperBuf, 0, 0);
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をもう一度描ける）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 絵の「指紋」：折れ線の座標を 1e-6 に丸めた整数から作る 32 ビットのハッシュ（同じ種 → 同じ指紋）
function hashMix(h, v) { return Math.imul(h ^ (v | 0), 16777619) >>> 0; }
function hashPolys(ps) {
  let h = 2166136261;
  for (let p of ps) {
    h = hashMix(h, p.length);
    for (let q of p) for (let c = 0; c < 2; c++) { let v = Math.round(q[c] * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); }
  }
  return h >>> 0;
}
function hashNums(a) { let h = 2166136261; for (let x of a) { let v = Math.round(x * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); } return h >>> 0; }
function hex8(h) { return ('0000000' + (h >>> 0).toString(16)).slice(-8); }
// ---- 音の道具（Web Audio）。全体の音量 MASTER は小さめ（0.1 以下）
const MASTER = 0.06;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.1, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playTone(freq, vol, dur, wave, when) {   // 1 つの音：やわらかく立ち上がって消える。when = 鳴らす時刻（audioCtx の時計）
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = Math.max(audioCtx.currentTime, when || 0), gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(v, now + 0.02); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(masterOut);
  let o = audioCtx.createOscillator(); o.type = wave || 'sine'; o.frequency.setValueAtTime(clampv(freq, 60, 4000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
