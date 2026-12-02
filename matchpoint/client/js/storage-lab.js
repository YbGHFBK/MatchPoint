(() => {
  "use strict";

  const sessionKey = "mp_lab_session";
  const firstVisitKey = "mp_lab_first_visit";
  const eventsKey = "mp_lab_recent_events";
  const consentKey = "mp_lab_cookie_consent";
  const day = 86400;

  function readJSON(storage, key, fallback) {
    try {
      return JSON.parse(storage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  }

  function setCookie(name, value, maxAge) {
    document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; SameSite=Lax`;
  }

  function getCookie(name) {
    const prefix = name + "=";
    const entry = document.cookie.split("; ").find(item => item.startsWith(prefix));
    if (!entry) return null;
    try {
      return decodeURIComponent(entry.slice(prefix.length));
    } catch {
      return null;
    }
  }

  function sessionMetrics() {
    return readJSON(sessionStorage, sessionKey, {
      startedAt: Date.now(), clicks: 0, pageViews: 0
    });
  }

  function recentEvents() {
    const ids = readJSON(localStorage, eventsKey, []);
    return Array.isArray(ids) ? ids : [];
  }

  function logState() {
    const { startedAt, clicks, pageViews } = sessionMetrics();
    console.table({
      "Начало сеанса": new Date(startedAt).toISOString(),
      "Клики во вкладке": clicks,
      "Загрузки страниц во вкладке": pageViews,
      "Тема": window.MPStorage.getTheme(),
      "Последние ивенты (ID)": recentEvents().join(", "),
      "Первый визит": localStorage.getItem(firstVisitKey),
      "utm_source": getCookie("utm_source"),
      "Согласие": getCookie(consentKey)
    });
  }

  function showConsentBanner() {
    if (getCookie(consentKey) === "accepted") return;
    const banner = document.createElement("aside");
    banner.className = "arcade-container";
    banner.setAttribute("aria-label", "Согласие на использование cookies");
    banner.innerHTML = `<div class="pixel-box">
      <p>MatchPoint использует cookies для сохранения источника перехода и вашего согласия.</p>
      <button type="button" class="arcade-btn-mint arcade-btn--xs">Принять</button>
    </div>`;
    document.querySelector("header").after(banner);
    banner.querySelector("button").addEventListener("click", () => {
      setCookie(consentKey, "accepted", 30 * day);
      banner.remove();
      logState();
    });
    window.addEventListener("pageshow", () => {
      if (getCookie(consentKey) === "accepted") banner.remove();
    });
  }

  const metrics = sessionMetrics();
  metrics.pageViews++;
  sessionStorage.setItem(sessionKey, JSON.stringify(metrics));
  if (!localStorage.getItem(firstVisitKey)) {
    localStorage.setItem(firstVisitKey, new Date().toISOString());
  }
  const source = new URLSearchParams(location.search).get("utm_source");
  if (source) setCookie("utm_source", source, 7 * day);

  document.addEventListener("click", event => {
    const metrics = sessionMetrics();
    metrics.clicks++;
    sessionStorage.setItem(sessionKey, JSON.stringify(metrics));

    const card = event.target.closest?.("a[href]")?.closest("[data-event-id]");
    if (card) {
      const id = Number(card.dataset.eventId);
      const ids = recentEvents().filter(previous => previous !== id);
      localStorage.setItem(eventsKey, JSON.stringify([id, ...ids].slice(0, 3)));
    }
    logState();
  }, true);

  window.addEventListener("mp:theme-change", logState);
  showConsentBanner();
  logState();
})();
