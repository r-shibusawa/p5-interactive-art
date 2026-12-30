// ============================================
// 08 打ち間違いを直す ─ 「雑音のある通信路」：ねらったことば → 指の散らばり → さわった点。点から、もとのことばを逆に当てる。
// たしかさ ＝ 指の散らばりの合い方 × ことばの出やすさ。小さなキーでも、ことば全体で見ると、かなり読みとれる。
// こまるのは、表にない新しいことば（名前など）を、知っていることばに「直して」しまうこと。どれだけたしかなら直すか、の境目 θ で変わる。
// ← → 境目 θ　↑ ↓ 指の散らばり　L いまのことばを覚えさせる　キーを押す 自分で打つ（スペースで決める）　N 別の列　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const NEW08 = 0.1;                       // ★ 表にない新しいことばを打つ割合（機械が思っている値。合成の利用者も同じ割合で打つ）
let theta08 = 0.8, sig08 = 0.35, seed08 = 1, voc08 = [], line08 = [], cur08 = null, clock08 = 0, ph08 = 0, sheet08 = null, key08 = '', geo08 = null, note08 = '';

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { theta08 = 0.8; sig08 = 0.35; seed08 = 1; voc08 = VOC.map((v) => v.slice()); line08 = []; clock08 = 0; note08 = ''; next08(); }
function pKey08(z, c, s) { let q = QPOS[c]; return Math.exp(-((z[0] - q[0]) ** 2 + (z[1] - q[1]) ** 2) / (2 * s * s)) / (2 * Math.PI * s * s); }   // キー c をねらったときに、点 z にさわる密度
function readTouch08(zs, voc, s) {       // さわった点の列 → それぞれのことばのたしかさ（合計 1）。長さは同じことばだけ（打ちぬけ・打ちすぎは扱わない）
  let tot = sumOf(voc.map((v) => v[1])), list = voc.filter((v) => v[0].length === zs.length).map((v) => { let p = ((1 - NEW08) * v[1]) / tot; for (let i = 0; i < zs.length; i++) p *= pKey08(zs[i], v[0][i], s); return { w: v[0], p }; });
  let other = NEW08 / 8; for (let z of zs) { let m = 0; for (let c of QCH) m += pKey08(z, c, s) / 26; other *= m; }   // 表にないことば全部（26 文字のどの並びも同じ出やすさ。長さ 8 通りも同じ）
  let sum = other + sumOf(list.map((q) => q.p)); if (!(sum > 0)) return { list: [], other: 1, raw: zs.map(nearKey).join('') }; for (let q of list) q.p /= sum; list.sort((a, b) => b.p - a.p); return { list, other: other / sum, raw: zs.map(nearKey).join('') };
}
function decide08(r, th) { return r.list.length && r.list[0].p >= th ? r.list[0].w : r.raw; }       // いちばんたしかなことばが θ 以上なら直す。そうでなければ、打ったまま
function newWord08() {                   // 合成の新しいことば：10 回に 7 回は、知っていることばの 1 文字がとなりのキーに変わったもの、あとはでたらめ
  if (rnd() < 0.7) { let w = VOC[rndInt(VOC.length)][0], i = rndInt(w.length), c = QCH.filter((q) => q !== w[i] && Math.hypot(QPOS[q][0] - QPOS[w[i]][0], QPOS[q][1] - QPOS[w[i]][1]) < 1.3); return w.slice(0, i) + c[rndInt(c.length)] + w.slice(i + 1); }
  let a = 'kstnhmyrgzp', b = 'aiueo', n = 2 + rndInt(2), w = ''; for (let i = 0; i < n; i++) w += a[rndInt(a.length)] + b[rndInt(5)]; return w;
}
function typed08(w, s) { return w.split('').map((c) => [QPOS[c][0] + s * randn(), QPOS[c][1] + s * randn()]); }
function word08(voc) { if (rnd() < NEW08) { let w; do w = newWord08(); while (voc.some((v) => v[0] === w)); return w; } let r = rnd() * sumOf(voc.map((v) => v[1])); for (let v of voc) if ((r -= v[1]) < 0) return v[0]; return voc[0][0]; }
function test08(seed, n, s, voc) { rngPush(800 + seed); let out = []; for (let i = 0; i < n; i++) { let w = word08(voc), r = readTouch08(typed08(w, s), voc, s); out.push({ w, raw: r.raw, top: r.list.length ? r.list[0].w : r.raw, p: r.list.length ? r.list[0].p : 0, isNew: !voc.some((v) => v[0] === w) }); } rngPop(); return out; }
function score08(T, th) { let typo = 0, fixed = 0, fresh = 0, spoil = 0, right = 0; for (let t of T) { let o = t.p >= th ? t.top : t.raw; if (o === t.w) right++; if (!t.isNew && t.raw !== t.w) { typo++; if (o === t.w) fixed++; } if (t.isNew) { fresh++; if (t.p >= th) spoil++; } } return { fixed: typo ? fixed / typo : 0, spoil: fresh ? spoil / fresh : 0, right: right / T.length }; }
function next08() { rngPush(9000 + seed08 * 1000 + Math.floor(clock08 * 10)); let w = line08.length % 4 === 2 ? newWord08() : word08(voc08), z = typed08(w, sig08); rngPop(); cur08 = { want: w, zs: z, n: 0 }; ph08 = 0; }
function commit08() { if (!cur08 || !cur08.n) return; let zs = cur08.zs.slice(0, cur08.n), r = readTouch08(zs, voc08, sig08), o = decide08(r, theta08); line08.push({ raw: r.raw, out: o, want: cur08.want }); if (line08.length > 11) line08.shift(); }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock08 += dt; ph08 += dt; if (autoOn) { let L = cur08.zs.length; cur08.n = Math.min(L, Math.floor(ph08 / 0.24)); if (cur08.n === L && !cur08.done && ph08 > 0.24 * L + 1.1) { commit08(); cur08.done = true; } if (ph08 > 0.24 * L + 2.4) next08(); }
  let k8 = [seed08, sig08, voc08.length].join(); if (k8 !== key08) { key08 = k8; sheet08 = test08(seed08, 400, sig08, voc08); }
  let zs = cur08.zs.slice(0, cur08.n), R = zs.length ? readTouch08(zs, voc08, sig08) : null, x = 40, y = 90, w = width * 0.6, h = height - 138, u = Math.min((w - 40) / 10, (h * 0.5) / 4), kx = x + (w - 10 * u) / 2, ky = y + h - 4 * u - 16; geo08 = { u, kx, ky };
  milkBg(); hudTitle('打ち間違いを直す', '← → 境目 θ　↑ ↓ 指の散らばり　L 覚えさせる　キーを押す 自分で打つ（スペースで決める）　N 別の列　A 自動　R はじめから　S 画像を保存');
  boardBox(x, y, w, h, () => {
    noStroke(); fill(226, 242, 238, 240); rect(x + 20, y + 18, w - 40, ky - y - 34, 14); let tx = x + 40, ty = y + 50; say('できた文（下の小さい字 = さわったキーのまま）', tx, ty, DIMC, 13); line08.forEach((q) => { textSize(23); let ww = Math.max(textWidth(q.out), 40); if (tx + ww > x + w - 40) { tx = x + 40; ty += 58; } if (ty > y + 110) return; let ch = q.out !== q.raw, bad = q.want && q.out !== q.want; say(q.out, tx, ty + 36, bad ? BADC : ch ? OKC : INK, 23); say(q.raw, tx, ty + 56, DIMC, 13); tx += ww + 22; });
    ty = y + 116; let raw = R ? R.raw : ''; say('いま　' + (raw || '…'), x + 40, ty + 98, INK, 20); if (autoOn && cur08.want) say('したいこと：' + cur08.want + (voc08.some((v) => v[0] === cur08.want) ? '' : '（表にない）'), x + w - 42, ty + 98, TEAL, 14, RIGHT);
    if (R) { let L = R.list.slice(0, 4), cw = (w - 80) / 5; L.concat([{ w: '新しいことば', p: R.other }]).forEach((q, i) => { let bx = x + 40 + i * cw, by = ty + 116, fix = i === 0 && L.length && q.p >= theta08; glassKey(bx, by, cw - 10, 46, fix ? 1 : 0, 9); say(q.w, bx + cw / 2 - 5, by + 21, INK, q.w.length > 6 ? 13 : 16, CENTER); hbar(bx + 10, by + 30, cw - 30, 7, q.p, i === L.length ? PLUM : TEAL); say(fmtN(q.p * 100, 0) + ' %', bx + cw / 2 - 5, by + 62, DIMC, 12, CENTER); }); }
    let lit = {}; if (zs.length) lit[nearKey(zs[zs.length - 1])] = 1; drawKeys(kx, ky, u, lit); glassKey(kx + 2.5 * u, ky + 3 * u + 4, 5 * u, u - 10, cur08.done ? 0.8 : 0, 8); say('空白（決める）', kx + 5 * u, ky + 3.6 * u, INK, 14, CENTER); glassKey(kx + 8.6 * u, ky + 2 * u + 3, 1.4 * u - 6, u - 6, 0, 8); say('消す', kx + 9.27 * u, ky + 2.58 * u, INK, 14, CENTER);
    if (autoOn) cur08.want.split('').forEach((c, i) => { if (i >= zs.length) return; let q = QPOS[c]; stroke(...COPPER); strokeWeight(2.5); line(kx + q[0] * u, ky + q[1] * u, kx + zs[i][0] * u, ky + zs[i][1] * u); }); zs.forEach((z, i) => { noStroke(); fill(...COPPER); ellipse(kx + z[0] * u, ky + z[1] * u, 19, 19); say(i + 1, kx + z[0] * u, ky + z[1] * u + 4, PANEL, 12, CENTER); }); if (zs.length && autoOn && !cur08.done && ph08 < 0.24 * cur08.zs.length + 0.3) { let z = zs[zs.length - 1]; fingerAt(kx + z[0] * u + 5, ky + z[1] * u + 14, true, 1.1); }
  });
  let rx = x + w + 46, rw = width - rx - 40, S = score08(sheet08, theta08); say('境目 θ = ' + fmtN(theta08, 2) + '　指の散らばり ' + fmtN(sig08, 2) + ' キー', rx, 114, COPPER, 17); say('合成のことば 400 語で', rx, 144, DIMC, 13.5);
  [['打ち間違いを直せた', S.fixed, OKC], ['新しいことばを、別のことばにした', S.spoil, BADC], ['できた文が正しい', S.right, TEAL]].forEach((q, i) => { let yy = 172 + i * 42; say(q[0], rx, yy, INK, 14); say(fmtN(q[1] * 100, 0) + ' %', rx + rw, yy, INK, 15, RIGHT); hbar(rx, yy + 8, rw, 10, q[1], q[2]); }); let raw0 = score08(sheet08, 9).right; say('（まったく直さないとき、正しい文は ' + fmtN(raw0 * 100, 0) + ' %）', rx, 296, DIMC, 13);
  let g = { x: rx + 34, y: 340, w: rw - 40, h: Math.max(90, height * 0.25), x0: 0, x1: 1, y0: 0, y1: 1 }, xs = [], cs = [[], [], []]; for (let i = 0; i <= 25; i++) { let q = score08(sheet08, i / 25); xs.push(i / 25); cs[0].push(q.fixed); cs[1].push(q.spoil); cs[2].push(q.right); } plotAxes(g, '直す境目 θ', '割合', [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1]); drawCurve(g, cs[0], OKC, 3, xs); drawCurve(g, cs[1], BADC, 3, xs); drawCurve(g, cs[2], TEAL, 3, xs); stroke(...COPPER); strokeWeight(2); line(gX(g, theta08), g.y, gX(g, theta08), g.y + g.h);
  let yy = g.y + g.h + 62; if (note08) { say(note08, rx, yy, OKC, 14); yy += 26; } if (yy + 90 < height - 20) sayBox('知っていることばに似た新しいことばは、θ を上げても守りきれない（機械は自信をもってまちがえる）。直したことが見え、すぐもどせて、覚えさせられることが大切。ことばの表は ' + voc08.length + ' 語で、この教材で決めた。', rx, yy, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function own08() { if (autoOn || !cur08.own) { autoOn = false; cur08 = { want: '', zs: [], n: 0, own: true }; } }
function mousePressed() {
  let g = geo08; if (!g) return false; let p = [(mouseX - g.kx) / g.u, (mouseY - g.ky) / g.u]; if (p[0] < -0.3 || p[0] > 10.3 || p[1] < -0.2 || p[1] > 4) return false; own08();
  if (p[1] >= 3) { commit08(); cur08 = { want: '', zs: [], n: 0, own: true }; } else if (p[1] > 2 && p[0] > 8.6) cur08.zs.pop(); else if (cur08.zs.length < 8) cur08.zs.push(p); cur08.n = cur08.zs.length; return false;
}
function keyPressed() {
  if (commonKey('autocorrect', restart08)) { if (autoOn) next08(); else own08(); return false; }
  if (key === LEFT_ARROW) theta08 = Math.max(0, Math.round((theta08 - 0.05) * 100) / 100); else if (key === RIGHT_ARROW) theta08 = Math.min(1, Math.round((theta08 + 0.05) * 100) / 100); else if (key === UP_ARROW) sig08 = Math.min(1, Math.round((sig08 + 0.05) * 100) / 100); else if (key === DOWN_ARROW) sig08 = Math.max(0.1, Math.round((sig08 - 0.05) * 100) / 100); else if (key === 'n' || key === 'N') { seed08++; line08 = []; } else if (key === ' ' && !autoOn) { commit08(); cur08 = { want: '', zs: [], n: 0, own: true }; }
  else if (key === 'l' || key === 'L') { let w = autoOn ? cur08.want : (line08.length ? line08[line08.length - 1].raw : ''); if (w && w.length > 1 && !voc08.some((v) => v[0] === w)) { voc08.push([w, 5]); note08 = '「' + w + '」を覚えた'; } } return false;
}

// やってみよう
// 1. キーをわざと少し外して「sakura」と打とう。どれくらい外しても読みとれる？
// 2. 自分の名前や、好きなものの名前を打とう。勝手に直されたら、θ をどう変える？ L で覚えさせると？
// 3. ↑ で指の散らばりを大きくすると、「正しい文」の曲線の山は、どちらへ動く？
// 4. ★ NEW08 を 0.4 にすると、機械は「新しいことばかも」と思いやすくなる。直し方はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let V = VOC, z = [], A, ok = true; rngPush(31); for (let i = 0; i < 40; i++) { let r = readTouch08(typed08(word08(V), 0.45), V, 0.45); if (!near(sumOf(r.list.map((q) => q.p)) + r.other, 1, 1e-9)) ok = false; } check('たしかさの合計は、いつも 1', ok);
  let v3 = [['ie', 3], ['oto', 2], ['ue', 1]], zz = typed08('ue', 0.5), g = readTouch08(zz, v3, 0.5), all = {}, tot = 0; for (let a of QCH) for (let b of QCH) { let w = a + b, pr = 0.1 / 8 / 676; for (let q of v3) if (q[0] === w) pr += (0.9 * q[1]) / 6; all[w] = pr * pKey08(zz[0], a, 0.5) * pKey08(zz[1], b, 0.5); tot += all[w]; } let nw = (w) => ((0.1 / 8 / 676) * pKey08(zz[0], w[0], 0.5) * pKey08(zz[1], w[1], 0.5)) / tot; check('2 文字の全部の並び 676 通りを調べた答えと、同じたしかさになる', g.list.every((q) => near(q.p + nw(q.w), all[q.w] / tot, 1e-9))); rngPop();
  let T = test08(3, 900, 0.45, V), s = [0, 0.3, 0.6, 0.9, 1.01].map((t) => score08(T, t)); check('θ を上げるほど、直せる打ち間違いも、別のことばにしてしまう新しいことばも、へる（ふえない）', s.every((q, i) => !i || (q.fixed <= s[i - 1].fixed && q.spoil <= s[i - 1].spoil)) && s[4].fixed === 0 && s[4].spoil === 0 && s[0].spoil > 0.9 && s[3].spoil < s[0].spoil - 0.2 && s[3].spoil > 0.05);
  check('ほどよい θ なら、まったく直さないより、正しい文がずっと多い', s[2].right > s[4].right + 0.2); check('指の散らばりがとても小さければ、打ったままで正しい', test08(4, 200, 0.05, V).every((t) => t.raw === t.w));
  rngPush(8); let zs = typed08('nekoji', 0.3); rngPop(); let b = readTouch08(zs, V, 0.3), c = readTouch08(zs, V.concat([['nekoji', 5]]), 0.3); check('表にないことばは「新しいことば」に入り、覚えさせると、そのことばのたしかさが 9 割をこえる', b.list.every((q) => q.w !== 'nekoji') && c.list[0].w === 'nekoji' && c.list[0].p > 0.9);
  check('いちばん近いキー：真ん中をさわれば、そのキー（26 文字とも）', QCH.length === 26 && QCH.every((q) => nearKey(QPOS[q]) === q)); reportSelfTest();
}

// ==================================================
// ここから下は「入力の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function argMin(a) { return argMax(a.map((v) => -v)); }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function milkBg() {                      // 乳白のガラスの机
  background(...MILK); let c = drawingContext, g = c.createLinearGradient(0, 0, width, height); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.5, 'rgba(232,242,239,0.2)'); g.addColorStop(1, 'rgba(176,204,200,0.55)');
  c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...COPPER); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
// ---- 絵の道具：基板・指・矢印
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function boardBox(x, y, w, h, f) {       // 基板（銅の配線と、はんだの点）。f = その上に描く絵
  let c = drawingContext; clipBox(x, y, w, h, 16, () => {
    let g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgb(16,76,82)'); g.addColorStop(1, 'rgb(6,40,48)'); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(206,132,82,0.17)'; c.lineWidth = 3; c.lineJoin = 'round'; let e = 26;
    for (let i = 0; i < 9; i++) { let a = x + w * ((i * 0.618 + 0.05) % 1), b = y + h * ((i * 0.382 + 0.12) % 1), d = i % 2 ? 1 : -1; c.beginPath(); c.moveTo(x - 5, b); c.lineTo(a, b); c.lineTo(a + e * 1.5, b + d * e * 1.5); c.lineTo(a + e * 1.5, d > 0 ? y + h + 5 : y - 5); c.stroke(); c.beginPath(); c.arc(a, b, 6, 0, 7); c.fillStyle = 'rgba(206,132,82,0.24)'; c.fill(); }
    if (f) f();
  });
  noFill(); stroke(...LINEC); strokeWeight(1.5); rect(x, y, w, h, 16);
}
function glassKey(x, y, w, h, on, r) {   // ガラスのボタン（on = 光り方 0〜1）
  if (on > 0.02) { let c = drawingContext; c.save(); c.shadowColor = css(LEMON, 0.9 * on); c.shadowBlur = 18 * on; noStroke(); fill(...LEMON, 255 * on); rect(x, y, w, h, r || 9); c.restore(); }
  noStroke(); fill(...mixCol([206, 228, 224], LEMON, on || 0), 236); rect(x, y, w, h, r || 9); fill(255, 255, 255, 110); rect(x + 3, y + 3, w - 6, Math.max(2, h * 0.3), (r || 9) - 2);
}
function fingerAt(x, y, down, s) {       // ガラスごしに見る指先（down = 押している）
  s = s || 1; if (down) { softDot(x, y, 46 * s, LEMON, 0.75); noFill(); stroke(...LEMON); strokeWeight(2.5); ellipse(x, y, 42 * s, 42 * s); }
  noStroke(); fill(0, 20, 24, 60); ellipse(x + 3, y + (down ? 2 : 8), 28 * s, 30 * s); fill(238, 196, 160, down ? 245 : 190); ellipse(x, y, 27 * s, 30 * s); fill(255, 236, 220, 170); ellipse(x, y - 5 * s, 15 * s, 13 * s);
}
function arrowCur(x, y, s, col) {        // 矢印のカーソル（先が (x, y)）
  let p = [[0, 0], [0, 17], [4, 13.4], [7, 19.6], [9.8, 18.3], [6.9, 12.3], [12.3, 12]]; stroke(...INK); strokeWeight(1.6); fill(...(col || [255, 255, 255])); beginShape(); for (let q of p) vertex(x + q[0] * s, y + q[1] * s); endShape(CLOSE);
}
function inBox(px, py, x, y, w, h) { return px >= x && px <= x + w && py >= y && py <= y + h; }
// ---- キーボードの配列（1 = キー 1 つの幅）
const QROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], QOFF = [0, 0.5, 1.5];
const QPOS = {}; QROWS.forEach((r, j) => r.split('').forEach((c, i) => (QPOS[c] = [i + 0.5 + QOFF[j], j + 0.5])));
const QCH = QROWS.join('').split('');
function nearKey(p) { let b = 'q', d = 1e9; for (let c of QCH) { let e = Math.hypot(p[0] - QPOS[c][0], p[1] - QPOS[c][1]); if (e < d) { d = e; b = c; } } return b; }   // いちばん近いキー
function drawKeys(x, y, u, lit) {        // u = キーの幅（画素）、lit = { 文字: 光り方 }
  for (let c of QCH) { let q = QPOS[c]; glassKey(x + (q[0] - 0.5) * u + 3, y + (q[1] - 0.5) * u + 3, u - 6, u - 6, (lit && lit[c]) || 0, 8); say(c, x + q[0] * u, y + q[1] * u + u * 0.13, INK, u * 0.38, CENTER); }
}
// ---- ことばの表：[ローマ字, 出やすさ]（出やすさは、この教材で決めた数）
const VOC = [['sakura', 9], ['sakana', 8], ['sakaya', 1], ['asahi', 5], ['ashita', 9], ['neko', 9], ['niku', 6], ['nori', 3], ['kumo', 5], ['kuma', 5], ['kame', 4], ['kasa', 6], ['kaze', 7], ['mizu', 9], ['mise', 8], ['mono', 6], ['yama', 8], ['yume', 7], ['yuki', 6], ['uta', 6], ['ume', 3], ['umi', 8], ['inu', 9], ['ie', 7], ['tori', 6], ['tera', 3], ['tegami', 5], ['denwa', 6], ['densha', 8], ['hana', 9], ['hashi', 6], ['hoshi', 7], ['michi', 7], ['machi', 8], ['matsu', 4], ['natsu', 6], ['fuyu', 5], ['haru', 7], ['aki', 5], ['obasan', 4], ['obaasan', 4], ['gohan', 9], ['pan', 6], ['ringo', 6], ['mikan', 4], ['kokoro', 6], ['hikari', 5], ['midori', 5], ['garasu', 2], ['oto', 6]];
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h, 6);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 40, height - 14, autoOn ? COPPER : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? 30 : x, y === undefined ? height - 14 : y); }
