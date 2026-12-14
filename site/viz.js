// Visualisations for the Zero Profit book. Plain canvas, no dependencies.
(function () {
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const C = () => ({ bg: css('--card'), ink: css('--ink'), muted: css('--muted'), line: css('--line'),
    green: css('--accent'), red: css('--red'), cold: '#5b9bd5', warm: '#e8935a' });

  function setup(el, h) {
    const cv = document.createElement('canvas');
    el.appendChild(cv);
    const ctx = cv.getContext('2d');
    const fit = () => {
      const w = cv.clientWidth, r = window.devicePixelRatio || 1;
      cv.width = w * r; cv.height = h * r; cv.style.height = h + 'px';
      ctx.setTransform(r, 0, 0, r, 0, 0);
    };
    fit(); window.addEventListener('resize', fit);
    return { cv, ctx, W: () => cv.clientWidth, H: h };
  }
  const el = (tag, html, parent) => { const e = document.createElement(tag); e.innerHTML = html; parent && parent.appendChild(e); return e; };
  function loop(fn) { let t0 = performance.now(); const f = (t) => { fn(Math.max(0, (t - t0) / 1000)); requestAnimationFrame(f); }; requestAnimationFrame(f); }

  // ---------- 1. Breath: in = cool, out = warm, each breath different ----------
  function breath(root) {
    const { ctx, W, H } = setup(root, 220);
    const breaths = []; let s = 7; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 200; i++) breaths.push(3 + rnd() * 3.5);
    loop((t) => {
      const c = C(), w = W(); ctx.clearRect(0, 0, w, H);
      let acc = 0, i = 0; const T = t % breaths.reduce((a, b) => a + b, 0);
      while (acc + breaths[i] < T) acc += breaths[i++];
      const d = breaths[i], p = (T - acc) / d, inhale = p < 0.45;
      const k = inhale ? p / 0.45 : 1 - (p - 0.45) / 0.55;
      const e = 0.5 - 0.5 * Math.cos(Math.PI * k);
      const r = 30 + e * (40 + d * 6);
      const g = ctx.createRadialGradient(w / 2, H / 2, 4, w / 2, H / 2, r);
      const col = inhale ? c.cold : c.warm;
      g.addColorStop(0, col + 'cc'); g.addColorStop(1, col + '00');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(w / 2, H / 2, r, 0, 7); ctx.fill();
      ctx.fillStyle = c.ink; ctx.font = '15px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(inhale ? 'breath in · cool' : 'breath out · warm', w / 2, H - 14);
      ctx.fillStyle = c.muted; ctx.font = '12px system-ui';
      ctx.fillText(`breath #${i + 1} · ${d < 4.5 ? 'short' : 'long'}`, w / 2, 20);
      // history strip: every breath a different length
      let x = 10; for (let j = Math.max(0, i - 30); j <= i; j++) {
        const bw = breaths[j] * 4; ctx.fillStyle = j === i ? col : c.line;
        ctx.fillRect(x, 32, bw - 2, 4); x += bw;
      }
    });
    el('div', 'Each breath is different: cool coming in, warm going out, long, short. <em>Anicca</em> — impermanence, seen up close.', root).className = 'cap';
  }

  // ---------- 2. Arrival: the village's serves boards cycling ----------
  function arrival(root) {
    const { ctx, W, H } = setup(root, 200);
    const boards = [['Cold drinks', '2 per person'], ['Clothes · size L', '3 items'], ['Apples', '5 kg / week'],
      ['Mangoes', '3 per person'], ['Bread', '1 loaf / day'], ['Rooms tonight', '4 available']];
    loop((t) => {
      const c = C(), w = W(); ctx.clearRect(0, 0, w, H);
      const n = Math.min(3, Math.floor(w / 200)), bw = (w - 20 * (n + 1)) / n;
      for (let k = 0; k < n; k++) {
        const idx = Math.floor(t / 2.5 + k * 2) % boards.length, ph = ((t / 2.5 + k * 2) % 1);
        const x = 20 + k * (bw + 20), y = 30, flip = Math.min(1, ph * 8);
        ctx.save(); ctx.translate(x + bw / 2, y + 70); ctx.scale(1, Math.abs(Math.cos(Math.PI * (1 - flip) / 2)) || 0.02);
        ctx.fillStyle = '#2e3b33'; ctx.fillRect(-bw / 2, -70, bw, 140);
        ctx.strokeStyle = '#8b6b45'; ctx.lineWidth = 6; ctx.strokeRect(-bw / 2, -70, bw, 140);
        ctx.fillStyle = '#f3efe4'; ctx.textAlign = 'center'; ctx.font = '15px "Courier New",monospace';
        ctx.fillText(boards[idx][0], 0, -28); ctx.font = '12px "Courier New",monospace'; ctx.fillText('serves', 0, 0);
        ctx.font = 'bold 18px "Courier New",monospace'; ctx.fillText(boards[idx][1], 0, 30);
        ctx.restore();
      }
      ctx.fillStyle = c.muted; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('Nothing here has a price. Every board says how far things go.', w / 2, H - 8);
    });
  }

  // ---------- 3. Rockets & feathers ----------
  function rockets(root) {
    const { ctx, W, H } = setup(root, 300);
    const N = 160; let cost = [], profit = [], zero = [], shock = 0, base = 50, t = 0, last = 0;
    for (let i = 0; i < N; i++) { cost.push(base); profit.push(base * 1.25); zero.push(base * 1.04); }
    function step() {
      t++; shock *= 0.93;
      const noise = Math.sin(t / 7) * 1.5 + Math.sin(t / 3.1) * 0.8;
      const cc = base + shock + noise; cost.push(cc);
      const pp = profit[profit.length - 1], target = cc * 1.25;
      profit.push(target > pp ? pp + (target - pp) * 0.5 : pp + (target - pp) * 0.015); // rocket up, feather down
      zero.push(cc * 1.04);
      [cost, profit, zero].forEach((a) => a.shift());
    }
    const ctr = el('div', '', root); ctr.className = 'controls';
    const b = el('button', '⚡ Shock (bad harvest)', ctr); b.onclick = () => { shock = 45; };
    const auto = el('label', '<input type="checkbox" checked> automatic shocks', ctr).querySelector('input');
    let tick = 0;
    loop((s) => {
      if (s - last > 0.06) { last = s; step(); tick++; if (auto.checked && tick % 140 === 30) shock = 40; }
      const c = C(), w = W(); ctx.clearRect(0, 0, w, H);
      const y = (v) => H - 30 - (v - 30) * (H - 60) / 110, x = (i) => 50 + i * (w - 70) / (N - 1);
      ctx.strokeStyle = c.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(50, 10); ctx.lineTo(50, H - 30); ctx.lineTo(w - 10, H - 30); ctx.stroke();
      ctx.fillStyle = c.muted; ctx.font = '12px system-ui'; ctx.textAlign = 'left';
      ctx.save(); ctx.translate(16, H / 2 + 20); ctx.rotate(-Math.PI / 2); ctx.fillText('price', 0, 0); ctx.restore();
      ctx.fillText('time →', w - 60, H - 10);
      const line = (a, col, wd, dash) => { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.setLineDash(dash || []); ctx.beginPath(); a.forEach((v, i) => i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v))); ctx.stroke(); ctx.setLineDash([]); };
      // shade the "extra" captured by profit store
      ctx.fillStyle = c.red + '22'; ctx.beginPath(); profit.forEach((v, i) => i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v)));
      for (let i = N - 1; i >= 0; i--) ctx.lineTo(x(i), y(zero[i])); ctx.fill();
      line(cost, c.muted, 1.5, [4, 4]); line(profit, c.red, 2.5); line(zero, c.green, 2.5);
      const lg = [['true cost', c.muted], ['profit store (rockets & feathers)', c.red], ['zero-profit store', c.green]];
      lg.forEach(([t2, col], i) => { ctx.fillStyle = col; ctx.fillRect(64, 16 + i * 18, 12, 3); ctx.fillStyle = c.ink; ctx.fillText(t2, 82, 21 + i * 18); });
    });
    el('div', 'Shaded area: what the shopper pays beyond the cost. Up like a rocket, down like a feather. The zero-profit price simply follows the cost.', root).className = 'cap';
  }

  // ---------- 4. Where the rupee goes ----------
  function rupee(root) {
    const { ctx, W, H } = setup(root, 170);
    const parts = [['farmer', 0.36, 'green'], ['traders & wholesalers', 0.30, 'muted'], ['transport & storage', 0.12, 'line'], ['retail margin', 0.22, 'red']];
    const ctr = el('div', '', root); ctr.className = 'controls';
    const sl = el('label', 'vertical integration <input type="range" min="0" max="100" value="0">', ctr).querySelector('input');
    let v = 0;
    loop(() => {
      v += (sl.value / 100 - v) * 0.1;
      const c = C(), w = W(); ctx.clearRect(0, 0, w, H);
      // as integration rises: middle shares vanish, retail margin → 0, farmer share of a cheaper total
      const mid = parts[1][1] * (1 - v), tr = parts[2][1] * (1 - 0.5 * v), ret = parts[3][1] * (1 - Math.min(1, v * 3));
      const farm = parts[0][1];
      const total = farm + mid + tr + ret, maxW = w - 40;
      const vals = [farm, mid, tr, ret]; let x = 20;
      ctx.font = '12px system-ui'; ctx.textAlign = 'center';
      vals.forEach((val, i) => {
        const bw = val * maxW; ctx.fillStyle = c[parts[i][2]]; ctx.fillRect(x, 40, bw, 50);
        if (bw > 40) { ctx.fillStyle = i === 2 ? c.ink : '#fff'; ctx.fillText(Math.round(val / total * 100) + '%', x + bw / 2, 70); }
        ctx.fillStyle = c.muted; if (bw > 60) ctx.fillText(parts[i][0], x + bw / 2, 108);
        x += bw;
      });
      ctx.fillStyle = c.ink; ctx.textAlign = 'left'; ctx.font = '14px system-ui';
      ctx.fillText(`shopper pays ₹${(total * 100).toFixed(0)} for what the farmer is paid ₹36 for`, 20, 25);
      ctx.fillStyle = c.muted; ctx.font = '12px system-ui';
      ctx.fillText(v < 0.05 ? 'Today: the farmer gets about a third of the consumer rupee (illustrative, onions).' :
        v > 0.95 ? 'Fully integrated: the price is the farm plus a little transport. Nothing else.' : 'Each step of integration removes a margin from the chain.', 20, 140);
    });
  }

  // ---------- 5. Serves board simulation ----------
  function serves(root) {
    const { ctx, W, H } = setup(root, 330);
    const ctr = el('div', '', root); ctr.className = 'controls';
    const mk = (lab, min, max, val) => el('label', `${lab} <input type="range" min="${min}" max="${max}" value="${val}"><b></b>`, ctr).querySelector('input');
    const harvest = mk('harvest', 0, 100, 70), vols = mk('orchard volunteers', 0, 30, 18), love = mk('how much people love apples', 0, 100, 50);
    const pause = el('button', 'pause', ctr);
    let running = true; pause.onclick = () => { running = !running; pause.textContent = running ? 'pause' : 'play'; };
    const P = 40, people = []; let s = 3; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < P; i++) people.push({ appetite: Math.pow(rnd(), 1.4) * 2, took: 0 });
    let stock = 200, board = 5, day = 0, last = 0, hist = [];
    function newDay() {
      day++;
      const produced = harvest.value / 100 * Math.min(1, vols.value / 15) * 220; // volunteers needed to pick
      stock += produced;
      board = Math.max(0, stock / P);
      const L = love.value / 50;
      people.forEach((p) => { p.took = Math.min(stock, Math.max(0, board * p.appetite * L)); stock -= p.took; });
      stock *= 0.6; // apples don't keep forever
      hist.push(board); if (hist.length > 60) hist.shift();
    }
    newDay();
    loop((t) => {
      ctr.querySelectorAll('label').forEach((l) => l.querySelector('b').textContent = ' ' + l.querySelector('input').value);
      if (running && t - last > 1.1) { last = t; newDay(); }
      const c = C(), w = W(); ctx.clearRect(0, 0, w, H);
      // chalkboard
      const bw = Math.min(230, w * 0.4);
      ctx.fillStyle = '#2e3b33'; ctx.fillRect(10, 10, bw, 150); ctx.strokeStyle = '#8b6b45'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, bw, 150);
      ctx.fillStyle = '#f3efe4'; ctx.textAlign = 'center'; ctx.font = '15px "Courier New",monospace';
      ctx.fillText('APPLES', 10 + bw / 2, 42); ctx.font = '12px "Courier New",monospace'; ctx.fillText('serves', 10 + bw / 2, 66);
      ctx.font = 'bold 34px "Courier New",monospace'; ctx.fillStyle = board < 0.5 ? '#ff8a73' : '#f3efe4';
      ctx.fillText(board.toFixed(1) + ' kg', 10 + bw / 2, 108);
      ctx.font = '12px "Courier New",monospace'; ctx.fillStyle = '#f3efe4'; ctx.fillText('per person · day ' + day, 10 + bw / 2, 138);
      if (board < 0.5) { ctx.fillStyle = c.red; ctx.font = 'bold 13px system-ui'; ctx.fillText('⚠ ALARM → job board: orchard needs hands', 10 + bw / 2, 185); }
      // people: dot size = what they took vs board
      const gx = bw + 40, gw = w - gx - 10, cols = 10, cell = Math.min(gw / cols, 34);
      ctx.textAlign = 'left'; ctx.fillStyle = c.muted; ctx.font = '12px system-ui';
      ctx.fillText('40 villagers — circle = what each took (ring = the board)', gx, 22);
      people.forEach((p, i) => {
        const cx = gx + (i % cols) * cell + cell / 2, cy = 40 + Math.floor(i / cols) * cell + cell / 2;
        const R = cell * 0.42, rr = board > 0 ? Math.min(R * 1.25, R * Math.sqrt(p.took / Math.max(board, 0.01))) : 0;
        ctx.strokeStyle = c.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R * 0.8, 0, 7); ctx.stroke();
        ctx.fillStyle = p.took > board * 1.05 ? c.red : p.took < 0.05 ? c.line : c.green;
        ctx.beginPath(); ctx.arc(cx, cy, Math.max(1.5, rr * 0.8), 0, 7); ctx.fill();
      });
      // history
      const hy = 215, hh = H - hy - 20; ctx.strokeStyle = c.line; ctx.beginPath(); ctx.moveTo(10, hy + hh); ctx.lineTo(w - 10, hy + hh); ctx.stroke();
      ctx.fillStyle = c.muted; ctx.fillText('the board over time — a price without money', 10, hy - 6);
      const mx = Math.max(8, ...hist); ctx.strokeStyle = c.green; ctx.lineWidth = 2; ctx.beginPath();
      hist.forEach((v, i) => { const X = 10 + i * (w - 20) / 59, Y = hy + hh - v / mx * hh; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke();
    });
    el('div', 'Green = took about the board or less · red = took more · grey = took none. Nobody is stopped. The board just tells the truth tomorrow.', root).className = 'cap';
  }

  // ---------- 6. The loop: job → money → food, vs commons ----------
  function loopViz(root) {
    const { ctx, W, H } = setup(root, 260);
    const ctr = el('div', '', root); ctr.className = 'controls';
    const tg = el('button', 'Switch to the village', ctr); let village = false, m = 0;
    tg.onclick = () => { village = !village; tg.textContent = village ? 'Switch to today' : 'Switch to the village'; };
    loop((t) => {
      m += ((village ? 1 : 0) - m) * 0.06;
      const c = C(), w = W(); ctx.clearRect(0, 0, w, H);
      const node = (x, y, label, col, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText(label, x, y + 4); ctx.globalAlpha = 1; };
      const arrow = (x1, y1, x2, y2, col, a = 1) => { ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        const ang = Math.atan2(y2 - y1, x2 - x1); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 9 * Math.cos(ang - .4), y2 - 9 * Math.sin(ang - .4)); ctx.lineTo(x2 - 9 * Math.cos(ang + .4), y2 - 9 * Math.sin(ang + .4)); ctx.fill();
        const p = (t * 0.6) % 1; ctx.beginPath(); ctx.arc(x1 + (x2 - x1) * p, y1 + (y2 - y1) * p, 3, 0, 7); ctx.fill(); ctx.globalAlpha = 1; };
      const cx = w / 2, robotX = w * 0.15;
      // today
      const a = 1 - m;
      node(cx - 140, 70, 'JOB', c.muted, a); node(cx, 70, 'MONEY', c.red, a); node(cx + 140, 70, 'FOOD', c.green, a);
      arrow(cx - 104, 70, cx - 36, 70, c.ink, a); arrow(cx + 36, 70, cx + 104, 70, c.ink, a);
      node(robotX, 190, 'MACHINE', c.cold, a); arrow(robotX + 30, 170, cx - 165, 98, c.red, a);
      ctx.globalAlpha = a; ctx.fillStyle = c.red; ctx.font = '13px system-ui'; ctx.textAlign = 'left'; ctx.fillText('takes the job → threatens the food', robotX + 50, 150); ctx.globalAlpha = 1;
      // village
      const b = m;
      node(cx - 150, 190, 'COMMONS', c.green, b); node(cx, 190, 'FOOD', c.green, b); node(cx + 150, 190, 'YOU', c.muted, b);
      arrow(cx - 114, 190, cx - 36, 190, c.ink, b); arrow(cx + 36, 190, cx + 114, 190, c.ink, b);
      node(cx + 150, 60, 'WORK YOU LOVE', c.warm, b); arrow(cx + 150, 155, cx + 150, 96, c.ink, b);
      node(cx - 150, 60, 'MACHINE', c.cold, b); arrow(cx - 150, 96, cx - 150, 155, c.green, b);
      ctx.globalAlpha = b; ctx.fillStyle = c.green; ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillText('the machine feeds the commons', cx - 150, 245); ctx.globalAlpha = 1;
    });
  }

  // ---------- 7. The ladder: store → warehouse → van → farm → village ----------
  function ladder(root) {
    const { ctx, W, H } = setup(root, 280);
    const steps = [['one store', 'prices = supplier + costs'], ['volunteers', 'labour cost falls'], ['shared warehouse', 'buy together'],
      ['own transport', 'no freight margin'], ['partner farms', 'no trader margin'], ['own fields', 'no supplier price'], ['the board', 'price → serves']];
    const ctr = el('div', '', root); ctr.className = 'controls';
    const sl = el('label', 'step <input type="range" min="0" max="6" value="0">', ctr).querySelector('input');
    const play = el('button', 'play', ctr); let auto = true; play.onclick = () => { auto = !auto; play.textContent = auto ? 'pause' : 'play'; };
    play.textContent = 'pause'; let last = 0, v = 0;
    loop((t) => {
      if (auto && t - last > 1.6) { last = t; sl.value = (+sl.value + 1) % 7; }
      const k = +sl.value; v += (k - v) * 0.1;
      const c = C(), w = W(); ctx.clearRect(0, 0, w, H);
      const sw = (w - 40) / 7;
      steps.forEach((s, i) => {
        const x = 20 + i * sw, h = 30 + i * 18, y = 200 - h, on = i <= v + 0.01;
        ctx.fillStyle = on ? (i === 6 ? c.warm : c.green) : c.line; ctx.fillRect(x + 4, y, sw - 8, h);
        ctx.fillStyle = on ? c.ink : c.muted; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
        const words = s[0].split(' '); words.forEach((wd, j) => ctx.fillText(wd, x + sw / 2, 220 + j * 14));
      });
      // price bar
      const price = 100 - Math.min(v, 5) * 14 - (v > 5 ? 30 : 0);
      ctx.textAlign = 'left'; ctx.fillStyle = c.ink; ctx.font = '14px system-ui';
      ctx.fillText(k < 6 ? `price of a basket: €${Math.max(price, 0).toFixed(0)}  ·  ${steps[k][1]}` : 'no price left — the board says "serves 5 per person"', 20, 24);
      ctx.fillStyle = c.line; ctx.fillRect(20, 34, w - 40, 6); ctx.fillStyle = k < 6 ? c.green : c.warm;
      ctx.fillRect(20, 34, (w - 40) * Math.max(price, 0) / 100, 6);
    });
    el('div', 'Each rung removes a margin from the chain. At the top, there is no purchase price left to report — so a serves board takes its place. (Illustrative numbers.)', root).className = 'cap';
  }

  // ---------- 8. Where a euro goes + year-end refund ----------
  function refund(root) {
    const { ctx, W, H } = setup(root, 250);
    const ctr = el('div', '', root); ctr.className = 'controls';
    const yr = el('button', 'Run the year-end refund', ctr); let r = 0, go = false; yr.onclick = () => { go = !go; yr.textContent = go ? 'Back to the till' : 'Run the year-end refund'; };
    const shoppers = [['Asha', 1200], ['Ben', 300], ['Chen', 2400], ['Dara', 600], ['Eli', 900]];
    const total = shoppers.reduce((a, s) => a + s[1], 0), surplus = total * 0.03;
    loop(() => {
      r += ((go ? 1 : 0) - r) * 0.06;
      const c = C(), w = W(); ctx.clearRect(0, 0, w, H);
      ctx.font = '13px system-ui'; ctx.textAlign = 'left'; ctx.fillStyle = c.ink;
      ctx.fillText('€1 at the till:', 20, 22);
      const parts = [['food from suppliers', .80, c.green], ['rent, power, van', .17, c.muted], ['unspent (estimate error)', .03, c.warm]];
      let x = 20; const bw = w - 40;
      parts.forEach(([n, f, col]) => { ctx.fillStyle = col; ctx.fillRect(x, 30, bw * f, 26); if (bw * f > 90) { ctx.fillStyle = '#fff'; ctx.fillText(n + ' ' + Math.round(f * 100) + 'c', x + 8, 48); } x += bw * f; });
      ctx.fillStyle = c.muted; ctx.fillText('profit: 0c', 20, 76);
      ctx.fillStyle = c.ink; ctx.fillText(`Year end: surplus €${surplus.toFixed(0)} returned in proportion to what each person spent`, 20, 104);
      const rowH = 26; shoppers.forEach(([n, spent], i) => {
        const y = 118 + i * rowH, share = spent / total, back = surplus * share;
        ctx.fillStyle = c.muted; ctx.fillText(n, 20, y + 14);
        const maxw = w - 300; ctx.fillStyle = c.line; ctx.fillRect(70, y + 4, maxw * spent / 2400, 12);
        ctx.fillStyle = c.warm; ctx.fillRect(70, y + 4, maxw * spent / 2400 * r, 12);
        ctx.fillStyle = c.ink; ctx.fillText(`spent €${spent} → back €${(back * r).toFixed(2)}`, 84 + maxw, y + 14);
      });
    });
    el('div', 'Membership costs one cent, charged on the first purchase. The store keeps nothing. (Illustrative numbers.)', root).className = 'cap';
  }

  // ---------- 9. Detaching from the curve ----------
  function detach(root) {
    const { ctx, W, H } = setup(root, 290);
    const N = 200, mkt = [], zp = []; let s = 11; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    let m = 60;
    for (let i = 0; i < N; i++) {
      m += (rnd() - 0.48) * 3 + (i % 60 === 40 ? 18 : 0); m += (60 + i * 0.12 - m) * 0.04; mkt.push(m * 1.2);
      const vol = Math.min(1, i / 160), integ = 1 / (1 + Math.exp(-(i - 120) / 14));
      zp.push(Math.max(0, m * (1 - 0.35 * vol) * (1 - integ)));
    }
    let k = 0;
    loop(() => {
      k = (k + 0.8) % (N + 150); const n = Math.floor(Math.min(k, N));
      const c = C(), w = W(); ctx.clearRect(0, 0, w, H);
      const x = (i) => 40 + i * (w - 60) / (N - 1), y = (v) => H - 40 - v * (H - 80) / 140;
      ctx.strokeStyle = c.line; ctx.beginPath(); ctx.moveTo(40, 20); ctx.lineTo(40, H - 40); ctx.lineTo(w - 10, H - 40); ctx.stroke();
      ctx.font = '12px system-ui'; ctx.fillStyle = c.muted; ctx.textAlign = 'left'; ctx.fillText('years →', w - 60, H - 22);
      const draw = (a, col) => { ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i < n; i++) i ? ctx.lineTo(x(i), y(a[i])) : ctx.moveTo(x(i), y(a[i])); ctx.stroke(); };
      ctx.fillStyle = c.green + '22'; ctx.beginPath(); for (let i = 0; i < n; i++) i ? ctx.lineTo(x(i), y(mkt[i])) : ctx.moveTo(x(i), y(mkt[i])); for (let i = n - 1; i >= 0; i--) ctx.lineTo(x(i), y(zp[i])); ctx.fill();
      draw(mkt, c.red); draw(zp, c.green);
      const marks = [[10, 'store opens'], [60, 'volunteers'], [105, 'warehouse + farms'], [150, 'own fields']];
      marks.forEach(([i, t]) => { if (i < n) { ctx.fillStyle = c.muted; ctx.fillRect(x(i), H - 44, 1, 8); ctx.textAlign = 'center'; ctx.fillText(t, x(i), H - 24); } });
      ctx.textAlign = 'left'; ctx.fillStyle = c.red; ctx.fillText('market price (supply & demand + margin)', 50, 24);
      ctx.fillStyle = c.green; ctx.fillText('zero-profit network price', 50, 42);
      if (n > 175) { ctx.fillStyle = '#2e3b33'; const bx = x(178) - 70; ctx.fillRect(bx, y(0) - 60, 120, 46); ctx.fillStyle = '#f3efe4'; ctx.font = '12px "Courier New",monospace'; ctx.textAlign = 'center'; ctx.fillText('price gone →', bx + 60, y(0) - 42); ctx.fillText('serves 5 / person', bx + 60, y(0) - 24); }
    });
    el('div', 'Same market at the start. Then every volunteer and every rung of integration pulls the network’s price away from the supply-and-demand line — until there is no price left, only a board. (Illustrative.)', root).className = 'cap';
  }

  // ---------- 10. Shelf with and without a board ----------
  function boards(root) {
    const { ctx, W, H } = setup(root, 260);
    const Q = 20, STOCK = 30;
    const want = [30, 2, 1, 3, 2, 0, 2, 1, 2, 4, 2, 1, 2, 0, 3, 2, 1, 2, 2, 1]; // shopper 0 = reseller
    let t0 = 0;
    loop((t) => {
      const c = C(), w = W(); ctx.clearRect(0, 0, w, H);
      const time = (t - t0); if (time > Q * 0.45 + 3) t0 = t;
      const served = Math.min(Q, Math.floor(time / 0.45));
      const half = w / 2;
      [[0, 'No board', false], [half, 'Board: serves 2 per person', true]].forEach(([ox, title, board]) => {
        let stock = STOCK, got = 0; const took = [];
        for (let i = 0; i < served; i++) { let k = board ? Math.min(want[i], i === 0 ? 2 : want[i]) : want[i]; k = Math.min(k, stock); stock -= k; took.push(k); if (k > 0) got++; }
        ctx.fillStyle = c.ink; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'left'; ctx.fillText(title, ox + 16, 22);
        // shelf
        for (let j = 0; j < STOCK; j++) { ctx.fillStyle = j < stock ? c.warm : c.line; ctx.fillRect(ox + 16 + (j % 15) * ((half - 40) / 15), 36 + Math.floor(j / 15) * 16, (half - 40) / 15 - 3, 12); }
        // shoppers
        for (let i = 0; i < Q; i++) {
          const cx = ox + 26 + (i % 10) * ((half - 40) / 10), cy = 100 + Math.floor(i / 10) * 44;
          ctx.fillStyle = i >= served ? c.line : took[i] > 0 ? (i === 0 && !board ? c.red : c.green) : c.muted;
          ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 7); ctx.fill();
          if (i < served) { ctx.fillStyle = c.ink; ctx.font = '11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(took[i], cx, cy + 24); }
        }
        ctx.textAlign = 'left'; ctx.font = '13px system-ui'; ctx.fillStyle = c.ink;
        ctx.fillText(`${got} of ${served} shoppers got some`, ox + 16, 210);
        if (!board && served > 0) { ctx.fillStyle = c.red; ctx.fillText('first in line takes all 30 to resell', ox + 16, 230); }
        if (board && served > 0) { ctx.fillStyle = c.green; ctx.fillText('some take 3 or 4, some none: fine', ox + 16, 230); }
      });
    });
    el('div', 'Same shelf, same queue. Without a board, the cheap price benefits one reseller. With a soft board, it reaches almost everyone.', root).className = 'cap';
  }

  // ---------- 11. Engel's law: cheaper food helps the poorest most ----------
  function engel(root) {
    const { ctx, W, H } = setup(root, 220);
    const ctr = el('div', '', root); ctr.className = 'controls';
    const sl = el('label', 'food becomes cheaper by <input type="range" min="0" max="100" value="50"><b></b>', ctr).querySelector('input');
    const hh = [['Household A, high income', 0.12], ['Household B, low income', 0.45]];
    loop(() => {
      ctr.querySelector('b').textContent = ' ' + sl.value + '%';
      const c = C(), w = W(); ctx.clearRect(0, 0, w, H); const cut = sl.value / 100, bw = w - 40;
      hh.forEach(([n, f], i) => {
        const y = 20 + i * 95; ctx.fillStyle = c.ink; ctx.font = '13px system-ui'; ctx.textAlign = 'left';
        ctx.fillText(n + `: food is ${Math.round(f * 100)}% of income`, 20, y);
        const food = f * (1 - cut), freed = f * cut;
        ctx.fillStyle = c.green; ctx.fillRect(20, y + 10, bw * food, 26);
        ctx.fillStyle = c.warm; ctx.fillRect(20 + bw * food, y + 10, bw * freed, 26);
        ctx.fillStyle = c.line; ctx.fillRect(20 + bw * f, y + 10, bw * (1 - f), 26);
        ctx.fillStyle = c.ink; ctx.fillText(`income freed: ${(freed * 100).toFixed(0)}%`, 20, y + 56);
      });
      ctx.fillStyle = c.muted; ctx.font = '12px system-ui';
      ctx.fillText('green = still spent on food · orange = income freed · grey = everything else', 20, H - 8);
    });
    el('div', 'Engel’s law: the poorer the household, the bigger the share spent on food, so cheaper food lifts the poorest most. (Illustrative shares.)', root).className = 'cap';
  }

  const reg = { breath, arrival, rockets, rupee, serves, loop: loopViz, ladder, refund, detach, boards, engel };
  document.querySelectorAll('.viz[data-viz]').forEach((e) => { const f = reg[e.dataset.viz]; if (f) f(e); });
})();
