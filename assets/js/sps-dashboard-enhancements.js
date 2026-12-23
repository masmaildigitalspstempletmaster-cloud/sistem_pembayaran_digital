(() => {
  "use strict";

  const idr = (n) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(n || 0));

  function parseNumber(text) {
    const clean = String(text || "").replace(/[^\d-]/g, "");
    if (!clean) return null;
    const val = Number(clean);
    return Number.isFinite(val) ? val : null;
  }

  function runCounterAnimation(el, raw, target, isCurrency) {
    if (el.dataset.spsCounted === "1") return;
    el.dataset.spsCounted = "1";
    const duration = 900;
    const start = performance.now();

    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const current = Math.round(target * eased);
      el.textContent = isCurrency ? idr(current) : current.toLocaleString("id-ID");
      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = raw;
      }
    }

    requestAnimationFrame(tick);
  }

  const STAT_VALUE_SELECTOR = [
    ".dsh-stats .stat-value",
    ".stats-grid .stat-card .stat-value",
    ".pay-stats article strong",
    ".pay-stats article .stat-value",
    ".fin-stats article strong",
    ".fin-stats article .stat-value",
    ".rpt-stats article strong",
    ".rpt-stats article .stat-value",
    ".sc-summary article b",
    ".mb-summary article b",
    ".pt-summary article b",
  ].join(", ");

  function animateCounters() {
    const els = Array.from(document.querySelectorAll(STAT_VALUE_SELECTOR));
    if (!els.length) return;

    if (typeof IntersectionObserver === "undefined") {
      els.forEach((el) => {
        if (el.dataset.spsCounted === "1") return;
        const raw = el.textContent.trim();
        const target = parseNumber(raw);
        if (target === null) return;
        runCounterAnimation(el, raw, target, /rp/i.test(raw));
      });
      return;
    }

    const io = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          observer.unobserve(el);
          const raw = el.dataset.spsRaw ?? el.textContent.trim();
          const target = parseNumber(raw);
          if (target === null) return;
          runCounterAnimation(el, raw, target, /rp/i.test(raw));
        });
      },
      { threshold: 0.15 }
    );

    els.forEach((el) => {
      if (el.dataset.spsCounted === "1" || el.dataset.spsObserved === "1") return;
      const raw = el.textContent.trim();
      const target = parseNumber(raw);
      if (target === null) return;
      el.dataset.spsObserved = "1";
      el.dataset.spsRaw = raw;
      el.textContent = /rp/i.test(raw) ? idr(0) : "0";
      io.observe(el);
    });
  }

  function pickAutoIcon(label) {
    const t = String(label || "").toLowerCase();
    if (/santri|anggota|siswa|murid|aktif/.test(t)) {
      return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
    }
    if (/pengeluaran|keluar|beban|biaya/.test(t)) {
      return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>';
    }
    if (/pemasukan|masuk|saldo|kas|pendapatan/.test(t)) {
      return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>';
    }
    if (/tagihan|tunggakan|jatuh tempo|hutang/.test(t)) {
      return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg>';
    }
    if (/keringanan|diskon|potongan|beasiswa/.test(t)) {
      return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>';
    }
    if (/pembayaran|bayar|transaksi|nominal|total|jenis/.test(t)) {
      return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>';
  }

  function ensureStatIcons() {
    document
      .querySelectorAll(
        ".stats-grid .stat-card, .pay-stats article, .fin-stats article, .rpt-stats article, .sc-summary article, .mb-summary article, .pt-summary article"
      )
      .forEach((card) => {
        if (card.querySelector(".stat-icon, .sps-auto-icon")) return;
        const labelEl = card.querySelector(".stat-label, small, span, h4, p");
        const label = labelEl ? labelEl.textContent : card.textContent;
        const icon = document.createElement("span");
        icon.className = "sps-auto-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.innerHTML = pickAutoIcon(label);
        card.prepend(icon);
      });
  }

  function extractDailyData() {
    const map = {};
    const rows = document.querySelectorAll("table tbody tr");
    rows.forEach((tr) => {
      const tds = tr.querySelectorAll("td");
      if (tds.length < 5) return;
      const dateText = (tds[0].textContent || "").trim();
      const dayMatch = dateText.match(/\b(\d{1,2})\s+[A-Za-z]+/);
      if (!dayMatch) return;
      const day = dayMatch[1].padStart(2, "0");
      const label = dateText.split("\n")[0].trim().slice(0, 6);
      const isCashFlow = /arus kas/i.test(dateText);
      const typeText = (tds[2].textContent || "").toLowerCase();
      const amount = Math.abs(parseNumber(tds[4].textContent) || 0);
      if (!amount) return;

      if (!map[day]) {
        map[day] = { day, label: label || day, payment: 0, income: 0, expense: 0 };
      }
      if (typeText.includes("pengeluaran")) {
        map[day].expense += amount;
      } else if (isCashFlow) {
        map[day].income += amount;
      } else {
        map[day].payment += amount;
      }
    });

    return Object.values(map).sort((a, b) => Number(a.day) - Number(b.day));
  }

  function renderDailyChart() {
    const stats = document.querySelector(".dsh-stats");
    if (!stats) return;
    if (document.getElementById("spsDailyChartPanel")) return;

    const data = extractDailyData();
    const panel = document.createElement("section");
    panel.id = "spsDailyChartPanel";
    panel.className = "sps-chart-panel";
    panel.innerHTML = `
      <div class="sps-chart-head">
        <div>
          <h3>Grafik Aktivitas Harian</h3>
          <small>Pembayaran anggota (bulanan & lainnya), pemasukan kas, dan pengeluaran.</small>
        </div>
        <div class="sps-chart-legend">
          <span><i style="background:#10b981"></i>Pembayaran Anggota</span>
          <span><i style="background:#3b82f6"></i>Pemasukan Lainnya</span>
          <span><i style="background:#ef4444"></i>Pengeluaran</span>
        </div>
      </div>
      <div class="sps-chart-scroll">
        <canvas id="spsDailyChartCanvas" class="sps-chart-canvas"></canvas>
      </div>
    `;
    stats.insertAdjacentElement("afterend", panel);

    const canvas = document.getElementById("spsDailyChartCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const draw = (progress) => {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(520, canvas.clientWidth || 520);
      const h = 240;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const pad = { top: 18, right: 16, bottom: 34, left: 54 };
      const cw = w - pad.left - pad.right;
      const ch = h - pad.top - pad.bottom;

      if (!data.length) {
        ctx.fillStyle = "#64748b";
        ctx.font = "13px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Belum ada aktivitas transaksi untuk digambar pada bulan ini.", w / 2, h / 2);
        return;
      }

      const maxVal = Math.max(
        100000,
        ...data.flatMap((d) => [d.payment, d.income, d.expense])
      );

      ctx.strokeStyle = "rgba(100,116,139,0.16)";
      ctx.lineWidth = 1;
      ctx.fillStyle = "#64748b";
      ctx.font = "11px sans-serif";
      ctx.textAlign = "right";
      for (let i = 0; i <= 4; i++) {
        const y = pad.top + ch - (ch * i) / 4;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(w - pad.right, y);
        ctx.stroke();
        const v = Math.round((maxVal * i) / 4);
        const lbl = v >= 1000000 ? `${(v / 1000000).toFixed(1)}jt` : v >= 1000 ? `${Math.round(v / 1000)}rb` : `${v}`;
        ctx.fillText(lbl, pad.left - 8, y + 4);
      }

      const groupW = cw / data.length;
      const barW = Math.min(18, Math.max(6, (groupW - 14) / 3));
      const colors = ["#10b981", "#3b82f6", "#ef4444"];

      data.forEach((d, idx) => {
        const cx = pad.left + idx * groupW + groupW / 2;
        const vals = [d.payment, d.income, d.expense];
        const reveal = Math.max(0, Math.min(1, progress * 1.25 - (idx / data.length) * 0.25));

        vals.forEach((val, j) => {
          const bh = (val / maxVal) * ch * reveal;
          const x = cx - (barW * 3 + 4) / 2 + j * (barW + 2);
          const y = pad.top + ch - bh;
          ctx.fillStyle = colors[j];
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(x, y, barW, Math.max(0, bh), [5, 5, 0, 0]);
          } else {
            ctx.rect(x, y, barW, Math.max(0, bh));
          }
          ctx.fill();
        });

        ctx.fillStyle = "#475569";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(d.label, cx, h - 12);
      });
    };

    const animDuration = 1100;
    const startChartAnimation = () => {
      if (panel.dataset.spsChartAnimated === "1") return;
      panel.dataset.spsChartAnimated = "1";
      const start = performance.now();
      function step(now) {
        const p = Math.min(1, (now - start) / animDuration);
        const eased = 1 - Math.pow(1 - p, 3);
        draw(eased);
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    };

    draw(0);

    if (typeof IntersectionObserver === "undefined") {
      startChartAnimation();
      return;
    }

    const chartObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          startChartAnimation();
        });
      },
      { threshold: 0.15 }
    );
    chartObserver.observe(panel);
  }

  function navigateTo(target) {
    const navById = {
      history: "paymentHistoryNavigation",
      entry: "paymentEntryNavigation",
      finance: "financeNavigation",
      bills: "billsNavigation",
      reports: "reportsNavigation",
      audit: "auditNavigation",
    };

    let navBtn = null;
    if (navById[target]) {
      navBtn = document.getElementById(navById[target]);
    }
    if (!navBtn) {
      navBtn = document.querySelector(`#mainNav [data-page="${target}"]:not([hidden])`);
    }

    if (navBtn) {
      navBtn.click();
      return;
    }
    if (window.SPSUI?.info) {
      window.SPSUI.info("Menu ini tidak tersedia untuk hak akses Anda.");
    }
  }

  function getCurrentRole() {
    const roleText = (
      document.querySelector("#userRole, #topUserRole")?.textContent || ""
    ).toLowerCase();
    if (/petugas|kasir/.test(roleText)) return "petugas";
    if (/admin|pimpinan|pengawas/.test(roleText)) return "admin_or_pimpinan";

    const footText = (
      document.querySelector(".dsh-foot")?.textContent || ""
    ).toLowerCase();
    if (/hak akses:\s*petugas/.test(footText)) return "petugas";
    if (document.getElementById("paymentEntryNavigation")) return "petugas";

    return "admin_or_pimpinan";
  }

  function guessPageFromCard(card) {
    const label = (card.querySelector(".stat-label")?.textContent || "").toLowerCase();
    const role = getCurrentRole();

    if (role === "petugas") {
      if (/transaksi\s+(hari|bulan)\s+ini|^transaksi/.test(label)) return "history";
      return "entry";
    }

    if (/pembayaran (santri|anggota)/.test(label)) return "history";
    if (/pemasukan|pengeluaran|saldo/.test(label)) return "finance";
    if (/santri|anggota/.test(label)) return "students";
    if (/tagihan|tunggakan|jatuh tempo/.test(label)) return "bills";
    if (/keringanan/.test(label)) return "concessions";
    if (/laporan/.test(label)) return "reports";
    return "reports";
  }

  function bindCardClicks() {
    document.querySelectorAll(".dsh-stats .dsh-stat, .dsh-stats .stat-card").forEach((card) => {
      if (card.dataset.spsClickBound === "1") return;
      card.dataset.spsClickBound = "1";
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");

      const go = () => navigateTo(guessPageFromCard(card));
      card.addEventListener("click", go);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          go();
        }
      });
    });
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showRowDetail(tr) {
    const tds = Array.from(tr.querySelectorAll("td"));
    if (!tds.length) return;
    const table = tr.closest("table");
    const ths = table ? Array.from(table.querySelectorAll("thead th")) : [];

    const fields = [];
    tds.forEach((td, idx) => {
      const headerText = ths[idx] ? ths[idx].innerText.trim() : `Kolom ${idx + 1}`;
      const cellText = td.innerText.trim().replace(/\n+/g, " · ");
      if (!cellText && td.querySelector("button, a, input, select, textarea")) return;
      if (/^aksi$/i.test(headerText) && td.querySelector("button, a")) return;
      fields.push([headerText || `Kolom ${idx + 1}`, cellText]);
    });

    if (!fields.length) return;

    const titleText = fields[0]?.[1] || "Detail Data";
    const backdrop = document.createElement("div");
    backdrop.className = "sps-modal-backdrop";
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.remove();
    });

    const gridHtml = fields
      .map(
        ([k, v]) =>
          `<div class="sps-detail-cell"><small>${escapeHtml(k)}</small><b>${escapeHtml(v || "—")}</b></div>`
      )
      .join("");

    const modal = document.createElement("div");
    modal.className = "sps-modal sps-row-dialog";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `
      <div class="sps-dialog-head">
        <div>
          <span class="sps-dialog-eyebrow">DETAIL DATA</span>
          <h3 class="sps-modal-title">${escapeHtml(titleText)}</h3>
        </div>
        <button type="button" class="sps-dialog-x" data-sps-close aria-label="Tutup">×</button>
      </div>
      <div class="sps-detail-grid">${gridHtml}</div>
      <div class="sps-modal-actions">
        <button type="button" class="sps-modal-btn ok" data-sps-close>Tutup</button>
      </div>
    `;
    modal.querySelectorAll("[data-sps-close]").forEach((btn) => {
      btn.onclick = () => backdrop.remove();
    });
    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);
  }

  function isPaymentEntryTable(table) {
    if (!table) return false;
    if (document.querySelector("#paymentEntryNavigation.active")) return true;
    if (table.closest("#payForm")) return true;
    if (table.querySelector("[data-pay-amount]")) return true;
    return false;
  }

  function bindActivityRows() {
    document.querySelectorAll("#pageContent table").forEach((table) => {
      if (isPaymentEntryTable(table)) {
        table.classList.add("sps-no-row-enhance");
        return;
      }
      table.classList.remove("sps-no-row-enhance");
      table.querySelectorAll("tbody tr").forEach((tr) => {
        if (tr.dataset.spsRowBound === "1") return;
        if (!tr.querySelectorAll("td").length) return;
        tr.dataset.spsRowBound = "1";
        tr.addEventListener("click", (e) => {
          if (e.target.closest("button, a, input, select, textarea, label")) return;
          if (isPaymentEntryTable(tr.closest("table"))) return;
          const studentDetailBtn = tr.querySelector("[data-db-detail]");
          if (studentDetailBtn) {
            studentDetailBtn.click();
            return;
          }
          const payDetailBtn = tr.querySelector("[data-pay-detail]");
          if (payDetailBtn) {
            payDetailBtn.click();
            return;
          }
          showRowDetail(tr);
        });
      });
    });
  }

  function normalizeGeneralTerms() {
    if (document.title && /santri/i.test(document.title)) {
      document.title = document.title
        .replace(/Sistem Pembayaran Santri/gi, "Sistem Pembayaran Digital")
        .replace(/Santri/g, "Anggota")
        .replace(/santri/g, "anggota");
    }

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT)$/i.test(parent.tagName)) continue;
      const val = node.nodeValue;
      if (!val || !/santri/i.test(val)) continue;
      node.nodeValue = val
        .replace(/Sistem Pembayaran Santri/gi, "Sistem Pembayaran Digital")
        .replace(/Santri/g, "Anggota")
        .replace(/santri/g, "anggota");
    }

    document.querySelectorAll("input[placeholder], textarea[placeholder]").forEach((el) => {
      const ph = el.getAttribute("placeholder");
      if (ph && /santri/i.test(ph)) {
        el.setAttribute(
          "placeholder",
          ph.replace(/Santri/g, "Anggota").replace(/santri/g, "anggota")
        );
      }
    });
  }

  function enhance() {
    normalizeGeneralTerms();
    ensureStatIcons();
    animateCounters();
    renderDailyChart();
    bindCardClicks();
    bindActivityRows();
  }

  const observer = new MutationObserver(() => {
    clearTimeout(window.__spsDashTimer);
    window.__spsDashTimer = setTimeout(enhance, 120);
  });

  document.addEventListener("DOMContentLoaded", () => {
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(enhance, 300);
  });
})();
