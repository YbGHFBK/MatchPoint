(function (global) {
  "use strict";

  function bindAccountButtons(closeDrawer) {
    const buttons = ["openAuthModalBtn", "mobileOpenAuthBtn"]
      .map((id) => document.getElementById(id)).filter(Boolean);
    const refresh = () => {
      const signedIn = global.MPStorage.isAuthenticated();
      document.querySelectorAll("[data-register-link]").forEach(link => { link.hidden = signedIn; });
      for (const button of buttons) {
        button.textContent = signedIn ? `👤 ${global.MPStorage.getUser().nickname}` : "Войти";
      }
    };
    for (const button of buttons) {
      button.onclick = () => {
        closeDrawer?.();
        if (global.MPStorage.isAuthenticated()) global.location.assign("profile.html");
        else goToLogin();
      };
    }
    refresh();
    global.addEventListener("mp:user-change", refresh);
    global.addEventListener("mp:auth-change", refresh);
    global.addEventListener("pageshow", (event) => {
      if (event.persisted) global.location.reload();
    });
    global.addEventListener("storage", (event) => {
      const { TOKEN, LEGACY_TOKEN } = global.MPStorage.KEYS;
      if (event.key === null || event.key === TOKEN || event.key === LEGACY_TOKEN) {
        global.location.reload();
      } else {
        refresh();
      }
    });
  }

  function goToLogin() {
    sessionStorage.setItem("mp_login_return", location.pathname + location.search + location.hash);
    location.assign("/auth/login/");
  }

  global.MPAuth = { bindAccountButtons, goToLogin };
})(window);
