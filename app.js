(function () {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- language ---------- */
  const setLang = (l) => {
    root.dataset.lang = l;
    root.lang = l;
    document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.set === l));
    try { localStorage.setItem("lang", l); } catch (e) {}
  };
  document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.set)));
  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) {}
  setLang(saved === "id" ? "id" : "en");

  /* ---------- nav background on scroll ---------- */
  const navEl = document.querySelector(".nav");
  const navBg = () => navEl.classList.toggle("scrolled", scrollY > 40);
  addEventListener("scroll", navBg, { passive: true }); navBg();

  /* ---------- active page ---------- */
  const page = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".menu a").forEach((a) => {
    if (a.getAttribute("href") === page) a.setAttribute("aria-current", "page");
  });

  /* ---------- menu ---------- */
  const btn = document.querySelector(".menu-btn");
  const toggle = (open) => {
    root.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", open);
  };
  btn.addEventListener("click", () => toggle(!root.classList.contains("menu-open")));
  addEventListener("keydown", (e) => { if (e.key === "Escape") toggle(false); });

  /* ---------- loader (once per visit) ---------- */
  const start = () => document.querySelectorAll(".hero .word").forEach((w, i) => setTimeout(() => w.classList.add("in"), 80 * i));
  const loader = document.querySelector(".loader");
  let seen = false;
  try { seen = sessionStorage.getItem("seen") === "1"; } catch (e) {}
  if (!loader || seen || reduce) {
    root.classList.add("seen");
    start();
  } else {
    const c = loader.querySelector(".count"), bar = loader.querySelector(".bar i");
    const t0 = performance.now(), dur = 1500;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / dur), v = Math.round(100 * (1 - Math.pow(1 - k, 2)));
      c.textContent = String(v).padStart(3, "0");
      bar.style.width = v + "%";
      if (k < 1) return requestAnimationFrame(tick);
      loader.classList.add("done");
      setTimeout(start, 350);
      setTimeout(() => root.classList.add("seen"), 1100);
      try { sessionStorage.setItem("seen", "1"); } catch (e) {}
    };
    requestAnimationFrame(tick);
  }

  /* ---------- reveal ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll(".rv").forEach((el) => io.observe(el));

  /* ---------- statement word-by-word ---------- */
  const st = document.querySelector(".statement p[data-l='en']") ? document.querySelectorAll(".statement p") : [];
  st.forEach((p) => {
    p.querySelectorAll("[data-split]").forEach((node) => {
      node.innerHTML = node.textContent.split(/(\s+)/).map((w) => (w.trim() ? `<span class="w">${w}</span>` : w)).join("");
    });
  });
  const words = () => Array.from(document.querySelectorAll(".statement p:not([style*='none']) .w")).filter((w) => w.offsetParent);
  const onScroll = () => {
    const ws = words();
    if (!ws.length) return;
    const p = ws[0].closest("p").getBoundingClientRect();
    const k = Math.min(1, Math.max(0, (innerHeight * 0.88 - p.top) / (innerHeight * 0.28 + p.height * 0.2)));
    const n = Math.round(k * ws.length);
    ws.forEach((w, i) => w.classList.toggle("on", i < n));
  };
  if (st.length) { addEventListener("scroll", onScroll, { passive: true }); onScroll(); document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", onScroll)); }

  /* ---------- count-up ---------- */
  /* replays every time the number scrolls back into view */
  const cio = new IntersectionObserver((es) => es.forEach((e) => {
    const el = e.target, end = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), pad = +(el.dataset.pad || 0);
    if (reduce) return;
    if (!e.isIntersecting) {
      cancelAnimationFrame(el._raf);
      el.textContent = (0).toFixed(dec).padStart(pad, "0");
      return;
    }
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 1600);
      el.textContent = (end * (1 - Math.pow(1 - k, 3))).toFixed(dec).padStart(pad, "0");
      if (k < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  }), { threshold: 0.6 });
  document.querySelectorAll("[data-count]").forEach((el) => cio.observe(el));


  /* ================= luxury pass ================= */
  root.classList.add("js");
  /* scroll progress */
  const prog = document.querySelector(".progress");
  const setP = () => { const h = document.documentElement.scrollHeight - innerHeight; prog && prog.style.setProperty("--p", h > 0 ? (scrollY / h).toFixed(4) : 0); };
  addEventListener("scroll", setP, { passive: true }); addEventListener("resize", setP); setP();
  /* curtain reveal for images */
  if (!reduce) {
    const cvs = document.querySelectorAll(".pg-item, .g-item, .pj-shot .frame, .pub-shot .frame, .tl-team-photo, .edu-logo");
    const cio2 = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("shown"); cio2.unobserve(e.target); }
    }), { threshold: 0, rootMargin: "0px 0px -8% 0px" });
    /* threshold 0: a fully clip-path'd element reports ratio 0 even when on screen */
    cvs.forEach((el) => { el.classList.add("cv"); cio2.observe(el); });
    /* gallery parallax */
    const pgs = Array.from(document.querySelectorAll(".pg-item"));
    if (pgs.length) {
      let ticking = false;
      const par = () => {
        ticking = false;
        pgs.forEach((f, i) => {
          const r = f.getBoundingClientRect();
          if (r.bottom < 0 || r.top > innerHeight) return;
          const k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
          f.style.setProperty("--py", (k * (i % 2 ? -18 : 18)).toFixed(1) + "px");
        });
      };
      addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(par); } }, { passive: true });
      par();
    }
    /* magnetic buttons */
    if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
      document.querySelectorAll(".btn, .menu-btn").forEach((b) => {
        b.addEventListener("pointermove", (e) => {
          const r = b.getBoundingClientRect();
          b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
        });
        b.addEventListener("pointerleave", () => { b.style.transform = ""; });
      });
    }
  }


  /* ================= epic pass ================= */
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  /* hero exit: the name drifts up, spreads and fades as you scroll away */
  const hero = document.querySelector(".hero h1");
  if (hero && !reduce) {
    let tk = false;
    const hx = () => { tk = false; const k = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.9)));
      hero.style.transform = `translateY(${-k * 90}px) scale(${1 - k * 0.06})`; hero.style.opacity = (1 - k * 0.85).toFixed(3);
      hero.style.filter = k > 0.01 ? `blur(${(k * 6).toFixed(1)}px)` : ""; };
    addEventListener("scroll", () => { if (!tk) { tk = true; requestAnimationFrame(hx); } }, { passive: true }); hx();
  }
  /* scramble labels when they appear */
  const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789—/";
  const scramble = (el) => {
    if (el._sc) return; el._sc = 1;
    const nodes = []; const walk = (n) => n.childNodes.forEach((c) => c.nodeType === 3 ? c.textContent.trim() && nodes.push([c, c.textContent]) : walk(c)); walk(el);
    const t0 = performance.now(), dur = 900;
    const step = (now) => { const k = Math.min(1, (now - t0) / dur);
      nodes.forEach(([n, txt]) => { const fixed = Math.floor(txt.length * k);
        n.textContent = txt.slice(0, fixed) + txt.slice(fixed).replace(/[^\s]/g, () => glyphs[(Math.random() * glyphs.length) | 0]); });
      if (k < 1) requestAnimationFrame(step); else nodes.forEach(([n, txt]) => n.textContent = txt); };
    requestAnimationFrame(step);
  };
  if (!reduce) {
    const sio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { scramble(e.target); sio.unobserve(e.target); } }), { threshold: 0.5 });
    document.querySelectorAll(".page-head .label, .statement .label, .foot .label, .tl-proj .label, .pub .label, .edu-hero .label").forEach((el) => sio.observe(el));
  }
  if (fine && !reduce) {
    /* gold spotlight that follows the cursor */
    const spot = document.createElement("div"); spot.className = "spot"; document.body.appendChild(spot);
    let sx = innerWidth / 2, sy = innerHeight / 3, tx = sx, ty = sy;
    addEventListener("mousemove", (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    const sl = () => { sx += (tx - sx) * 0.08; sy += (ty - sy) * 0.08; spot.style.transform = `translate(${sx}px,${sy}px) translate(-50%,-50%)`; requestAnimationFrame(sl); }; sl();
    /* cursor "View" label over media */
    /* the cursor ring is created further down, so wait a tick */
    setTimeout(() => {
      const ring = document.querySelector(".cur-ring");
      if (!ring) return;
      ring.innerHTML = '<span data-l="en">View</span><span data-l="id">Lihat</span>';
      document.addEventListener("mouseover", (e) => ring.classList.toggle("view", !!e.target.closest(".pg-item, .g-item, .pj-shot .frame, .pub-shot, .cert, .tl-team-photo, .tl-shot")));
    }, 0);
    /* 3D tilt on frames and certificates */
    document.querySelectorAll(".pj-shot .frame, .pub-shot .frame, .cert .thumb, .tl-team-photo").forEach((el) => {
      el.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect();
        const ax = ((e.clientY - r.top) / r.height - 0.5) * -6, ay = ((e.clientX - r.left) / r.width - 0.5) * 8;
        el.style.transform = `perspective(1100px) rotateX(${ax}deg) rotateY(${ay}deg) translateY(-4px)`;
        el.style.setProperty("--gx", ((e.clientX - r.left) / r.width * 100) + "%"); el.style.setProperty("--gy", ((e.clientY - r.top) / r.height * 100) + "%"); el.classList.add("tilt"); });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; el.classList.remove("tilt"); });
    });
  }
  /* touch: show the index preview images inline */
  if (!fine) document.querySelectorAll(".ix[data-img]").forEach((a) => { const i = new Image(); i.src = a.dataset.img; i.alt = ""; i.loading = "lazy"; i.className = "ix-thumb"; a.appendChild(i); });
  /* home gallery lightbox */
  const pgImgs = document.querySelectorAll(".pg-item img, .hg-item img");
  if (pgImgs.length) {
    const d = document.createElement("dialog"); d.className = "lb"; d.innerHTML = '<button class="x" type="button" aria-label="Close">×</button><img alt="">';
    document.body.appendChild(d); const di = d.querySelector("img");
    d.querySelector(".x").addEventListener("click", () => d.close()); d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    pgImgs.forEach((im) => { im.style.cursor = "zoom-in"; im.addEventListener("click", () => { di.src = im.src; di.alt = im.alt; d.showModal(); }); });
  }


  /* ================= horizontal gallery ================= */
  const hg = document.querySelector(".hgal");
  if (hg) {
    const track = hg.querySelector(".hg-track"), bar = hg.querySelector(".hg-bar i"), cnt = hg.querySelector(".hg-count b");
    const items = Array.from(hg.querySelectorAll(".hg-item"));
    const pinned = () => matchMedia("(min-width:761px) and (hover:hover)").matches && !reduce;
    let dist = 0;
    const size = () => {
      if (!pinned()) { hg.style.height = ""; track.style.transform = ""; return; }
      dist = Math.max(0, track.scrollWidth - innerWidth);
      hg.style.height = (dist + innerHeight) + "px";
      upd();
    };
    const upd = () => {
      let k;
      if (pinned()) {
        const top = hg.getBoundingClientRect().top;
        k = Math.min(1, Math.max(0, -top / (dist || 1)));
        track.style.transform = `translate3d(${(-k * dist).toFixed(1)}px,0,0)`;
      } else {
        const m = track.scrollWidth - track.clientWidth; k = m > 0 ? track.scrollLeft / m : 0;
      }
      if (bar) bar.style.transform = `scaleX(${Math.max(0.02, k)})`;
      /* counter = item nearest the centre; gentle inner parallax */
      let best = 0, bd = 1e9; const cx = innerWidth / 2;
      items.forEach((it, i) => { const r = it.getBoundingClientRect(); const c = r.left + r.width / 2; const d = Math.abs(c - cx);
        if (d < bd) { bd = d; best = i; }
        if (pinned()) { const img = it.querySelector("img"); img.style.transform = `translate3d(${((c - cx) / innerWidth * -40).toFixed(1)}px,0,0) scale(1.12)`; } });
      if (cnt) cnt.textContent = String(best + 1).padStart(2, "0");
    };
    let tk = false;
    addEventListener("scroll", () => { if (!tk) { tk = true; requestAnimationFrame(() => { tk = false; upd(); }); } }, { passive: true });
    track.addEventListener("scroll", () => requestAnimationFrame(upd), { passive: true });
    addEventListener("resize", size); addEventListener("load", size);
    items.forEach((it) => it.querySelector("img").addEventListener("load", size));
    size(); upd();
  }


  /* retry an image once if the request drops */
  document.querySelectorAll("img").forEach((im) => im.addEventListener("error", () => {
    if (im._retry) return; im._retry = 1;
    setTimeout(() => { im.src = im.src + (im.src.includes("?") ? "&" : "?") + "r=1"; }, 400);
  }));


  /* ================= smooth scroll (Lenis) ================= */
  let lenis = null;
  if (window.Lenis && !reduce && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, autoRaf: true, anchors: true });
    window.__lenis = lenis;
    /* pause while the menu or a lightbox is open */
    new MutationObserver(() => root.classList.contains("menu-open") ? lenis.stop() : lenis.start()).observe(root, { attributes: true, attributeFilter: ["class"] });
    const watchDialogs = () => document.querySelectorAll("dialog").forEach((d) => {
      if (d._lw) return; d._lw = 1; d.setAttribute("data-lenis-prevent", "");
      new MutationObserver(() => d.open ? lenis.stop() : lenis.start()).observe(d, { attributes: true, attributeFilter: ["open"] });
    });
    watchDialogs(); setTimeout(watchDialogs, 0);
  }

  /* ================= cinematic image ================= */
  const cine = document.querySelector(".cine");
  if (cine && !reduce) {
    const fr = cine.querySelector(".cine-frame"), im = cine.querySelector("img"), cp = cine.querySelector(".cine-copy");
    let tk = false;
    const cu = () => { tk = false;
      const r = cine.getBoundingClientRect(), vh = innerHeight;
      if (r.bottom < -50 || r.top > vh + 50) return;
      const e = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.95)));          /* entering: 0 → 1 */
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));       /* overall progress */
      const ease = 1 - Math.pow(1 - e, 3);
      fr.style.clipPath = `inset(${((1 - ease) * 14).toFixed(2)}% ${((1 - ease) * 18).toFixed(2)}% round ${((1 - ease) * 28).toFixed(1)}px)`;
      im.style.transform = `translate3d(0,${((p - 0.5) * -14).toFixed(2)}%,0) scale(${(1.22 - ease * 0.16).toFixed(3)})`;
      const t = Math.min(1, Math.max(0, (e - 0.55) / 0.45));
      cp.style.opacity = t.toFixed(3); cp.style.transform = `translate3d(0,${((1 - t) * 50).toFixed(1)}px,0)`;
    };
    addEventListener("scroll", () => { if (!tk) { tk = true; requestAnimationFrame(cu); } }, { passive: true });
    addEventListener("resize", cu); cu();
  }

  /* ---------- local clock (WIB) ---------- */
  const clock = document.getElementById("clock");
  if (clock) {
    const f = () => clock.textContent = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date());
    f(); setInterval(f, 1000);
  }

  /* ---------- custom cursor + preview ---------- */
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
    const dot = document.createElement("div"), ring = document.createElement("div");
    dot.className = "cur"; ring.className = "cur-ring";
    document.body.append(dot, ring);
    const prev = document.querySelector(".preview"), prevImg = prev && prev.querySelector("img");
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, px = x, py = y;
    addEventListener("mousemove", (e) => { x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; });
    const loop = () => {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
      px += (x - px) * 0.1; py += (y - py) * 0.1;
      ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;
      if (prev) prev.style.left = px + "px", prev.style.top = py + "px";
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener("mouseover", (e) => {
      const t = e.target.closest("a,button,.cert");
      ring.classList.toggle("big", !!t);
      const ix = e.target.closest(".ix");
      if (prev) {
        if (ix && ix.dataset.img) { prevImg.src = ix.dataset.img; prev.classList.add("on"); }
        else prev.classList.remove("on");
      }
    });
  }
})();
