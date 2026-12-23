(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const state = { role: null, page: "dashboard" };

  // Navigasi dasar saja. Seluruh isi halaman disediakan modul yang mengambil
  // data aktual dari Supabase; file ini tidak menyimpan data contoh.
  const menus = {
    pimpinan: [
      ["dashboard", "▦", "Dashboard"],
      ["students", "♙", "Data Santri"],
      ["concessions", "◈", "Daftar Keringanan"],
      ["staff", "♧", "Tim Pembayaran"],
      ["transactions", "▤", "Transaksi"],
      ["reports", "▥", "Laporan Keuangan"]
    ],
    admin: [
      ["dashboard", "▦", "Dashboard"],
      ["students", "♙", "Data Santri"],
      ["staff", "♧", "Tim Pembayaran"],
      ["paymentTypes", "◈", "Jenis Pembayaran"],
      ["concessions", "◈", "Daftar Keringanan"],
      ["transactions", "▤", "Riwayat Transaksi"],
      ["finance", "↗", "Pemasukan & Pengeluaran"],
      ["reports", "▥", "Laporan"],
      ["settings", "⚙", "Pengaturan"]
    ],
    petugas: [
      ["dashboard", "▦", "Dashboard Saya"],
      ["students", "♙", "Cari Santri"],
      ["transactions", "▤", "Transaksi Saya"]
    ]
  };

  const pageNames = {
    dashboard: "Dashboard",
    students: "Data Santri",
    staff: "Tim Pembayaran",
    paymentTypes: "Jenis Pembayaran",
    bills: "Tagihan",
    transactions: "Transaksi",
    paymentEntry: "Catat Pembayaran",
    paymentHistory: "Riwayat Transaksi",
    finance: "Pemasukan & Pengeluaran",
    reports: "Laporan",
    settings: "Pengaturan",
    audit: "Riwayat Aktivitas",
    concessions: "Daftar Keringanan"
  };

  // Menyimpan halaman aktif ke sessionStorage dan URL.
  function saveCurrentPage(page) {
    if (!Object.prototype.hasOwnProperty.call(pageNames, page)) {
      return;
    }

    try {
      sessionStorage.setItem("sps_last_page", page);
    } catch (error) {
      console.warn("Gagal menyimpan halaman:", error);
    }

    // Simpan nama halaman pada alamat browser.
    const url = new URL(window.location.href);
    url.searchParams.set("halaman", page);

    window.history.replaceState(
      window.history.state,
      document.title,
      url.pathname + url.search + url.hash
    );
  }

  function showPageLoading(page) {
    const content = $("#pageContent");
    if (!content) return;
    const title = pageNames[page] || "Halaman";
    content.innerHTML = `
      <section class="panel sps-page-loading" role="status" aria-live="polite">
        <span class="dsh-spinner" aria-hidden="true"></span>
        <b>Memuat ${title.toLowerCase()}...</b>
        <small>Mengambil data terbaru dari database.</small>
      </section>`;
  }

    function updateNavigation(page) {
    document.querySelectorAll("#mainNav .nav-link").forEach(item => {
      item.classList.toggle("active", item.dataset.page === page);
    });
    const breadcrumb = $("#breadcrumbPage");
    if (breadcrumb) breadcrumb.textContent = pageNames[page] || "Aplikasi";
  }

  
function announcePage(page) {
  document.dispatchEvent(new CustomEvent("sps:page-rendered", {
    detail: { page, role: state.role }
  }));

  document.dispatchEvent(new CustomEvent("sps:restore-page", {
    detail: { page, role: state.role }
  }));

  if (page !== "students") return;

  const small = document.querySelector(
    "#pageContent .sps-page-loading small"
  );

  if (typeof window.SPS_STUDENTS_LOAD === "function") {
    if (small) {
      small.textContent =
        "Modul santri ditemukan. Memulai pemuatan data...";
    }

    console.info("[SPS CHECK] Modul santri berhasil terdaftar.");
    window.SPS_STUDENTS_LOAD();
    return;
  }

  const diagnosis = {
    supabaseSDK: Boolean(window.supabase),
    supabaseConfig: Boolean(window.SUPABASE_CONFIG),
    spsCore: Boolean(window.SPS_CORE),
    spsCoreDB: Boolean(window.SPS_CORE?.db),
    studentsLoad: typeof window.SPS_STUDENTS_LOAD
  };

  console.error("[SPS CHECK] Diagnosis modul santri:", diagnosis);

  if (small) {
    small.textContent = "DIAGNOSIS: " + JSON.stringify(diagnosis);
  }
}


  function enter(role) {
    if (!menus[role]) {
      throw new Error("Role akun tidak dikenali.");
    }

    state.role = role;

    const allowedPages = {
      admin: ["dashboard", "students", "concessions" ,"staff", "paymentTypes", "bills", "transactions", "paymentHistory", "finance", "reports", "settings", "audit"],
      pimpinan: ["dashboard", "students", "concessions" ,"staff", "bills", "transactions", "paymentHistory", "finance", "reports", "audit"],
      petugas: ["dashboard", "students", "transactions", "paymentEntry", "paymentHistory"]
    };


    // 1. Prioritaskan halaman yang tersimpan pada URL.
    const params = new URLSearchParams(window.location.search);
    let savedPage = params.get("halaman");

    // 2. Jika URL belum memiliki halaman, baca sessionStorage.
    if (!savedPage) {
      try {
        savedPage = sessionStorage.getItem("sps_last_page");
      } catch (error) {
        console.warn("Tidak dapat membaca halaman terakhir:", error);
      }
    }

    // 3. Sesuaikan ID menu transaksi lama.
    if (savedPage === "transactions") {
      savedPage = "paymentHistory";
    }

    // 4. Pastikan halaman sesuai dengan hak akses.
    state.page = allowedPages[role].includes(savedPage)
      ? savedPage
      : "dashboard";

    // 5. Simpan kembali halaman yang sudah divalidasi.
    saveCurrentPage(state.page);


    const nav = $("#mainNav");
    if (nav) {
      nav.innerHTML = menus[role].map(([page, icon, label]) => `
        <button type="button" class="nav-link ${state.page === page ? "active" : ""}" data-page="${page}">
          <span class="nav-icon">${icon}</span>${label}
        </button>`).join("");
    }

    const date = $("#todayLabel");
    if (date) {
      date.textContent = new Intl.DateTimeFormat("id-ID", {
        weekday: "long", day: "numeric", month: "long", year: "numeric"
      }).format(new Date());
    }

    $("#toastRegion")?.replaceChildren();
    $("#loginScreen")?.classList.add("hidden");
    $("#appShell")?.classList.remove("hidden");
    showPageLoading(state.page);
    updateNavigation(state.page);

    // Modul halaman akan mengganti indikator ini dengan data Supabase.
    announcePage(state.page);
  }

  // Menangkap klik menu sebelum modul fitur memproses navigasi.
  // Window capture dijalankan sebelum listener pada document.
  window.addEventListener("click", event => {
    const clicked = event.target instanceof Element
      ? event.target
      : event.target?.parentElement;

    const target = clicked?.closest(
      "#mainNav [data-page], [data-pay-nav], " +
      "#billsNavigation, #financeNavigation, " +
      "#reportsNavigation, #auditNavigation"
    );

    if (!target) return;

    let page = target.dataset.page || "";

    if (target.id === "billsNavigation") page = "bills";
    else if (target.id === "financeNavigation") page = "finance";
    else if (target.id === "reportsNavigation") page = "reports";
    else if (target.id === "auditNavigation") page = "audit";
    else if (target.id === "paymentEntryNavigation") page = "paymentEntry";
    else if (target.id === "paymentHistoryNavigation") page = "paymentHistory";

    // Menu transaksi lama diarahkan ke Riwayat Transaksi.
    if (page === "transactions") {
      page = "paymentHistory";
    }

    saveCurrentPage(page);
  }, true);

  document.addEventListener("click", event => {
    const nav = event.target.closest("#mainNav [data-page]");
    if (nav && state.role) {
      const page = nav.dataset.page;
      if (!pageNames[page]) return;

      event.preventDefault();
      state.page = page;
      showPageLoading(page);
      updateNavigation(page);

      try {
        saveCurrentPage(page);
      } catch (error) {
        console.warn("Tidak dapat menyimpan halaman terakhir:", error);
      }

      announcePage(page);
      $("#sidebar")?.classList.remove("open");
      $(".mobile-overlay")?.classList.remove("active");
      return;
    }

    if (event.target.closest("#openSidebar")) {
      $("#sidebar")?.classList.add("open");
      $(".mobile-overlay")?.classList.add("active");
    }
    if (event.target.closest("#closeSidebar") || event.target.classList.contains("mobile-overlay")) {
      $("#sidebar")?.classList.remove("open");
      $(".mobile-overlay")?.classList.remove("active");
    }
    if (event.target.closest("#closeModal") || event.target.closest("[data-close-modal]")) {
      $("#modalBackdrop")?.classList.add("hidden");
    }
    if (event.target === $("#modalBackdrop")) {
      $("#modalBackdrop")?.classList.add("hidden");
    }
    if (event.target.closest("#notificationBtn")) {
      const region = $("#toastRegion");
      if (region) {
        const toast = document.createElement("div");
        toast.className = "toast";
        toast.textContent = "Tidak ada notifikasi baru.";
        region.append(toast);
        window.setTimeout(() => toast.remove(), 2800);
      }
    }
    if (event.target.closest("#profileMenu")) {
      const name = $("#userName")?.textContent || "Pengguna";
      const role = $("#userRole")?.textContent || "";
      const modal = $("#modalBackdrop");
      if (modal) {
        $("#modalEyebrow").textContent = "AKUN PENGGUNA";
        $("#modalTitle").textContent = "Profil akun";
        $("#modalBody").innerHTML = `
          <div class="detail-item"><small>Nama</small><b>${escapeHtml(name)}</b></div>
          <div class="detail-item" style="margin-top:8px"><small>Hak akses</small><b>${escapeHtml(role)}</b></div>
          <div class="modal-actions"><button type="button" class="btn btn-danger" data-action="logout">Keluar</button></div>`;
        modal.classList.remove("hidden");
      }
    }
  });

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      $("#modalBackdrop")?.classList.add("hidden");
      $("#sidebar")?.classList.remove("open");
      $(".mobile-overlay")?.classList.remove("active");
    }
  });

document.addEventListener("click", (event) => {
  const toggle = event.target.closest("[data-password-toggle]");
  if (!toggle) return;

  const targetId = toggle.dataset.target;
  const password = document.getElementById(targetId);

  if (!password) return;

  const isVisible = password.type === "password";

  password.type = isVisible ? "text" : "password";

  toggle.setAttribute(
    "aria-label",
    isVisible ? "Sembunyikan password" : "Tampilkan password"
  );

  toggle.setAttribute("aria-pressed", String(isVisible));
});

  window.SPS_APP = Object.freeze({ enter });
})();
