/* Custom HUD cursor + intro "cursor crew".
   The crew is our own take on collaborative-cursor build-ins: three tagged
   cursors drag selection frames over the hero pieces as they appear, and one
   types the tagline, then they drift away and hand control back to you. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ========== custom cursor ========== */
  if (fine && !reduce) {
    root.classList.add("has-cursor");
    const wrap = document.querySelector(".cursor");
    const dot = wrap.querySelector(".cursor__dot");
    const ring = wrap.querySelector(".cursor__ring");
    const label = wrap.querySelector(".cursor__label");
    const pos = { x: innerWidth / 2, y: innerHeight / 2 }, rp = { ...pos }, last = { ...pos };
    let visible = false;

    // pooled RGB-split trail
    const pool = Array.from({ length: 24 }, (_, i) => {
      const t = document.createElement("div");
      t.className = "trail";
      t.style.background = i % 2 ? "var(--mag)" : "var(--cyan)";
      t.style.opacity = 0;
      document.body.appendChild(t);
      return { el: t, life: 0, x: 0, y: 0 };
    });
    let pi = 0;

    addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      pos.x = e.clientX; pos.y = e.clientY;
      if (!visible) { visible = true; wrap.style.opacity = 1; rp.x = pos.x; rp.y = pos.y; }
      const speed = Math.hypot(pos.x - last.x, pos.y - last.y);
      if (speed > 18) {
        for (const off of [-3, 3]) {
          const p = pool[pi++ % pool.length];
          p.x = pos.x + off; p.y = pos.y; p.life = 1;
        }
      }
      last.x = pos.x; last.y = pos.y;
    }, { passive: true });
    document.addEventListener("pointerleave", () => { visible = false; wrap.style.opacity = 0; });

    addEventListener("pointerdown", e => {
      wrap.classList.add("is-down");
      for (const cls of ["ripple", "ripple ripple--b"]) {
        const r = document.createElement("div");
        r.className = cls;
        r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px";
        document.body.appendChild(r);
        r.addEventListener("animationend", () => r.remove());
      }
    });
    addEventListener("pointerup", () => wrap.classList.remove("is-down"));

    // hover states
    const INTERACTIVE = "a, button, [data-cursor], .chip";
    const TEXT = "p, dd, .card__list li, .tags li";
    document.addEventListener("pointerover", e => {
      const hit = e.target.closest(INTERACTIVE);
      if (hit) {
        const txt = hit.dataset.cursor || (hit.textContent.trim().split(/\s+/)[0] || "").replace(/[^\w&]/g, "").slice(0, 6) || "GO";
        label.textContent = txt.toUpperCase();
        wrap.classList.add("is-hover"); wrap.classList.remove("is-text");
      } else if (e.target.closest(TEXT)) {
        wrap.classList.add("is-text"); wrap.classList.remove("is-hover");
      } else {
        wrap.classList.remove("is-hover", "is-text");
      }
    });

    (function tick() {
      rp.x = lerp(rp.x, pos.x, .18); rp.y = lerp(rp.y, pos.y, .18);
      dot.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
      ring.style.transform = `translate3d(${rp.x}px,${rp.y}px,0)`;
      for (const p of pool) {
        if (p.life <= 0) continue;
        p.life -= .05;
        p.el.style.opacity = Math.max(p.life, 0);
        p.el.style.transform = `translate3d(${p.x}px,${p.y}px,0) scale(${p.life})`;
      }
      requestAnimationFrame(tick);
    })();
  }

  /* ========== cursor crew: intro + build-on-scroll ==========
     Three tagged cursors share one job queue. The first-visit intro builds
     the hero; after that, every .reveal block is "built" by a free crew
     member as it scrolls into view. Frames live in page coordinates so
     they stay glued to content while you scroll. */
  if (!root.classList.contains("has-build")) return;

  const layer = document.getElementById("crew");
  const skipBtn = document.getElementById("skipIntro");
  const touch = !fine;
  const CREW = [
    { name: "joshua", color: "#00f0ff" },
    { name: "net.sh", color: "#ff2bd6" },
    { name: "rulve.ts", color: "#f5ff3b" },
  ];
  const ARROW = c => `<svg viewBox="0 0 24 24"><path d="M3 2l7.5 19 2.6-7.9L21 10.5z" fill="${c}" stroke="#000" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
  const place = m => { m.el.style.transform = `translate3d(${m.x}px,${m.y}px,0)`; };
  const docRect = el => {
    const r = el.getBoundingClientRect();
    return { x0: r.left + scrollX, y0: r.top + scrollY, x1: r.right + scrollX, y1: r.bottom + scrollY };
  };

  let introAborted = false;
  const wait = (ms, cancel) => new Promise(r => setTimeout(r, cancel && cancel() ? 0 : ms));
  function tween(dur, fn, cancel) {
    return new Promise(res => {
      const t0 = performance.now();
      (function step(t) {
        if (cancel && cancel()) return res();
        const p = Math.min((t - t0) / dur, 1);
        fn(ease(p), p);
        p < 1 ? requestAnimationFrame(step) : res();
      })(t0);
    });
  }

  // ----- crew members -----
  const members = CREW.map((c, i) => {
    const el = document.createElement("div");
    el.className = "crew__cursor";
    el.style.opacity = 0;
    el.innerHTML = ARROW(c.color) + `<span class="crew__tag" style="background:${c.color}">${c.name}</span>`;
    layer.appendChild(el);
    return { ...c, i, el, x: 0, y: 0, busy: false, shown: false, hideT: 0 };
  });

  function show(m) {
    clearTimeout(m.hideT);
    if (m.shown) return;
    // enter from a screen edge near the current viewport
    const fromRight = m.i % 2 === 1;
    m.x = scrollX + (fromRight ? innerWidth + 40 : -40);
    m.y = scrollY + innerHeight * (.25 + .5 * Math.random());
    place(m);
    m.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: "forwards" });
    m.shown = true;
  }
  function hideLater(m) {
    clearTimeout(m.hideT);
    m.hideT = setTimeout(() => {
      if (m.busy || !m.shown) return;
      m.shown = false;
      m.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: "forwards" });
    }, 1400);
  }

  async function moveTo(m, x, y, dur, cancel) {
    const sx = m.x, sy = m.y;
    const cx = (sx + x) / 2 + (Math.random() - .5) * 120, cy = (sy + y) / 2 - 60;
    await tween(dur, t => {
      const u = 1 - t;
      m.x = u * u * sx + 2 * u * t * cx + t * t * x;
      m.y = u * u * sy + 2 * u * t * cy + t * t * y;
      place(m);
    }, cancel);
  }

  // drag a selection frame over `target` while it is revealed by clip-path
  async function frameJob(m, target, opt = {}) {
    const { cancel, move = 380, drag = 520 } = opt;
    const pad = 6;
    let { x0, y0, x1, y1 } = docRect(target);
    x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    await moveTo(m, x0, y0, move, cancel);
    if (cancel && cancel()) return;

    const frame = document.createElement("div");
    frame.className = "crew__frame";
    frame.style.color = m.color;
    frame.style.setProperty("--c", m.color);
    frame.innerHTML = `<span class="crew__size"><span>0 × 0</span></span>`;
    const size = frame.querySelector(".crew__size span");
    const gh = document.createElement("div"), gv = document.createElement("div");
    gh.className = "crew__guide crew__guide--h"; gv.className = "crew__guide crew__guide--v";
    gh.style.color = gv.style.color = m.color;
    gv.style.top = scrollY + "px"; gv.style.height = innerHeight + "px";
    layer.append(frame, gh, gv);

    target.classList.add("is-built", "is-in");
    target.style.clipPath = "inset(0 100% 100% 0)";
    await tween(drag, t => {
      const cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t;
      m.x = cx; m.y = cy; place(m);
      Object.assign(frame.style, { left: x0 + "px", top: y0 + "px", width: cx - x0 + "px", height: cy - y0 + "px" });
      gh.style.top = cy + "px"; gv.style.left = cx + "px";
      size.textContent = `${Math.round(cx - x0)} × ${Math.round(cy - y0)}`;
      target.style.clipPath = `inset(0 ${(1 - t) * 100}% ${(1 - t) * 100}% 0)`;
    }, cancel);
    target.style.clipPath = "";
    gh.remove(); gv.remove();
    frame.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, delay: 200, fill: "forwards" })
      .finished.then(() => frame.remove());
  }

  // type text into `target`, the cursor riding the caret
  async function typeJob(m, target, opt = {}) {
    const { cancel, move = 380, speed = 1 } = opt;
    const full = target.textContent;
    const r = docRect(target);
    await moveTo(m, r.x0, r.y0 + 10, move, cancel);
    if (cancel && cancel()) return;
    target.textContent = "";
    target.classList.add("is-built", "is-in");
    const text = document.createTextNode("");
    const caret = document.createElement("span");
    caret.className = "type-caret";
    target.append(text, caret);
    for (const ch of full) {
      if (cancel && cancel()) break;
      text.data += ch;
      const cr = caret.getBoundingClientRect();
      m.x = cr.right + scrollX + 4; m.y = cr.top + scrollY + cr.height * .6; place(m);
      await wait((ch === "," || ch === "." ? 80 : 10 + Math.random() * 16) * speed, cancel);
    }
    caret.remove();
    target.textContent = full;
  }

  // section headers: frame the row, then type the big title
  async function headJob(m, head) {
    const title = head.querySelector(".section__title");
    head.classList.add("is-in");
    title.style.visibility = "hidden";
    await frameJob(m, head, { drag: 420 });
    title.style.visibility = "";
    await typeJob(m, title, { move: 200, speed: 4 });
  }

  function settle(el) {
    setTimeout(() => { el.classList.add("is-settled"); }, 600);
  }
  function plainReveal(el) {
    el.classList.add("is-in", "is-built");
    el.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }],
      { duration: 500, easing: "cubic-bezier(.2,.8,.2,1)" });
    settle(el);
  }

  // ----- build-on-scroll queue -----
  const queue = [];
  const STALE = 1600;
  const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

  function pump() {
    // anything that waited too long, or was scrolled past, just fades in
    const now = performance.now();
    for (let k = queue.length - 1; k >= 0; k--) {
      if (now - queue[k].t > STALE || !inView(queue[k].el)) plainReveal(queue.splice(k, 1)[0].el);
    }
    for (const m of members) {
      if (m.busy || !queue.length) continue;
      // nearest queued block to this cursor
      let best = 0, bd = Infinity;
      queue.forEach((job, k) => {
        const r = job.el.getBoundingClientRect();
        const d = Math.hypot(r.left + scrollX - m.x, r.top + scrollY - m.y) + k * 200;
        if (d < bd) { bd = d; best = k; }
      });
      run(m, queue.splice(best, 1)[0].el);
    }
  }
  async function run(m, el) {
    m.busy = true;
    show(m);
    if (el.classList.contains("section__head")) await headJob(m, el);
    else await frameJob(m, el);
    settle(el);
    m.busy = false;
    hideLater(m);
    pump();
  }

  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      queue.push({ el: e.target, t: performance.now() });
    }
    pump();
  }, { threshold: .15, rootMargin: "0px 0px -6% 0px" });
  setInterval(() => { if (queue.length) pump(); }, 300);

  // ----- first-visit intro (hero) -----
  const startScrollBuilds = () => document.querySelectorAll(".reveal").forEach(el => io.observe(el));

  if (!root.classList.contains("is-intro")) {
    startScrollBuilds();
    return;
  }

  const tagline = document.getElementById("tagline");
  const fullTagline = tagline.textContent;
  const JOBS = [
    [["frame", "boot"], ["frame", "name"]],
    [["frame", "meta"], ["frame", "cta"]],
    [["frame", "card"], ["type", "tagline"]],
  ];
  const cancel = () => introAborted;

  async function introMember(m, list, delay) {
    m.busy = true;
    show(m);
    await wait(delay, cancel);
    for (const [kind, key] of list) {
      if (introAborted) break;
      const el = document.querySelector(`[data-crew="${key}"]`);
      if (!el || !el.offsetParent) { el && el.classList.add("is-built"); continue; }
      await (kind === "type"
        ? typeJob(m, el, { cancel, move: 480 })
        : frameJob(m, el, { cancel, move: 480, drag: 650 }));
      await wait(120, cancel);
    }
    m.busy = false;
  }

  function finishIntro() {
    if (finishIntro.done) return;
    finishIntro.done = true;
    introAborted = true;
    tagline.textContent = fullTagline;
    document.querySelectorAll("[data-crew]").forEach(el => { el.classList.add("is-built"); el.style.clipPath = ""; });
    layer.querySelectorAll(".crew__frame, .crew__guide").forEach(n => n.remove());
    sessionStorage.setItem("jjm-intro", "1");
    skipBtn.hidden = true;
    removeEventListener("keydown", onKey);
    root.classList.remove("is-intro");
    members.forEach(m => { m.busy = false; hideLater(m); });
    pump();
  }
  const onKey = e => { if (e.key === "Escape") finishIntro(); };

  addEventListener("keydown", onKey);
  skipBtn.textContent = touch ? "Skip intro" : "Skip intro [Esc]";
  skipBtn.hidden = false;
  skipBtn.addEventListener("click", finishIntro);
  startScrollBuilds();

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(async () => {
    await Promise.all(members.map((m, i) => introMember(m, JOBS[i], i * 220)));
    await wait(200);
    finishIntro();
  });
})();
