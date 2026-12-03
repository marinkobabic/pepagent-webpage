(() => {
  const root = document.documentElement;

  // ---- Theme: stored choice, else system preference -----------------------
  const STORE_KEY = "pepagent-theme";
  const media = window.matchMedia("(prefers-color-scheme: light)");
  const readStored = () => { try { return localStorage.getItem(STORE_KEY); } catch { return null; } };
  const effectiveTheme = () => readStored() || (media.matches ? "light" : "dark");

  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    document.querySelectorAll("img[data-dark-src]").forEach((img) => {
      const src = theme === "light" ? img.dataset.lightSrc : img.dataset.darkSrc;
      if (img.getAttribute("src") !== src) img.setAttribute("src", src);
    });
  };
  applyTheme(effectiveTheme());
  media.addEventListener("change", () => { if (!readStored()) applyTheme(effectiveTheme()); });
  document.querySelector("[data-theme-toggle]")?.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    try { localStorage.setItem(STORE_KEY, next); } catch { /* private mode */ }
    applyTheme(next);
  });

  // ---- Footer year --------------------------------------------------------
  const year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  // ---- Tabs ---------------------------------------------------------------
  document.querySelectorAll("[data-tabs]").forEach((tabs) => {
    const buttons = [...tabs.querySelectorAll('[role="tab"]')];
    const select = (btn) => {
      buttons.forEach((b) => {
        const on = b === btn;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
        document.getElementById(b.getAttribute("aria-controls")).hidden = !on;
      });
    };
    buttons.forEach((btn, i) => {
      btn.addEventListener("click", () => select(btn));
      btn.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        const next = buttons[(i + d + buttons.length) % buttons.length];
        next.focus();
        select(next);
      });
    });
  });

  // ---- Reveal on scroll ---------------------------------------------------
  const revealTargets = document.querySelectorAll(".card, .role, .facts, .planner-list li, .scope article, .steps li, .compare-col, .banner, .matrix, .faq details");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    revealTargets.forEach((el) => { el.classList.add("reveal"); io.observe(el); });
  }

  // ---- Hero demo: a month plan fills itself --------------------------------
  const grid = document.querySelector("[data-grid]");
  if (!grid) return;
  const people = ["A. Keller", "B. Meier", "C. Rossi", "D. Huber", "E. Frei", "F. Graf", "G. Brun"];
  const days = 14;
  const lang = (document.documentElement.lang || "de").slice(0, 2);
  const dayNames = {
    en: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    fr: ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"],
  }[lang] || ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  // Shift codes per language: early, late, night
  const codeLabels = { en: { F: "E", S: "L", N: "N" }, fr: { F: "M", S: "S", N: "N" } }[lang] || { F: "F", S: "S", N: "N" };
  // Deterministic pattern: blocks of work with free days, nights as blocks.
  const patterns = [
    "FFSS--FFFS--SS",
    "SS--FFF--SSFF-",
    "NNN---FFSS---F",
    "-FFSS--NNN----",
    "F--FFSS--FFS--",
    "SSF--FF--SSFF-",
    "--NNN---FFSSF-",
  ];

  grid.appendChild(Object.assign(document.createElement("span"), { className: "hd" }));
  for (let d = 0; d < days; d++) {
    const el = document.createElement("span");
    el.className = "hd" + (d % 7 >= 5 ? " we" : "");
    el.textContent = dayNames[d % 7];
    grid.appendChild(el);
  }
  const cells = [];
  people.forEach((name, p) => {
    grid.appendChild(Object.assign(document.createElement("span"), { className: "name", textContent: name }));
    for (let d = 0; d < days; d++) {
      const c = document.createElement("span");
      c.className = "cell";
      grid.appendChild(c);
      cells.push({ el: c, code: patterns[p][d] });
    }
  });

  const timerEl = document.querySelector("[data-timer]");
  const barEl = document.querySelector("[data-bar]");
  const filledEl = document.querySelector("[data-filled]");
  const gapsEl = document.querySelector("[data-gaps]");
  const doneEl = document.querySelector("[data-done]");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const order = cells.map((_, i) => i).sort((a, b) => ((a * 37) % 97) - ((b * 37) % 97));
  const totalDuties = cells.filter((c) => c.code !== "-").length;
  const finalSeconds = 42; // illustrative run time shown at the end
  const runMs = 4200;

  const reset = () => {
    cells.forEach((c) => { c.el.className = "cell"; c.el.textContent = ""; });
    doneEl.hidden = true;
    gapsEl.textContent = "–";
  };
  const paint = (c) => {
    if (c.code === "-") { c.el.className = "cell c-X"; c.el.textContent = "·"; return; }
    c.el.className = `cell c-${c.code} pop`;
    c.el.textContent = codeLabels[c.code] || c.code;
  };
  const fmt = (s) => `0:${String(s).padStart(2, "0")}`;

  const finish = () => {
    cells.forEach(paint);
    timerEl.textContent = fmt(finalSeconds);
    barEl.style.width = "100%";
    filledEl.textContent = String(totalDuties);
    gapsEl.textContent = "0";
    doneEl.hidden = false;
  };

  if (reduced) { finish(); return; }

  const run = () => {
    reset();
    const start = performance.now();
    let shown = 0;
    let filled = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / runMs);
      const target = Math.floor(t * order.length);
      while (shown < target) {
        const c = cells[order[shown++]];
        paint(c);
        if (c.code !== "-") filled++;
      }
      timerEl.textContent = fmt(Math.round(t * finalSeconds));
      barEl.style.width = `${t * 100}%`;
      filledEl.textContent = String(filled);
      if (t < 1) requestAnimationFrame(tick);
      else { finish(); setTimeout(run, 4500); }
    };
    requestAnimationFrame(tick);
  };

  const heroIo = new IntersectionObserver((entries, obs) => {
    if (entries.some((e) => e.isIntersecting)) { obs.disconnect(); run(); }
  });
  heroIo.observe(grid);
})();
