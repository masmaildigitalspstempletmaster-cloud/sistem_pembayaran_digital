/*
 * SPS MASTER FRONTEND — KONFIGURASI PELANGGAN
 * Isi Project URL dan Publishable Key milik project Supabase pesantren.
 * DILARANG memasukkan Secret Key atau Service Role Key ke frontend.
 */
window.SUPABASE_CONFIG = {
  url: "https://osvyidydiwogcilkfjry.supabase.co.",
  publishableKey: "sb_publishable_7rP75u19ip1iLJnWKhZCxA_JQOsjz1d"
};

/* Identitas tampilan yang boleh disesuaikan. */
window.SPS_BRANDING = {
  shortName: "SPS",
  appName: "Sistem Pembayaran Santri",
  providerName: "Mas Mail Digital"
};

// Terapkan identitas visual setelah HTML siap.
document.addEventListener("DOMContentLoaded", () => {
  const branding = window.SPS_BRANDING || {};
  const shortName = String(branding.shortName || "SPS");
  const appName = String(branding.appName || "Sistem Pembayaran Santri");
  const providerName = String(branding.providerName || "");

  document.title = appName;
  document.querySelector('meta[name="description"]')?.setAttribute("content", appName);

  document.querySelectorAll(".brand").forEach((element) => {
    const mark = document.createElement("span");
    mark.className = "brand-mark";
    mark.textContent = shortName.slice(0, 3).toUpperCase();
    const label = document.createElement("span");
    label.textContent = appName;
    element.replaceChildren(mark, label);
  });

  const footer = document.querySelector(".app-footer span:first-child");
  if (footer && providerName) footer.textContent = `© ${new Date().getFullYear()} ${providerName}`;
  const loginCopyright = document.querySelector("#loginScreen .tiny.muted");
  if (loginCopyright && providerName) loginCopyright.textContent = `© ${new Date().getFullYear()} ${providerName}`;
});
