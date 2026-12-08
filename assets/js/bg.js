/* Network-node background: drifting nodes linked like a topology map.
   Nodes near the pointer light up and connect to it; occasional "packets"
   travel along links. */
(() => {
  const canvas = document.getElementById("bg");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // phones: render at 1x, 30fps, no glow, and pause while the page is scrolling
  const lite = matchMedia("(hover: none), (pointer: coarse)").matches;
  let scrolling = false, scrollT = 0, lastDraw = 0;
  if (lite) addEventListener("scroll", () => {
    scrolling = true; clearTimeout(scrollT);
    scrollT = setTimeout(() => { scrolling = false; }, 160);
  }, { passive: true });
  const COLORS = ["0,240,255", "255,43,214", "245,255,59"];
  let w, h, dpr, nodes = [], packets = [];
  const mouse = { x: -9999, y: -9999 };
  const LINK = 140;

  function resize() {
    dpr = lite ? 1 : Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight + (lite ? 120 : 0);
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.height = h + "px";   // match drawing size so nothing is stretched
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(lite ? 40 : 110, (w * h) / (lite ? 20000 : 16000)));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25,
      r: Math.random() * 1.4 + .6,
      c: Math.random() < .75 ? 0 : Math.random() < .7 ? 1 : 2,
    }));
    packets = [];
  }

  function spawnPacket() {
    const a = nodes[(Math.random() * nodes.length) | 0];
    let best = null, bd = Infinity;
    for (const b of nodes) {
      if (b === a) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < LINK && d < bd) { bd = d; best = b; }
    }
    if (best) packets.push({ a, b: best, t: 0, c: Math.random() < .5 ? 1 : 2 });
  }

  function frame(t = 0) {
    if (lite && !reduce) {
      if (scrolling || t - lastDraw < 32) return requestAnimationFrame(frame);
      lastDraw = t;
    }
    ctx.clearRect(0, 0, w, h);
    for (const n of nodes) {
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0 || n.x > w) n.vx *= -1;
      if (n.y < 0 || n.y > h) n.vy *= -1;
    }
    // links
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < LINK * LINK) {
          const o = 1 - Math.sqrt(d2) / LINK;
          ctx.strokeStyle = `rgba(0,240,255,${o * .13})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      // pointer links
      const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (md < 180) {
        const o = 1 - md / 180;
        ctx.strokeStyle = `rgba(255,43,214,${o * .5})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
      }
    }
    // nodes
    for (const n of nodes) {
      const near = Math.hypot(n.x - mouse.x, n.y - mouse.y) < 180;
      ctx.fillStyle = `rgba(${COLORS[n.c]},${near ? 1 : .55})`;
      ctx.beginPath(); ctx.arc(n.x, n.y, near ? n.r + 1.2 : n.r, 0, Math.PI * 2); ctx.fill();
    }
    // packets
    if (Math.random() < .06 && packets.length < 14) spawnPacket();
    packets = packets.filter(p => (p.t += .02) < 1);
    for (const p of packets) {
      const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
      ctx.fillStyle = `rgba(${COLORS[p.c]},.95)`;
      if (!lite) { ctx.shadowColor = `rgb(${COLORS[p.c]})`; ctx.shadowBlur = 8; }
      ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      if (!lite) ctx.shadowBlur = 0;
    }
    if (!reduce) requestAnimationFrame(frame);
  }

  addEventListener("resize", () => {
    // phones fire resize when the address bar shows/hides while scrolling; ignore that
    if (innerWidth === w && Math.abs(innerHeight - h) < 160) return;
    resize(); if (reduce) frame();
  });
  addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
  resize();
  frame();
})();
