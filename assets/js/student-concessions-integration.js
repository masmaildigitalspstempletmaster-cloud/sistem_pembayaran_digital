
(() => {
  "use strict";

  const db = window.SPS_CORE?.db;
  if (!db) {
    console.error("SPS Core belum tersedia.");
    return;
  }

  const $ = (s, r = document) => r.querySelector(s);

let ctx = null;
let rows = [];
let students = [];
let paymentTypes = [];
let busy = false;
let loading = false;
let search = "";
let filter = "all";

  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  }[c]));

  const rupiah = v => new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(v || 0));

  function toast(message, type = "success") {
    const region = $("#toastRegion");
    if (!region) return alert(message);

    const item = document.createElement("div");
    item.className = "toast " + type;
    item.textContent = message;
    region.append(item);
    setTimeout(() => item.remove(), 3500);
  }

  function today() {
    const d = new Date();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0")
    ].join("-");
  }

  function typeLabel(type) {
    return ({
      special_amount: "Nominal khusus",
      discount: "Diskon nominal",
      scholarship: "Beasiswa nominal",
      discount_percentage: "Diskon persentase",
      scholarship_percentage: "Beasiswa persentase",
      exemption: "Pembebasan proporsional"
    })[type] || type;
  }

  function amountLabel(item) {
    const standard = Number(item.standard_amount || 0);
    const value = Number(item.concession_value || 0);

    if (item.concession_type === "exemption") {
      return "Pembebasan 100% selama masa berlaku";
    }

    if (item.concession_type === "special_amount") {
      return `Nominal akhir bulanan ${rupiah(value)}`;
    }

    if (
      ["discount_percentage", "scholarship_percentage"]
        .includes(item.concession_type)
    ) {
      return `${value}% dari ${rupiah(standard)}`;
    }

    return `${rupiah(value)} potongan bulanan`;
  }

  async function getContext() {
    const shared = await window.SPS_CORE.getContext();

    if (!["admin", "pimpinan"].includes(shared.role)) {
      throw new Error("Akses halaman keringanan tidak diizinkan.");
    }

    ctx = {
      userId: shared.userId,
      institutionId: shared.institutionId,
      role: shared.role
    };

    return ctx;
  }

  function setNavigation() {
    document.querySelectorAll("#mainNav [data-page]")
      .forEach(el => el.classList.toggle(
        "active",
        el.dataset.page === "concessions"
      ));

    if ($("#breadcrumbPage")) {
      $("#breadcrumbPage").textContent = "Daftar Keringanan";
    }

    $("#sidebar")?.classList.remove("open");
    $(".mobile-overlay")?.classList.remove("active");
  }

  function heading() {
    return `
      <div class="page-heading">
        <div>
          <span class="eyebrow muted">PENGELOLAAN PEMBAYARAN</span>
          <h1>Daftar Keringanan</h1>
          <p>Kelola dan pantau aturan keringanan pembayaran santri.</p>
        </div>
        <div class="heading-actions">
          ${ctx?.role === "admin" ? `
            <button class="btn btn-primary" data-sc-add>
              ＋ Tambah Keringanan
            </button>
          ` : ""}
        </div>
      </div>`;
  }

  function loadingPage() {
    const page = $("#pageContent");
    if (!page) return;

    page.innerHTML = heading() + `
      <section class="panel sc-page-state">
        <span class="stf-spinner"></span>
        <b>Memuat daftar keringanan...</b>
        <small>Mengambil data terbaru dari Supabase.</small>
      </section>`;
  }

  function errorPage(message) {
    const page = $("#pageContent");
    if (!page) return;

    page.innerHTML = heading() + `
      <section class="panel sc-page-state">
        <b>Daftar keringanan gagal dimuat.</b>
        <p>${esc(message)}</p>
        <button class="btn btn-primary" data-sc-retry>
          Coba lagi
        </button>
      </section>`;
  }

async function load() {
  if (loading) return;

  loading = true;
  loadingPage();

  try {
      await getContext();

      const [rules, studentResult, typeResult] = await Promise.all([
        db.from("student_payment_concessions")
          .select(`
            id,student_id,payment_type_id,concession_type,
            concession_value,reason,valid_from,valid_until,
            is_active,created_at,created_by,approved_by
          `)
          .eq("institution_id", ctx.institutionId)
          .order("created_at", { ascending: false }),

        db.from("students")
          .select("id,full_name,student_code,status")
          .eq("institution_id", ctx.institutionId)
          .order("full_name"),

        db.from("payment_types")
          .select("id,name,amount,is_active")
          .eq("institution_id", ctx.institutionId)
          .order("name")
      ]);

      if (rules.error) throw rules.error;
      if (studentResult.error) throw studentResult.error;
      if (typeResult.error) throw typeResult.error;

      students = studentResult.data || [];
      paymentTypes = typeResult.data || [];

      const studentMap = Object.fromEntries(
        students.map(s => [s.id, s])
      );

      const typeMap = Object.fromEntries(
        paymentTypes.map(t => [t.id, t])
      );

      rows = (rules.data || []).map(item => ({
        ...item,
        student: studentMap[item.student_id] || {},
        payment: typeMap[item.payment_type_id] || {}
      }));

      render();
        } catch (error) {
      console.error("Daftar keringanan:", error);
      errorPage(error.message || "Terjadi kesalahan.");
    } finally {
      loading = false;
    }
  }

  function render() {
    const page = $("#pageContent");
    if (!page) return;

    const active = rows.filter(x => x.is_active).length;
    const inactive = rows.length - active;

    const filtered = rows.filter(item => {
      const haystack = [
        item.student.full_name,
        item.student.student_code,
        item.payment.name,
        item.reason,
        typeLabel(item.concession_type)
      ].join(" ").toLowerCase();

      const matchesSearch = haystack.includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" ||
        (filter === "active" && item.is_active) ||
        (filter === "inactive" && !item.is_active);

      return matchesSearch && matchesFilter;
    });

    const cards = filtered.length ? filtered.map(item => `
      <article class="sc-master-card">
        <div class="sc-master-top">
          <div>
            <h3>${esc(item.student.full_name || "Santri tidak ditemukan")}</h3>
            <small>
              ${esc(item.student.student_code || "—")}
            </small>
          </div>
          <span class="sc-status ${item.is_active ? "active" : "inactive"}">
            ${item.is_active ? "Aktif" : "Nonaktif"}
          </span>
        </div>

        <div class="sc-master-payment">
          <span>Jenis pembayaran</span>
          <b>${esc(item.payment.name || "—")}</b>
        </div>

        <div class="sc-master-value">
          <small>${esc(typeLabel(item.concession_type))}</small>
          <b>${esc(amountLabel(item))}</b>
        </div>

        <p>${esc(item.reason)}</p>

        <div class="sc-master-dates">
          <span>Mulai: ${esc(item.valid_from)}</span>
          <span>
            Akhir: ${esc(item.valid_until || "Tidak terbatas")}
          </span>
        </div>

        ${ctx.role === "admin" && item.is_active ? `
          <button class="btn btn-secondary sc-deactivate"
            data-sc-deactivate="${esc(item.id)}">
            Nonaktifkan aturan
          </button>
        ` : ""}
      </article>
    `).join("") : `
      <div class="sc-empty">
        <b>Belum ada data keringanan yang sesuai.</b>
        <p>Silakan ubah pencarian atau tambahkan aturan baru.</p>
      </div>`;

    page.innerHTML = heading() + `
      <div class="sc-summary">
        <article>
          <small>Total aturan</small>
          <b>${rows.length}</b>
        </article>
        <article>
          <small>Aturan aktif</small>
          <b>${active}</b>
        </article>
        <article>
          <small>Aturan nonaktif</small>
          <b>${inactive}</b>
        </article>
      </div>

      <section class="sc-master-toolbar">
        <input id="scSearch" type="search"
          placeholder="Cari nama santri, pembayaran, atau alasan..."
          value="${esc(search)}">

        <select id="scFilter">
          <option value="all" ${filter === "all" ? "selected" : ""}>Semua status</option>
          <option value="active" ${filter === "active" ? "selected" : ""}>Aktif</option>
          <option value="inactive" ${filter === "inactive" ? "selected" : ""}>Nonaktif</option>
        </select>
      </section>

      <div class="sc-master-grid">${cards}</div>`;
  }

  function openForm(studentId = "") {
    if (ctx?.role !== "admin") {
      toast("Hanya Admin yang dapat menambahkan keringanan.", "error");
      return;
    }

    const modal = document.createElement("div");
    modal.id = "scModal";
    modal.className = "sc-modal";

    const selectedStudent = students.find(s => s.id === studentId);

    modal.innerHTML = `
      <section class="sc-dialog">
        <div class="sc-heading">
          <div>
            <span class="eyebrow muted">FORMULIR ADMIN</span>
            <h2>Tambah Keringanan</h2>
            <p>Masukkan aturan keringanan santri.</p>
          </div>
          <button class="icon-btn" data-sc-close>×</button>
        </div>

        <form id="scForm">
          <label class="sc-field">
            <span>Santri *</span>
            <select name="student_id" required>
              <option value="">Pilih santri</option>
              ${students.map(s => `
                <option value="${esc(s.id)}"
                  ${s.id === studentId ? "selected" : ""}>
                  ${esc(s.full_name)} — ${esc(s.student_code)}
                </option>
              `).join("")}
            </select>
          </label>

          <label class="sc-field">
            <span>Jenis pembayaran *</span>
            <select name="payment_type_id" id="scPaymentType" required>
              <option value="">Pilih pembayaran</option>
              ${paymentTypes.filter(t => t.is_active).map(t => `
                <option value="${esc(t.id)}"
                  data-amount="${Number(t.amount)}">
                  ${esc(t.name)} — ${rupiah(t.amount)}
                </option>
              `).join("")}
            </select>
          </label>

          <label class="sc-field">
            <span>Jenis keringanan *</span>
            <select name="concession_type" id="scType" required>
              <option value="">Pilih jenis keringanan</option>
              <option value="special_amount">Nominal khusus</option>
              <option value="discount">Diskon nominal</option>
              <option value="scholarship">Beasiswa nominal</option>
              <option value="discount_percentage">Diskon persentase</option>
              <option value="scholarship_percentage">Beasiswa persentase</option>
              <option value="exemption">Pembebasan proporsional</option>
            </select>
          </label>

          <label class="sc-field">
            <span id="scValueLabel">Nominal keringanan *</span>
            <input type="number" name="concession_value"
              id="scValue" min="0" step="0.01" required>
            <small id="scValueHelp">
              Pilih jenis pembayaran dan keringanan.
            </small>
          </label>

          <label class="sc-field">
            <span>Alasan keringanan *</span>
            <textarea name="reason" required minlength="3"
              maxlength="1000" rows="3"></textarea>
          </label>

          <div class="sc-grid">
            <label class="sc-field">
              <span>Berlaku mulai *</span>
              <input type="date" name="valid_from"
                value="${today()}" required>
            </label>
            <label class="sc-field">
              <span>Berlaku sampai</span>
              <input type="date" name="valid_until">
            </label>
          </div>

          <div class="sc-info">
            Perhitungan sebagian bulan dilakukan secara proporsional
            berdasarkan hari kalender. Snapshot tagihan lama tidak berubah.
          </div>

          <button class="btn btn-primary sc-submit" type="submit">
            Simpan aturan keringanan
          </button>
        </form>
      </section>
    `;

    document.body.append(modal);
    updateValueHelp();
  }

  function updateValueHelp() {
    const type = $("#scType");
    const payment = $("#scPaymentType");
    const value = $("#scValue");
    const label = $("#scValueLabel");
    const help = $("#scValueHelp");

    if (!type || !payment || !value) return;

    const standard = Number(
      payment.selectedOptions[0]?.dataset.amount || 0
    );

    const kind = type.value;

    value.disabled = kind === "exemption";
    value.required = kind !== "exemption";
    value.removeAttribute("max");

    if (kind === "exemption") {
      value.value = "0";
      label.textContent = "Nominal";
      help.textContent = "Pembebasan dihitung sesuai hari berlaku.";
    } else if (kind === "special_amount") {
      value.value = "";
      value.max = String(standard);
      label.textContent = "Nominal akhir bulanan *";
      help.textContent = `Maksimal ${rupiah(standard)}.`;
    } else if (["discount", "scholarship"].includes(kind)) {
      value.value = "";
      value.max = String(Math.max(0, standard - 1));
      label.textContent = "Potongan nominal bulanan *";
      help.textContent = `Maksimal kurang dari ${rupiah(standard)}.`;
    } else if (
      ["discount_percentage", "scholarship_percentage"].includes(kind)
    ) {
      value.value = "";
      value.max = "100";
      label.textContent = "Persentase keringanan *";
      help.textContent = "Masukkan nilai lebih dari 0 sampai 100%.";
    } else {
      value.value = "";
      label.textContent = "Nominal keringanan *";
      help.textContent = "Pilih jenis keringanan.";
    }
  }

  async function saveForm(form) {
    if (busy || ctx?.role !== "admin") return;

    const data = new FormData(form);

    const studentId = data.get("student_id");
    const paymentTypeId = data.get("payment_type_id");
    const kind = data.get("concession_type");
    const value = kind === "exemption"
      ? 0
      : Number(data.get("concession_value"));

    const reason = String(data.get("reason") || "").trim();
    const validFrom = data.get("valid_from");
    const validUntil = data.get("valid_until") || null;

    const payment = paymentTypes.find(x => x.id === paymentTypeId);

    if (!students.some(x => x.id === studentId) || !payment) {
      toast("Santri atau jenis pembayaran tidak valid.", "error");
      return;
    }

    const standard = Number(payment.amount);

    if (kind === "special_amount" &&
        !(value > 0 && value <= standard)) {
      toast("Nominal khusus tidak valid.", "error");
      return;
    }

    if (["discount", "scholarship"].includes(kind) &&
        !(value > 0 && value < standard)) {
      toast("Nominal potongan tidak valid.", "error");
      return;
    }

    if (
      ["discount_percentage", "scholarship_percentage"].includes(kind) &&
      !(value > 0 && value <= 100)
    ) {
      toast("Persentase harus lebih dari 0 dan maksimal 100%.", "error");
      return;
    }

    if (!kind || !validFrom || reason.length < 3) {
      toast("Lengkapi formulir terlebih dahulu.", "error");
      return;
    }

    if (validUntil && validUntil < validFrom) {
      toast("Tanggal akhir tidak boleh lebih awal.", "error");
      return;
    }

    const duplicate = rows.some(x =>
      x.is_active &&
      x.student_id === studentId &&
      x.payment_type_id === paymentTypeId &&
      x.valid_from <= (validUntil || "9999-12-31") &&
      (x.valid_until || "9999-12-31") >= validFrom
    );

    if (duplicate) {
      toast("Masa berlaku bertumpang tindih dengan aturan aktif lain.", "error");
      return;
    }

    busy = true;
    const button = $(".sc-submit");
    if (button) {
      button.disabled = true;
      button.textContent = "Menyimpan...";
    }

    try {
      const { error } = await db
        .from("student_payment_concessions")
        .insert({
          institution_id: ctx.institutionId,
          student_id: studentId,
          payment_type_id: paymentTypeId,
          concession_type: kind,
          concession_value: value,
          reason,
          valid_from: validFrom,
          valid_until: validUntil,
          is_active: true,
          approved_by: ctx.userId
        });

      if (error) throw error;

      toast("Aturan keringanan berhasil disimpan.");
      $("#scModal")?.remove();
      await load();
      await refreshStudentDetail();
    } catch (error) {
      console.error("Simpan keringanan:", error);
      toast(error.message || "Keringanan gagal disimpan.", "error");
      if (button) {
        button.disabled = false;
        button.textContent = "Simpan aturan keringanan";
      }
    } finally {
      busy = false;
    }
  }

  async function deactivate(id) {
    if (busy || ctx?.role !== "admin") return;
    if (!confirm("Nonaktifkan aturan keringanan ini?")) return;

    busy = true;

    try {
      const { error } = await db
        .from("student_payment_concessions")
        .update({ is_active: false })
        .eq("id", id)
        .eq("institution_id", ctx.institutionId);

      if (error) throw error;

      toast("Aturan keringanan berhasil dinonaktifkan.");
      await load();
      await refreshStudentDetail();
    } catch (error) {
      console.error(error);
      toast(error.message || "Gagal menonaktifkan aturan.", "error");
    } finally {
      busy = false;
    }
  }

  async function refreshStudentDetail() {
    const sheet = $("#dbsSheet");
    if (sheet?.dataset.studentId) {
      sheet.dataset.scLoaded = "";
      await addStudentDetail(sheet);
    }
  }

  async function addStudentDetail(sheet) {
    const studentId = sheet?.dataset.studentId;
    if (!studentId || sheet.dataset.scLoaded === "loading") return;

    sheet.dataset.scLoaded = "loading";

    try {
      const { data, error } = await db
        .from("student_payment_concessions")
        .select(`
          id,payment_type_id,concession_type,concession_value,
          reason,valid_from,valid_until,is_active,
          payment_types(name,amount)
        `)
        .eq("institution_id", ctx.institutionId)
        .eq("student_id", studentId)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      if (!document.body.contains(sheet)) return;

      const currentDate = today();

      const active = (data || []).filter(x =>
        x.valid_from <= currentDate &&
        (!x.valid_until || x.valid_until >= currentDate)
      );
      $(".sc-student-section", sheet)?.remove();
      const section = document.createElement("section");
      section.className = "sc-student-section";

      section.innerHTML = `
        <div class="sc-student-heading">
          <div>
            <span class="eyebrow muted">INFORMASI PEMBAYARAN</span>
            <h3>Keringanan Aktif</h3>
          </div>
          ${ctx.role === "admin" ? `
            <button class="btn btn-primary"
              data-sc-open-student="${esc(studentId)}">
              Atur Keringanan
            </button>
          ` : ""}
        </div>

        ${active.length ? active.map(item => `
          <article class="sc-student-item">
            <b>${esc(item.payment_types?.name || "Pembayaran")}</b>
            <strong>${esc(amountLabel({
              ...item,
              standard_amount: item.payment_types?.amount
            }))}</strong>
            <small>${esc(item.reason)}</small>
            <small>
              Berlaku ${esc(item.valid_from)}
              sampai ${esc(item.valid_until || "Tanpa batas akhir")}
            </small>
          </article>
        `).join("") : `
          <div class="dbs-premium-empty">
  <span class="dbs-empty-icon">％</span>
  <b>Belum ada keringanan aktif</b>
  <small>
    Informasi keringanan akan muncul di sini apabila sudah tersedia
    dan sedang berlaku.
  </small>
</div>
        `}
      `;

      const anchor = $('[data-dbs-panel="concessions"]', sheet);
if (anchor) {
  anchor.querySelector(".dbs-concessions-placeholder")?.remove();
  anchor.append(section);
}

      sheet.dataset.scLoaded = "true";
    } catch (error) {
      console.error("Detail keringanan santri:", error);
      sheet.dataset.scLoaded = "error";
    }
  }

async function openStudentForm(studentId) {
  if (ctx?.role !== "admin") return;

  try {
    const [studentResult, paymentResult, ruleResult] =
      await Promise.all([
        db.from("students")
          .select("id,full_name,student_code,status")
          .eq("id", studentId)
          .eq("institution_id", ctx.institutionId)
          .single(),

        db.from("payment_types")
          .select("id,name,amount,is_active")
          .eq("institution_id", ctx.institutionId)
          .eq("is_active", true)
          .order("name"),

        db.from("student_payment_concessions")
          .select(`
            id,student_id,payment_type_id,
            valid_from,valid_until,is_active
          `)
          .eq("institution_id", ctx.institutionId)
      ]);

    if (studentResult.error) throw studentResult.error;
    if (paymentResult.error) throw paymentResult.error;
    if (ruleResult.error) throw ruleResult.error;

    students = [
      ...students.filter(x => x.id !== studentId),
      studentResult.data
    ];

    paymentTypes = paymentResult.data || [];
    rows = ruleResult.data || [];

    if (!paymentTypes.length) {
      toast("Belum ada jenis pembayaran aktif.", "error");
      return;
    }

    openForm(studentId);

  } catch (error) {
    console.error("Form keringanan santri:", error);
    toast(
      error.message || "Formulir gagal dibuka.",
      "error"
    );
  }
}


async function prepareForm() {
  if (ctx?.role !== "admin") {
    toast("Hanya Admin yang dapat menambahkan keringanan.", "error");
    return;
  }

  try {
    const [studentResult, paymentResult, ruleResult] =
      await Promise.all([
        db.from("students")
          .select("id,full_name,student_code,status")
          .eq("institution_id", ctx.institutionId)
          .eq("status", "aktif")
          .order("full_name"),

        db.from("payment_types")
          .select("id,name,amount,is_active")
          .eq("institution_id", ctx.institutionId)
          .eq("is_active", true)
          .order("name"),

        db.from("student_payment_concessions")
          .select(`
            id,student_id,payment_type_id,
            valid_from,valid_until,is_active
          `)
          .eq("institution_id", ctx.institutionId)
      ]);

    if (studentResult.error) throw studentResult.error;
    if (paymentResult.error) throw paymentResult.error;
    if (ruleResult.error) throw ruleResult.error;

    students = studentResult.data || [];
    paymentTypes = paymentResult.data || [];

    rows = ruleResult.data || [];

    if (!students.length) {
      toast("Belum ada santri aktif.", "error");
      return;
    }

    if (!paymentTypes.length) {
      toast("Belum ada jenis pembayaran aktif.", "error");
      return;
    }

    openForm();

  } catch (error) {
    console.error("Persiapan formulir:", error);
    toast(
      error.message || "Data formulir gagal dimuat.",
      "error"
    );
  }
}


  async function onPage() {
    search = "";
    filter = "all";
    setNavigation();
    await load();
  }

  document.addEventListener("sps:restore-page", event => {
    if (event.detail?.page === "concessions") {
      onPage();
    }
  });

  document.addEventListener("click", async event => {
    const add = event.target.closest("[data-sc-add]");
    if (add) {
      await prepareForm();
      return;
    }

    const openStudent = event.target.closest("[data-sc-open-student]");
    if (openStudent) {
      await openStudentForm(openStudent.dataset.scOpenStudent);
      return;
    }

    const deactivateButton = event.target.closest("[data-sc-deactivate]");
    if (deactivateButton) {
      await deactivate(deactivateButton.dataset.scDeactivate);
      return;
    }

    if (event.target.closest("[data-sc-close]") ||
        event.target.id === "scModal") {
      $("#scModal")?.remove();
      return;
    }

    if (event.target.closest("[data-sc-retry]")) {
      await load();
    }
  });

  document.addEventListener("change", event => {
    if (event.target.id === "scType" ||
        event.target.id === "scPaymentType") {
      updateValueHelp();
    }

    if (event.target.id === "scFilter") {
      filter = event.target.value;
      render();
    }
  });

  document.addEventListener("input", event => {
    if (event.target.id === "scSearch") {
      search = event.target.value;
      render();
      const input = $("#scSearch");
      if (input) {
        input.focus();
        input.setSelectionRange(search.length, search.length);
      }
    }
  });

  document.addEventListener("submit", event => {
    if (event.target.id !== "scForm") return;
    event.preventDefault();
    saveForm(event.target);
  });

  const observer = new MutationObserver(() => {
    const sheet = $("#dbsSheet");
    if (!sheet || !ctx || sheet.dataset.scLoaded) return;
    addStudentDetail(sheet);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
(async () => {
  try {
    await getContext();

    const sheet = $("#dbsSheet");

    if (sheet) {
      await addStudentDetail(sheet);
    }
  } catch (error) {
    console.warn(
      "Konteks keringanan belum tersedia:",
      error
    );
  }
})();
  db.auth.onAuthStateChange(() => {
    ctx = null;
    rows = [];
    students = [];
    paymentTypes = [];
  });

  console.info("Modul Daftar Keringanan SPS siap.");
})();
