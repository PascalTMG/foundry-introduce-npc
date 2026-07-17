/**
 * NSC/Charakter vorstellen
 * Portiert aus Phase 12 (DnD-Programm-Webapp).
 */
const { Application } = foundry.appv1.api;
const { FilePicker } = foundry.applications.apps;

const MOD = "introduce-npc";
const SOCKET = `module.${MOD}`;

class IntroduceApp extends Application {
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      id: "introduce-npc-app",
      title: "Vorstellen",
      width: 460,
      height: "auto",
      resizable: true
    });
  }

  async _renderInner() {
    const actorOptions = game.actors.contents.map(a => `<option value="${a.id}">${a.name}</option>`).join("");
    const el = document.createElement("div");
    el.innerHTML = `
      <div class="introduce-npc-app">
        <div class="form-group">
          <label>Bestehenden Charakter uebernehmen</label>
          <select name="actorId"><option value="">(frei ausfuellen)</option>${actorOptions}</select>
        </div>
        <div class="form-group"><label>Name</label><input type="text" name="name"/></div>
        <div class="form-group"><label>Untertitel</label><input type="text" name="subtitle"/></div>
        <div class="form-group"><label>Beschreibung</label><textarea name="description" rows="3"></textarea></div>
        <div class="form-group"><label>Portraet-URL</label><input type="text" name="img"/> <button type="button" data-action="pick-img">Datei waehlen</button></div>
        <div class="form-group"><label>Akzentfarbe</label><input type="color" name="color" value="#8b5cf6"/></div>
        <button type="button" data-action="present">Vorstellen</button>
      </div>
    `;
    const html = $(el.firstElementChild);
    html.find("[name=actorId]").on("change", ev => {
      const actor = game.actors.get(ev.currentTarget.value);
      if (!actor) return;
      html.find("[name=name]").val(actor.name);
      html.find("[name=subtitle]").val([actor.system?.details?.race, actor.system?.details?.class].filter(Boolean).join(" · "));
      html.find("[name=img]").val(actor.img);
    });
    html.find("[data-action=pick-img]").on("click", () => {
      new FilePicker({
        type: "image",
        callback: path => html.find("[name=img]").val(path)
      }).render(true);
    });
    html.find("[data-action=present]").on("click", () => {
      const payload = {
        name: html.find("[name=name]").val() || "???",
        subtitle: html.find("[name=subtitle]").val(),
        description: html.find("[name=description]").val(),
        img: html.find("[name=img]").val(),
        color: html.find("[name=color]").val()
      };
      game.socket.emit(SOCKET, payload);
      IntroduceOverlay.show(payload);
    });
    return html;
  }
}

class IntroduceOverlay {
  static show(payload) {
    document.getElementById("introduce-npc-overlay")?.remove();
    const div = document.createElement("div");
    div.id = "introduce-npc-overlay";
    div.style.setProperty("--accent", payload.color || "#8b5cf6");
    const initials = payload.name
      .split(/\s+/)
      .map(w => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
    div.innerHTML = `
      <div class="introduce-npc-card">
        ${payload.img ? `<img src="${payload.img}"/>` : `<div class="placeholder">${initials}</div>`}
        <div class="text">
          <div class="name">${foundry.utils.escapeHTML(payload.name)}</div>
          ${payload.subtitle ? `<div class="subtitle">${foundry.utils.escapeHTML(payload.subtitle)}</div>` : ""}
          ${payload.description ? `<div class="description">${foundry.utils.escapeHTML(payload.description)}</div>` : ""}
        </div>
      </div>
    `;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 6000);
  }
}

Hooks.on("ready", () => {
  game.socket.on(SOCKET, payload => IntroduceOverlay.show(payload));
});

Hooks.on("getSceneControlButtons", controls => {
  controls.tokens.tools["introduce-npc"] = {
    name: "introduce-npc",
    title: "Vorstellen",
    icon: "fa-solid fa-masks-theater",
    button: true,
    visible: game.user.isGM,
    order: Object.keys(controls.tokens.tools).length,
    onChange: () => new IntroduceApp().render(true)
  };
});
