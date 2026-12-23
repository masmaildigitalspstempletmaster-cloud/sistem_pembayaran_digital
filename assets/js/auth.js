(() => {
  "use strict";

  const cfg = window.SUPABASE_CONFIG;
  if (!window.supabase || !cfg || !window.SPS_CORE?.db) {
    document.body.classList.remove("sps-auth-booting");
    console.error("Supabase SDK/config tidak tersedia.");
    return;
  }

const db = window.SPS_CORE.db;
const expectedRole = window.SPS_ACCESS_ROLE;

// Halaman login boleh dibuka tanpa memilih role.
// Pemeriksaan role tetap dilakukan ketika pengguna menekan tombol Masuk.
const $ = (selector, root = document) => root.querySelector(selector);
  const LAST_PAGE_KEY = "sps_last_page";
  const RECOVERY_SESSION_KEY = "sps_recovery_session_user";
  let member = null;
  let institution = null;
  let busy = false;
  let recoveryMode = false;

  const roleNames = {
    admin: "Admin",
    pimpinan: "Pimpinan / Pengawas",
    petugas: "Petugas Pembayaran",
  };

  const allowedPages = {
    admin: [
      "dashboard",
      "students",
      "staff",
      "paymentTypes",
      "concessions",
      "bills",
      "transactions",
      "paymentHistory",
      "finance",
      "reports",
      "settings",
      "audit",
    ],
    pimpinan: [
      "dashboard",
      "students",
      "concessions",
      "staff",
      "bills",
      "transactions",
      "paymentHistory",
      "finance",
      "reports",
      "audit",
    ],
    petugas: [
      "dashboard",
      "students",
      "transactions",
      "paymentEntry",
      "paymentHistory",
    ],
  };

  function finishBoot() {
    document.body.classList.remove("sps-auth-booting");
  }

  function status(message, type = "info") {
    let el = $("#authStatus");
    if (!el) {
      el = document.createElement("div");
      el.id = "authStatus";
      el.className = "auth-status";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      const anchor = $("#loginForm") || $("#loginScreen .login-form-wrap");
      anchor?.insertAdjacentElement("afterend", el);
    }
    el.textContent = message;
    el.dataset.type = type;
    el.classList.add("is-visible");
  }

  function clearStatus() {
    const el = $("#authStatus");
    if (el) {
      el.textContent = "";
      el.classList.remove("is-visible");
    }
  }

  function setBusy(value, button = $('#loginForm button[type="submit"]')) {
    busy = value;
    if (!button) return;
    if (button.dataset.original === undefined)
      button.dataset.original = button.innerHTML;
    button.disabled = value;
    button.innerHTML = value
      ? 'Memproses <span class="auth-spinner"></span>'
      : button.dataset.original;
  }

function injectRecoveryStyles() {
  if ($("#spsRecoveryStyles")) return;

  const style = document.createElement("style");
  style.id = "spsRecoveryStyles";

  style.textContent = `
    .sps-recovery-screen {
      width: min(100%, 440px);
      margin: 0 auto;
      animation: spsRecoveryIn .25s ease;
    }

    .sps-recovery-screen[hidden],
    .login-form-wrap[hidden] {
      display: none !important;
    }

    @keyframes spsRecoveryIn {
      from {
        opacity: 0;
        transform: translateY(10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .sps-recovery-brand {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 38px;
      color: #10243a;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 1px;
    }

    .sps-recovery-brand b {
      font-weight: 500;
      opacity: .72;
    }

    .sps-recovery-brand-mark {
      width: 36px;
      height: 36px;
      display: grid;
      place-items: center;
      border-radius: 11px;
      background: #d5aa55;
      color: #10243a;
      font-size: 19px;
    }

    .sps-recovery-eyebrow {
      color: #247a69;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.5px;
    }

    .sps-recovery-screen > h2 {
      margin: 9px 0;
      color: #172b3e;
      font-size: clamp(26px, 4vw, 32px);
      letter-spacing: -1px;
    }

    .sps-recovery-subtitle {
      margin-bottom: 24px;
      color: #758394;
      font-size: 13px;
      line-height: 1.7;
    }

    .sps-recovery-panel {
      margin-top: 0;
      padding: 22px;
      border: 1px solid #e2e9ed;
      border-radius: 17px;
      background: #fff;
      box-shadow: 0 12px 32px rgba(16,36,58,.07);
    }

    .sps-recovery-panel[hidden],
    .sps-recovery-panel form[hidden],
    .sps-recovery-result[hidden] {
      display: none !important;
    }

    .sps-recovery-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 12px;
    }

    .sps-recovery-head h3 {
      margin: 0;
      color: #172f46;
      font-size: 17px;
    }

    .sps-recovery-close {
      border: 0;
      background: transparent;
      color: #64748b;
      font-size: 24px;
      cursor: pointer;
    }

    .sps-recovery-panel p {
      margin: 8px 0 15px;
      color: #64748b;
      font-size: 12px;
      line-height: 1.7;
    }

    .sps-recovery-panel label {
      display: block;
      margin: 12px 0 7px;
      color: #34485a;
      font-size: 12px;
      font-weight: 700;
    }

    .sps-recovery-panel input {
      width: 100%;
      min-height: 49px;
      box-sizing: border-box;
      margin-bottom: 9px;
      padding: 12px 14px;
      border: 1px solid #dfe6eb;
      border-radius: 11px;
      background: #fbfcfd;
      font-size: 13px;
    }

    .sps-recovery-panel input:focus {
      border-color: #247a69;
      outline: none;
      background: #fff;
      box-shadow: 0 0 0 3px rgba(36,122,105,.1);
    }

    .sps-recovery-panel .btn {
      min-height: 49px;
      margin-top: 12px;
      border-radius: 11px;
    }

    .sps-recovery-back {
      display: block;
      margin: 17px auto 0;
      padding: 7px;
      border: 0;
      background: transparent;
      color: #247a69;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }

    .sps-recovery-back:hover {
      text-decoration: underline;
    }

    .sps-recovery-result {
      margin-top: 14px;
      padding: 13px;
      border-radius: 11px;
      background: #eef6ff;
      color: #24527a;
      font-size: 12px;
      line-height: 1.7;
      overflow-wrap: anywhere;
    }

    .sps-recovery-result[data-type="error"] {
      background: #fff0f0;
      color: #a63c45;
    }

    .sps-recovery-result[data-type="success"] {
      background: #e8f4f0;
      color: #176553;
    }

    .sps-recovered-username {
      display: block;
      margin-top: 9px;
      padding: 12px;
      border-radius: 9px;
      background: #fff;
      color: #173d5b;
      font-size: 18px;
      letter-spacing: .4px;
      text-align: center;
    }

    @media (max-width: 760px) {
      .sps-recovery-screen {
        width: 100%;
        max-width: 470px;
      }

      .sps-recovery-brand {
        margin-bottom: 34px;
      }

      .sps-recovery-panel {
        padding: 20px;
      }
    }
  `;

  document.head.append(style);
}

function ensureRecoveryUI() {
  const form = $("#loginForm");
  const loginWrap = $("#loginScreen .login-form-wrap");

  if (!form || !loginWrap || $("#spsRecoveryScreen")) return;

  injectRecoveryStyles();

  const links = document.createElement("div");
  links.id = "spsRecoveryLinks";
  links.className = "sps-recovery-links";

  links.innerHTML = `
    <button type="button" data-recovery-open="username">
      Lupa username?
    </button>
    <span aria-hidden="true">·</span>
    <button type="button" data-recovery-open="password">
      Lupa password?
    </button>
  `;

  form.insertAdjacentElement("afterend", links);

  const screen = document.createElement("section");
  screen.id = "spsRecoveryScreen";
  screen.className = "sps-recovery-screen";
  screen.hidden = true;

  screen.innerHTML = `
    <div class="sps-recovery-brand">
      <span class="sps-recovery-brand-mark">M</span>
      <span>MAS MAIL <b>DIGITAL</b></span>
    </div>

    <span class="sps-recovery-eyebrow">
      PUSAT BANTUAN AKUN
    </span>

    <h2>Pemulihan akun SPS</h2>

    <p class="sps-recovery-subtitle">
      Ikuti langkah pemulihan akun untuk mendapatkan kembali
      akses ke Sistem Pembayaran Santri.
    </p>
  `;

  const panel = document.createElement("section");
  panel.id = "spsRecoveryPanel";
  panel.className = "sps-recovery-panel";
  panel.setAttribute("aria-live", "polite");

  panel.innerHTML = `
    <div class="sps-recovery-head">
      <h3 id="spsRecoveryTitle">Pemulihan akun</h3>
      <button
        type="button"
        class="sps-recovery-close"
        data-recovery-close
        aria-label="Kembali ke login"
      >×</button>
    </div>

    <form id="spsForgotUsernameForm" hidden>
      <p>
        Masukkan email yang terdaftar pada akun SPS.
        Kami akan mengirim kode verifikasi ke email tersebut.
      </p>

      <label for="spsRecoveryEmail">Email terdaftar</label>
      <input
        id="spsRecoveryEmail"
        name="email"
        type="email"
        autocomplete="email"
        required
        maxlength="254"
        placeholder="nama@email.com"
      >

      <button class="btn btn-primary btn-block" type="submit">
        Kirim kode verifikasi
      </button>
    </form>

    <form id="spsVerifyUsernameForm" hidden>
      <p>
        Masukkan kode verifikasi yang dikirim ke email.
        Setelah berhasil, username akun akan ditampilkan.
      </p>

      <label for="spsRecoveryOtp">Kode verifikasi email</label>
      <input
        id="spsRecoveryOtp"
        name="token"
        inputmode="numeric"
        autocomplete="one-time-code"
        required
        minlength="6"
        maxlength="8"
        placeholder="Kode dari email"
      >

      <button class="btn btn-primary btn-block" type="submit">
        Verifikasi dan lihat username
      </button>
    </form>

    <form id="spsForgotPasswordForm" hidden>
      <p>
        Masukkan email yang terdaftar.
        Tautan untuk membuat password baru akan dikirim ke email tersebut.
      </p>

      <label for="spsPasswordEmail">Email terdaftar</label>
      <input
        id="spsPasswordEmail"
        name="email"
        type="email"
        autocomplete="email"
        required
        maxlength="254"
        placeholder="nama@email.com"
      >

      <button class="btn btn-primary btn-block" type="submit">
        Kirim tautan reset password
      </button>
    </form>

    <form id="spsNewPasswordForm" hidden>
      <p>
        Buat password baru untuk akun SPS Anda.
      </p>

      <label for="spsNewPassword">Password baru</label>

<div class="password-wrap">
  <input
    id="spsNewPassword"
    name="password"
    type="password"
    autocomplete="new-password"
    required
    minlength="8"
    maxlength="72"
    placeholder="Minimal 8 karakter"
  >

  <button
    type="button"
    class="password-toggle"
    data-password-toggle
    data-target="spsNewPassword"
    aria-label="Tampilkan password"
    aria-pressed="false"
  >◉</button>
</div>

<label for="spsConfirmPassword">Ulangi password baru</label>

<div class="password-wrap">
  <input
    id="spsConfirmPassword"
    name="confirm_password"
    type="password"
    autocomplete="new-password"
    required
    minlength="8"
    maxlength="72"
    placeholder="Ulangi password baru"
  >

  <button
    type="button"
    class="password-toggle"
    data-password-toggle
    data-target="spsConfirmPassword"
    aria-label="Tampilkan password"
    aria-pressed="false"
  >◉</button>
</div>

      <button class="btn btn-primary btn-block" type="submit">
        Simpan password baru
      </button>
    </form>

    <div
      id="spsRecoveryResult"
      class="sps-recovery-result"
      hidden
    ></div>

    <button
      type="button"
      class="sps-recovery-back"
      data-recovery-close
    >
      ← Kembali ke login
    </button>
  `;

  screen.append(panel);

  const loginPanel = $("#loginScreen .login-panel");
  loginPanel.append(screen);
}

function showRecoveryPanel(mode) {
  ensureRecoveryUI();

  const panel = $("#spsRecoveryPanel");
  const screen = $("#spsRecoveryScreen");
  const loginWrap = $("#loginScreen .login-form-wrap");

  if (!panel || !screen || !loginWrap) return;

  loginWrap.hidden = true;
  screen.hidden = false;
  panel.hidden = false;

  [
    "#spsForgotUsernameForm",
    "#spsVerifyUsernameForm",
    "#spsForgotPasswordForm",
    "#spsNewPasswordForm",
    "#spsRecoveryResult",
  ].forEach((selector) => {
    const el = $(selector);
    if (el) el.hidden = true;
  });

  clearRecoveryResult();
  clearStatus();

  if (mode === "username") {
    $("#spsRecoveryTitle").textContent = "Lupa username";
    $("#spsForgotUsernameForm").hidden = false;
  } else if (mode === "password") {
    $("#spsRecoveryTitle").textContent = "Lupa password";
    $("#spsForgotPasswordForm").hidden = false;
  } else if (mode === "verify-username") {
    $("#spsRecoveryTitle").textContent = "Verifikasi email";
    $("#spsVerifyUsernameForm").hidden = false;
  } else if (mode === "new-password") {
    $("#spsRecoveryTitle").textContent = "Buat password baru";
    $("#spsNewPasswordForm").hidden = false;
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function hideRecoveryPanel() {
  const screen = $("#spsRecoveryScreen");
  const loginWrap = $("#loginScreen .login-form-wrap");

  if (screen) screen.hidden = true;
  if (loginWrap) loginWrap.hidden = false;

  clearStatus();
}

  function clearRecoveryResult() {
    const result = $("#spsRecoveryResult");
    if (result) {
      result.replaceChildren();
      result.hidden = true;
    }
  }

  function recoveryResult(message, type = "info") {
    const result = $("#spsRecoveryResult");
    if (!result) return;
    result.textContent = message;
    result.dataset.type = type;
    result.hidden = false;
  }

  function saveRecoverySessionUser(userId) {
    if (!userId) return;

    try {
      sessionStorage.setItem(RECOVERY_SESSION_KEY, userId);
    } catch (error) {
      console.warn("Penanda sesi pemulihan tidak dapat disimpan:", error);
    }
  }

  function getRecoverySessionUser() {
    try {
      return sessionStorage.getItem(RECOVERY_SESSION_KEY);
    } catch (error) {
      return null;
    }
  }

  function clearRecoverySessionUser() {
    try {
      sessionStorage.removeItem(RECOVERY_SESSION_KEY);
    } catch (error) {
      console.warn("Penanda sesi pemulihan tidak dapat dihapus:", error);
    }
  }

  function showInvalidRecoveryLink() {
    recoveryMode = false;
    clearRecoverySessionUser();

    showRecoveryPanel("password");

    const forgotForm = $("#spsForgotPasswordForm");
    if (forgotForm) forgotForm.hidden = true;

    const title = $("#spsRecoveryTitle");
    if (title) title.textContent = "Tautan pemulihan tidak berlaku";

    recoveryResult(
      "Tautan pemulihan sudah digunakan, tidak valid, atau telah kedaluwarsa. Silakan kembali ke halaman login dan minta tautan pemulihan yang baru.",
      "error"
    );

    const url = new URL(window.location.href);
    url.searchParams.delete("sps_recovery");
    url.hash = "";

    window.history.replaceState(
      {},
      document.title,
      url.pathname + url.search
    );
  }

  function prepareForm() {
    const label = $('label[for="username"]');
    const input = $("#username");
    if (label) label.textContent = "Username";
    if (input) {
      input.type = "text";
      input.name = "username";
      input.autocomplete = "username";
      input.inputMode = "text";
      input.placeholder = "Masukkan username";
      input.maxLength = 30;
      input.removeAttribute("pattern");
    }
    const button = $('#loginForm button[type="submit"]');
    if (button) button.dataset.original = button.innerHTML;
    ensureRecoveryUI();
  }


  function saveLastPage(page) {
    if (!member || !allowedPages[member.role]?.includes(page)) {
      return;
    }

    // Samakan nama halaman transaksi.
    if (page === "transactions") {
      page = "paymentHistory";
    }

    try {
      sessionStorage.setItem(LAST_PAGE_KEY, page);
    } catch (error) {
      console.warn("Gagal menyimpan halaman terakhir:", error);
    }

    // Simpan juga ke URL agar bisa dipulihkan saat refresh.
    const url = new URL(window.location.href);
    url.searchParams.set("halaman", page);

    window.history.replaceState(
      window.history.state,
      document.title,
      url.pathname + url.search + url.hash
    );
  }


  function applyIdentity() {
    if (!member || !institution) return;
    const name = member.full_name || member.username || "Pengguna";
    const role = roleNames[member.role] || member.role;
    ["#userName", "#topUserName"].forEach((selector) => {
      const el = $(selector);
      if (el) el.textContent = name;
    });
    ["#userRole", "#topUserRole"].forEach((selector) => {
      const el = $(selector);
      if (el) el.textContent = role;
    });
    const institutionName = $("#institutionName");
    if (institutionName)
      institutionName.textContent = institution.name || "Lembaga";
    document
      .querySelectorAll(".profile-mini .avatar, .top-user .avatar")
      .forEach((el) => {
        el.textContent = name
          .split(/\s+/)
          .slice(0, 2)
          .map((x) => x[0] || "")
          .join("")
          .toUpperCase();
      });
    const footer = $(".app-footer span:last-child");
    if (footer)
      footer.textContent = "Sesi Supabase aktif · Modul data terintegrasi";
  }

  function roleMenu() {
    if (!member) return;
    const allowed = allowedPages[member.role] || [];
    document.querySelectorAll("#mainNav [data-page]").forEach((el) => {
      el.hidden = !allowed.includes(el.dataset.page);
    });
  }

  function enterApp() {
    if (!member || !institution) {
      status("Identitas pengguna belum tersedia.", "error");
      return;
    }
    if (!window.SPS_APP || typeof window.SPS_APP.enter !== "function") {
      status("Pemuat aplikasi belum siap. Muat ulang halaman.", "error");
      return;
    }
    $("#toastRegion")?.replaceChildren();
    $("#loginScreen")?.classList.add("hidden");
    $("#appShell")?.classList.remove("hidden");
    window.SPS_APP.enter(member.role);
    applyIdentity();
    roleMenu();
    finishBoot();
  }

  async function loadMember(user) {
    const { data: memberships, error: membershipError } = await db
      .from("memberships")
      .select("id,institution_id,user_id,full_name,username,role,is_active")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .limit(2);

    if (membershipError) throw membershipError;
    if (!memberships || memberships.length !== 1) {
      await db.auth.signOut({
  scope: "local"
});
      throw new Error(
        "Keanggotaan lembaga aktif tidak ditemukan atau tidak valid. Hubungi administrator."
      );
    }
    const membership = memberships[0];
    if (membership.role !== expectedRole) {
  await db.auth.signOut({ scope: "local" });

  throw new Error(
    `Halaman ini khusus untuk ${expectedRole}. ` +
    `Akun yang digunakan memiliki akses ${membership.role}.`
  );
}
    if (!["admin", "pimpinan", "petugas"].includes(membership.role)) {
      await db.auth.signOut({
  scope: "local"
});
      throw new Error("Role akun tidak dikenali.");
    }
    const { data: institutionData, error: institutionError } = await db
      .from("institutions")
      .select("id,name,address")
      .eq("id", membership.institution_id)
      .single();
    if (institutionError) throw institutionError;
    member = membership;
    institution = institutionData;
  }

  async function login(username, password) {
    const { data, error } = await db.functions.invoke("login-with-username", {
      body: { username: username.trim(), password },
    });
    if (error) {
      let detail = error.message || "Login gagal.";
      try {
        const body = await error.context?.json?.();
        if (body?.error) detail = body.error;
      } catch (_) {}
      throw new Error(detail);
    }
    if (
      !data?.success ||
      !data?.session?.access_token ||
      !data?.session?.refresh_token
    ) {
      throw new Error("Username atau password salah, atau akun tidak aktif.");
    }
    const { data: sessionData, error: sessionError } = await db.auth.setSession(
      {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      }
    );
    if (sessionError) throw sessionError;
    if (!sessionData.user) throw new Error("Data pengguna tidak ditemukan.");
    await loadMember(sessionData.user);
    clearStatus();
    enterApp();
  }

  async function requestUsernameRecovery(form) {
    const email = String(new FormData(form).get("email") || "")
      .trim()
      .toLowerCase();
    if (!email) throw new Error("Masukkan email terdaftar.");
    const { error } = await db.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false },
    });
    if (error) throw error;
    $("#spsForgotUsernameForm").hidden = true;
    showRecoveryPanel("verify-username");
    recoveryResult(
      "Jika email terdaftar pada akun SPS, kode verifikasi telah dikirim. Periksa kotak masuk dan folder spam."
    );
  }


async function verifyUsernameRecovery(form) {
  const email = String($("#spsRecoveryEmail")?.value || "")
    .trim()
    .toLowerCase();

  const token = String(new FormData(form).get("token") || "").trim();

  if (!email || !token) {
    throw new Error("Masukkan email dan kode verifikasi.");
  }

  const { data, error } = await db.auth.verifyOtp({
    email,
    token,
    type: "email",
  });

  if (error) throw error;

  if (!data.user) {
    throw new Error("Verifikasi email belum berhasil.");
  }

  // Ambil seluruh keanggotaan milik pengguna,
  // termasuk akun yang berstatus nonaktif.
  const { data: rows, error: memberError } = await db
    .from("memberships")
    .select("username,is_active")
    .eq("user_id", data.user.id);

  if (memberError) {
    await db.auth.signOut({
  scope: "local"
});
    throw memberError;
  }

  const names = [
    ...new Set(
      (rows || [])
        .map((row) => row.username)
        .filter(Boolean)
    ),
  ];

  await db.auth.signOut({
  scope: "local"
});
  recoveryMode = false;

  $("#spsVerifyUsernameForm").hidden = true;

  const result = $("#spsRecoveryResult");
  if (!result) return;

  result.replaceChildren();

  if (names.length === 1) {
    const lead = document.createElement("p");
    lead.textContent = "Verifikasi email berhasil. Username akun Anda:";

    const username = document.createElement("strong");
    username.className = "sps-recovered-username";
    username.textContent = names[0];

    result.append(lead, username);

    result.dataset.type = "success";
  } else {
    result.textContent =
      "Data akun tidak ditemukan atau tidak memenuhi aturan satu username per akun. Silakan hubungi administrator.";

    result.dataset.type = "error";
  }

  result.hidden = false;
}

  
async function requestPasswordReset(form) {
  const email = String(new FormData(form).get("email") || "")
    .trim()
    .toLowerCase();

  if (!email) {
    throw new Error("Masukkan email terdaftar.");
  }

const redirectTo = new URL(window.location.href);

redirectTo.searchParams.set("akses", expectedRole);
redirectTo.searchParams.set("sps_recovery", "1");

redirectTo.hash = "";

  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: redirectTo.toString(),
  });

  if (error) throw error;

  recoveryResult(
    "Jika email terdaftar pada akun SPS, tautan untuk membuat password baru telah dikirim. Periksa kotak masuk dan folder spam.",
    "success"
  );
}


  async function updateRecoveredPassword(form) {
    const values = new FormData(form);
    const password = String(values.get("password") || "");
    const confirmation = String(values.get("confirm_password") || "");

    if (password.length < 8 || password.length > 72) {
      throw new Error("Password harus terdiri dari 8–72 karakter.");
    }

    if (password !== confirmation) {
      throw new Error("Konfirmasi password tidak sama.");
    }

    if (!recoveryMode) {
      throw new Error(
        "Sesi pemulihan tidak valid. Silakan minta tautan reset password yang baru."
      );
    }

    const { data, error: sessionError } = await db.auth.getSession();

    if (sessionError) throw sessionError;

    const sessionUser = data.session?.user;
    const recoveryUserId = getRecoverySessionUser();

    if (
      !sessionUser ||
      !sessionUser.id ||
      !recoveryUserId ||
      recoveryUserId !== sessionUser.id
    ) {
      throw new Error(
        "Tautan pemulihan sudah digunakan, tidak valid, atau telah kedaluwarsa. Silakan minta tautan baru."
      );
    }

    const { error } = await db.auth.updateUser({ password });

    if (error) throw error;

    clearRecoverySessionUser();
    recoveryMode = false;

    await db.auth.signOut({
  scope: "local"
});

    showRecoveryPanel("password");

    $("#spsNewPasswordForm").hidden = true;

    recoveryResult(
      "Password berhasil diperbarui. Silakan login menggunakan username dan password baru.",
      "success"
    );

    const url = new URL(window.location.href);
    url.searchParams.delete("sps_recovery");
    url.hash = "";

    window.history.replaceState(
      {},
      document.title,
      url.pathname + url.search
    );
  }

  async function handleRecoverySubmit(form, action) {
    const button = $('button[type="submit"]', form);
    setBusy(true, button);
    try {
      await action(form);
    } catch (error) {
      console.error("Pemulihan akun gagal:", error);
      recoveryResult(
        error.message || "Permintaan belum berhasil. Silakan coba lagi.",
        "error"
      );
    } finally {
      setBusy(false, button);
    }
  }

  function closeProfileAndModals() {
    $("#modalBackdrop")?.classList.add("hidden");
    const modalBody = $("#modalBody");
    if (modalBody) modalBody.replaceChildren();
    document.querySelectorAll(".detail-sheet").forEach((el) => el.remove());
  }

  function showLoginScreen() {
    member = null;
    institution = null;
    closeProfileAndModals();
    $("#sidebar")?.classList.remove("open");
    $(".mobile-overlay")?.classList.remove("active");
    $("#appShell")?.classList.add("hidden");
    $("#loginScreen")?.classList.remove("hidden");
    if ($("#username")) $("#username").value = "";
    if ($("#password")) $("#password").value = "";
    setBusy(false);
    clearStatus();
    $("#toastRegion")?.replaceChildren();
    try {
  sessionStorage.removeItem(LAST_PAGE_KEY);

  // Hapus halaman sebelumnya ketika pengguna logout.
  const url = new URL(window.location.href);
  url.searchParams.delete("halaman");

  window.history.replaceState(
    window.history.state,
    document.title,
    url.pathname + url.search + url.hash
  );
} catch (error) {
  console.warn("Gagal membersihkan halaman terakhir:", error);
}
    document.body.style.overflow = "";
  }

  async function logout() {
    const button = document.querySelector('[data-action="logout"]');
    if (button) button.disabled = true;
    try {
      const { error } = await db.auth.signOut({
  scope: "local"
});
      if (error) throw error;
      showLoginScreen();
      status("Kamu berhasil logout dari aplikasi.", "success");
    } catch (error) {
      console.error("Logout gagal:", error);
      if (button) button.disabled = false;
      status(error.message || "Logout gagal. Silakan coba lagi.", "error");
    }
  }

  document.addEventListener(
    "click",
    (event) => {
      if (!member) return;
      const nav = event.target.closest(
        "[data-page], [data-pay-nav], #billsNavigation, #financeNavigation, #reportsNavigation, #auditNavigation"
      );
      if (!nav) return;
      let page = nav.dataset.page || "";
      if (nav.id === "billsNavigation") page = "bills";
      else if (nav.id === "financeNavigation") page = "finance";
      else if (nav.id === "reportsNavigation") page = "reports";
      else if (nav.id === "paymentEntryNavigation") page = "paymentEntry";
      else if (nav.id === "paymentHistoryNavigation") page = "paymentHistory";
      else if (nav.id === "auditNavigation") page = "audit";
      if (page) saveLastPage(page);
    },
    true
  );

  document.addEventListener(
    "submit",
    async (event) => {
      const form = event.target;
      if (form.id === "loginForm") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (busy) return;
        
const selectedRole = $("#spsRoleSelect")?.value;

// Pastikan pengguna sudah memilih role.
if (!selectedRole) {
  status("Silakan pilih hak akses terlebih dahulu.", "error");
  return;
}

// Pastikan role termasuk role resmi SPS.
if (!["admin", "pimpinan", "petugas"].includes(selectedRole)) {
  status("Pilihan hak akses tidak valid.", "error");
  return;
}

// Pastikan role URL sama dengan pilihan dropdown.
if (!expectedRole || selectedRole !== expectedRole) {
  status(
    "Hak akses belum sesuai dengan sesi halaman. Silakan pilih kembali.",
    "error"
  );
  return;
}


if (!expectedRole || selectedRole !== expectedRole) {
  status("Hak akses tidak sesuai. Silakan pilih kembali.", "error");
  return;
}
        const username = $("#username")?.value.trim();
        const password = $("#password")?.value;
        if (!username || !password) {
          status("Masukkan username dan password.", "error");
          return;
        }
        clearStatus();
        const button = $('button[type="submit"]', form);
        setBusy(true, button);
        try {
          await login(username, password);
        } catch (error) {
          console.error("Login gagal:", error);
          status(
  error.message ||
  "Username atau password salah, atau akun tidak aktif.",
  "error"
);
        } finally {
          setBusy(false, button);
        }
        return;
      }

      if (form.id === "spsForgotUsernameForm") {
        event.preventDefault();
        event.stopImmediatePropagation();
        await handleRecoverySubmit(form, requestUsernameRecovery);
        return;
      }
      if (form.id === "spsVerifyUsernameForm") {
        event.preventDefault();
        event.stopImmediatePropagation();
        await handleRecoverySubmit(form, verifyUsernameRecovery);
        return;
      }
      if (form.id === "spsForgotPasswordForm") {
        event.preventDefault();
        event.stopImmediatePropagation();
        await handleRecoverySubmit(form, requestPasswordReset);
        return;
      }
      if (form.id === "spsNewPasswordForm") {
        event.preventDefault();
        event.stopImmediatePropagation();
        await handleRecoverySubmit(form, updateRecoveredPassword);
        return;
      }
    },
    true
  );

  document.addEventListener(
    "click",
    (event) => {
      const open = event.target.closest("[data-recovery-open]");
      if (open) {
        event.preventDefault();
        showRecoveryPanel(open.dataset.recoveryOpen);
        return;
      }
      if (event.target.closest("[data-recovery-close]")) {
        event.preventDefault();
        hideRecoveryPanel();
        return;
      }
      const button = event.target.closest('[data-action="logout"]');
      if (!button) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      logout();
    },
    true
  );

  const pageObserver = new MutationObserver(() => {
    if (
      $("#appShell") &&
      !$("#appShell").classList.contains("hidden") &&
      member
    ) {
      applyIdentity();
      roleMenu();
    }
  });
  if ($("#pageContent"))
    pageObserver.observe($("#pageContent"), { childList: true });

  db.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      recoveryMode = true;
      saveRecoverySessionUser(session?.user?.id);
      showRecoveryPanel("new-password");
      finishBoot();
      return;
    }

    if (event === "SIGNED_OUT" && !session) {
      recoveryMode = false;
      clearRecoverySessionUser();
      showLoginScreen();
    }
  });

  prepareForm();

  (async () => {
    try {
      const { data, error } = await db.auth.getSession();

      if (error) throw error;

      const recoveryRequested = new URLSearchParams(
        window.location.search
      ).has("sps_recovery");

      if (data.session?.user) {
        if (recoveryRequested) {
          const recoveryUserId = getRecoverySessionUser();

          if (recoveryUserId === data.session.user.id) {
            recoveryMode = true;
            showRecoveryPanel("new-password");
          } else {
            showInvalidRecoveryLink();
          }

          finishBoot();
          return;
        }

        clearRecoverySessionUser();

        await loadMember(data.session.user);
        enterApp();
      } else {
        if (recoveryRequested) {
          showInvalidRecoveryLink();
        } else {
          clearRecoverySessionUser();
        }

        finishBoot();
      }
    } catch (error) {
      console.error("Pemulihan sesi:", error);

      const recoveryRequested = new URLSearchParams(
        window.location.search
      ).has("sps_recovery");

      if (recoveryRequested) {
        showInvalidRecoveryLink();
      } else {
        status(error.message || "Sesi tidak dapat dipulihkan.", "error");
      }

      finishBoot();
    }
  })();
})();
