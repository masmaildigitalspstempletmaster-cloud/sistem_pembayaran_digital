
(() => {
  "use strict";

  const roles = {
    admin: "Administrator",
    pimpinan: "Pimpinan / Pengawas",
    petugas: "Petugas Pembayaran"
  };

  // 1. Baca role yang dipilih dari alamat halaman.
  const params = new URLSearchParams(window.location.search);
  const requestedRole = params.get("akses");

  // 2. Pastikan role benar-benar termasuk tiga role resmi SPS.
  const validRole = Object.prototype.hasOwnProperty.call(
    roles,
    requestedRole
  );

  // 3. INI PERBAIKAN UTAMANYA.
  // Simpan role agar bisa dibaca oleh sps-core.js dan auth.js.
  window.SPS_ACCESS_ROLE = validRole ? requestedRole : null;

  // 4. Cari formulir login.
  const form = document.querySelector("#loginForm");
  if (!form) return;

  // 5. Buat dropdown pilihan hak akses.
  const select = document.createElement("select");
  select.id = "spsRoleSelect";
  select.name = "role";
  select.required = true;
  select.autocomplete = "off";

  select.innerHTML = `
    <option value="">Pilih hak akses</option>
    ${Object.entries(roles).map(([value, label]) =>
      `<option value="${value}">${label}</option>`
    ).join("")}
  `;

  // 6. Tampilkan role yang sedang aktif dari URL.
  if (validRole) {
    select.value = requestedRole;
  }

  // 7. Buat label dropdown.
  const label = document.createElement("label");
  label.htmlFor = "spsRoleSelect";
  label.textContent = "Hak Akses";

  // 8. Letakkan dropdown sebelum tombol Masuk.
  const button = form.querySelector('button[type="submit"]');

  if (button) {
    form.insertBefore(label, button);
    form.insertBefore(select, button);
  } else {
    form.append(label, select);
  }

  // 9. Saat role diganti, muat ulang halaman dengan role baru.
  select.addEventListener("change", () => {
    const role = select.value;

    if (!Object.prototype.hasOwnProperty.call(roles, role)) {
      return;
    }

    const url = new URL(window.location.href);
    url.searchParams.set("akses", role);

    // Tetap pada tab yang sama.
    window.location.replace(
      url.pathname + url.search + url.hash
    );
  });

})();
