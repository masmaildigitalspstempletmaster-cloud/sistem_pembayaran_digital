
(() => {
  "use strict";

  const cfg = window.SUPABASE_CONFIG;
  if (!window.supabase || !cfg) {
    console.error("Supabase SDK/config tidak tersedia.");
    return;
  }

  const db = window.SPS_CORE.db;
  const $ = (s, root = document) => root.querySelector(s);

  let ctx = null;
  let loading = false;
  let selectedOverdueMonth = "all";
  let overdueItems = [];
  let overdueMonths = [];

  const money = n => new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(n || 0));

  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

  const dateText = value => value
    ? new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      }).format(new Date(value))
    : "—";

  const dateTimeText = value => value
    ? new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }).format(new Date(value))
    : "—";

  function period() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const next = new Date(year, now.getMonth() + 1, 1);

    return {
      start: `${year}-${month}-01`,
      end: `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-01`,
      label: new Intl.DateTimeFormat("id-ID", {
        month: "long",
        year: "numeric"
      }).format(now)
    };
  }

  function monthLabel(ym) {
    const parts = String(ym || "").split("-");
    const year = Number(parts[0]);
    const monthIndex = Number(parts[1]) - 1;
    if (!Number.isFinite(year) || !Number.isFinite(monthIndex) || monthIndex < 0 || monthIndex > 11) {
      return String(ym || "—");
    }
    return new Intl.DateTimeFormat("id-ID", {
      month: "long",
      year: "numeric"
    }).format(new Date(year, monthIndex, 1));
  }

  function overdueSummary(monthKey = selectedOverdueMonth) {
    const filtered = monthKey === "all"
      ? overdueItems
      : overdueItems.filter(item => item.month === monthKey);

    const total = filtered.reduce((sum, item) => sum + item.remaining, 0);
    const count = filtered.length;
    const badge = monthKey === "all" ? "Semua bulan" : monthLabel(monthKey);
    const note = monthKey === "all"
      ? `${count} tagihan jatuh tempo · semua bulan`
      : `${count} tagihan jatuh tempo · ${monthLabel(monthKey)}`;

    return { total, count, badge, note };
  }

  function updateOverdueCard() {
    const info = overdueSummary(selectedOverdueMonth);
    const valueEl = $("#dashOverdueValue");
    const badgeEl = $("#dashOverdueBadge");
    const noteEl = $("#dashOverdueNote");

    if (valueEl) valueEl.textContent = money(info.total);
    if (badgeEl) badgeEl.textContent = info.badge;
    if (noteEl) noteEl.textContent = info.note;
  }

  async function fetchAll(makeQuery) {
    const result = [];
    let from = 0;

    while (true) {
      const { data, error } = await makeQuery()
        .range(from, from + 999);

      if (error) throw error;

      const rows = data || [];
      result.push(...rows);

      if (rows.length < 1000) break;
      from += 1000;
    }

    return result;
  }

async function getContext() {
  const shared = await window.SPS_CORE.getContext();

  return {
    userId: shared.userId,
    institutionId: shared.institutionId,
    institutionName: shared.institutionName,
    name: shared.name,
    role: shared.role
  };
}

  function isDashboard() {
    return Boolean(
      $('#mainNav [data-page="dashboard"].active') &&
      $("#pageContent")
    );
  }

  function heading() {
    const title = ctx.role === "petugas"
      ? `Selamat datang, ${esc(ctx.name)}`
      : `Selamat datang, ${ctx.role === "admin" ? "Admin" : "Pimpinan"}`;

    return `
      <div class="page-heading">
        <div>
          <span class="eyebrow muted">DASHBOARD LEMBAGA</span>
          <h1>${title}</h1>
          <p>Ringkasan data aktual ${esc(ctx.institutionName)}.</p>
        </div>
        <div class="heading-actions">
          <button class="btn btn-outline" type="button" data-dash-refresh>
            ↻ Muat ulang
          </button>
        </div>
      </div>`;
  }

  function loadingPage() {
    const p = period();

    $("#pageContent").innerHTML = `
      <div id="dashLiveRoot">
        ${heading()}
        <section class="panel dsh-state">
          <span class="dsh-spinner"></span>
          <b>Memuat dashboard...</b>
          <small>Mengambil data terbaru dari database.</small>
        </section>
      </div>`;
  }

  function errorPage(message) {
    $("#pageContent").innerHTML = `
      <div id="dashLiveRoot">
        ${heading()}
        <section class="panel dsh-state">
          <b>Dashboard belum dapat dimuat</b>
          <p>${esc(message)}</p>
          <button class="btn btn-primary" type="button" data-dash-refresh>
            Coba lagi
          </button>
        </section>
      </div>`;
  }

  function stat(label, value, note, icon, color = "", badge = "Bulan ini", ids = {}) {
    const badgeAttr = ids.badgeId ? ` id="${esc(ids.badgeId)}"` : "";
    const valueAttr = ids.valueId ? ` id="${esc(ids.valueId)}"` : "";
    const noteAttr = ids.noteId ? ` id="${esc(ids.noteId)}"` : "";

    return `
      <article class="stat-card dsh-stat">
        <div class="stat-top">
          <span class="stat-icon ${color}">${icon}</span>
          <span class="tiny muted"${badgeAttr}>${esc(badge)}</span>
        </div>
        <div class="stat-label">${label}</div>
        <div class="stat-value"${valueAttr}>${value}</div>
        <div class="stat-foot"${noteAttr}>${note}</div>
      </article>`;
  }

  function activityRows(rows) {
    if (!rows.length) {
      return `
        <tr>
          <td colspan="5">
            <div class="dsh-empty">
              <b>Belum ada aktivitas</b>
              <small>Transaksi dan arus kas akan muncul di sini.</small>
            </div>
          </td>
        </tr>`;
    }

    return rows.map(row => `
      <tr>
        <td>
          <b>${esc(dateText(row.date))}</b>
          <small class="dsh-sub">${esc(row.number)}</small>
        </td>
        <td>
          <b>${esc(row.description)}</b>
          <small class="dsh-sub">${esc(row.category)}</small>
        </td>
        <td>
          <span class="dsh-type ${row.type}">
            ${row.type === "in" ? "Pemasukan" : "Pengeluaran"}
          </span>
        </td>
        <td>${esc(row.operator)}</td>
        <td><b>${money(row.amount)}</b></td>
      </tr>
    `).join("");
  }

  async function loadDashboard() {
    if (!ctx || loading || !isDashboard()) return;

    loading = true;
    loadingPage();

    try {
      const p = period();
      const institutionId = ctx.institutionId;
      const isPetugas = ctx.role === "petugas";

      let transactionQuery = () => db.from("transactions")
        .select("id,transaction_number,student_id,amount,payment_method,payment_date,created_by,status")
        .eq("institution_id", institutionId)
        .eq("status", "posted")
        .gte("payment_date", p.start)
        .lt("payment_date", p.end);

      if (isPetugas) {
        const original = transactionQuery;
        transactionQuery = () => original().eq("created_by", ctx.userId);
      }

      const transactions = await fetchAll(transactionQuery);

      let movements = [];
      let activeStudents = 0;
      let unpaidBills = [];
      let remainingUpcomingBills = 0;
      let upcomingCount = 0;
      overdueItems = [];
      overdueMonths = [];

      if (!isPetugas) {
        const [movementRows, studentCount, billRows] = await Promise.all([
          fetchAll(() => db.from("cash_movements")
            .select("id,movement_type,category,description,amount,movement_date,created_by")
            .eq("institution_id", institutionId)
            .gte("movement_date", p.start)
            .lt("movement_date", p.end)
            .order("movement_date", { ascending: false })),

          db.from("students")
            .select("id", { count: "exact", head: true })
            .eq("institution_id", institutionId)
            .eq("status", "aktif"),

          fetchAll(() => db.from("bills")
            .select("id,amount,status,due_date,period_month")
            .eq("institution_id", institutionId)
            .in("status", ["unpaid", "partial"]))
        ]);

        if (studentCount.error) throw studentCount.error;

        movements = movementRows;
        activeStudents = studentCount.count || 0;
        unpaidBills = billRows;

        // Pisahkan seluruh tunggakan jatuh tempo (lintas bulan) dan tagihan mendatang.
        const now = new Date();
        const todayDate = [
          now.getFullYear(),
          String(now.getMonth() + 1).padStart(2, "0"),
          String(now.getDate()).padStart(2, "0")
        ].join("-");

        if (unpaidBills.length) {
          const billIds = unpaidBills.map(x => x.id);
          const allocationRows = [];

          for (let i = 0; i < billIds.length; i += 100) {
            const chunk = billIds.slice(i, i + 100);
            const rows = await fetchAll(() => db.from("transaction_allocations")
              .select("bill_id,amount,transaction_id")
              .in("bill_id", chunk));

            allocationRows.push(...rows);
          }

          const transactionIds = [
            ...new Set(allocationRows.map(x => x.transaction_id).filter(Boolean))
          ];

          const postedIds = new Set();

          for (let i = 0; i < transactionIds.length; i += 100) {
            const chunk = transactionIds.slice(i, i + 100);
            const rows = await fetchAll(() => db.from("transactions")
              .select("id,status")
              .in("id", chunk)
              .eq("status", "posted"));

            rows.forEach(x => postedIds.add(x.id));
          }

          const allocated = {};

          allocationRows.forEach(row => {
            if (!postedIds.has(row.transaction_id)) return;

            allocated[row.bill_id] =
              (allocated[row.bill_id] || 0) + Number(row.amount || 0);
          });

          const monthSet = new Set();

          unpaidBills.forEach(bill => {
            const remaining = Math.max(
              0,
              Number(bill.amount || 0) - (allocated[bill.id] || 0)
            );

            if (remaining <= 0 || !bill.due_date) return;

            const dueDate = String(bill.due_date).slice(0, 10);

            if (dueDate <= todayDate) {
              const monthKey = String(bill.period_month || bill.due_date).slice(0, 7);
              overdueItems.push({ month: monthKey, remaining });
              monthSet.add(monthKey);
            } else {
              remainingUpcomingBills += remaining;
              upcomingCount += 1;
            }
          });

          overdueMonths = [...monthSet].sort((a, b) => b.localeCompare(a));
        }

        if (selectedOverdueMonth !== "all" && !overdueMonths.includes(selectedOverdueMonth)) {
          selectedOverdueMonth = "all";
        }
      }

      const studentIncome = transactions.reduce(
        (sum, row) => sum + Number(row.amount || 0), 0
      );

      const otherIncome = movements
        .filter(x => x.movement_type === "in")
        .reduce((sum, row) => sum + Number(row.amount || 0), 0);

      const expenses = movements
        .filter(x => x.movement_type === "out")
        .reduce((sum, row) => sum + Number(row.amount || 0), 0);

      const net = studentIncome + otherIncome - expenses;

      const studentIds = [
        ...new Set(transactions.map(x => x.student_id).filter(Boolean))
      ];

      const userIds = [
        ...new Set([
          ...transactions.map(x => x.created_by),
          ...movements.map(x => x.created_by)
        ].filter(Boolean))
      ];

      const [studentResult, memberResult] = await Promise.all([
        studentIds.length
          ? db.from("students")
              .select("id,full_name,student_code")
              .in("id", studentIds)
          : Promise.resolve({ data: [], error: null }),

        userIds.length
          ? db.from("memberships")
              .select("user_id,full_name,username")
              .eq("institution_id", institutionId)
              .in("user_id", userIds)
          : Promise.resolve({ data: [], error: null })
      ]);

      if (studentResult.error) throw studentResult.error;
      if (memberResult.error) throw memberResult.error;

      const studentNames = Object.fromEntries(
        (studentResult.data || []).map(x => [x.id, x.full_name])
      );

      const staffNames = Object.fromEntries(
        (memberResult.data || []).map(x => [
          x.user_id,
          x.full_name || x.username || "Pengguna"
        ])
      );

      const activities = [
        ...transactions.map(row => ({
          date: row.payment_date,
          number: row.transaction_number || "Pembayaran",
          description: studentNames[row.student_id] || "Pembayaran santri",
          category: row.payment_method === "cash" ? "Tunai" : "Transfer",
          type: "in",
          amount: Number(row.amount || 0),
          operator: staffNames[row.created_by] || "Petugas"
        })),

        ...movements.map(row => ({
          date: row.movement_date,
          number: "Arus kas",
          description: row.description || row.category || "Arus kas",
          category: row.category || "Lainnya",
          type: row.movement_type,
          amount: Number(row.amount || 0),
          operator: staffNames[row.created_by] || "Admin"
        }))
      ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8);

      const pRole = ctx.role === "petugas";
      const overdue = overdueSummary(selectedOverdueMonth);

      const overdueFilterHtml = pRole ? "" : `
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;max-width:100%">
          <label for="dashOverdueMonth" style="font-size:12px;color:var(--muted,#718096)">Filter tunggakan:</label>
          <select id="dashOverdueMonth" style="padding:6px 10px;min-height:36px;max-width:100%;border:1px solid var(--border,#e6eaf0);border-radius:8px;background:var(--surface,#fff);color:var(--text,#10243a);font:inherit;font-size:13px">
            <option value="all"${selectedOverdueMonth === "all" ? " selected" : ""}>Semua bulan</option>
            ${overdueMonths.map(ym => `<option value="${esc(ym)}"${selectedOverdueMonth === ym ? " selected" : ""}>${esc(monthLabel(ym))}</option>`).join("")}
          </select>
        </div>`;

      const stats = pRole
        ? [
            stat("Transaksi bulan ini", transactions.length,
              "Pembayaran yang dicatat akun ini", "▤"),
            stat("Nominal tercatat", money(studentIncome),
              "Total pembayaran bulan ini", "↗", "gold"),
            stat("Pembayaran tunai",
              transactions.filter(x => x.payment_method === "cash").length,
              "Transaksi tunai", "▣", "blue"),
            stat("Pembayaran transfer",
              transactions.filter(x => x.payment_method === "transfer").length,
              "Transaksi transfer", "⇧")
          ]
        : [
            stat("Pembayaran santri", money(studentIncome),
              "Transaksi pembayaran yang tercatat", "↗"),
            stat("Pemasukan lainnya", money(otherIncome),
              "Pemasukan kas tambahan", "＋", "blue"),
            stat("Pengeluaran", money(expenses),
              "Pengeluaran kas lembaga", "↘", "gold"),
            stat("Saldo bersih", money(net),
              "Total pemasukan dikurangi pengeluaran", "◈"),
            stat("Santri aktif", activeStudents,
              "Jumlah santri berstatus aktif", "♙", "blue", "Saat ini"),
            stat("Tunggakan jatuh tempo", money(overdue.total),
              esc(overdue.note), "◷", "gold", overdue.badge, {
                badgeId: "dashOverdueBadge",
                valueId: "dashOverdueValue",
                noteId: "dashOverdueNote"
              }),
            stat("Tagihan mendatang", money(remainingUpcomingBills),
              `${upcomingCount} tagihan belum jatuh tempo`, "▤", "blue", "Belum jatuh tempo")
          ];

      $("#pageContent").innerHTML = `
        <div id="dashLiveRoot">
          ${heading()}

          <div class="dsh-period">
            <span>Periode laporan</span>
            <b>${esc(p.label)}</b>
            ${overdueFilterHtml}
            <small>Data diperbarui saat halaman dimuat atau tombol muat ulang ditekan.</small>
          </div>

          <div class="stats-grid dsh-stats">
            ${stats.join("")}
          </div>

          <section class="panel table-panel dsh-activity">
            <div class="table-toolbar">
              <div>
                <h3>Aktivitas terbaru</h3>
                <p class="muted tiny">Maksimal 8 aktivitas terbaru pada bulan ini</p>
              </div>
            </div>

            <div class="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>TANGGAL</th>
                    <th>KETERANGAN</th>
                    <th>JENIS</th>
                    <th>PETUGAS</th>
                    <th>NOMINAL</th>
                  </tr>
                </thead>
                <tbody>${activityRows(activities)}</tbody>
              </table>
            </div>
          </section>

          <div class="dsh-foot">
            <span>Data bersumber dari database lembaga.</span>
            <span>Hak akses: ${esc(ctx.role)}</span>
          </div>
        </div>`;
    } catch (error) {
      console.error("Dashboard:", error);
      errorPage(error.message || "Terjadi kesalahan saat mengambil data.");
    } finally {
      loading = false;
    }
  }

  function ensureDashboard() {
    if (!ctx || !isDashboard() || $("#dashLiveRoot")) return;
    loadDashboard();
  }

  document.addEventListener("click", e => {
    const button = e.target.closest("[data-dash-refresh]");
    if (!button) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    loadDashboard();
  }, true);

  document.addEventListener("change", e => {
    const select = e.target.closest("#dashOverdueMonth");
    if (!select) return;

    selectedOverdueMonth = select.value || "all";
    updateOverdueCard();
  });

  const observer = new MutationObserver(() => {
    ensureDashboard();
  });

  const page = $("#pageContent");
  if (page) observer.observe(page, { childList: true });

  async function init() {
    try {
      ctx = await getContext();
      ensureDashboard();
    } catch (error) {
      console.error("Inisialisasi dashboard:", error);
    }
  }

  db.auth.onAuthStateChange((event) => {
    // Dashboard hanya perlu memuat ulang konteks saat login
    // atau identitas pengguna benar-benar berubah.
    if (!["SIGNED_IN", "USER_UPDATED"].includes(event)) return;

    Promise.resolve().then(async () => {
      ctx = null;

      try {
        ctx = await getContext();
        ensureDashboard();
      } catch (error) {
        console.error("Sesi dashboard:", error);
      }
    });
  });

  init();
})();
