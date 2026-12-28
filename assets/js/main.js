/* Interactions: nav state, scroll reveal, counters, filters, tilt, magnetic buttons. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* nav background + active link */
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 20);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const links = [...document.querySelectorAll(".nav__links a")];
  const sectionObs = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach(l => l.classList.toggle("is-active", l.getAttribute("href") === "#" + e.target.id));
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("section[id]").forEach(s => sectionObs.observe(s));

  /* reveal on scroll (staggered) */
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const sibs = [...e.target.parentElement.children].filter(c => c.classList.contains("reveal"));
      e.target.style.transitionDelay = reduce ? "0s" : Math.min(sibs.indexOf(e.target), 6) * 70 + "ms";
      e.target.classList.add("is-in");
      revealObs.unobserve(e.target);
      // once revealed, drop the stagger delay + slow transition so tilt stays snappy
      setTimeout(() => { e.target.style.transitionDelay = ""; e.target.classList.add("is-settled"); }, 1400);
    });
  }, { threshold: .12 });
  // with motion on, the cursor crew (cursor.js) builds .reveal blocks instead
  if (!document.documentElement.classList.contains("has-build"))
    document.querySelectorAll(".reveal").forEach(el => revealObs.observe(el));

  /* counters */
  const countObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, end = +el.dataset.count, pre = el.dataset.prefix || "";
      countObs.unobserve(el);
      if (reduce) { el.textContent = pre + end; return; }
      const t0 = performance.now(), dur = 1400;
      const step = t => {
        const p = Math.min((t - t0) / dur, 1);
        el.textContent = pre + Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: .6 });
  document.querySelectorAll("[data-count]").forEach(el => countObs.observe(el));

  /* project filters */
  const chips = document.querySelectorAll(".chip");
  const cards = document.querySelectorAll(".card");
  const wide = new Set(document.querySelectorAll(".card--wide"));
  chips.forEach(chip => chip.addEventListener("click", () => {
    const f = chip.dataset.filter;
    chips.forEach(c => { c.classList.toggle("is-active", c === chip); c.setAttribute("aria-pressed", c === chip); });
    cards.forEach(card => {
      const show = f === "all" || card.dataset.tags.split(" ").includes(f);
      card.classList.toggle("is-hidden", !show);
      card.classList.toggle("card--wide", show && f === "all" && wide.has(card));
      if (show && !reduce) card.animate(
        [{ opacity: 0, transform: "translateY(16px) scale(.98)" }, { opacity: 1, transform: "none" }],
        { duration: 450, easing: "cubic-bezier(.2,.8,.2,1)" }
      );
    });
  }));

  if (!fine || reduce) return;

  /* 3D tilt + glare */
  document.querySelectorAll(".tilt").forEach(el => {
    el.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.transform = `perspective(900px) rotateX(${(.5 - y) * 7}deg) rotateY(${(x - .5) * 9}deg)`;
      el.style.setProperty("--mx", x * 100 + "%");
      el.style.setProperty("--my", y * 100 + "%");
    });
    el.addEventListener("pointerleave", () => { el.style.transform = ""; });
  });

  /* magnetic buttons */
  document.querySelectorAll(".magnetic").forEach(el => {
    el.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * .25}px, ${y * .35}px)`;
    });
    el.addEventListener("pointerleave", () => {
      el.animate([{ transform: el.style.transform }, { transform: "translate(0,0)" }], { duration: 400, easing: "cubic-bezier(.2,.8,.2,1)" });
      el.style.transform = "";
    });
  });
})();
