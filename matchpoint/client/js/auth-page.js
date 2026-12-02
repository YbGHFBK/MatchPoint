(() => {
  "use strict";
  const welcomeKey = "mp_registration_welcome";
  const form = document.querySelector("form");
  if (!form) {
    let welcome;
    try { welcome = JSON.parse(sessionStorage.getItem(welcomeKey)); } catch {}
    if (!MPStorage.isAuthenticated() || welcome?.id !== MPStorage.getUser().id) {
      location.replace("/");
      return;
    }
    document.querySelector("h1").textContent = `Привет, ${welcome.fullname}!`;
    const [, month, day] = welcome.birthdate.split("-").map(Number);
    const now = new Date();
    const year = now.getFullYear();
    const today = Date.UTC(year, now.getMonth(), now.getDate());
    // В невисокосный год 29 февраля переходит на 1 марта.
    let birthday = Date.UTC(year, month - 1, day);
    if (birthday < today) birthday = Date.UTC(year + 1, month - 1, day);
    const days = (birthday - today) / 86400000;
    const unit = { one: "день", few: "дня", many: "дней" }[new Intl.PluralRules("ru").select(days)];
    document.getElementById("birthdayMessage").textContent = days
      ? `До вашего дня рождения — ${days} ${unit}.`
      : "С днём рождения! Сегодня ваш праздник!";
    return;
  }

  const error = form.querySelector('[role="alert"]');
  const submit = form.querySelector('[type="submit"]');
  const demo = document.getElementById("demoAccount");
  if (demo) {
    for (const account of MPApi.SEED_ACCOUNTS) {
      demo.add(new Option(`${account.nickname} (${account.role})`, account.id));
    }
    demo.onchange = () => { if (demo.value) authenticate(demo.value); };
  } else {
    const now = new Date();
    form.elements.birthdate.max = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map(value => String(value).padStart(2, "0")).join("-");
  }
  form.onreset = () => { error.textContent = ""; };
  form.onsubmit = event => {
    event.preventDefault();
    authenticate();
  };

  async function authenticate(demoId) {
    if (submit.disabled) return;
    submit.disabled = true;
    if (demo) demo.disabled = true;
    error.textContent = "";
    try {
      const data = new FormData(form);
      const email = data.get("email").trim();
      const password = data.get("password");
      if (form.id === "registerForm") {
        const nickname = data.get("nickname").trim();
        const registration = {
          fullname: data.get("fullname").trim(), birthdate: data.get("birthdate"),
          gender: data.get("gender"), interests: data.getAll("interests"),
          country: data.get("country"), about: data.get("about").trim()
        };
        if (nickname.length < 3) throw new Error("Введите логин длиной от трёх символов.");
        if (!registration.fullname || !registration.about) throw new Error("Заполните ФИО и поле «О себе».");
        if (password !== data.get("confirmPassword")) throw new Error("Пароли не совпадают.");
        if (!registration.interests.length) throw new Error("Выберите хотя бы один игровой интерес.");
        const { user } = await MPApi.register({ email, password, nickname, registration });
        sessionStorage.setItem(welcomeKey, JSON.stringify({
          id: user.id, fullname: registration.fullname, birthdate: registration.birthdate
        }));
        sessionStorage.removeItem("mp_login_return");
        location.replace("/auth/welcome/");
      } else {
        if (demoId) await MPApi.switchSeedAccount(Number(demoId));
        else await MPApi.login({ email, password });
        const target = new URL(sessionStorage.getItem("mp_login_return") || "/", location.origin);
        sessionStorage.removeItem("mp_login_return");
        location.replace(target.origin === location.origin ? target.href : "/");
      }
    } catch (err) {
      error.textContent = err.message;
    } finally {
      submit.disabled = false;
      if (demo) { demo.disabled = false; demo.value = ""; }
    }
  }
})();
