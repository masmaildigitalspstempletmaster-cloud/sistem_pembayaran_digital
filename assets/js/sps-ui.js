(() => {
  "use strict";

  const ICONS = {
    success: "✓",
    error: "!",
    warning: "!",
    info: "i",
  };

  const TITLES = {
    success: "Berhasil",
    error: "Terjadi Kesalahan",
    warning: "Perhatian",
    info: "Informasi",
  };

  function getStack() {
    let stack = document.getElementById("spsToastStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "spsToastStack";
      stack.className = "sps-toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    return stack;
  }

  function guessType(message) {
    const s = String(message || "").toLowerCase();
    if (/berhasil|sukses|tersimpan|selesai|lunas/.test(s)) return "success";
    if (/gagal|error|ditolak|tidak ditemukan|salah|wajib/.test(s)) return "error";
    if (/peringatan|hati-hati|hapus|batal|yakin/.test(s)) return "warning";
    return "info";
  }

  function toast(message, type, duration = 3800) {
    const t = type || guessType(message);
    const stack = getStack();
    const el = document.createElement("div");
    el.className = `sps-toast ${t}`;

    const badge = document.createElement("div");
    badge.className = "sps-toast-badge";
    badge.textContent = ICONS[t] || "i";

    const body = document.createElement("div");
    body.className = "sps-toast-body";

    const title = document.createElement("div");
    title.className = "sps-toast-title";
    title.textContent = TITLES[t] || "Informasi";

    const msg = document.createElement("div");
    msg.className = "sps-toast-msg";
    msg.textContent = String(message || "");

    const close = document.createElement("button");
    close.type = "button";
    close.className = "sps-toast-close";
    close.setAttribute("aria-label", "Tutup");
    close.textContent = "×";
    close.onclick = () => el.remove();

    body.appendChild(title);
    body.appendChild(msg);
    el.appendChild(badge);
    el.appendChild(body);
    el.appendChild(close);
    stack.appendChild(el);

    if (duration > 0) {
      setTimeout(() => el.remove(), duration);
    }
  }

  function openModal({ title, message, type = "info", okText = "OK", cancelText = null, danger = false }) {
    return new Promise((resolve) => {
      const backdrop = document.createElement("div");
      backdrop.className = "sps-modal-backdrop";

      const modal = document.createElement("div");
      modal.className = "sps-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");

      const icon = document.createElement("div");
      icon.className = `sps-modal-icon ${type}`;
      icon.textContent = ICONS[type] || "i";

      const h = document.createElement("h3");
      h.className = "sps-modal-title";
      h.textContent = title || TITLES[type] || "Informasi";

      const p = document.createElement("p");
      p.className = "sps-modal-msg";
      p.textContent = String(message || "");

      const actions = document.createElement("div");
      actions.className = "sps-modal-actions";

      const done = (val) => {
        backdrop.remove();
        resolve(val);
      };

      if (cancelText) {
        const btnCancel = document.createElement("button");
        btnCancel.type = "button";
        btnCancel.className = "sps-modal-btn cancel";
        btnCancel.textContent = cancelText;
        btnCancel.onclick = () => done(false);
        actions.appendChild(btnCancel);
      }

      const btnOk = document.createElement("button");
      btnOk.type = "button";
      btnOk.className = `sps-modal-btn ${danger ? "danger" : "ok"}`;
      btnOk.textContent = okText;
      btnOk.onclick = () => done(true);
      actions.appendChild(btnOk);

      modal.appendChild(icon);
      modal.appendChild(h);
      modal.appendChild(p);
      modal.appendChild(actions);
      backdrop.appendChild(modal);
      document.body.appendChild(backdrop);
      btnOk.focus();
    });
  }

  const SPSUI = {
    toast,
    success: (msg, ms) => toast(msg, "success", ms),
    error: (msg, ms) => toast(msg, "error", ms),
    warning: (msg, ms) => toast(msg, "warning", ms),
    info: (msg, ms) => toast(msg, "info", ms),
    alert: (message, opts = {}) =>
      openModal({
        title: opts.title,
        message,
        type: opts.type || guessType(message),
        okText: opts.okText || "Mengerti",
      }).then(() => {}),
    confirm: (message, opts = {}) =>
      openModal({
        title: opts.title || "Konfirmasi",
        message,
        type: opts.danger ? "warning" : opts.type || "info",
        okText: opts.okText || "Ya, lanjutkan",
        cancelText: opts.cancelText || "Batal",
        danger: Boolean(opts.danger),
      }),
  };

  window.SPSUI = SPSUI;

  // Otomatis ubah semua window.alert() lama menjadi toast modern
  const nativeAlert = window.alert.bind(window);
  window.alert = (msg) => {
    try {
      SPSUI.toast(msg, guessType(msg));
    } catch {
      nativeAlert(msg);
    }
  };
})();
