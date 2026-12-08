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

  /* ========== intro: cursor crew ========== */
  if (!root.classList.contains("is-intro")) return;

  const stage = document.getElementById("crew");
  const skipBtn = document.getElementById("skipIntro");
  const tagline = document.getElementById("tagline");
  const fullTagline = tagline.textContent;
  let aborted = false;

  const CREW = [
    { name: "joshua", color: "#00f0ff", from: [-60, innerHeight * .3], jobs: [["frame", "boot"], ["frame", "name"]] },
    { name: "net.sh", color: "#ff2bd6", from: [innerWidth * .4, innerHeight + 60], jobs: [["frame", "meta"], ["frame", "cta"]] },
    { name: "rulve.ts", color: "#f5ff3b", from: [innerWidth + 60, innerHeight * .15], jobs: [["frame", "card"], ["type", "tagline"]] },
  ];

  const ARROW = c => `<svg viewBox="0 0 24 24"><path d="M3 2l7.5 19 2.6-7.9L21 10.5z" fill="${c}" stroke="#000" stroke-width="1.4" stroke-linejoin="round"/></svg>`;

  function makeCursor(m) {
    const el = document.createElement("div");
    el.className = "crew__cursor";
    el.innerHTML = ARROW(m.color) + `<span class="crew__tag" style="background:${m.color}">${m.name}</span>`;
    stage.appendChild(el);
    m.el = el; m.x = m.from[0]; m.y = m.from[1];
    place(m);
  }
  const place = m => { m.el.style.transform = `translate3d(${m.x}px,${m.y}px,0)`; };

  function tween(dur, fn) {
    return new Promise(res => {
      const t0 = performance.now();
      (function step(t) {
        if (aborted) return res();
        const p = Math.min((t - t0) / dur, 1);
        fn(ease(p), p);
        p < 1 ? requestAnimationFrame(step) : res();
      })(t0);
    });
  }
  const wait = ms => new Promise(r => setTimeout(r, aborted ? 0 : ms));

  async function moveTo(m, x, y, dur = 480) {
    const sx = m.x, sy = m.y;
    // slight arc so the motion feels hand-driven
    const cx = (sx + x) / 2 + (Math.random() - .5) * 120, cy = (sy + y) / 2 - 60;
    await tween(dur, t => {
      const u = 1 - t;
      m.x = u * u * sx + 2 * u * t * cx + t * t * x;
      m.y = u * u * sy + 2 * u * t * cy + t * t * y;
      place(m);
    });
  }

  async function frameJob(m, target) {
    const r = target.getBoundingClientRect();
    const pad = 6, x0 = r.left - pad, y0 = r.top - pad, x1 = r.right + pad, y1 = r.bottom + pad;
    await moveTo(m, x0, y0);
    if (aborted) return;

    const frame = document.createElement("div");
    frame.className = "crew__frame";
    frame.style.color = m.color;
    frame.style.setProperty("--c", m.color);
    frame.innerHTML = `<span class="crew__size"><span>0 × 0</span></span>`;
    const size = frame.querySelector(".crew__size span");
    const gh = document.createElement("div"), gv = document.createElement("div");
    gh.className = "crew__guide crew__guide--h"; gv.className = "crew__guide crew__guide--v";
    gh.style.color = gv.style.color = m.color;
    stage.append(frame, gh, gv);

    target.classList.add("is-built");
    target.style.clipPath = "inset(0 100% 100% 0)";

    await tween(650, t => {
      const cx = lerp(x0, x1, t), cy = lerp(y0, y1, t);
      m.x = cx; m.y = cy; place(m);
      Object.assign(frame.style, { left: x0 + "px", top: y0 + "px", width: cx - x0 + "px", height: cy - y0 + "px" });
      gh.style.top = cy + "px"; gv.style.left = cx + "px";
      size.textContent = `${Math.round(cx - x0)} × ${Math.round(cy - y0)}`;
      target.style.clipPath = `inset(0 ${(1 - t) * 100}% ${(1 - t) * 100}% 0)`;
    });
    target.style.clipPath = "";
    gh.remove(); gv.remove();
    frame.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: 250, fill: "forwards" })
      .finished.then(() => frame.remove());
  }

  async function typeJob(m, target) {
    const r = target.getBoundingClientRect();
    await moveTo(m, r.left, r.top + 10);
    if (aborted) return;
    target.textContent = "";
    target.classList.add("is-built");
    const text = document.createTextNode("");
    const caret = document.createElement("span");
    caret.className = "type-caret";
    target.append(text, caret);
    for (const ch of fullTagline) {
      if (aborted) break;
      text.data += ch;
      const cr = caret.getBoundingClientRect();
      m.x = cr.right + 4; m.y = cr.top + cr.height * .6; place(m);
      await wait(ch === "," || ch === "." ? 80 : 10 + Math.random() * 16);
    }
    caret.remove();
  }

  async function runMember(m, startDelay) {
    makeCursor(m);
    await wait(startDelay);
    for (const [kind, key] of m.jobs) {
      if (aborted) return;
      const el = document.querySelector(`[data-crew="${key}"]`);
      if (!el) continue;
      await (kind === "type" ? typeJob(m, el) : frameJob(m, el));
      await wait(120);
    }
  }

  function finish() {
    if (finish.done) return;
    finish.done = true;
    aborted = true;
    tagline.textContent = fullTagline;
    document.querySelectorAll("[data-crew]").forEach(el => { el.classList.add("is-built"); el.style.clipPath = ""; });
    sessionStorage.setItem("jjm-intro", "1");
    skipBtn.hidden = true;
    removeEventListener("keydown", onKey);
    // drift the crew off-screen, then hand the page back
    const cursors = [...stage.querySelectorAll(".crew__cursor")];
    Promise.all(cursors.map((el, i) => el.animate(
      [{ opacity: 1 }, { opacity: 0, transform: el.style.transform + ` translate(${(i - 1) * 140}px, ${-160 - i * 40}px)` }],
      { duration: 700, easing: "cubic-bezier(.5,0,.75,0)", fill: "forwards" }
    ).finished)).then(() => {
      stage.innerHTML = "";
      root.classList.remove("is-intro");
    });
  }
  const onKey = e => { if (e.key === "Escape") finish(); };

  addEventListener("keydown", onKey);
  // frames use viewport coordinates, so scrolling mid-intro just completes it
  addEventListener("scroll", () => { if (scrollY > 40) finish(); }, { passive: true });
  skipBtn.hidden = false;
  skipBtn.addEventListener("click", finish);

  // start after fonts are ready, so measured boxes are final
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(async () => {
    if (scrollY > 40) return finish();
    await Promise.all(CREW.map((m, i) => runMember(m, i * 220)));
    await wait(200);
    finish();
  });
})();
