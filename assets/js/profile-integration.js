
(() => {
  "use strict";

  const core = window.SPS_CORE;
  const cfg = window.SUPABASE_CONFIG;

  if (!core?.db || !window.supabase || !cfg?.url || !cfg?.publishableKey) {
    console.error("Modul profil: Supabase belum siap.");
    return;
  }

  const db = core.db;
  const $ = (selector, root = document) => root.querySelector(selector);

  let profileBusy = false;

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[char]));
  }

  function toast(message, type = "success") {
    const region = $("#toastRegion");

    if (!region) {
      alert(message);
      return;
    }

    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = message;
    region.append(el);

    setTimeout(() => el.remove(), 3500);
  }

  function setFormBusy(form, busy) {
    if (!form) return;

    form.querySelectorAll('button[type="submit"]').forEach((button) => {
      button.disabled = busy;
    });
  }

  async function getProfileData() {
    const { data: authData, error: authError } = await db.auth.getUser();

    if (authError || !authData.user) {
      throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");
    }

    const context = await core.getContext({ refresh: true });

    const { data: profile, error } = await db
      .from("memberships")
      .select("full_name,username,phone")
      .eq("id", context.membershipId)
      .eq("user_id", authData.user.id)
      .single();

    if (error) throw error;

    return {
      user: authData.user,
      context,
      profile,
    };
  }


  function renderProfile(data) {
    const body = $("#modalBody");
    if (!body) return;

    const name = escapeHtml(data.profile.full_name || "");
    const username = escapeHtml(data.profile.username || "");
    const phone = escapeHtml(data.profile.phone || "");
    const email = escapeHtml(data.user.email || "");
    const role = escapeHtml(data.context.role || "");

    body.innerHTML = `
      <style>
        .sps-profile-hero {
          display:flex;align-items:center;gap:13px;
          padding:16px;margin-bottom:15px;
          border-radius:16px;
          background:linear-gradient(135deg,#10243a,#205d58);
          color:#fff;
        }
        .sps-profile-avatar {
          width:48px;height:48px;flex:0 0 48px;
          display:grid;place-items:center;
          border-radius:15px;background:#d5aa55;
          color:#10243a;font-size:17px;font-weight:800;
        }
        .sps-profile-hero small {
          display:block;color:#d4e1e5;font-size:10px;margin-top:4px;
        }
        .sps-profile-section {
          border:1px solid #e7ebf0;border-radius:14px;
          margin:10px 0;background:#fff;overflow:hidden;
        }
        .sps-profile-section summary {
          list-style:none;cursor:pointer;
          display:flex;align-items:center;gap:11px;
          padding:15px;font-weight:800;font-size:12px;
        }
        .sps-profile-section summary::-webkit-details-marker {
          display:none;
        }
        .sps-profile-section summary:after {
          content:"＋";margin-left:auto;color:#247a69;font-size:17px;
        }
        .sps-profile-section[open] summary:after {
          content:"−";
        }
        .sps-profile-section[open] summary {
          border-bottom:1px solid #e7ebf0;
          background:#f8fafb;
        }
        .sps-profile-icon {
          width:34px;height:34px;display:grid;place-items:center;
          border-radius:10px;background:#e8f4f0;color:#247a69;
          font-size:16px;
        }
        .sps-profile-content {padding:5px 15px 16px}
        .sps-profile-content .field label {margin-top:13px}
        .sps-profile-content .modal-actions {margin-top:15px}
        .sps-profile-note {
          font-size:10px;line-height:1.6;color:#718096;
          margin:10px 0 0;
        }
        .sps-profile-footer {
          display:flex;justify-content:space-between;
          align-items:center;gap:10px;margin-top:16px;
          padding-top:14px;border-top:1px solid #e7ebf0;
        }
        @media(max-width:480px) {
          .sps-profile-section summary {padding:12px}
          .sps-profile-content {padding:4px 12px 13px}
        }
      </style>

      <div class="sps-profile-hero">
        <div class="sps-profile-avatar">
          ${escapeHtml(
            (data.profile.full_name || data.profile.username || "U")
              .trim().split(/\\s+/).slice(0,2)
              .map(part => part[0] || "").join("").toUpperCase()
          )}
        </div>
        <div>
          <strong>${name}</strong>
          <small>@${username} · ${role}</small>
        </div>
      </div>

      <div class="notice">
        Kelola informasi akun pribadi Anda di sini.
        Role dan hak akses tidak dapat diubah melalui pengaturan profil.
      </div>

      <details class="sps-profile-section" open>
        <summary>
          <span class="sps-profile-icon">♙</span>
          Informasi pribadi
        </summary>

        <div class="sps-profile-content">
          <form id="spsProfileDetailsForm">
            <div class="field">
              <label for="spsProfileName">Nama lengkap</label>
              <input id="spsProfileName" name="full_name"
                value="${name}" maxlength="160" required>
            </div>

            <div class="field">
              <label for="spsProfileUsername">Username</label>
              <input id="spsProfileUsername" name="username"
                value="${username}" minlength="3" maxlength="30"
                pattern="[a-zA-Z0-9._-]+" required>
              <small class="muted">3–30 karakter. Username harus unik.</small>
            </div>

            <div class="field">
              <label for="spsProfilePhone">Nomor telepon</label>
              <input id="spsProfilePhone" name="phone"
                value="${phone}" maxlength="30" autocomplete="tel">
            </div>

            <div class="field">
              <label>Hak akses</label>
              <input value="${role}" disabled>
            </div>

            <div class="modal-actions">
              <button class="btn btn-primary" type="submit">
                Simpan profil
              </button>
            </div>
          </form>
        </div>
      </details>

      <details class="sps-profile-section">
        <summary>
          <span class="sps-profile-icon">✉</span>
          Alamat email
        </summary>

        <div class="sps-profile-content">
          <form id="spsProfileEmailForm">
            <div class="field">
              <label for="spsProfileEmail">Email akun</label>
              <input id="spsProfileEmail" name="email"
                type="email" value="${email}" maxlength="254"
                autocomplete="email" required>
            </div>

<p id="spsEmailChangeNotice"
   class="sps-profile-note"
   role="status"
   aria-live="polite">
  Perubahan email harus dikonfirmasi melalui tautan
  yang dikirim oleh Supabase. Email lama tetap digunakan
  sampai proses konfirmasi selesai.
</p>

            <div class="modal-actions">
              <button class="btn btn-primary" type="submit">
                Ajukan perubahan email
              </button>
            </div>
          </form>
        </div>
      </details>

      <details class="sps-profile-section">
        <summary>
          <span class="sps-profile-icon">♧</span>
          Keamanan akun
        </summary>

        <div class="sps-profile-content">
          <form id="spsProfilePasswordForm">
            <div class="field">
              <label for="spsOldPassword">Password lama</label>
              <div class="password-wrap">
                <input id="spsOldPassword" name="old_password"
                  type="password" autocomplete="current-password"
                  required maxlength="72">
                <button type="button" class="password-toggle"
                  data-password-toggle data-target="spsOldPassword"
                  aria-label="Tampilkan password" aria-pressed="false">◉</button>
              </div>
            </div>

            <div class="field">
              <label for="spsNewProfilePassword">Password baru</label>
              <div class="password-wrap">
                <input id="spsNewProfilePassword" name="new_password"
                  type="password" autocomplete="new-password"
                  minlength="8" maxlength="72" required>
                <button type="button" class="password-toggle"
                  data-password-toggle data-target="spsNewProfilePassword"
                  aria-label="Tampilkan password" aria-pressed="false">◉</button>
              </div>
            </div>

            <div class="field">
              <label for="spsConfirmProfilePassword">
                Konfirmasi password baru
              </label>
              <div class="password-wrap">
                <input id="spsConfirmProfilePassword"
                  name="confirm_password" type="password"
                  autocomplete="new-password" minlength="8"
                  maxlength="72" required>
                <button type="button" class="password-toggle"
                  data-password-toggle
                  data-target="spsConfirmProfilePassword"
                  aria-label="Tampilkan password" aria-pressed="false">◉</button>
              </div>
            </div>

            <div class="notice warn">
              Jika lupa password lama, gunakan fitur Lupa Password
              pada halaman login.
            </div>

            <div class="modal-actions">
              <button class="btn btn-primary" type="submit">
                Ganti password
              </button>
            </div>
          </form>
        </div>
      </details>

      <div class="sps-profile-footer">
        <small class="muted">Sesi akun SPS aktif</small>
        <button type="button" class="btn btn-danger"
          data-action="logout">Keluar</button>
      </div>
    `;

    $("#modalTitle").textContent = "Pengaturan profil";
    $("#modalEyebrow").textContent = "AKUN PENGGUNA";
  }


  async function openProfile() {
    const body = $("#modalBody");
    const modal = $("#modalBackdrop");

    if (!body || !modal) return;

    modal.classList.remove("hidden");
    $("#modalTitle").textContent = "Memuat profil...";
    $("#modalEyebrow").textContent = "AKUN PENGGUNA";
    body.innerHTML = `
      <section class="panel" style="text-align:center">
        <p>Memuat informasi akun...</p>
      </section>
    `;

    try {
      const data = await getProfileData();
      renderProfile(data);
    } catch (error) {
      body.innerHTML = `
        <div class="notice warn">
          ${escapeHtml(error.message || "Profil gagal dimuat.")}
        </div>
      `;
    }
  }

  async function saveProfile(form) {
    const values = new FormData(form);

    const fullName = String(values.get("full_name") || "").trim();
    const username = String(values.get("username") || "").trim().toLowerCase();
    const phone = String(values.get("phone") || "").trim();

    if (!fullName || fullName.length > 160) {
      throw new Error("Nama wajib diisi dan maksimal 160 karakter.");
    }

    if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
      throw new Error("Format username tidak valid.");
    }

    if (phone.length > 30) {
      throw new Error("Nomor telepon maksimal 30 karakter.");
    }

    const { data, error } = await db.functions.invoke("profile-update", {
      body: {
        full_name: fullName,
        username,
        phone,
      },
    });

    if (error) {
      let message = error.message || "Profil gagal diperbarui.";

      try {
        const detail = await error.context?.json?.();
        if (detail?.error) message = detail.error;
      } catch (_) {}

      throw new Error(message);
    }

    if (!data?.success) {
      throw new Error(data?.error || "Profil gagal diperbarui.");
    }

    core.invalidateContext();

    const name = data.profile.full_name || data.profile.username;
    const initials = name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || "")
      .join("")
      .toUpperCase();

    ["#userName", "#topUserName"].forEach((selector) => {
      const el = $(selector);
      if (el) el.textContent = name;
    });

    document.querySelectorAll(".profile-mini .avatar, .top-user .avatar")
      .forEach((el) => {
        el.textContent = initials;
      });

    toast("Profil berhasil diperbarui.");
    await openProfile();
  }


  async function changeEmail(form) {
    const email = String(new FormData(form).get("email") || "")
      .trim()
      .toLowerCase();

    const notice = $("#spsEmailChangeNotice");

    function showEmailNotice(message, type = "info") {
      if (!notice) return;

      notice.textContent = message;
      notice.dataset.type = type;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      throw new Error("Alamat email tidak valid.");
    }

    const { data: current, error: currentError } = await db.auth.getUser();

    if (currentError || !current.user) {
      throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");
    }

    const currentEmail = String(current.user.email || "")
      .trim()
      .toLowerCase();

    if (email === currentEmail) {
      throw new Error("Email baru sama dengan email akun saat ini.");
    }

    const emailRedirectTo = new URL(window.location.href);
    emailRedirectTo.search = "";
    emailRedirectTo.hash = "";

    const { error } = await db.auth.updateUser(
      { email },
      { emailRedirectTo: emailRedirectTo.toString() },
    );

    if (error) {
      const errorCode = String(error.code || "").toLowerCase();
      const errorMessage = String(error.message || "").toLowerCase();

      const emailAlreadyUsed =
        [
          "email_exists",
          "user_already_exists",
          "identity_already_exists",
        ].includes(errorCode) ||
        errorMessage.includes("already registered") ||
        errorMessage.includes("already exists") ||
        errorMessage.includes("already in use") ||
        errorMessage.includes("email address is already");

      if (emailAlreadyUsed) {
        showEmailNotice(
          "Email tersebut sudah digunakan oleh akun lain. Gunakan alamat email yang berbeda.",
          "error",
        );

        throw new Error(
          "Email sudah digunakan oleh pengguna lain. Silakan gunakan email berbeda."
        );
      }

      showEmailNotice(
        "Perubahan email gagal diproses. " + error.message,
        "error",
      );

      throw new Error(
        "Gagal mengajukan perubahan email: " + error.message
      );
    }

    showEmailNotice(
      "Permintaan perubahan email berhasil dikirim. Periksa email lama dan email baru. Jika Supabase meminta konfirmasi dari keduanya, selesaikan kedua konfirmasi tersebut. Email profil baru akan tampil setelah proses selesai.",
      "success",
    );

    toast(
      "Permintaan perubahan email dikirim. Selesaikan konfirmasi melalui email.",
      "success",
    );

    // Jangan memuat ulang profil sebelum email benar-benar berubah.
  }



  async function changePassword(form) {
    const values = new FormData(form);
    const oldPassword = String(values.get("old_password") || "");
    const newPassword = String(values.get("new_password") || "");
    const confirmation = String(values.get("confirm_password") || "");

    if (!oldPassword) {
      throw new Error("Masukkan password lama.");
    }

    if (newPassword.length < 8 || newPassword.length > 72) {
      throw new Error("Password baru harus terdiri dari 8–72 karakter.");
    }

    if (newPassword !== confirmation) {
      throw new Error("Konfirmasi password baru tidak sama.");
    }

    if (oldPassword === newPassword) {
      throw new Error("Password baru harus berbeda dari password lama.");
    }

    const { data: authData, error: authError } = await db.auth.getUser();

    if (authError || !authData.user?.email) {
      throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");
    }

    const verifier = window.supabase.createClient(
      cfg.url,
      cfg.publishableKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false,
        },
      },
    );

    let verified = false;
    let verificationError = null;

    try {
      const { data, error } = await verifier.auth.signInWithPassword({
        email: authData.user.email,
        password: oldPassword,
      });

      if (error) {
        verificationError = error;
      } else {
        verified = !!data.user?.id &&
          data.user.id === authData.user.id;
      }
    } finally {
      // Hanya akhiri sesi client sementara.
      // Jangan mengakhiri sesi utama pengguna.
      const { error: cleanupError } =
        await verifier.auth.signOut({ scope: "local" });

      if (cleanupError) {
        console.warn("Pembersihan sesi verifikasi:", cleanupError.message);
      }
    }

    if (!verified) {
      if (verificationError) {
        throw new Error(
          "Verifikasi password lama gagal: " +
          verificationError.message
        );
      }

      throw new Error("Identitas akun tidak cocok. Password belum diubah.");
    }

    const { error: updateError } = await db.auth.updateUser({
      password: newPassword,
    });

    if (updateError) {
      throw new Error(
        "Supabase menolak perubahan password: " + updateError.message
      );
    }

    form.reset();
    toast("Password berhasil diganti. Sesi akun tetap aktif.");
  }

  async function handleForm(form, action) {
    if (profileBusy) return;

    profileBusy = true;
    setFormBusy(form, true);

    try {
      await action(form);
    } catch (error) {
      console.error("Pengaturan profil gagal:", error);
      toast(error.message || "Permintaan gagal diproses.", "error");
    } finally {
      profileBusy = false;
      setFormBusy(form, false);
    }
  }

  // app.js membuka modal terlebih dahulu; listener ini mengganti isi
  // modal dengan formulir profil untuk semua role.
  document.addEventListener("click", (event) => {
    if (!event.target.closest("#profileMenu")) return;
    openProfile();
  });

  document.addEventListener("submit", (event) => {
    const form = event.target;

    if (form.id === "spsProfileDetailsForm") {
      event.preventDefault();
      handleForm(form, saveProfile);
    }

    if (form.id === "spsProfileEmailForm") {
      event.preventDefault();
      handleForm(form, changeEmail);
    }

    if (form.id === "spsProfilePasswordForm") {
      event.preventDefault();
      handleForm(form, changePassword);
    }
  });

  console.info("Modul pengelolaan profil SPS siap.");
})();
