"use strict";

document.documentElement.classList.add("js");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ═══════════════ TEXT SPLITTING ═══════════════ */
(function () {
  /* cover title → letters */
  document.querySelectorAll("[data-split]").forEach(el => {
    const text = el.textContent;
    el.setAttribute("aria-label", text);
    el.textContent = "";
    [...text].forEach((ch, i) => {
      const s = document.createElement("span");
      s.className = "char";
      s.setAttribute("aria-hidden", "true");
      s.style.setProperty("--i", i);
      s.textContent = ch === " " ? " " : ch;
      el.appendChild(s);
    });
  });

  /* quote → words */
  document.querySelectorAll("[data-words]").forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    words.forEach((w, i) => {
      const s = document.createElement("span");
      s.className = "word";
      s.style.setProperty("--i", i);
      s.textContent = w;
      el.appendChild(s);
      if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
  });
})();

/* ═══════════════ SCROLL REVEAL + COUNT-UP ═══════════════ */
(function () {
  function countUp(el) {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    const format = v => prefix + v.toFixed(decimals) + suffix;
    if (reduceMotion) return (el.textContent = format(target));

    const duration = 1800;
    const start = performance.now();
    (function tick(now) {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(2, -10 * t); /* easeOutExpo */
      el.textContent = format(target * (t === 1 ? 1 : eased));
      if (t < 1) requestAnimationFrame(tick);
    })(start);
  }

  const io = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add("in-view");
        el.querySelectorAll("[data-count]").forEach(countUp);
        io.unobserve(el);
      });
    },
    { threshold: 0.18, rootMargin: "0px 0px -40px 0px" },
  );

  document.querySelectorAll(".reveal, [data-words]").forEach(el => io.observe(el));
})();

/* ═══════════════ COVER PARALLAX + READ PROGRESS ═══════════════ */
(function () {
  const cover = document.querySelector(".cover");
  const video = cover.querySelector(".cover-video");
  const bar = document.getElementById("readProgress");
  let ticking = false;

  if (reduceMotion) video.pause();

  function update() {
    const y = window.scrollY;
    const h = cover.offsetHeight;
    if (!reduceMotion && y < h) {
      cover.style.setProperty("--cover-y", y * 0.35 + "px");
      cover.style.setProperty("--cover-fade", Math.max(1 - y / (h * 0.7), 0).toFixed(3));
    }
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.setProperty("--p", max > 0 ? (y / max).toFixed(4) : 0);
    ticking = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    },
    { passive: true },
  );
  update();

  /* stop decoding the cover video once it's off screen */
  new IntersectionObserver(([e]) => {
    if (reduceMotion) return;
    e.isIntersecting ? video.play().catch(() => {}) : video.pause();
  }).observe(cover);
})();

/* ═══════════════ NAV: CURRENT SECTION ═══════════════ */
(function () {
  const links = [...document.querySelectorAll(".header-nav a")];
  const byId = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));

  const io = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        const link = byId.get(entry.target.id);
        if (entry.isIntersecting) {
          links.forEach(a => a.classList.remove("is-current"));
          link.classList.add("is-current");
        }
      });
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  byId.forEach((_, id) => {
    const section = document.getElementById(id);
    if (section) io.observe(section);
  });
})();

/* ═══════════════ CAROUSEL ═══════════════ */
(function () {
  const outer = document.querySelector(".carousel-outer");
  const wrap = document.getElementById("trackWrap");
  const track = document.getElementById("track");
  const slides = Array.from(track.querySelectorAll(".carousel-slide"));
  const dots = document.getElementById("dots");
  const fill = document.getElementById("progressFill");
  const timer = document.getElementById("timer");
  const toggle = document.getElementById("autoplayToggle");
  const counterNum = document.getElementById("counterNum");
  const counterName = document.getElementById("counterName");
  const total = slides.length;
  const AUTOPLAY_MS = 6000;
  let current = 0;

  /* student names in order */
  const names = slides.map(s => s.querySelector(".slide-name").textContent);

  slides.forEach((s, i) => {
    s.setAttribute("role", "group");
    s.setAttribute("aria-roledescription", "slide");
    s.setAttribute("aria-label", `${i + 1} of ${total}: ${names[i]}`);
  });

  /* build thumbnail dots */
  slides.forEach((s, i) => {
    const d = document.createElement("button");
    d.className = "dot" + (i === 0 ? " active" : "");
    d.setAttribute("aria-label", "Go to " + names[i]);
    d.style.backgroundImage = `url("${s.querySelector("img").getAttribute("src")}")`;
    d.addEventListener("click", () => goTo(i));
    dots.appendChild(d);
  });

  function goTo(n) {
    /* wrap */
    n = ((n % total) + total) % total;

    slides[current].classList.remove("is-active");
    dots.children[current].classList.remove("active");

    current = n;

    slides[current].classList.add("is-active");
    dots.children[current].classList.add("active");

    track.style.transform = `translateX(-${current * 100}%)`;

    /* progress bar: completed slides in gold, current slide's timer in maroon */
    fill.style.width = (current / total) * 100 + "%";
    timer.style.left = (current / total) * 100 + "%";
    timer.style.width = 100 / total + "%";

    counterNum.textContent =
      String(current + 1).padStart(2, "0") + " / " + String(total).padStart(2, "0");
    counterName.textContent = names[current];
    counterName.classList.remove("swap");
    void counterName.offsetWidth;
    counterName.classList.add("swap");

    restartTimer();
  }

  /* ── autoplay ── */
  let userPaused = reduceMotion;
  let hovering = false;
  let inView = false;

  timer.style.setProperty("--autoplay", AUTOPLAY_MS + "ms");

  function restartTimer() {
    timer.classList.remove("is-running");
    if (userPaused) return;
    void timer.offsetWidth; /* restart the CSS animation */
    timer.classList.add("is-running");
    syncPause();
  }

  function syncPause() {
    const hold = hovering || !inView || document.hidden;
    timer.classList.toggle("is-paused", hold);
  }

  timer.addEventListener("animationend", () => goTo(current + 1));

  function setUserPaused(p) {
    userPaused = p;
    toggle.textContent = p ? "Play" : "Pause";
    toggle.setAttribute("aria-pressed", String(!p));
    restartTimer();
  }
  toggle.addEventListener("click", () => setUserPaused(!userPaused));
  setUserPaused(userPaused);

  outer.addEventListener("pointerenter", e => {
    if (e.pointerType === "mouse") (hovering = true), syncPause();
  });
  outer.addEventListener("pointerleave", () => ((hovering = false), syncPause()));
  outer.addEventListener("focusin", () => ((hovering = true), syncPause()));
  outer.addEventListener("focusout", () => ((hovering = false), syncPause()));
  document.addEventListener("visibilitychange", syncPause);

  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    syncPause();
  }, { threshold: 0.35 }).observe(outer);

  /* arrow buttons */
  outer.querySelector(".carousel-btn.prev").addEventListener("click", () => goTo(current - 1));
  outer.querySelector(".carousel-btn.next").addEventListener("click", () => goTo(current + 1));

  /* keyboard — only while the carousel is on screen */
  document.addEventListener("keydown", e => {
    if (!inView) return;
    if (e.key === "ArrowLeft") goTo(current - 1);
    if (e.key === "ArrowRight") goTo(current + 1);
  });

  /* drag / swipe — the track follows the pointer */
  let startX = 0;
  let dx = 0;
  let pointerId = null;

  wrap.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    pointerId = e.pointerId;
    startX = e.clientX;
    dx = 0;
  });

  wrap.addEventListener("pointermove", e => {
    if (e.pointerId !== pointerId) return;
    dx = e.clientX - startX;
    if (!wrap.classList.contains("is-dragging") && Math.abs(dx) > 6) {
      wrap.classList.add("is-dragging");
      wrap.setPointerCapture(pointerId);
    }
    if (wrap.classList.contains("is-dragging")) {
      track.style.transform = `translateX(calc(-${current * 100}% + ${dx}px))`;
    }
  });

  function endDrag() {
    if (pointerId === null) return;
    const dragged = wrap.classList.contains("is-dragging");
    wrap.classList.remove("is-dragging");
    pointerId = null;
    if (!dragged) return;
    const threshold = Math.min(80, wrap.offsetWidth * 0.15);
    if (dx < -threshold) goTo(current + 1);
    else if (dx > threshold) goTo(current - 1);
    else track.style.transform = `translateX(-${current * 100}%)`;
  }
  wrap.addEventListener("pointerup", endDrag);
  wrap.addEventListener("pointercancel", endDrag);

  goTo(0);
})();

/* ═══════════════ CANDIDS MARQUEE ═══════════════ */
(function () {
  /* duplicate each track so translateX(-50%) loops seamlessly */
  document.querySelectorAll(".marquee-track").forEach(track => {
    [...track.children].forEach(item => {
      const clone = item.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
    });
  });
})();

/* ═══════════════ MEMORIES: VIDEO + TILT ═══════════════ */
(function () {
  const cards = document.querySelectorAll(".memory-card");

  /* only play memory videos while they're on screen */
  if (!reduceMotion) {
    const io = new IntersectionObserver(
      entries => {
        entries.forEach(({ target, isIntersecting }) => {
          if (isIntersecting) {
            if (target.preload === "none") target.preload = "auto";
            target.play().catch(() => {});
          } else {
            target.pause();
          }
        });
      },
      { threshold: 0.25 },
    );
    document.querySelectorAll(".memory-media video").forEach(v => io.observe(v));
  }

  if (reduceMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  cards.forEach(card => {
    card.addEventListener("pointermove", e => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty("--ry", ((px - 0.5) * 6).toFixed(2) + "deg");
      card.style.setProperty("--rx", ((0.5 - py) * 6).toFixed(2) + "deg");
      card.style.setProperty("--mx", px * 100 + "%");
      card.style.setProperty("--my", py * 100 + "%");
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });
})();
