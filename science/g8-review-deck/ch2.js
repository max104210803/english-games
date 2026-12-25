/* ============ 第 2 章　壓力 ============
   節次：2-1 固體壓力、2-2 大氣與氣體壓力
   內容：觀念整理與例題皆為自編，數字以程式驗算。
   課綱邊界（本章刻意不放）：浮力（ch1 已做）、帕斯卡原理與液壓機械、
     查理定律、表面張力與毛細現象。
   ============================================================ */
window.DECK = window.DECK || [];
(function () {
  const C = '#7c3aed';
  const RED = '#e11d48', GRN = '#059669', BLU = '#2563eb', VIO = '#7c3aed', AMB = '#d97706';

  // 標準 SVG 包裝：一定要用這個，圖才會自適應欄寬
  function svg(vb, inner) {
    return `<div style="width:100%;text-align:center"><svg viewBox="${vb}" style="max-width:100%">${inner}</svg></div>`;
  }

  // 常用小工具：SVG 文字 / 圓角方塊
  const TX = (x, y, s, o = {}) =>
    `<text x="${x}" y="${y}" ${o.anchor ? `text-anchor="${o.anchor}"` : ''} font-size="${o.fs || 15}" font-weight="${o.fw || 800}" fill="${o.c || '#172033'}">${s}</text>`;
  const BOX = (x, y, w, h, o = {}) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r || 12}" fill="${o.fill || '#fff'}" stroke="${o.stroke || '#dce3ee'}" stroke-width="${o.sw || 1.8}"/>`;

  // 箭頭（自己算三角形箭頭，不用 <marker>，避免同頁多張圖 id 打架）
  const ARW = (x1, y1, x2, y2, c, w = 3) => {
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 1) return '';
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L, hl = Math.min(11, L), hw = 6;
    const bx = x2 - ux * hl, by = y2 - uy * hl;
    return `<line x1="${x1}" y1="${y1}" x2="${bx}" y2="${by}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>` +
      `<polygon points="${x2},${y2} ${bx - uy * hw},${by + ux * hw} ${bx + uy * hw},${by - ux * hw}" fill="${c}"/>`;
  };

  // 易錯對照表（HTML，左右兩欄）
  function xo(rows) {
    // class 名（xo／xo-bad／xo-good／xo-h／xo-t）供 theme-dark.css 深色模式覆蓋行內色
    return `<div class="xo" style="width:97%;margin:0 auto;display:flex;flex-direction:column;gap:9px">` +
      rows.map(r => `<div style="display:flex;gap:8px;align-items:stretch">
        <div class="xo-bad" style="flex:1;background:#fdeef2;border:1.5px solid #f3c4d0;border-radius:12px;padding:8px 11px">
          <div class="xo-h" style="font-size:11.5px;font-weight:900;color:${RED};margin-bottom:3px">✗ 常見錯誤</div>
          <div class="xo-t" style="font-size:14px;color:#172033;line-height:1.6">${r[0]}</div></div>
        <div class="xo-good" style="flex:1;background:#eef7f2;border:1.5px solid #bfe0d1;border-radius:12px;padding:8px 11px">
          <div class="xo-h" style="font-size:11.5px;font-weight:900;color:${GRN};margin-bottom:3px">✓ 正確寫法</div>
          <div class="xo-t" style="font-size:14px;color:#172033;line-height:1.6">${r[1]}</div></div>
      </div>`).join('') + `</div>`;
  }

  window.DECK.push({
    ch: 2,
    title: '壓力',
    color: C,
    sections: ['2-1 固體壓力', '2-2 大氣與氣體壓力'],
    slides: [

      /* ---------- 固體壓力 ---------- */
      {
        sec: '2-1', secName: '固體壓力',
        title: '固體壓力看重量除面積：等高同材圓柱壓力全相等',
        points: [
          '<span class="k">\\(P＝F÷A\\)</span>：固體壓力＝重量除以底面積。',
          '等高同材圓柱：\\(P＝ρhg\\)，<b>面積約掉</b>。',
          '粗蠟燭、細蠟燭，只要一樣高、同材質，壓力就一樣。'
        ],
        formula: { label: '固體壓力', tex: 'P=\\frac{W}{A}=\\rho hg' },
        visual: (h) => {
          let s = `<rect x="40" y="220" width="360" height="10" rx="4" fill="#94a3b8"/>`;
          const cols = [ [70, 40], [155, 80], [270, 110] ];
          const names = ['細', '中', '粗'];
          cols.forEach((c, i) => {
            s += `<rect x="${c[0]}" y="${220 - 110}" width="${c[1]}" height="110" rx="4" fill="rgba(124,58,237,.15)" stroke="${VIO}" stroke-width="2"/>`;
            s += TX(c[0] + c[1] / 2, 250, names[i], { fs: 16, c: VIO, anchor: 'middle' });
          });
          s += TX(220, 90, '同高同材 → P 相等', { fs: 15, c: C, anchor: 'middle' });
          h.innerHTML = svg('0 0 440 265', s);
        },
        caption: '一樣高、一樣重料：底面積在除法裡自己消掉。',
        example: {
          q: '兩根蠟燭都高 \\(10\\)cm、密度 \\(0.9\\) g/cm\\(^3\\)，底面積分別是 \\(20\\) 和 \\(50\\)cm\\(^2\\)，對桌面的壓力各是多少？',
          steps: ['細的重 \\(0.9×20×10=180\\)gw，\\(180÷20=9\\)。', '粗的重 \\(0.9×50×10=450\\)gw，\\(450÷50=9\\)。', '底面積約掉，只剩密度 × 高 \\(=0.9×10=9\\)。'],
          ans: '都是 \\(9\\) gw/cm\\(^2\\)'
        }
      },

      /* ---------- 壓力互動 ---------- */
      {
        sec: '2-1', secName: '固體壓力',
        title: '面積小兩倍，壓力大兩倍：1200gw 壓給你看',
        points: [
          '重量固定 \\(1200\\)gw，只換底面積，看壓力怎麼變。',
          '面積 \\(120→60\\)（小兩倍），壓力 \\(10→20\\)（大兩倍）。',
          '問自己：面積剩三分之一時，壓力幾倍？'
        ],
        formula: { label: '反比', tex: 'P=\\frac{1200}{A}' },
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>底面積 A ＝ <span class="ival" id="av">120</span></label>
            <input type="range" id="as" min="0" max="5" step="1" value="0"></div></div>`;
          const As = [120, 60, 40, 30, 24, 20];
          const draw = () => {
            const i = Math.min(Math.max(+h.querySelector('#as').value, 0), As.length - 1), A = As[i], P = 1200 / A;
            h.querySelector('#av').textContent = A;
            // 同一塊 1200 gw 的磚換方向放：底面寬度和面積成正比
            const bw = A * 2.2, bh = 6000 / bw, x = 220 - bw / 2, gy = 185;
            let s = TX(220, 26, 'P ＝ 1200 ÷ ' + A + ' ＝ ' + P, { fs: 22, c: C, anchor: 'middle' });
            s += `<rect x="${x}" y="${gy - bh}" width="${bw}" height="${bh}" rx="4" fill="rgba(124,58,237,.30)" stroke="${C}" stroke-width="2"/>`;
            s += bw >= 80 ? TX(220, gy - bh / 2 + 5, '1200 gw', { fs: 12, c: '#172033', anchor: 'middle' })
              : TX(x + bw + 10, gy - bh / 2 + 5, '1200 gw', { fs: 12, c: '#172033' });
            s += SV.seg(30, gy, 410, gy, '#64748b', 3);
            // 地面受到的壓力：箭頭長度和壓力成正比
            const n = Math.max(2, Math.round(bw / 26));
            for (let j = 0; j < n; j++) { const ax = x + bw * (j + 0.5) / n; s += ARW(ax, gy + 4, ax, gy + 4 + P * 0.9, RED, 3); }
            s += TX(220, 270, '重量一樣，面積越小，每塊地面被壓得越用力', { fs: 13, c: '#172033', anchor: 'middle' });
            h.querySelector('#fig').innerHTML = svg('0 0 440 282', s);
          };
          h.querySelector('#as').oninput = draw; draw();
        },
        caption: '拉到最右（A＝20）時 P＝60：面積剩 1/6，壓力 6 倍。',
        example: {
          q: '重量 \\(1200\\)gw，底面積由 \\(60\\) 變 \\(20\\)，壓力變幾倍？',
          steps: ['原 \\(P=1200÷60=20\\)。', '後 \\(P=1200÷20=60\\)，\\(60÷20=3\\) 倍。'],
          ans: '3 倍'
        }
      },

      /* ---------- 大氣壓力 ---------- */
      {
        sec: '2-2', secName: '大氣與氣體壓力',
        title: '大氣壓＝管內氣體＋水銀柱：76－60＝16',
        points: [
          '托里切利：大氣撐起水銀柱，<b>管內若有氣就幫忙撐</b>。',
          '1 大氣壓 ＝ 76 cm-Hg：管頂真空時，水銀柱高 76 cm。',
          '水銀柱只剩 60 cm → 管內氣體 \\(76－60＝16\\)。'
        ],
        formula: { label: '氣壓平衡', tex: 'P_{大氣}=P_{管內}+P_{水銀柱}' },
        visual: (h) => {
          h.innerHTML = SV.fbox([
            { label: '大氣', tex: '76\\text{ cm-Hg}', color: BLU, fill: '#eef4ff', border: BLU, size: 18 },
            { label: '水銀柱', tex: '60\\text{ cm-Hg}', color: AMB, fill: '#fdf6e8', border: AMB, size: 18 },
            { label: '管內氣體', tex: '76-60=16\\text{ cm-Hg}', color: GRN, fill: '#eef7f2', border: '#bfe0d1', size: 20 }
          ]);
        },
        caption: '60 不是答案：先扣掉水銀柱，剩的才是管內氣體。',
        example: {
          q: '山上某天的大氣壓是 \\(70\\) cm-Hg。做托里切利實驗時，管頂混進一點空氣，水銀柱只有 \\(64\\)cm 高。管內空氣的壓力是多少？合多少 gw/cm\\(^2\\)？',
          steps: ['管內＝\\(70-64=6\\) cm-Hg。', '水銀密度 13.6：\\(6×13.6=81.6\\) gw/cm\\(^2\\)。'],
          ans: '\\(6\\) cm-Hg，即 \\(81.6\\) gw/cm\\(^2\\)'
        }
      },

      /* ---------- 汞柱與水柱 ---------- */
      {
        sec: '2-2', secName: '大氣與氣體壓力',
        title: '同一個大氣壓：水銀撐 76 公分，水撐 10 公尺',
        points: [
          '液柱壓力 ＝ <span class="k">深度 × 密度</span>，和管子粗細無關。',
          '水銀密度是水的 13.6 倍 → 同樣壓力，<b>水柱高是水銀柱的 13.6 倍</b>。',
          '\\(76\\times13.6=1033.6\\) → 約 1033 cm 高的水，大約三層樓多。',
          '拖滑桿換液體：密度越小，柱子越高。'
        ],
        formula: { label: '1 大氣壓', tex: '76\\text{ cm-Hg}\\approx1033\\text{ cm-H}_2\\text{O}' },
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>液體 <span class="ival" id="lv">水銀</span></label>
            <input type="range" id="lq" min="0" max="3" step="1" value="0"></div></div>`;
          const L = [ ['水銀', 13.6, '#94a3b8'], ['濃食鹽水', 1.2, '#38bdf8'], ['水', 1, '#3b82f6'], ['酒精', 0.8, '#c084fc'] ];
          const G = 250, S = 17;   // 每公尺 17 px，按比例
          const draw = () => {
            const [n, d, c] = L[+h.querySelector('#lq').value || 0];
            h.querySelector('#lv').textContent = n;
            const H = 1033.6 / d, top = G - H / 100 * S;
            let s = SV.seg(10, G, 430, G, '#334155', 3);
            // 四層樓，每層 3 公尺
            for (let f = 0; f < 4; f++) {
              const y = G - (f + 1) * 3 * S;
              s += `<rect x="24" y="${y}" width="92" height="${3 * S}" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2"/><rect x="40" y="${y + 14}" width="20" height="20" fill="#bae6fd"/><rect x="80" y="${y + 14}" width="20" height="20" fill="#bae6fd"/>`;
              s += TX(70, y + 47, (f + 1) + ' 樓', { fs: 11, c: '#64748b', anchor: 'middle' });
            }
            s += `<rect x="168" y="18" width="20" height="${G - 26}" rx="8" fill="#fff" stroke="#334155" stroke-width="2.5"/>`;
            s += `<rect x="170" y="${top}" width="16" height="${G - 6 - top}" fill="${c}"/>`;
            s += `<path d="M144 ${G - 22} V${G - 2} H212 V${G - 22}" fill="none" stroke="#334155" stroke-width="3"/><rect x="146" y="${G - 14}" width="64" height="11" fill="${c}"/>`;
            s += ARW(152, G - 52, 152, G - 18, RED, 3) + ARW(204, G - 52, 204, G - 18, RED, 3) + TX(214, G - 38, '大氣往下壓', { fs: 12, c: RED });
            s += SV.seg(190, top, 236, top, C, 2) + TX(242, top + 5, '高 ' + (H < 100 ? H.toFixed(0) + ' cm' : (H / 100).toFixed(1) + ' 公尺'), { fs: 19, c: C });
            s += BOX(262, 126, 168, 72, { stroke: C }) + TX(346, 152, n + '：密度 ' + d, { fs: 15, anchor: 'middle' }) + TX(346, 180, '1033.6 ÷ ' + d + ' ≈ ' + Math.floor(H + 0.01) + ' cm', { fs: 13, c: C, anchor: 'middle' });
            h.querySelector('#fig').innerHTML = svg('0 0 440 258', s);
          };
          h.querySelector('#lq').oninput = draw; draw();
        },
        caption: '高度按比例畫，每層樓 3 公尺。管內液面上方假設是真空，不計液體蒸氣。',
        example: {
          q: '高山上的大氣壓是 \\(60\\) cm-Hg。改用水做實驗，管頂真空時，水柱約多高？',
          steps: ['水柱高是水銀柱的 13.6 倍。', '\\(60\\times13.6=816\\) cm。'],
          ans: '\\(816\\) cm（約 8.2 公尺）'
        }
      },

      /* ---------- 房間裡的水為什麼不會衝上天花板 ---------- */
      {
        sec: '2-2', secName: '大氣與氣體壓力',
        title: '水為什麼不衝上天花板？上面也有空氣壓',
        points: [
          '1033 cm 是「<b>另一頭是真空</b>」時，大氣能撐起的高度。',
          '房間裡的水面到處都被<span class="k">同樣大的大氣壓</span>壓著，互相抵消，水就不動。',
          '把管子裡的空氣抽掉一些，兩邊<b>壓力有差</b>，水才被推上去。',
          '用吸管喝飲料也是這樣：不是嘴巴拉水，是大氣推水。'
        ],
        formula: { label: '水上升的高度', tex: 'P_{\\text{水柱}}=P_{\\text{大氣}}-P_{\\text{管內}}' },
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>抽掉管內空氣 <span class="ival" id="av">0</span>%</label>
            <input type="range" id="ar" min="0" max="100" step="5" value="0"></div></div>`;
          const G = 250, S = 20;   // 每公尺 20 px
          const draw = () => {
            const p = +h.querySelector('#ar').value || 0;
            h.querySelector('#av').textContent = p;
            const H = 1033.6 * p / 100, lv = G - 12, top = lv - H / 100 * S;
            let s = SV.seg(10, G, 430, G, '#334155', 3);
            for (let f = 1; f <= 3; f++) {
              const y = lv - f * 3 * S;
              s += SV.seg(20, y, 206, y, '#94a3b8', 5) + TX(24, y + 17, f + ' 樓天花板', { fs: 11.5, c: '#64748b' });
            }
            s += `<path d="M70 ${G - 24} V${G - 2} H190 V${G - 24}" fill="none" stroke="#334155" stroke-width="3"/><rect x="72" y="${lv}" width="116" height="10" fill="#3b82f6"/>`;
            s += `<rect x="120" y="14" width="20" height="${lv - 8}" fill="#fff" stroke="#334155" stroke-width="2.5"/>`;
            if (H > 0) s += `<rect x="122" y="${top}" width="16" height="${lv + 6 - top}" fill="#3b82f6"/>`;
            // 管外大氣（固定）與管內殘餘空氣（變短）
            s += ARW(92, lv - 42, 92, lv - 3, RED, 4) + ARW(168, lv - 42, 168, lv - 3, RED, 4);
            const a = 39 * (1 - p / 100);
            if (a > 4) s += ARW(130, top - 3 - a, 130, top - 3, AMB, 4);
            s += BOX(222, 40, 210, 176, { stroke: C });
            s += TX(327, 66, '管外大氣：1033 cm 水柱', { fs: 13.5, c: RED, anchor: 'middle' });
            s += TX(327, 92, '管內空氣：' + Math.floor(1033.6 - H) + ' cm 水柱', { fs: 13.5, c: AMB, anchor: 'middle' });
            s += TX(327, 126, '水上升 ' + (H / 100).toFixed(1) + ' 公尺', { fs: 21, c: C, anchor: 'middle' });
            const msg = p === 0 ? ['兩邊一樣大 → 水不動', '這就是平常的房間'] : p < 30 ? ['壓力有差 → 水上升', '還碰不到 1 樓天花板'] : p < 100 ? ['水已經超過 1 樓天花板', '抽掉越多，升得越高'] : ['管內真空：最高就到這裡', '再怎麼抽也不會更高'];
            s += TX(327, 164, msg[0], { fs: 14.5, anchor: 'middle' }) + TX(327, 190, msg[1], { fs: 13.5, c: '#64748b', anchor: 'middle' });
            h.querySelector('#fig').innerHTML = svg('0 0 440 258', s);
          };
          h.querySelector('#ar').oninput = draw; draw();
        },
        caption: '高度按比例，每層 3 公尺；不計水蒸氣。約抽掉 29% 的空氣，水就到 1 樓天花板。',
        example: {
          q: '抽水機放在頂樓，用長水管從 \\(12\\) 公尺下的水池「吸」水。抽得上來嗎？（1 大氣壓）',
          steps: ['管內抽成真空，大氣最多把水推高約 10.3 公尺。', '\\(12＞10.3\\)，水到不了頂樓。'],
          ans: '抽不上來；要把抽水機放在下面，往上推'
        }
      },

      /* ---------- 波以耳互動 ---------- */
      {
        sec: '2-2', secName: '大氣與氣體壓力',
        title: '體積壓成一半，壓力變兩倍：76→152',
        points: [
          '定溫密閉：<b>\\(P1V1＝P2V2\\)</b>，體積小壓力大。',
          '拖滑桿把氣柱壓小，看壓力成倍長大。',
          '問自己：體積剩 1/4 時，壓力是多少？'
        ],
        formula: { label: '波以耳', tex: 'P_{1}V_{1}=P_{2}V_{2}' },
        visual: (h) => {
          h.innerHTML = `<div style="width:100%"><div id="fig"></div>
            <div class="ictrl"><label>體積剩 <span class="ival" id="nv">1</span>/1（初 76cmHg）</label>
            <input type="range" id="ns" min="1" max="4" step="1" value="1"></div></div>`;
          const draw = () => {
            const n = +h.querySelector('#ns').value;
            h.querySelector('#nv').textContent = '1/' + n;
            const P = 76 * n, w = 320 / n, x0 = 60, y0 = 64, H = 80;
            let s = TX(220, 30, 'P ＝ 76 × ' + n + ' ＝ ' + P + ' cmHg', { fs: 20, c: C, anchor: 'middle' });
            // 左端封閉的筒子
            s += SV.seg(x0, y0, 400, y0, '#334155', 3) + SV.seg(x0, y0 + H, 400, y0 + H, '#334155', 3) + SV.seg(x0, y0, x0, y0 + H, '#334155', 4);
            s += `<rect x="${x0}" y="${y0}" width="${w}" height="${H}" fill="rgba(124,58,237,.12)"/>`;
            // 氣體分子固定 12 顆：空間變小就變擠
            const pts = [[.15, .2], [.4, .15], [.7, .25], [.9, .12], [.25, .5], [.55, .45], [.8, .6], [.1, .8], [.35, .82], [.62, .78], [.88, .88], [.48, .65]];
            pts.forEach(([u, v]) => { s += SV.dot(x0 + 8 + u * (w - 16), y0 + 10 + v * (H - 20), C, 5); });
            // 活塞與推桿
            s += `<rect x="${x0 + w}" y="${y0 + 3}" width="14" height="${H - 6}" rx="3" fill="#64748b"/>`;
            s += SV.seg(x0 + w + 14, y0 + H / 2, 420, y0 + H / 2, '#64748b', 6);
            s += TX(x0 + w / 2, y0 + H + 24, '體積 1/' + n, { fs: 14, c: C, anchor: 'middle' });
            s += TX(220, 202, n === 1 ? '原本：76 cmHg' : '同樣多的分子擠在 1/' + n + ' 的空間：撞牆變 ' + n + ' 倍', { fs: 13, c: '#172033', anchor: 'middle' });
            h.querySelector('#fig').innerHTML = svg('0 0 440 215', s);
          };
          h.querySelector('#ns').oninput = draw; draw();
        },
        caption: 'n＝4（體積剩 1/4）時 P＝304：四倍奉還。',
        example: {
          q: '針筒裡有 \\(60\\) mL、1 大氣壓的空氣。封住筒口，把活塞推到剩 \\(20\\) mL，溫度不變，筒內壓力是幾大氣壓？',
          steps: ['\\(1×60=P_{2}×20\\)。', '\\(P_{2}=3\\) 大氣壓（體積剩 1/3，壓力 3 倍）。'],
          ans: '\\(3\\) 大氣壓'
        }
      },

      /* ---------- 波以耳題型 ---------- */
      {
        sec: '2-2', secName: '大氣與氣體壓力',
        title: '試管倒壓進水銀：氣柱要量到「管內」水銀面',
        points: [
          '初：整根管子都是空氣，長 \\(32\\)cm，當天大氣壓 \\(75\\) cmHg。',
          '末：管底高出管外水銀面 25 cm，管內水銀面又低 5 cm → 氣柱 <b>\\(25＋5＝30\\)</b> cm。',
          '\\(75×32＝P2×30\\) → \\(P2＝80\\) cmHg。'
        ],
        formula: { label: '氣柱', tex: 'P_{2}=\\frac{75\\times32}{25+5}=80' },
        visual: (h) => {
          h.innerHTML = SV.fbox([
            { label: '初', tex: '75\\times32', color: BLU, fill: '#eef4ff', border: BLU, size: 18 },
            { label: '末', tex: 'P_{2}\\times(25+5)', color: AMB, fill: '#fdf6e8', border: AMB, size: 18 },
            { label: '答案', tex: 'P_{2}=80\\text{ cmHg}', color: GRN, fill: '#eef7f2', border: '#bfe0d1', size: 18, note: '驗算：管內水銀面低 5 cm → 75＋5＝80 ✓' }
          ]);
        },
        caption: '氣柱從封住的管底量到管內水銀面：25＋5，不是只有 25。',
        example: {
          q: '長 \\(40\\)cm 的試管，管口朝下壓進水銀，管內水銀面比管外低 \\(4\\)cm，大氣壓 \\(76\\) cmHg。管內氣壓多大？管內氣柱多長？',
          steps: ['管內水銀面低 4 cm → \\(P_{2}=76+4=80\\) cmHg。', '\\(76×40=80×L\\)，\\(L=38\\)cm。'],
          ans: '\\(80\\) cmHg；\\(38\\)cm'
        }
      },

      /* ---------- 易錯對照 ---------- */
      {
        sec: '2-2', secName: '大氣與氣體壓力',
        title: '壓力三個坑：看粗細、漏管內氣、量錯氣柱',
        points: [
          '等高同材只看 <span class="k">ρh</span>，粗細是煙霧彈。',
          '托里切利先問：管頂有沒有氣？有就扣掉。',
          '波以耳體積用<span class="k">氣柱長</span>，要量到管內水銀面。'
        ],
        visual: (h) => {
          h.innerHTML = xo([
            ['圓柱粗的壓力大', '等高同材 P＝ρhg，面積約掉，全相等'],
            ['水銀柱 60 cm 就是管內氣壓', '大氣＝管內氣＋水銀柱，管內是 76－60＝16'],
            ['氣柱只算到管外水銀面：25', '要量到管內水銀面：25＋5＝30']
          ]);
        },
        caption: '三坑填平：約面積、扣管氣、量氣柱。',
        example: {
          q: '一塊長方體豆腐放在桌上，從中間直直切開，拿走一半。剩下的半塊對桌面的壓力，是原來的幾倍？',
          steps: ['重量剩一半，底面積也剩一半。', '\\(P=\\rho hg\\)，密度和高度都沒變。'],
          ans: '\\(1\\) 倍（不變）'
        }
      }

    ]
  });
})();
