/* ============ 第 7 章　看不見的電：靜電與電路 ============
   節次：課本第 4 章 4-1 靜電現象、4-2 電流、4-3 電壓、4-4 電阻與歐姆定律
   內容：觀念整理與例題皆為自編，數字以程式驗算。
   課綱邊界（本章刻意不放）：並聯 1/R 公式（課外補充）、基本電荷的精確計數題、電功率與電能的計算練習（九下）。
   延伸 3 頁：九下電學總覽、金屬／水銀／水的導電、莫耳與電子；標「課外」的不列入會考範圍。
   動畫：requestAnimationFrame 迴圈，元素離開頁面（isConnected 為 false）就自動停止；
         verify_deck 的 stub 沒有 requestAnimationFrame，loop() 會只畫一格。
   ============================================================ */
window.DECK = window.DECK || [];
(function () {
  const C = '#db2777';
  const RED = '#e11d48', GRN = '#059669', BLU = '#2563eb', VIO = '#7c3aed', AMB = '#d97706';
  const INK = '#172033', GRY = '#64748b';

  // 標準 SVG 包裝：一定要用這個，圖才會自適應欄寬
  function svg(vb, inner) {
    return `<div style="width:100%;text-align:center"><svg viewBox="${vb}" style="max-width:100%">${inner}</svg></div>`;
  }
  const TX = (x, y, s, o = {}) =>
    `<text x="${x}" y="${y}" ${o.anchor ? `text-anchor="${o.anchor}"` : ''} font-size="${o.fs || 15}" font-weight="${o.fw || 800}" fill="${o.c || INK}">${s}</text>`;
  const BOX = (x, y, w, h, o = {}) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r || 12}" fill="${o.fill || '#fff'}" stroke="${o.stroke || '#dce3ee'}" stroke-width="${o.sw || 1.8}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
  const LN = (x1, y1, x2, y2, c = INK, w = 3, dash = '') =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  // 箭頭（自己算三角形箭頭，不用 <marker>，避免同頁多張圖 id 打架）
  const ARW = (x1, y1, x2, y2, c, w = 3) => {
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 1) return '';
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L, hl = Math.min(11, L), hw = 6;
    const bx = x2 - ux * hl, by = y2 - uy * hl;
    return `<line x1="${x1}" y1="${y1}" x2="${bx}" y2="${by}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>` +
      `<polygon points="${x2},${y2} ${bx - uy * hw},${by + ux * hw} ${bx + uy * hw},${by - ux * hw}" fill="${c}"/>`;
  };
  // 正離子（不會動）與電子（會跑）
  const ION = (x, y, r = 9) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#fde2e7" stroke="${RED}" stroke-width="1.6"/>` +
    `<text x="${x}" y="${y + 4.5}" text-anchor="middle" font-size="13" font-weight="900" fill="${RED}">+</text>`;
  const ELE = (x, y, r = 7) =>
    `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${BLU}" stroke="#fff" stroke-width="1.2"/>` +
    `<text x="${x.toFixed(1)}" y="${(y + 3.6).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="900" fill="#fff">−</text>`;
  const DOT = (x, y, c = BLU, r = 4.2) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${c}"/>`;

  const fmt = (v, d = 2) => String(+v.toFixed(d));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const clock = () => (typeof performance !== 'undefined' ? performance.now() : 0);
  // 動畫迴圈：el 離開頁面就停；沒有 requestAnimationFrame（檢查腳本）時只畫一格
  function loop(el, f) {
    if (typeof requestAnimationFrame !== 'function') { f(clock()); return; }
    const g = (t) => { if (!el.isConnected) return; f(t); requestAnimationFrame(g); };
    requestAnimationFrame(g);
  }
  // 折線上的點：pts 為 [ [x,y],...]，u 為 0~1 的長度比例（u 可超出，自動取餘數＝繞圈）
  function along(pts, u, closed) {
    const P = closed ? pts.concat([pts[0]]) : pts;
    const seg = [];
    let tot = 0;
    for (let i = 0; i < P.length - 1; i++) { const d = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); seg.push(d); tot += d; }
    let s = closed ? (((u % 1) + 1) % 1) * tot : Math.max(0, Math.min(1, u)) * tot;
    for (let i = 0; i < seg.length; i++) {
      if (s <= seg[i] || i === seg.length - 1) {
        const k = seg[i] ? Math.min(1, s / seg[i]) : 0;
        return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k];
      }
      s -= seg[i];
    }
    return P[0];
  }
  // 一組會「飛到新位置」的點：set(新路徑陣列) 之後用 at(i, now) 取得目前位置
  function flock(n) {
    let paths = Array.from({ length: n }, () => [ [0, 0]]), t0 = -1e9;
    return {
      set(newTargets, routes, snap) {
        // routes[i]：從目前位置到新位置中途要經過的點（例如經手指流到地面）
        paths = newTargets.map((tg, i) => {
          const cur = snap ? tg : this.cur[i] || tg;
          return [cur].concat(routes && routes[i] ? routes[i] : []).concat([tg]);
        });
        t0 = snap ? -1e9 : clock();
      },
      cur: [],
      at(i, now, dur = 900) {
        const u = ease(Math.max(0, Math.min(1, (now - t0) / dur)));
        const p = along(paths[i], u, false);
        this.cur[i] = p;
        return p;
      }
    };
  }

  // 易錯對照表（HTML，左右兩欄）
  function xo(rows) {
    // class 名（xo／xo-bad／xo-good／xo-h／xo-t）供 theme-dark.css 深色模式覆蓋行內色
    return `<div class="xo" style="width:97%;margin:0 auto;display:flex;flex-direction:column;gap:8px">` +
      rows.map(r => `<div style="display:flex;gap:8px;align-items:stretch">
        <div class="xo-bad" style="flex:1;background:#fdeef2;border:1.5px solid #f3c4d0;border-radius:12px;padding:7px 11px">
          <div class="xo-h" style="font-size:11.5px;font-weight:900;color:${RED};margin-bottom:2px">✗ 常見錯誤</div>
          <div class="xo-t" style="font-size:13.5px;color:#172033;line-height:1.55">${r[0]}</div></div>
        <div class="xo-good" style="flex:1;background:#eef7f2;border:1.5px solid #bfe0d1;border-radius:12px;padding:7px 11px">
          <div class="xo-h" style="font-size:11.5px;font-weight:900;color:${GRN};margin-bottom:2px">✓ 正確想法</div>
          <div class="xo-t" style="font-size:13.5px;color:#172033;line-height:1.55">${r[1]}</div></div>
      </div>`).join('') + `</div>`;
  }

  window.DECK.push({
    ch: 7,
    title: '看不見的電：靜電與電路',
    color: C,
    sections: ['4-1 靜電現象', '4-2 電流', '4-3 電壓', '4-4 電阻與歐姆定律', '延伸 三個好問題'],
    slides: [
      /* ---------------- 4-1 摩擦起電 ---------------- */
      {
        sec: '4-1', secName: '靜電現象',
        title: '摩擦起電＝搶電子：搶到的帶負電，被搶的帶正電',
        points: [
          '物質裡有<b>正電（質子）</b>和<b>負電（電子）</b>，平常一樣多 → 不帶電。',
          '摩擦時<span class="k">只有電子會搬家</span>，質子留在原地。',
          '得到電子 → 帶負電；失去電子 → 帶正電；兩邊電量<b>一樣大</b>。',
          '拖滑桿換材料、多摩擦幾下，看電子往哪邊跑。'
        ],
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>材料 <span class="ival" id="pv">玻璃棒＋絲絹</span></label>
            <input type="range" id="pr" min="0" max="1" step="1" value="0">
            <label>摩擦 <span class="ival" id="rv">0</span> 下</label>
            <input type="range" id="rb" min="0" max="3" step="1" value="0"></div></div>`;
          const PAIRS = [
            { L: '玻璃棒', R: '絲絹', loser: 0, fillL: '#e0f2fe', fillR: '#fef3c7' },   // 玻璃失去電子 → 正
            { L: '塑膠尺', R: '毛皮', loser: 1, fillL: '#ede9fe', fillR: '#f5e6d3' }    // 毛皮失去電子 → 正
          ];
          const X0 = [30, 240], W = 170;
          const slotX = (side, i) => X0[side] + 22 + i * 25.2;
          const fl = flock(12);
          let pair = -1, st = { p: 0, n: 0 };
          const targets = (p, n) => {
            const P = PAIRS[p], lose = P.loser, win = 1 - lose;
            const t = [];
            for (let side = 0; side < 2; side++) {
              for (let i = 0; i < 6; i++) {
                const leaving = side === lose && i >= 6 - n;
                if (!leaving) t.push([slotX(side, i), 128]);
                else { const j = i - (6 - n); t.push([slotX(win, j) + 12, 156]); }
              }
            }
            return t;
          };
          const draw = () => {
            const p = +h.querySelector('#pr').value || 0, n = +h.querySelector('#rb').value || 0;
            const P = PAIRS[p];
            h.querySelector('#pv').textContent = `${P.L}＋${P.R}`;
            h.querySelector('#rv').textContent = n;
            fl.set(targets(p, n), null, p !== pair);
            pair = p; st = { p, n };
            let s = '';
            [0, 1].forEach(side => {
              s += BOX(X0[side], 72, W, 104, { r: 18, fill: side ? P.fillR : P.fillL, stroke: '#94a3b8' });
              s += TX(X0[side] + W / 2, 62, side ? P.R : P.L, { fs: 16, anchor: 'middle' });
              for (let i = 0; i < 6; i++) s += ION(slotX(side, i), 98);
              const q = n === 0 ? 0 : (side === P.loser ? n : -n);
              const lab = q === 0 ? '不帶電' : (q > 0 ? `帶正電 +${q}` : `帶負電 −${n}`);
              s += TX(X0[side] + W / 2, 204, lab, { fs: 16, anchor: 'middle', c: q === 0 ? GRY : (q > 0 ? RED : BLU) });
            });
            if (n > 0) {
              const from = P.loser === 0 ? 196 : 244, to = P.loser === 0 ? 244 : 196;
              s += ARW(from, 40, to, 40, BLU, 3.5) + TX(220, 30, '電子', { fs: 12, c: BLU, anchor: 'middle' });
            }
            s += TX(220, 238, n === 0 ? '還沒摩擦：正電＝負電，兩邊都不帶電' :
              `${P.loser === 0 ? P.L : P.R}的電子被${P.loser === 0 ? P.R : P.L}搶走 ${n} 個`, { fs: 14, anchor: 'middle', c: INK });
            s += TX(220, 262, '紅色＋（質子）永遠不動，會跑的只有藍色電子', { fs: 12.5, anchor: 'middle', c: GRY, fw: 700 });
            h.querySelector('#fig').innerHTML = svg('0 0 440 280', s + `<g class="dyn"></g>`);
            if (typeof paint === 'function') paint(clock());
          };
          const paint = (now) => {
            const g = h.querySelector('#fig .dyn'); if (!g) return;
            let s = '';
            for (let i = 0; i < 12; i++) { const [x, y] = fl.at(i, now, 800); s += ELE(x + Math.sin(now / 260 + i * 1.7) * 1.3, y + Math.cos(now / 310 + i) * 1.3); }
            g.innerHTML = s;
          };
          h.querySelector('#pr').oninput = draw;
          h.querySelector('#rb').oninput = draw;
          draw();
          loop(h.querySelector('#fig'), paint);
        },
        caption: '電子少的一邊不是「得到正電」，而是「少了負電」。兩物摩擦後一正一負，電量相等。',
        example: {
          q: '用毛皮摩擦塑膠尺後，塑膠尺帶 6 個基本電荷的負電。毛皮帶什麼電？電量多少？',
          steps: ['塑膠尺帶負電 → 電子從毛皮跑到塑膠尺。', '毛皮少了 6 個電子，質子數比電子數多 6。'],
          ans: '帶正電，6 個基本電荷'
        }
      },

      /* ---------------- 4-1 庫侖定律 ---------------- */
      {
        sec: '4-1', secName: '靜電現象',
        title: '靜電力：電量越大越強，距離拉遠掉得很快（距離平方）',
        points: [
          '同性電<b>相斥</b>、異性電<b>相吸</b>；兩球受力一樣大、方向相反。',
          '<span class="k">靜電力 ∝ 電量乘積 ÷ 距離²</span>。',
          '距離變 2 倍 → 力變 \\(\\frac{1}{4}\\)；距離變 3 倍 → 力變 \\(\\frac{1}{9}\\)。',
          '拖滑桿改距離、電量；按按鈕切換同性／異性。'
        ],
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>距離 <span class="ival" id="dv">1</span> 倍</label>
            <input type="range" id="ds" min="1" max="3" step="1" value="1">
            <label>左球電量 <span class="ival" id="qv">1</span> 倍</label>
            <input type="range" id="qs" min="1" max="3" step="1" value="1">
            <button class="ibtn" id="sg">切換成異性電</button></div></div>`;
          let opp = false;
          const gcd = (a, b) => (b ? gcd(b, a % b) : a);
          const draw = () => {
            const r = +h.querySelector('#ds').value || 1, k = +h.querySelector('#qs').value || 1;
            h.querySelector('#dv').textContent = r; h.querySelector('#qv').textContent = k;
            h.querySelector('#sg').textContent = opp ? '切換成同性電' : '切換成異性電';
            const F = k / (r * r), g = gcd(k, r * r), num = k / g, den = (r * r) / g;
            const xL = 220 - r * 52, xR = 220 + r * 52, y = 105;
            const rL = 16 + k * 5, rR = 21;
            let s = LN(xL, y + 46, xR, y + 46, GRY, 1.5, '4 4') + TX(220, y + 64, `距離 ${r} 倍`, { fs: 13, c: GRY, anchor: 'middle' });
            const ball = (x, rr, pos, lab) =>
              `<circle cx="${x}" cy="${y}" r="${rr}" fill="${pos ? '#fde2e7' : '#dbeafe'}" stroke="${pos ? RED : BLU}" stroke-width="2.5"/>` +
              TX(x, y + 6, pos ? '+' : '−', { fs: 22, c: pos ? RED : BLU, anchor: 'middle' }) +
              TX(x, y - rr - 8, lab, { fs: 13, anchor: 'middle' });
            s += ball(xL, rL, true, `${k}q`) + ball(xR, rR, !opp, 'q');
            // 受力方向小箭頭（長度依力的大小，最短 14）
            const al = 12 + 22 * Math.min(1, F), gap = xR - rR - xL - rL;
            if (opp) {
              const ai = Math.min(al, (gap - 10) / 2);
              s += ARW(xL + rL + 3, y, xL + rL + 3 + ai, y, AMB, 3.5) + ARW(xR - rR - 3, y, xR - rR - 3 - ai, y, AMB, 3.5);
            } else {
              s += ARW(xL - rL - 3, y, xL - rL - 3 - al, y, AMB, 3.5) + ARW(xR + rR + 3, y, xR + rR + 3 + al, y, AMB, 3.5);
            }
            s += TX(220, 34, opp ? '異性相吸 → 互相靠近' : '同性相斥 → 互相推開', { fs: 16, anchor: 'middle', c: AMB });
            // 力的長條（以距離 1、電量 1 的力 F₀ 為基準）
            const bx = 40, bw = 100;   // 1 個 F₀ 的長度
            s += TX(bx, 214, '靜電力', { fs: 13, c: GRY });
            s += `<rect x="${bx + 52}" y="200" width="${Math.max(2, bw * F)}" height="20" rx="6" fill="${AMB}"/>`;
            s += LN(bx + 52 + bw, 192, bx + 52 + bw, 228, INK, 1.5, '3 3') + TX(bx + 52 + bw, 246, 'F₀', { fs: 12, c: INK, anchor: 'middle' });
            const frac = den === 1 ? `${num}` : `${num}/${den}`;
            s += TX(220, 270, `F ＝ ${k} ÷ ${r}² ＝ ${frac} F₀`, { fs: 16, anchor: 'middle', c: C });
            h.querySelector('#fig').innerHTML = svg('0 0 440 280', s);
          };
          h.querySelector('#ds').oninput = draw;
          h.querySelector('#qs').oninput = draw;
          h.querySelector('#sg').onclick = () => { opp = !opp; draw(); };
          draw();
        },
        caption: '電量乘積 3 倍、距離 3 倍：力只剩 3 ÷ 9 ＝ 1/3。距離影響比電量大。',
        example: {
          q: '兩帶電小球相距 r 時，靜電力為 F。把一球電量變 2 倍、距離拉成 3r，靜電力變多少？',
          steps: ['電量乘積變 2 倍 → 力 ×2。', '距離 3 倍 → 力 ÷ \\(3^2=9\\)。', '\\(F\\times 2\\div 9=\\frac{2}{9}F\\)。'],
          ans: '\\(\\frac{2}{9}F\\)'
        }
      },

      /* ---------------- 4-1 感應起電 ---------------- */
      {
        sec: '4-1', secName: '靜電現象',
        title: '感應起電四步驟：靠近、接地、先移手指、再移棒子',
        points: [
          '帶電體<b>靠近</b>金屬球：球裡的自由電子被推（或吸）到一邊。',
          '手指接觸＝<span class="k">接地</span>：電子經人體在球和地面之間流動。',
          '<b>先移手指、再移棒子</b>，電荷才回不去；順序顛倒就白做。',
          '感應起電：球帶的電和棒子<b>相反</b>。按按鈕試試錯的順序。'
        ],
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>步驟 <span class="ival" id="sv">1</span> / 5</label>
            <input type="range" id="st" min="0" max="4" step="1" value="0">
            <button class="ibtn" id="od">改成錯的順序</button></div></div>`;
          const cx = 165, cy = 135, R = 62, rad = Math.PI / 180;
          const P = (r, deg) => [cx + r * Math.cos(deg * rad), cy - r * Math.sin(deg * rad)];
          const ions = [0, 45, 90, 135, 180, 225, 270, 315].map(d => P(36, d));
          const home = (m) => Array.from({ length: m }, (_, i) => P(i % 2 ? 50 : 20, 22.5 + i * (360 / m)));
          const arc = (m) => Array.from({ length: m }, (_, i) => P(i % 2 ? 46 : 33, -40 + (i - (m - 1) / 2) * (m > 5 ? 17 : 22)));
          const TOUCH = P(R, -30), FEND = [262, 238];
          const ground = (j) => [252 + j * 18, 271];
          const LEAVE = [3, 4, 5];   // 離手指最近的三個電子
          const fl = flock(8);
          let wrong = false, last = -1;
          // 每一步的狀態：棒子、手指、電子位置
          const state = (s) => {
            const rod = s >= 1 && (wrong ? s <= 2 : s <= 3);
            const finger = wrong ? (s === 2 || s === 3) : s === 2;
            let pos, out = 0;
            if (s === 0) pos = home(8);
            else if (s === 1) pos = arc(8);
            else if (!wrong || s === 2) {
              out = 3;
              const keep = s === 4 ? home(5) : arc(5);
              let k = 0; pos = [];
              for (let i = 0; i < 8; i++) pos.push(LEAVE.includes(i) ? ground(LEAVE.indexOf(i)) : keep[k++]);
            } else pos = home(8);   // 錯的順序：移開棒子後電子全跑回來
            return { rod, finger, pos, out };
          };
          const TXT = {
            ok: [
              ['① 金屬球不帶電', '正、負電荷一樣多', '平均分布'],
              ['② 負電棒子靠近', '電子被排斥', '跑到遠端（右下）'],
              ['③ 手指接觸＝接地', '被推開的電子', '經手指流到地面'],
              ['④ 先移開手指', '通道斷了', '電子回不來'],
              ['⑤ 再移開棒子', '剩下的電子散開', '金屬球帶正電']
            ],
            bad: [
              ['① 金屬球不帶電', '正、負電荷一樣多', '平均分布'],
              ['② 負電棒子靠近', '電子被排斥', '跑到遠端（右下）'],
              ['③ 手指接觸＝接地', '被推開的電子', '經手指流到地面'],
              ['④ 先移開棒子 ✗', '手指還在！', '電子從地面跑回來'],
              ['⑤ 再移開手指', '電子全回來了', '金屬球不帶電']
            ]
          };
          const draw = () => {
            const s = +h.querySelector('#st').value || 0;
            h.querySelector('#sv').textContent = s + 1;
            h.querySelector('#od').textContent = wrong ? '改回正確順序' : '改成錯的順序';
            const S = state(s), prev = last < 0 ? S : state(last);
            // 經過手指的電子：走「接觸點 → 手指 → 地面」
            const routes = S.pos.map((p, i) => {
              if (!LEAVE.includes(i)) return null;
              const wasOut = last >= 0 && prev.out > 0, isOut = S.out > 0;
              if (!wasOut && isOut) return [TOUCH, FEND];
              if (wasOut && !isOut) return [FEND, TOUCH];
              return null;
            });
            fl.set(S.pos, routes, last < 0 || Math.abs(s - last) > 1);
            last = s;
            let g = `<line x1="${cx}" y1="8" x2="${cx}" y2="${cy - R}" stroke="${GRY}" stroke-width="2"/>` +
              TX(cx + 6, 30, '絕緣線', { fs: 11, c: GRY, fw: 700 });
            g += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#f1f5f9" stroke="#64748b" stroke-width="3"/>`;
            ions.forEach(([x, y]) => { g += ION(x, y, 8); });
            if (S.rod) {
              g += `<g transform="rotate(35 62 48)"><rect x="10" y="38" width="104" height="22" rx="10" fill="#c7d2fe" stroke="${BLU}" stroke-width="2"/>` +
                [0, 1, 2, 3].map(i => TX(28 + i * 22, 54, '−', { fs: 16, c: BLU, anchor: 'middle' })).join('') + `</g>`;
              g += TX(28, 118, '帶負電', { fs: 12, c: BLU }) + TX(28, 133, '的棒子', { fs: 12, c: BLU });
            }
            // 地面
            g += LN(232, 250, 312, 250, INK, 3) + LN(244, 256, 300, 256, INK, 2) + LN(256, 262, 288, 262, INK, 1.5);
            g += TX(320, 248, '地面', { fs: 12, c: GRY });
            if (S.finger) {
              g += `<path d="M ${TOUCH[0] + 4} ${TOUCH[1] + 2} Q ${TOUCH[0] + 40} ${TOUCH[1] + 20} ${FEND[0]} ${FEND[1]}" fill="none" stroke="#f2c6a0" stroke-width="13" stroke-linecap="round"/>`;
              g += TX(TOUCH[0] + 44, TOUCH[1] + 12, '手指', { fs: 12, c: AMB });
            }
            // 右側說明卡
            const T = (wrong ? TXT.bad : TXT.ok)[s];
            const nE = 8 - S.out, net = 8 - nE;
            g += BOX(298, 46, 136, 150, { r: 14, fill: wrong && s >= 3 ? '#fff1f2' : '#fdf2f8', stroke: C, sw: 2 });
            g += TX(366, 72, T[0], { fs: 14, anchor: 'middle', c: C });
            g += TX(366, 102, T[1], { fs: 13, anchor: 'middle' }) + TX(366, 124, T[2], { fs: 13, anchor: 'middle' });
            g += TX(366, 156, '球上：正 8、負 ' + nE, { fs: 12.5, anchor: 'middle', c: GRY });
            g += TX(366, 182, net === 0 ? '淨電荷 0' : `淨電荷 +${net}`, { fs: 16, anchor: 'middle', c: net ? RED : GRY });
            h.querySelector('#fig').innerHTML = svg('0 0 440 280', g + `<g class="dyn"></g>`);
            if (typeof paint === 'function') paint(clock());
          };
          const paint = (now) => {
            const el = h.querySelector('#fig .dyn'); if (!el) return;
            let s = '';
            for (let i = 0; i < 8; i++) { const [x, y] = fl.at(i, now, 1100); s += ELE(x + Math.sin(now / 280 + i * 2.1) * 1.2, y + Math.cos(now / 330 + i) * 1.2, 7); }
            el.innerHTML = s;
          };
          h.querySelector('#st').oninput = draw;
          h.querySelector('#od').onclick = () => { wrong = !wrong; last = -1; draw(); };
          draw();
          loop(h.querySelector('#fig'), paint);
        },
        caption: '示意圖只畫 8 個電子。接地時電子走人體到地面；正電（質子）從頭到尾都沒動。',
        example: {
          q: '改用帶正電的玻璃棒靠近不帶電的金屬球，照正確順序做完感應起電，金屬球帶什麼電？',
          steps: ['正電棒子把球裡的電子吸到近端。', '手指接觸：電子從地面經手指流進球裡。', '先移手指、再移棒子：多出來的電子留在球上。'],
          ans: '帶負電（和棒子相反）'
        }
      },

      /* ---------------- 4-1 易錯 ---------------- */
      {
        sec: '4-1', secName: '靜電現象',
        title: '4-1 易錯：吸引不代表帶電、接地跑的是電子',
        points: [
          '帶電體會吸引<b>不帶電</b>的輕小物體（先感應再吸）。',
          '所以「吸引」不能證明兩個都帶電，「排斥」才能。',
          '感應起電：<b>相反</b>電；接觸起電：<b>相同</b>電。'
        ],
        visual: (h) => {
          h.innerHTML = xo([
            ['兩物互相吸引 → 兩個一定都帶電', '可能一個帶電、一個<b>不帶電</b>；<b>排斥</b>才能確定都帶電'],
            ['手拿金屬棒摩擦，也能帶電', '金屬是導體，電會經<b>手</b>流走；要用絕緣柄'],
            ['接地時，正電從地面流進球裡', '能動的只有<b>電子</b>：電子流出，球才帶正電'],
            ['先移開棒子，再移開手指', '要<b>先移手指</b>，否則電子又流回來'],
            ['感應起電和接觸起電都帶相同電', '感應 → <b>相反</b>；接觸 → <b>相同</b>']
          ]);
        },
        caption: '判斷電荷移動時，一律只動電子：帶正電＝少了電子，帶負電＝多了電子。',
        example: {
          q: '帶負電的氣球靠近不帶電的小紙屑，紙屑被吸起來。紙屑帶電嗎？',
          steps: ['氣球的負電把紙屑靠近的一側感應成正電。', '近端正電被吸的力比遠端負電被推的力大，所以被吸起。', '紙屑整體正負一樣多。'],
          ans: '不帶電（只是被感應）'
        }
      },

      /* ---------------- 4-2 電流 ---------------- */
      {
        sec: '4-2', secName: '電流',
        title: '電流：電荷在導線裡持續流動；電子流方向和電流相反',
        points: [
          '<span class="k">電流 I ＝ 電量 Q ÷ 時間 t</span>，單位安培 A ＝ 庫侖／秒。',
          '規定<b>電流方向</b>：正極 → 外電路 → 負極；電子流正好相反。',
          '開關打開＝<b>斷路</b>：整圈都停，不會「流到一半」。',
          '拖滑桿加電池，看電子跑多快、燈多亮。'
        ],
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>電池 <span class="ival" id="bv">1</span> 顆（串聯）</label>
            <input type="range" id="nb" min="1" max="3" step="1" value="1">
            <button class="ibtn" id="sw">打開開關</button></div></div>`;
          const LOOP = [ [60, 60], [380, 60], [380, 230], [60, 230]];   // 順時鐘＝電流方向
          let on = true, n = 1, ph = 0, tPrev = null;
          const draw = () => {
            n = +h.querySelector('#nb').value || 1;
            h.querySelector('#bv').textContent = n;
            h.querySelector('#sw').textContent = on ? '打開開關' : '關上開關';
            const I = on ? 0.3 * n : 0, eps = I * 6.25e18;
            let s = `<polyline points="60,60 380,60 380,230 60,230 60,60" fill="none" stroke="#94a3b8" stroke-width="5" stroke-linejoin="round"/>`;
            // 電流方向（紅箭頭，正極出發）
            if (on) {
              s += ARW(150, 46, 230, 46, RED, 3) + TX(190, 38, '電流', { fs: 12, c: RED, anchor: 'middle' });
              s += ARW(396, 110, 396, 180, RED, 3);
              s += ARW(290, 246, 210, 246, RED, 3);
            }
            const dyn = `<g class="dyn"></g>`;
            // 電池（左側直立，長線＝正極在上）
            let top = `<rect x="40" y="${145 - n * 14}" width="40" height="${n * 28 + 2}" fill="#f8fafc"/>`;
            for (let i = 0; i < n; i++) {
              const y = 145 - n * 14 + i * 28 + 6;
              top += LN(42, y, 78, y, INK, 3) + LN(50, y + 12, 70, y + 12, INK, 6);
            }
            top += TX(30, 145 - n * 14 + 2, '+', { fs: 16, c: RED, anchor: 'middle' }) + TX(30, 145 + n * 14 + 6, '−', { fs: 18, c: BLU, anchor: 'middle' });
            // 燈泡（右側）
            const glow = on ? 0.25 + 0.25 * n : 0;
            top += `<circle cx="380" cy="145" r="${30 + n * 6}" fill="#fde047" opacity="${glow * 0.55}"/>`;
            top += `<circle cx="380" cy="145" r="20" fill="${on ? '#fef08a' : '#f1f5f9'}" stroke="${INK}" stroke-width="2.5"/>` +
              `<path d="M370 152 L375 138 L380 152 L385 138 L390 152" fill="none" stroke="${INK}" stroke-width="1.8"/>`;
            // 開關（下方）
            top += `<rect x="196" y="222" width="48" height="16" fill="#f8fafc"/>` + `<circle cx="198" cy="230" r="4" fill="${INK}"/><circle cx="242" cy="230" r="4" fill="${INK}"/>`;
            top += on ? LN(198, 230, 242, 230, INK, 3.5) : LN(198, 230, 236, 206, INK, 3.5);
            top += TX(220, 200, on ? '' : '開關打開', { fs: 12, c: RED, anchor: 'middle' });
            // 說明
            top += BOX(110, 82, 222, 108, { r: 14, fill: '#fdf2f8', stroke: C });
            top += TX(221, 110, on ? `電流 I ＝ ${fmt(I)} A` : '斷路：電流 ＝ 0', { fs: 18, anchor: 'middle', c: C });
            top += TX(221, 136, on ? `每秒約 ${(eps / 1e18).toFixed(1)}×10¹⁸ 個電子` : '電子全部停下來', { fs: 13, anchor: 'middle' });
            top += TX(221, 158, '藍點＝電子（逆時鐘跑）', { fs: 12, anchor: 'middle', c: BLU, fw: 700 });
            top += TX(221, 178, '紅箭頭＝電流（順時鐘）', { fs: 12, anchor: 'middle', c: RED, fw: 700 });
            h.querySelector('#fig').innerHTML = svg('0 0 440 280', s + dyn + top);
            if (typeof paint === 'function') paint(clock());
          };
          const paint = (now) => {
            const el = h.querySelector('#fig .dyn'); if (!el) return;
            const dt = tPrev === null ? 0 : Math.min(0.05, (now - tPrev) / 1000); tPrev = now;
            if (on) ph -= dt * 0.05 * n;   // 電子逆著電流方向
            let s = '';
            for (let i = 0; i < 24; i++) { const [x, y] = along(LOOP, ph + i / 24, true); s += DOT(x, y, BLU, 4.5); }
            el.innerHTML = s;
          };
          h.querySelector('#nb').oninput = draw;
          h.querySelector('#sw').onclick = () => { on = !on; draw(); };
          draw();
          loop(h.querySelector('#fig'), paint);
        },
        caption: '示意：燈泡當作固定 5 Ω，一顆電池 1.5 V。實際電子在導線裡走得很慢，動畫放大了速度。',
        example: {
          q: '一條導線通過 0.5 A 的電流 2 分鐘，共有多少庫侖的電量通過？',
          steps: ['時間換成秒：2 分鐘 ＝ 120 秒。', '\\(Q=I\\times t=0.5\\times120=60\\) 庫侖。'],
          ans: '60 庫侖'
        }
      },

      /* ---------------- 4-2 串並聯 ---------------- */
      {
        sec: '4-2', secName: '電流',
        title: '串聯一條路、並聯分岔路：拿掉一盞燈試試看',
        points: [
          '<span class="k">串聯</span>：只有一條路，電流處處相同；拿掉一盞，<b>全部熄滅</b>。',
          '<span class="k">並聯</span>：每盞各走一條路；總電流 ＝ 各分支相加。',
          '並聯拿掉一盞，其他盞<b>亮度不變</b>，只是總電流變小。',
          '安培計要<b>串聯</b>在要量的那一段上。'
        ],
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>接法 <span class="ival" id="mv">串聯</span></label>
            <input type="range" id="md" min="0" max="1" step="1" value="0">
            <label>拿掉 <span class="ival" id="rmv">無</span></label>
            <input type="range" id="rm" min="0" max="3" step="1" value="0"></div></div>`;
          const NAME = ['甲', '乙', '丙'], V = 3, Rb = 6;
          let paths = [], speeds = [], ph = 0, tPrev = null;
          const bulb = (x, y, I, gone, name) => {
            if (gone) return `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="${GRY}" stroke-width="2" stroke-dasharray="4 3"/>` +
              TX(x, y + 5, '✕', { fs: 15, c: RED, anchor: 'middle' }) + TX(x, y - 22, name, { fs: 13, anchor: 'middle' });
            const P = I * I * Rb;   // 亮度大約看功率
            return `<circle cx="${x}" cy="${y}" r="${18 + 16 * Math.min(1, P / 1.5)}" fill="#fde047" opacity="${(0.08 + 0.55 * Math.min(1, P / 1.5)).toFixed(2)}"/>` +
              `<circle cx="${x}" cy="${y}" r="15" fill="${I ? '#fef08a' : '#f1f5f9'}" stroke="${INK}" stroke-width="2.2"/>` +
              TX(x, y - 22, name, { fs: 13, anchor: 'middle' }) +
              TX(x, y + 34, I ? `${I === 0.5 ? '0.5' : '1/6'} A` : '0 A', { fs: 12, anchor: 'middle', c: I ? C : GRY });
          };
          const draw = () => {
            const par = (+h.querySelector('#md').value || 0) === 1, rm = +h.querySelector('#rm').value || 0;
            h.querySelector('#mv').textContent = par ? '並聯' : '串聯';
            h.querySelector('#rmv').textContent = rm ? NAME[rm - 1] : '無';
            let s = '', top = '', total = 0;
            paths = []; speeds = [];
            // 電池（左側）＋ 安培計（左下主線）
            top += `<rect x="36" y="118" width="48" height="40" fill="#f8fafc"/>` + LN(40, 128, 80, 128, INK, 3) + LN(50, 142, 70, 142, INK, 6);
            top += TX(26, 132, '+', { fs: 15, c: RED, anchor: 'middle' }) + TX(26, 150, '−', { fs: 17, c: BLU, anchor: 'middle' }) + TX(90, 140, '3 V', { fs: 12, c: GRY });
            if (!par) {
              s += `<polyline points="60,128 60,60 390,60 390,230 60,230 60,142" fill="none" stroke="#94a3b8" stroke-width="4.5"/>`;
              const I = rm ? 0 : V / (3 * Rb);
              [150, 240, 330].forEach((x, i) => { top += `<rect x="${x - 16}" y="52" width="32" height="16" fill="#f8fafc"/>` + bulb(x, 60, I, rm === i + 1, NAME[i]); });
              total = I;
              if (I) { paths.push([ [60, 60], [390, 60], [390, 230], [60, 230]]); speeds.push(I); }
            } else {
              s += `<polyline points="60,128 60,60 360,60" fill="none" stroke="#94a3b8" stroke-width="4.5"/>` +
                `<polyline points="60,142 60,230 360,230" fill="none" stroke="#94a3b8" stroke-width="4.5"/>`;
              [180, 270, 360].forEach((x, i) => {
                s += LN(x, 60, x, 230, '#94a3b8', 4.5);
                const gone = rm === i + 1, I = gone ? 0 : V / Rb;
                top += `<rect x="${x - 16}" y="129" width="32" height="32" fill="#f8fafc"/>` + bulb(x, 145, I, gone, NAME[i]);
                if (!gone) { paths.push([ [60, 60], [x, 60], [x, 230], [60, 230]]); speeds.push(I); total += I; }
              });
            }
            // 安培計（主線）
            top += `<circle cx="110" cy="230" r="15" fill="#fff" stroke="${VIO}" stroke-width="2.5"/>` + TX(110, 235, 'A', { fs: 14, c: VIO, anchor: 'middle' });
            const tt = total === 0 ? '0' : (par ? fmt(total) : '1/6');
            top += BOX(130, 244, 210, 30, { r: 10, fill: '#f5f3ff', stroke: VIO });
            top += TX(235, 264, `安培計（總電流）＝ ${tt} A`, { fs: 14, anchor: 'middle', c: VIO });
            if (!par && rm) top += TX(225, 120, '斷了一盞 → 整條路斷了，全部熄滅', { fs: 14, anchor: 'middle', c: RED });
            if (par && rm) top += TX(225, 30, '其他燈亮度不變，總電流變小', { fs: 14, anchor: 'middle', c: GRN });
            h.querySelector('#fig').innerHTML = svg('0 0 440 280', s + `<g class="dyn"></g>` + top);
            if (typeof paint === 'function') paint(clock());
          };
          const paint = (now) => {
            const el = h.querySelector('#fig .dyn'); if (!el) return;
            const dt = tPrev === null ? 0 : Math.min(0.05, (now - tPrev) / 1000); tPrev = now;
            ph += dt;
            let s = '';
            paths.forEach((p, k) => {
              const m = 14;
              for (let i = 0; i < m; i++) { const [x, y] = along(p, -ph * speeds[k] * 0.22 + i / m + k * 0.023, true); s += DOT(x, y, BLU, 3.6); }
            });
            el.innerHTML = s;
          };
          h.querySelector('#md').oninput = draw;
          h.querySelector('#rm').oninput = draw;
          draw();
          loop(h.querySelector('#fig'), paint);
        },
        caption: '示意：每盞燈當作 6 Ω、電池 3 V。並聯時主線上的電子比分支多，因為三條分支的電流都要從主線經過。',
        example: {
          q: '天花板 5 盞相同燈泡並聯，每盞電流 0.4 A。關掉 2 盞後，主線電流是多少？',
          steps: ['並聯各走各的路，還亮的燈電流不變，仍是 0.4 A。', '還亮 3 盞：\\(0.4\\times3=1.2\\) A。'],
          ans: '1.2 A'
        }
      },

      /* ---------------- 4-3 水位差＝電壓 ---------------- */
      {
        sec: '4-3', secName: '電壓',
        title: '電壓像水位差：水位差越大推得越用力，水管越細越難流',
        points: [
          '<span class="k">電壓</span>：推動電荷流動的力量，像水位差；單位伏特（V）。',
          '電池像<b>抽水機</b>：一直把水抽高，維持水位差。',
          '電池串聯：電壓相加（1.5 V × 2 ＝ 3 V）；並聯：電壓不變。',
          '拖滑桿：水位（電壓）和水管粗細（電阻）怎麼影響水流（電流）？'
        ],
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>電壓 <span class="ival" id="wvv">3</span> V</label>
            <input type="range" id="wv" min="1" max="4" step="1" value="2">
            <label>電阻 <span class="ival" id="wrv">15</span> Ω</label>
            <input type="range" id="wr" min="0" max="2" step="1" value="1"></div></div>`;
          const RS = [30, 15, 10], TH = [5, 10, 16];
          let I = 0.2, th = 10, ang = 0, ph = 0, tPrev = null;
          const draw = () => {
            const n = +h.querySelector('#wv').value || 2, ri = +h.querySelector('#wr').value || 0;
            const V = 1.5 * n, R = RS[ri];
            I = V / R; th = TH[ri];
            h.querySelector('#wvv').textContent = fmt(V); h.querySelector('#wrv').textContent = R;
            const lvl = 214 - 26 * n;   // 高水槽水面
            let s = '';
            // 高水槽
            s += `<rect x="30" y="${lvl}" width="80" height="${222 - lvl}" fill="#93c5fd" opacity="0.85"/>`;
            s += `<path d="M30 84 L30 222 L110 222 L110 84" fill="none" stroke="${INK}" stroke-width="3"/>`;
            // 低水池
            s += `<rect x="330" y="200" width="80" height="26" fill="#93c5fd" opacity="0.85"/>`;
            s += `<path d="M330 176 L330 226 L410 226 L410 176" fill="none" stroke="${INK}" stroke-width="3"/>`;
            // 水管
            s += `<rect x="110" y="${212 - th / 2}" width="220" height="${th}" fill="#bfdbfe" stroke="${INK}" stroke-width="1.5"/>`;
            // 水位差標示
            s += LN(18, lvl, 18, 200, VIO, 2, '4 3') + ARW(18, 200, 18, lvl + 2, VIO, 2.5) + LN(110, 200, 330, 200, VIO, 1.2, '3 4');
            s += TX(8, 244, '↑ 水位差＝電壓', { fs: 12, c: VIO });
            // 抽水機（電池）：從低水池抽回高水槽
            s += `<path d="M 370 172 C 370 40, 120 40, 92 ${Math.min(lvl - 8, 120)}" fill="none" stroke="${AMB}" stroke-width="3" stroke-dasharray="7 5"/>`;
            s += ARW(98, Math.min(lvl - 8, 120) - 14, 92, Math.min(lvl - 8, 120), AMB, 3);
            s += BOX(184, 34, 108, 28, { r: 14, fill: '#fffbeb', stroke: AMB }) + TX(238, 53, '抽水機＝電池', { fs: 13, c: AMB, anchor: 'middle' });
            s += TX(220, 246, `水管${['細', '中', '粗'][ri]} ＝ 電阻 ${R} Ω`, { fs: 13, c: GRY, anchor: 'middle' });
            // 結果
            s += BOX(132, 84, 176, 70, { r: 14, fill: '#fdf2f8', stroke: C });
            s += TX(220, 110, `電流 ＝ ${fmt(V)} ÷ ${R}`, { fs: 15, anchor: 'middle' });
            s += TX(220, 138, `＝ ${fmt(I)} A`, { fs: 20, anchor: 'middle', c: C });
            s += TX(220, 272, '水流＝電流：水位差大、水管粗 → 流得快', { fs: 12.5, anchor: 'middle', c: INK, fw: 700 });
            h.querySelector('#fig').innerHTML = svg('0 0 440 280', s + `<g class="dyn"></g>`);
            if (typeof paint === 'function') paint(clock());
          };
          const paint = (now) => {
            const el = h.querySelector('#fig .dyn'); if (!el) return;
            const dt = tPrev === null ? 0 : Math.min(0.05, (now - tPrev) / 1000); tPrev = now;
            ang += dt * I * 900; ph += dt * I * 1.6;
            let s = '';
            for (let i = 0; i < 10; i++) { const x = 112 + (((ph + i / 10) % 1) * 216); s += DOT(x, 212, '#1d4ed8', Math.max(2, th / 2.6)); }
            // 水車（轉速＝電流）
            const wx = 220, wy = 212 - th / 2 - 22;
            s += `<g transform="rotate(${(ang % 360).toFixed(1)} ${wx} ${wy})">` +
              [0, 60, 120, 180, 240, 300].map(d => { const r = d * Math.PI / 180; return LN(wx, wy, wx + 20 * Math.cos(r), wy + 20 * Math.sin(r), '#92400e', 3); }).join('') +
              `</g><circle cx="${wx}" cy="${wy}" r="5" fill="#92400e"/>`;
            el.innerHTML = s;
          };
          h.querySelector('#wv').oninput = draw;
          h.querySelector('#wr').oninput = draw;
          draw();
          loop(h.querySelector('#fig'), paint);
        },
        caption: '水流的比喻只是幫助想像：電荷不會用完，電池給的是「推力」。電壓 1.5 V × 顆數（串聯）。',
        example: {
          q: '15 Ω 的電阻器接 3 V 電池，電流多少？電池改成 6 V 呢？',
          steps: ['\\(I=V\\div R=3\\div15=0.2\\) A。', '電阻不變、電壓變 2 倍 → 電流也變 2 倍：0.4 A。'],
          ans: '0.2 A；0.4 A'
        }
      },

      /* ---------------- 4-3 電表讀數挑戰 ---------------- */
      {
        sec: '4-3', secName: '電壓',
        title: '電表讀數挑戰：接哪個端子，就讀哪一排刻度',
        points: [
          '<span class="k">伏特計並聯</span>、<span class="k">安培計串聯</span>；正端子接靠近電池正極那側。',
          '不知道大小時，先接<b>最大</b>檔位，再換小檔。',
          '讀數：看紅色接頭插在哪個端子，就讀<b>同一個最大值</b>那排。',
          '右邊隨機出題，選出正確讀數，看你能連對幾題！'
        ],
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl" id="ctl"></div></div>`;
          const cx = 220, cy = 228, rad = Math.PI / 180;
          const P = (r, f) => { const a = (150 - 120 * f) * rad; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
          let q = null, ok = 0, tot = 0, done = false, t0 = 0;
          const KINDS = [
            { name: '伏特計', unit: 'V', divs: 30, maj: 10, rows: [30, 15, 3], term: ['30', '15', '3'] },
            { name: '毫安培計', unit: 'mA', divs: 50, maj: 10, rows: [5000, 500, 50], term: ['5000', '500', '50'] }
          ];
          const val = (K, row, k) => +(K.rows[row] * k / K.divs).toFixed(2);
          const newQ = () => {
            const K = KINDS[Math.floor(Math.random() * 2)];
            const k = 3 + Math.floor(Math.random() * (K.divs - 5));
            const row = Math.floor(Math.random() * 3);
            const opts = [0, 1, 2].map(r => val(K, r, k)).sort(() => Math.random() - 0.5);
            q = { K, k, row, ans: val(K, row, k), opts }; done = false; t0 = clock();
          };
          const dial = () => {
            const K = q.K;
            let s = `<path d="M ${P(186, 0)[0]} ${P(186, 0)[1]} A 186 186 0 0 1 ${P(186, 1)[0]} ${P(186, 1)[1]} L ${P(100, 1)[0]} ${P(100, 1)[1]} A 100 100 0 0 0 ${P(100, 0)[0]} ${P(100, 0)[1]} Z" fill="#fffdf5" stroke="#cbd5e1" stroke-width="1.5"/>`;
            for (let i = 0; i <= K.divs; i++) {
              const f = i / K.divs, big = i % K.maj === 0, mid = !big && i % 5 === 0;
              const [x1, y1] = P(106, f), [x2, y2] = P(big ? 124 : mid ? 119 : 114, f);
              s += LN(x1, y1, x2, y2, INK, big ? 2 : 1);
            }
            // 三排刻度（外 → 內）：最大值大 → 小
            [0, 1, 2].forEach(r => {
              const rr = 174 - r * 18, hi = done && r === q.row;
              for (let i = 0; i <= K.divs; i += K.maj) {
                const [x, y] = P(rr, i / K.divs);
                s += TX(x.toFixed(1), (y + 4).toFixed(1), String(K.rows[r] * i / K.divs), { fs: 10.5, anchor: 'middle', c: hi ? RED : (r === 0 ? INK : r === 1 ? '#334155' : '#475569'), fw: hi ? 900 : 700 });
              }
            });
            s += TX(cx, cy - 40, K.name === '伏特計' ? 'V' : 'mA', { fs: 22, anchor: 'middle', c: GRY });
            // 端子
            const tx = [150, 205, 260, 315];
            s += `<rect x="120" y="244" width="230" height="32" rx="8" fill="#e2e8f0"/>`;
            ['−'].concat(K.term).forEach((t, i) => {
              const plug = i > 0 && i - 1 === q.row;   // term 由大到小排；row 0 為最大
              s += `<circle cx="${tx[i]}" cy="260" r="10" fill="${i === 0 ? '#1f2937' : plug ? RED : '#94a3b8'}" stroke="#fff" stroke-width="2"/>`;
              s += TX(tx[i] + 14, 265, t, { fs: 11, c: plug ? RED : INK });
            });
            return s;
          };
          const ctl = () => {
            const K = q.K;
            const btns = q.opts.map(v => {
              const cls = done ? (v === q.ans ? 'ibtn active' : 'ibtn') : 'ibtn';
              return `<button class="${cls}" data-v="${v}">${fmt(v)} ${K.unit}</button>`;
            }).join('');
            const msg = !done ? `紅色接頭接在 ${K.term[q.row]} 端子，讀數是？`
              : (q.pick === q.ans ? `✓ 答對！讀 0–${K.rows[q.row]} 那排` : `✗ 要讀 0–${K.rows[q.row]} 那排：${fmt(q.ans)} ${K.unit}`) +
                (K.unit === 'mA' ? `（＝ ${fmt(q.ans / 1000, 3)} A）` : '');
            return `<span class="step-txt">${msg}</span>${btns}<button class="ibtn" data-next="1">下一題 ›</button><label>答對 <span class="ival">${ok}</span> / ${tot}</label>`;
          };
          const draw = () => {
            h.querySelector('#fig').innerHTML = svg('0 0 440 280', dial() + `<g class="dyn"></g>`);
            h.querySelector('#ctl').innerHTML = ctl();
            if (typeof paint === 'function') paint(clock());
          };
          const paint = (now) => {
            const el = h.querySelector('#fig .dyn'); if (!el || !q) return;
            const f = q.k / q.K.divs, t = Math.max(0, (now - t0) / 1000);
            const fNow = f * (1 - Math.exp(-4 * t) * Math.cos(9 * t));   // 指針甩過頭再停下
            const [x, y] = P(150, Math.max(-0.03, Math.min(1.03, fNow)));
            el.innerHTML = LN(cx, cy, x, y, RED, 3) + `<circle cx="${cx}" cy="${cy}" r="7" fill="${INK}"/>`;
          };
          h.querySelector('#ctl').onclick = (e) => {
            const b = e && e.target && e.target.closest ? e.target.closest('button') : null;
            if (!b) return;
            if (b.dataset.next) { newQ(); draw(); return; }
            if (done) return;
            q.pick = +b.dataset.v; done = true; tot++; if (q.pick === q.ans) ok++;
            draw();
          };
          newQ(); draw();
          loop(h.querySelector('#fig'), paint);
        },
        caption: '刻度是示意：伏特計全格 30 小格，毫安培計全格 50 小格。外排最大、內排最小。',
        example: {
          q: '伏特計接在 3 V 的端子，指針指在「0–30」那排的 20。實際電壓是多少？',
          steps: ['接 3 V 端子，要讀 0–3 那排。', '指針在全格的 \\(\\frac{20}{30}=\\frac{2}{3}\\)。', '\\(3\\times\\frac{2}{3}=2\\) V。'],
          ans: '2 V'
        }
      },

      /* ---------------- 4-4 電阻與 I–V 圖 ---------------- */
      {
        sec: '4-4', secName: '電阻與歐姆定律',
        title: '電阻看導線本身：越長越大、越粗越小；I–V 圖越平電阻越大',
        points: [
          '<span class="k">R ＝ V ÷ I</span>，單位歐姆（Ω）；和接多少電壓<b>無關</b>。',
          '同材料：長度 2 倍 → 電阻 2 倍；截面積 2 倍 → 電阻一半。',
          '<b>歐姆式導體</b>：I–V 圖是通過原點的直線；LED 是彎曲線。',
          '拖滑桿改長度、粗細，看圖上的直線變陡或變平。'
        ],
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>長度 <span class="ival" id="lnv">1</span> 倍</label>
            <input type="range" id="ln" min="1" max="3" step="1" value="1">
            <label>截面積 <span class="ival" id="arv">1</span> 倍</label>
            <input type="range" id="ar" min="1" max="3" step="1" value="1">
            <button class="ibtn" id="led">顯示 LED 曲線</button></div></div>`;
          const ox = 266, oy = 236, sx = 26, sy = 90;   // 0~6 V、0~2 A
          let led = false, I6 = 0.6, L = 1, A = 1, ph = 0, tPrev = null;
          const draw = () => {
            L = +h.querySelector('#ln').value || 1; A = +h.querySelector('#ar').value || 1;
            h.querySelector('#lnv').textContent = L; h.querySelector('#arv').textContent = A;
            h.querySelector('#led').textContent = led ? '隱藏 LED 曲線' : '顯示 LED 曲線';
            const R = 10 * L / A; I6 = 6 / R;
            let s = '';
            // 左：導線
            const w = 54 * L, t = 7 * A, x0 = 118 - w / 2;
            s += TX(118, 40, '同一種材料的導線', { fs: 13, anchor: 'middle', c: GRY });
            s += `<rect x="${x0}" y="${92 - t / 2}" width="${w}" height="${t}" rx="${Math.min(4, t / 2)}" fill="#fbbf24" stroke="#92400e" stroke-width="1.5"/>`;
            s += LN(x0 - 14, 92, x0, 92, INK, 2) + LN(x0 + w, 92, x0 + w + 14, 92, INK, 2);
            s += TX(118, 140, `長 ${L} 倍、粗 ${A} 倍`, { fs: 14, anchor: 'middle' });
            s += BOX(30, 156, 176, 84, { r: 14, fill: '#fdf2f8', stroke: C });
            s += TX(118, 182, `R ＝ 10 × ${L} ÷ ${A}`, { fs: 14, anchor: 'middle' });
            s += TX(118, 206, `＝ ${fmt(R)} Ω`, { fs: 18, anchor: 'middle', c: C });
            s += TX(118, 228, `接 6 V：I ＝ ${fmt(I6)} A`, { fs: 13, anchor: 'middle', c: INK });
            // 右：I–V 圖
            s += ARW(ox, oy, ox + 172, oy, INK, 1.8) + ARW(ox, oy, ox, oy - 196, INK, 1.8);
            for (let v = 2; v <= 6; v += 2) s += LN(ox + v * sx, oy, ox + v * sx, oy + 5, INK, 1.5) + TX(ox + v * sx, oy + 18, v, { fs: 11, anchor: 'middle', c: GRY });
            for (let a = 1; a <= 2; a++) s += LN(ox - 5, oy - a * sy, ox, oy - a * sy, INK, 1.5) + TX(ox - 9, oy - a * sy + 4, a, { fs: 11, anchor: 'end', c: GRY });
            s += TX(ox + 170, oy - 8, 'V', { fs: 12, c: GRY, anchor: 'end' }) + TX(ox + 6, oy - 196, 'I（A）', { fs: 12, c: GRY });
            s += LN(ox, oy, ox + 6 * sx, oy - 0.6 * sy, GRY, 2, '5 4') + TX(ox + 6 * sx, oy - 0.6 * sy + 16, '基準 10 Ω', { fs: 11, c: GRY, anchor: 'end' });
            const vEnd = Math.min(6, 2 * R);   // 超出 2 A 的部分截掉
            s += LN(ox, oy, ox + vEnd * sx, oy - (vEnd / R) * sy, C, 3.5);
            s += TX(ox + vEnd * sx - 4, oy - (vEnd / R) * sy - 8, `${fmt(R)} Ω`, { fs: 12, c: C, anchor: 'end' });
            if (led) {
              let pts = [];
              for (let v = 0; v <= 6.0001; v += 0.1) { const i = 0.004 * (Math.exp(v / 0.85) - 1); if (i > 2) break; pts.push(`${(ox + v * sx).toFixed(1)},${(oy - i * sy).toFixed(1)}`); }
              s += `<polyline points="${pts.join(' ')}" fill="none" stroke="${VIO}" stroke-width="3"/>` + TX(ox + 118, oy - 120, 'LED', { fs: 12, c: VIO, anchor: 'end' });
            }
            s += TX(ox + 86, 274, '越陡 → 電阻越小', { fs: 12, anchor: 'middle', c: C });
            h.querySelector('#fig').innerHTML = svg('0 0 440 280', s + `<g class="dyn"></g>`);
            if (typeof paint === 'function') paint(clock());
          };
          const paint = (now) => {
            const el = h.querySelector('#fig .dyn'); if (!el) return;
            const dt = tPrev === null ? 0 : Math.min(0.05, (now - tPrev) / 1000); tPrev = now;
            ph += dt * I6 * 0.5;
            const w = 54 * L, x0 = 118 - w / 2, t = 7 * A;
            let s = '';
            const rows = A, m = Math.max(3, Math.round(w / 22));
            for (let r = 0; r < rows; r++) for (let i = 0; i < m; i++) {
              const x = x0 + (((ph * 80 / w + i / m) % 1) * w), y = 92 - t / 2 + t * (r + 0.5) / rows;
              s += DOT(w - (x - x0) + x0, y, BLU, 2.6);   // 電子由右往左（逆著電流）
            }
            el.innerHTML = s;
          };
          h.querySelector('#ln').oninput = draw;
          h.querySelector('#ar').oninput = draw;
          h.querySelector('#led').onclick = () => { led = !led; draw(); };
          draw();
          loop(h.querySelector('#fig'), paint);
        },
        caption: '示意：基準導線（長 1、粗 1）當作 10 Ω。串聯像把導線接長，並聯像把導線變粗。',
        example: {
          q: '同材料導線：甲長 2L、截面積 A；乙長 L、截面積 2A；丙長 3L、截面積 3A。接相同電壓，電流大小順序？',
          steps: ['設長 L、截面積 A 的電阻為 R。', '甲 2R、乙 \\(\\frac{R}{2}\\)、丙 \\(3R\\div3=R\\)。', '電壓相同，電阻越小電流越大。'],
          ans: '乙 ＞ 丙 ＞ 甲'
        }
      },

      /* ---------------- 4-2～4-4 易錯 ---------------- */
      {
        sec: '4-4', secName: '電阻與歐姆定律',
        title: '4-2～4-4 易錯：電表接法、刻度排、mA 換 A',
        points: [
          '安培計<b>串聯</b>、伏特計<b>並聯</b>，安培計不可直接接電池兩端。',
          '電阻是導體本身的性質，電壓加倍時電流也加倍，R 不變。',
          '代公式前先統一單位：<span class="k">mA ÷ 1000 ＝ A</span>、分鐘 × 60 ＝ 秒。'
        ],
        visual: (h) => {
          h.innerHTML = xo([
            ['安培計和燈泡並聯來量電流', '安培計要<b>串聯</b>；並聯會短路、燒壞電表'],
            ['接 15 V 端子，卻讀 0–30 那排', '接哪個端子，就讀<b>同一個最大值</b>那排'],
            ['並聯再加一盞燈，原本的燈變暗', '並聯每條都是電池電壓，原燈<b>亮度不變</b>'],
            ['電壓變 2 倍，電阻也變 2 倍', '電阻只看材料、長度、粗細，<b>和電壓無關</b>'],
            ['3 V、300 mA → R ＝ 3 ÷ 300 ＝ 0.01 Ω', '先換成 0.3 A：\\(3\\div0.3=10\\) Ω']
          ]);
        },
        caption: '電池串聯：電壓相加；並聯：電壓不變、用得比較久。',
        example: {
          q: '某電阻器接 6 V 電壓時，電流是 300 mA。它的電阻是多少？',
          steps: ['300 mA ＝ 0.3 A。', '\\(R=V\\div I=6\\div0.3=20\\) Ω。'],
          ans: '20 Ω'
        }
      },

      /* ---------------- 延伸：歐姆定律之後 ---------------- */
      {
        sec: '延伸', secName: '三個好問題',
        title: '歐姆定律之後還有什麼：電能發熱、起化學變化、生磁場',
        points: [
          '九上學完靜電、電流、電壓、電阻；九下接著學電的<b>用途</b>。',
          '電流有<span class="k">三種效應</span>：熱效應、化學效應、磁效應。',
          '反過來也行：化學能變電能是<b>電池</b>，磁場變化生電是<b>發電機</b>。',
          '拖滑桿看六個主題。各版本課本的章節順序略有不同。'
        ],
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>主題 <span class="ival" id="tv">1</span>/6</label>
            <input type="range" id="tr" min="1" max="6" step="1" value="1"></div></div>`;
          const T = [
            { n: '熱效應', c: RED, l: ['電流通過電阻會發熱', '電功率 P ＝ I × V（瓦）', '電能 E ＝ P × t（焦耳）', '例：電熱水壺、吹風機'] },
            { n: '生活用電', c: AMB, l: ['1 度 ＝ 1000 瓦用 1 小時', '1 度 ＝ 3,600,000 焦耳', '短路、過載 → 電流太大', '保險絲、無熔絲開關會斷電'] },
            { n: '電池', c: GRN, l: ['化學能 → 電能', '鋅銅電池：鋅片放出電子', '電子由鋅片經導線到銅片', '鋅是負極，銅是正極'] },
            { n: '化學效應', c: VIO, l: ['電能 → 化學能', '電解水：正極氧、負極氫', '體積比 氫：氧 ＝ 2：1', '例：電解、電鍍'] },
            { n: '磁效應', c: BLU, l: ['導線通電，周圍有磁場', '電流越大，磁場越強', '例：電磁鐵', '在磁場中受力 → 馬達'] },
            { n: '電磁感應', c: C, l: ['線圈內磁場「有變化」', '才會產生感應電流', '磁鐵停著不動 → 沒有電', '例：發電機'] }
          ];
          const icon = (k) => {
            let s = '';
            if (k === 1) {
              s += `<path d="M52 110 L60 200 L132 200 L140 110 Z" fill="#e2e8f0" stroke="${INK}" stroke-width="3"/><path d="M140 125 q34 8 6 52" fill="none" stroke="${INK}" stroke-width="5"/>`;
              s += `<polyline points="66,184 76,168 86,184 96,168 106,184 116,168 126,184" fill="none" stroke="${RED}" stroke-width="4"/>`;
              [74, 96, 118].forEach(x => { s += `<path d="M${x} 100 q-7 -9 0 -18 q7 -9 0 -16" fill="none" stroke="#94a3b8" stroke-width="3"/>`; });
            } else if (k === 2) {
              s += BOX(36, 84, 56, 104, { fill: '#f8fafc', stroke: INK, sw: 2.5 }) + LN(54, 106, 54, 124, INK, 5) + LN(74, 106, 74, 124, INK, 5) + LN(54, 148, 54, 166, INK, 5) + LN(74, 148, 74, 166, INK, 5);
              s += BOX(112, 84, 46, 104, { fill: '#fef3c7', stroke: AMB, sw: 2.5 }) + BOX(125, 100, 20, 40, { r: 4, fill: INK, stroke: INK }) + TX(135, 168, '斷電', { fs: 12, anchor: 'middle', c: AMB });
              s += TX(64, 208, '插座', { fs: 12, anchor: 'middle', c: GRY }) + TX(135, 208, '開關', { fs: 12, anchor: 'middle', c: GRY });
            } else if (k === 3) {
              s += `<path d="M34 120 V206 H160 V120" fill="none" stroke="${INK}" stroke-width="3"/><rect x="36" y="138" width="122" height="66" fill="#dbeafe"/>`;
              s += BOX(54, 106, 16, 84, { r: 2, fill: '#cbd5e1', stroke: INK }) + BOX(124, 106, 16, 84, { r: 2, fill: '#fdba74', stroke: INK });
              s += LN(62, 106, 62, 84, INK, 2.5) + LN(132, 106, 132, 84, INK, 2.5) + LN(62, 84, 132, 84, INK, 2.5) + ARW(78, 74, 118, 74, BLU, 3) + TX(97, 67, '電子', { fs: 12, c: BLU, anchor: 'middle' });
              s += TX(62, 224, '鋅 −', { fs: 13, anchor: 'middle' }) + TX(132, 224, '銅 ＋', { fs: 13, anchor: 'middle' });
            } else if (k === 4) {
              s += BOX(56, 84, 28, 112, { r: 8, fill: '#dbeafe', stroke: INK }) + BOX(112, 84, 28, 112, { r: 8, fill: '#dbeafe', stroke: INK });
              s += `<rect x="58" y="86" width="24" height="60" rx="6" fill="#fff"/><rect x="114" y="86" width="24" height="30" rx="6" fill="#fff"/>`;
              s += TX(70, 120, '氫', { fs: 14, anchor: 'middle', c: VIO }) + TX(126, 106, '氧', { fs: 14, anchor: 'middle', c: VIO }) + LN(70, 180, 70, 206, INK, 4) + LN(126, 180, 126, 206, INK, 4);
              s += TX(70, 224, '負極', { fs: 13, anchor: 'middle' }) + TX(126, 224, '正極', { fs: 13, anchor: 'middle' });
            } else if (k === 5) {
              [52, 36, 20].forEach(r => { s += `<ellipse cx="97" cy="146" rx="${r}" ry="${r * 0.36}" fill="none" stroke="${BLU}" stroke-width="2.5"/>`; });
              s += LN(97, 204, 97, 90, AMB, 6) + ARW(97, 110, 97, 74, RED, 4) + TX(108, 86, '電流', { fs: 12, c: RED }) + TX(97, 224, '一圈圈的磁場', { fs: 13, c: BLU, anchor: 'middle' });
            } else {
              for (let i = 0; i < 5; i++) s += `<ellipse cx="${100 + i * 12}" cy="140" rx="9" ry="30" fill="none" stroke="${AMB}" stroke-width="3.5"/>`;
              s += BOX(26, 128, 28, 24, { r: 2, fill: '#fecaca', stroke: RED }) + BOX(54, 128, 28, 24, { r: 2, fill: '#bfdbfe', stroke: BLU }) + TX(40, 145, 'N', { fs: 13, anchor: 'middle', c: RED }) + TX(68, 145, 'S', { fs: 13, anchor: 'middle', c: BLU });
              s += ARW(48, 108, 80, 108, INK, 3) + ARW(60, 172, 28, 172, INK, 3) + TX(97, 206, '磁鐵來回動 → 有電', { fs: 13, anchor: 'middle' });
            }
            return s;
          };
          const draw = () => {
            const k = Math.max(1, Math.min(6, +h.querySelector('#tr').value || 1)), t = T[k - 1];
            h.querySelector('#tv').textContent = k;
            let s = '';
            T.forEach((x, i) => {
              const on = i === k - 1;
              s += BOX(8 + i * 71.5, 8, 67, 34, { r: 9, fill: on ? x.c : '#f1f5f9', stroke: on ? x.c : '#cbd5e1' });
              s += TX(41.5 + i * 71.5, 30, x.n, { fs: 13, anchor: 'middle', c: on ? '#fff' : GRY });
            });
            s += BOX(10, 54, 178, 180, { fill: '#fff', stroke: t.c }) + icon(k);
            s += TX(204, 84, t.n, { fs: 20, c: t.c });
            t.l.forEach((x, i) => { s += TX(204, 118 + i * 32, x, { fs: 15.5, fw: 700 }); });
            h.querySelector('#fig').innerHTML = svg('0 -28 440 272', s);
          };
          h.querySelector('#tr').oninput = draw; draw();
        },
        caption: '口訣：電能生熱、起化學、生磁；化學和磁的變化，也能生電。',
        example: {
          q: '電熱水壺接 110 V，電流 10 A，燒水 6 分鐘。電功率多少？用掉幾度電？',
          steps: ['\\(P=IV=10\\times110=1100\\) 瓦 ＝ 1.1 千瓦。', '6 分鐘 ＝ 0.1 小時，\\(1.1\\times0.1=0.11\\) 度。'],
          ans: '1100 瓦，0.11 度'
        }
      },

      /* ---------------- 延伸：金屬、水銀、水的導電 ---------------- */
      {
        sec: '延伸', secName: '三個好問題',
        title: '水銀是液體也導電：金屬靠電子，鹽水靠離子',
        points: [
          '導電的條件：有<span class="k">能自由移動的帶電粒子</span>，和固體、液體無關。',
          '水銀是金屬，熔化後<b>自由電子還在</b>，所以照樣導電，只是比銅差。',
          '<b>純水</b>幾乎不導電；溶了食鹽等電解質，才靠<b>離子</b>導電。',
          '傳熱也不同：金屬主要靠自由電子，傳得快；靜止的水傳熱很慢。'
        ],
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>換材料 <span class="ival" id="mv">銅</span></label>
            <input type="range" id="mr" min="0" max="4" step="1" value="0"></div></div>`;
          const M = [
            { n: '銅（固體）', bg: '#fed7aa', k: 'metal', b: 1, who: '自由電子', d: '原子排整齊，電子到處跑', c: BLU },
            { n: '水銀（液體）', bg: '#cbd5e1', k: 'liq', b: 0.85, who: '自由電子', d: '原子會流動，電子照樣跑', c: BLU },
            { n: '純水', bg: '#e0f2fe', k: 'none', b: 0, who: '幾乎沒有', d: '離子極少，燈不亮', c: GRY },
            { n: '糖水', bg: '#fef9c3', k: 'none', b: 0, who: '幾乎沒有', d: '糖溶了仍是分子，不帶電', c: GRY },
            { n: '食鹽水', bg: '#bae6fd', k: 'ion', b: 0.6, who: '離子', d: '鈉離子往負極，氯離子往正極', c: VIO }
          ];
          const X0 = 52, X1 = 272, Y0 = 104, Y1 = 206;
          let m = 0;
          const draw = () => {
            m = Math.max(0, Math.min(4, +h.querySelector('#mr').value || 0));
            const t = M[m];
            h.querySelector('#mv').textContent = t.n;
            let s = LN(X0 - 6, 150, X0 - 6, 40, INK, 3) + LN(X0 - 6, 40, 118, 40, INK, 3) + LN(132, 40, 196, 40, INK, 3) + LN(228, 40, X1 + 6, 40, INK, 3) + LN(X1 + 6, 40, X1 + 6, 150, INK, 3);
            s += LN(118, 26, 118, 54, RED, 4) + LN(132, 32, 132, 48, INK, 6) + TX(108, 24, '＋', { fs: 14, c: RED, anchor: 'middle' }) + TX(142, 24, '−', { fs: 14, anchor: 'middle' });
            if (t.b > 0) s += `<circle cx="212" cy="40" r="${20 + 12 * t.b}" fill="#fde047" opacity="${(0.55 * t.b).toFixed(2)}"/>`;
            s += `<circle cx="212" cy="40" r="16" fill="${t.b > 0 ? '#fde047' : '#e2e8f0'}" stroke="${INK}" stroke-width="2.5"/>`;
            s += `<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" rx="8" fill="${t.bg}" stroke="${INK}" stroke-width="2"/>`;
            s += BOX(X0 - 12, Y0 - 6, 12, Y1 - Y0 + 12, { r: 2, fill: '#64748b', stroke: INK }) + BOX(X1, Y0 - 6, 12, Y1 - Y0 + 12, { r: 2, fill: '#64748b', stroke: INK });
            s += TX(X0 - 6, 230, '＋ 極', { fs: 13, c: RED, anchor: 'middle' }) + TX(X1 + 6, 230, '− 極', { fs: 13, anchor: 'middle' });
            s += TX(162, 230, t.n, { fs: 15, anchor: 'middle' });
            s += BOX(300, 74, 134, 132, { fill: '#fff', stroke: t.c });
            s += TX(367, 98, '誰在運電？', { fs: 13, anchor: 'middle', c: GRY }) + TX(367, 126, t.who, { fs: 19, anchor: 'middle', c: t.c });
            const a = t.d.split('，');
            s += TX(367, 158, a[0], { fs: 12.5, anchor: 'middle', fw: 700 }) + TX(367, 180, a[1], { fs: 12.5, anchor: 'middle', fw: 700 });
            s += TX(367, 46, t.b > 0 ? '燈亮：導電' : '燈不亮', { fs: 15, anchor: 'middle', c: t.b > 0 ? GRN : GRY });
            h.querySelector('#fig').innerHTML = svg('0 0 440 242', s + '<g class="dyn"></g>');
            paint(clock());
          };
          const paint = (now) => {
            const g = h.querySelector('#fig .dyn'); if (!g) return;
            const t = M[m], W = X1 - X0 - 28;
            let s = '';
            if (t.k === 'metal' || t.k === 'liq') {
              for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) {
                const q = r * 7 + i, j = t.k === 'liq' ? 1 : 0;
                s += ION(X0 + 20 + i * 30 + j * 8 * Math.sin(now / 700 + q * 2.1), Y0 + 20 + r * 31 + j * 6 * Math.cos(now / 800 + q * 1.3), 9);
              }
              for (let i = 0; i < 12; i++) {
                const u = (now / 5200 + i / 12) % 1;   // 電子往正極（左）
                s += ELE(X1 - 14 - u * W, Y0 + 35 + (i % 2) * 31 + 4 * Math.sin(now / 240 + i), 6);
              }
            } else {
              for (let i = 0; i < 10; i++) {
                const x = X0 + 24 + (i % 5) * 43, y = Y0 + 26 + Math.floor(i / 5) * 50;
                s += t.n === '糖水' && i % 3 === 0 ? BOX(x - 9, y - 7, 18, 14, { r: 4, fill: '#fbbf24', stroke: '#92400e', sw: 1.4 }) : DOT(x, y, '#7dd3fc', 5);
              }
              if (t.k === 'ion') for (let i = 0; i < 5; i++) {
                const u = (now / 9000 + i / 5) % 1;
                s += ION(X0 + 14 + u * W, Y0 + 14 + (i % 3) * 36, 10);          // 鈉離子往負極（右）
                s += `<g><circle cx="${(X1 - 14 - u * W).toFixed(1)}" cy="${Y0 + 34 + (i % 2) * 46}" r="12" fill="#ddd6fe" stroke="${VIO}" stroke-width="1.6"/>` +
                  TX((X1 - 14 - u * W).toFixed(1), Y0 + 38.5 + (i % 2) * 46, '−', { fs: 14, c: VIO, anchor: 'middle' }) + '</g>';
              }
            }
            g.innerHTML = s;
          };
          h.querySelector('#mr').oninput = draw;
          draw();
          loop(h.querySelector('#fig'), paint);
        },
        caption: '示意圖。自來水含有少量離子，會導電，所以手濕時不可以碰插座。',
        example: {
          q: '水銀、糖水、食鹽水、純水四種液體，哪些能讓燈泡發亮？靠什麼導電？',
          steps: ['水銀是金屬 → 自由電子。', '食鹽是電解質，溶於水有離子 → 離子。', '糖不是電解質，純水離子極少 → 不亮。'],
          ans: '水銀（自由電子）、食鹽水（離子）'
        }
      },

      /* ---------------- 延伸：莫耳與電子 ---------------- */
      {
        sec: '延伸', secName: '三個好問題',
        title: '莫耳是「一大包」：能數原子，也能數電子',
        points: [
          '一打是 12 個，<span class="k">1 莫耳約 6×10²³ 個</span>；是「數量」，不是電量或質量。',
          '1 個鋅原子放出 2 個電子 → 1 莫耳鋅放出 <b>2 莫耳電子</b>。',
          '所以電池、電解可以從電子的莫耳數，算出用掉或產生多少金屬。',
          '課外補充：1 莫耳電子約帶 96000 庫侖的電量。'
        ],
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>金屬 <span class="ival" id="kv">鋅</span></label>
            <input type="range" id="kr" min="1" max="3" step="1" value="2">
            <label>原子 <span class="ival" id="nv">1</span> 莫耳</label>
            <input type="range" id="nr" min="1" max="3" step="1" value="1"></div></div>`;
          const K = { 1: ['鈉', 'Na⁺'], 2: ['鋅', 'Zn²⁺'], 3: ['鋁', 'Al³⁺'] };
          const draw = () => {
            const k = +h.querySelector('#kr').value || 1, n = +h.querySelector('#nr').value || 1, e = n * k;
            h.querySelector('#kv').textContent = K[k][0]; h.querySelector('#nv').textContent = n;
            const bag = (x, y, w, c, f, a, b) => BOX(x, y, w, 46, { r: 10, fill: f, stroke: c, sw: 2.2 }) +
              TX(x + w / 2, y + 20, a, { fs: 13, anchor: 'middle', c }) + TX(x + w / 2, y + 37, b, { fs: 11, anchor: 'middle', c });
            let s = TX(220, 22, `每個${K[k][0]}原子放出 ${k} 個電子，變成 ${K[k][1]}`, { fs: 16, anchor: 'middle' });
            const wa = 96, xa = 220 - (n * (wa + 8) - 8) / 2;
            for (let i = 0; i < n; i++) s += bag(xa + i * (wa + 8), 38, wa, RED, '#fde2e7', `1 莫耳${K[k][0]}`, '6×10²³ 個');
            s += ARW(220, 90, 220, 116, INK, 3) + TX(236, 108, `× ${k}`, { fs: 16, c: C });
            const we = 42, xe = 220 - (e * (we + 5) - 5) / 2;
            for (let i = 0; i < e; i++) s += bag(xe + i * (we + 5), 124, we, BLU, '#dbeafe', 'e⁻', '1 莫耳');
            s += TX(220, 200, `${n} 莫耳${K[k][0]} → ${e} 莫耳電子`, { fs: 20, anchor: 'middle', c: BLU });
            s += TX(220, 226, `電量約 ${e} × 96000 ＝ ${e * 96000} 庫侖（課外）`, { fs: 13, anchor: 'middle', c: GRY });
            h.querySelector('#fig').innerHTML = svg('0 0 440 238', s);
          };
          h.querySelector('#kr').oninput = draw; h.querySelector('#nr').oninput = draw; draw();
        },
        caption: '96000 ＝ 6×10²³ × 1.6×10⁻¹⁹（一個電子的電量）；更精確是約 96500。',
        example: {
          q: '電鍍時，1 個銅離子要得到 2 個電子才變成銅。3 莫耳電子能鍍出多少克銅？（銅原子量 64）',
          steps: ['2 莫耳電子 → 1 莫耳銅，\\(3\\div2=1.5\\) 莫耳。', '\\(1.5\\times64=96\\) 克。'],
          ans: '96 克'
        }
      }
    ]
  });
})();
