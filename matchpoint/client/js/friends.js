(() => {
  const { api, root, storage, start, bindForms } = Hub;
  const sections = [
    ["friends", "Мои друзья", "Список друзей пока пуст."],
    ["incoming", "Полученные заявки", "Новых заявок нет."],
    ["outgoing", "Отправленные заявки", "Отправленных заявок нет."]
  ];

  function action(name, person, label) {
    return `<form data-action="${name}" data-user="${Number(person.user_id)}" data-status="${person.status}">
      <button class="arcade-btn arcade-btn--xs" type="submit">${label}</button></form>`;
  }

  async function render() {
    if (!storage.isAuthenticated()) {
      root.innerHTML = '<h1>Друзья</h1><p>Войдите, чтобы видеть друзей и заявки.</p><button class="arcade-btn-mint" type="button">Войти</button>';
      root.querySelector("button").onclick = () => MPAuth.openLoginModal(() => location.reload());
      return;
    }
    const { people } = await api.get("/api/friends");
    root.innerHTML = '<h1>Друзья</h1><div class="stack">' + sections.map(([status, title, empty]) => {
      const members = people.filter(p => p.status === status);
      const rows = members.map(person => {
        const accept = status === "incoming" ? action("accept", person, "Принять") : "";
        const removeLabel = { friends: "Убрать из друзей", incoming: "Отклонить", outgoing: "Отозвать" }[status];
        return `<div class="member item-line">${MPAuth.profileLink(person.user_id, person.nickname)}
          <div class="row">${accept}${action("remove", person, removeLabel)}</div></div>`;
      });
      return `<section class="mp-card"><h2>${title} · ${members.length}</h2>${rows.join("") || `<p>${empty}</p>`}</section>`;
    }).join("") + "</div>";

    async function update(form, accept) {
      const url = "/api/friends/" + form.dataset.user;
      try {
        if (accept) await api.patch(url, {});
        else await api.delete(url + "?status=" + form.dataset.status);
      } finally {
        await render();
      }
    }
    bindForms({
      accept: (_, form) => update(form, true),
      remove: (_, form) => update(form, false)
    });
  }
  start("friends", render);
})();
