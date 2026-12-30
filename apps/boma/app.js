// Boma's page. The server holds the truth; this draws it. Text is only ever set as text, never as HTML.

const $ = (id) => document.getElementById(id);
const wide = matchMedia("(min-width: 62rem)");
const state = { view: "chat", overview: null, sending: null, drawn: {}, timer: null, house: null, connections: [] };

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === false || value == null) continue;
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (key === "class") node.className = value;
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return node;
}

class Problem extends Error {}

async function call(path, body) {
  let reply;
  try {
    reply = await fetch(`/api/${path}`, body === undefined ? {} : {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Boma": "1" },
      body: JSON.stringify(body),
    });
  } catch {
    $("lost").hidden = false;
    throw new Problem("Can’t reach Boma.");
  }
  $("lost").hidden = true;
  if (reply.ok) return reply;
  const { error } = await reply.json().catch(() => ({}));
  if (reply.status === 401 && path !== "sign-in") showDoor();
  throw new Problem(error || "Boma couldn’t do that.");
}
const get = async (path) => (await call(path)).json();
const post = async (path, body = {}) => (await call(path, body)).json();

let toastTimer;
function toast(words, bad = false) {
  const t = $("toast");
  t.textContent = words;
  t.classList.toggle("bad", bad);
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 5000);
}

// Runs a button's work once, with the button resting meanwhile, then redraws.
function press(work) {
  return async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const report = await work();
      if (report?.status === "refused" || report?.status === "failed" || report?.status === "unconfirmed") {
        toast(`${report.what}: ${report.detail}`, true);
      }
    } catch (error) {
      toast(error.message, true);
    } finally {
      button.disabled = false;
      refresh();
    }
  };
}

// --- signing in ------------------------------------------------------

function showDoor() {
  clearInterval(state.timer);
  $("home").hidden = true;
  $("door").hidden = false;
  $("password").focus();
}

function showHome() {
  $("door").hidden = true;
  $("home").hidden = false;
  open(location.hash.slice(1) || "chat");
  clearInterval(state.timer);
  state.timer = setInterval(() => { if (!document.hidden) refresh(); }, 4000);
}

$("sign-in").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("sign-in-problem").textContent = "";
  try {
    await post("sign-in", { password: $("password").value });
    $("password").value = "";
    showHome();
  } catch (error) {
    $("sign-in-problem").textContent = error.message;
    $("password").select();
  }
});

// In the phone app, the way back to its first screen, where you choose which home to open.
const inApp = navigator.userAgent.includes("BomaApp") && !document.querySelector(".demo");
const otherHome = () => (inApp ? el("p", { class: "hint other-home" }, `This phone opens ${location.host}. `,
  el("a", { href: "boma-app:home" }, "Open a different home")) : "");
if (inApp) $("sign-in").after(otherHome());

// --- moving around ---------------------------------------------------

function open(view) {
  if (!["chat", "house", "rules", "log"].includes(view)) view = "chat";
  state.view = view;
  history.replaceState(null, "", `#${view}`);
  layout();
  refresh();
  if (view === "chat") scrollTalk(true);
}

function layout() {
  // On a wide screen the chat stays put and the other sections open beside it.
  const beside = wide.matches && state.view === "chat" ? "house" : state.view;
  for (const view of ["chat", "house", "rules", "log"]) {
    $(view).hidden = !(view === beside || (view === "chat" && wide.matches));
  }
  for (const tab of $("tabs").children) {
    tab.setAttribute("aria-current", tab.dataset.view === (wide.matches ? beside : state.view) ? "page" : "false");
  }
}
const showing = (view) => !$(view).hidden;

$("tabs").addEventListener("click", (event) => {
  const tab = event.target.closest("button");
  if (tab) open(tab.dataset.view);
});
wide.addEventListener("change", () => { layout(); refresh(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("home").hidden) refresh(); });

async function refresh() {
  try {
    const jobs = [get("overview").then(drawOverview)];
    if (showing("house")) jobs.push(drawHouse());
    if (showing("rules")) jobs.push(get("rules").then(drawRules).catch(cannotShow("rules")));
    if (showing("log")) jobs.push(get("log").then(drawLog));
    await Promise.all(jobs);
  } catch (error) {
    if (!(error instanceof Problem)) throw error;
  }
}

// Only touch the page when something changed, so nothing flickers or loses focus.
function changed(section, data) {
  const now = JSON.stringify(data);
  if (state.drawn[section] === now) return false;
  state.drawn[section] = now;
  return true;
}

function cannotShow(section) {
  return (error) => {
    if (!(error instanceof Problem) || !$("lost").hidden) throw error;
    if (changed(section, error.message)) {
      $(section).replaceChildren(el("div", { class: "empty" }, el("h2", {}, "Boma can’t show this right now"),
        el("p", {}, error.message)));
    }
  };
}

// --- header, cards and chat ------------------------------------------

function drawOverview(overview) {
  state.overview = overview;
  const { ai } = overview;
  $("ai").setAttribute("aria-checked", ai.enabled);
  $("ai").querySelector(".switch-words").textContent = ai.enabled ? "AI on" : "AI off";
  drawAsks(overview.approvals);
  drawTalk(overview);
}

$("ai").addEventListener("click", press(async () => {
  const enabled = $("ai").getAttribute("aria-checked") !== "true";
  await post("ai", { enabled });
  toast(enabled ? "The AI is on." : "The AI is off. Saved rules still run.");
}));

function timeLeft(until) {
  const minutes = Math.ceil((until - Date.now() / 1000) / 60);
  if (minutes > 90) return `Answer within ${Math.round(minutes / 60)} hours`;
  return minutes > 1 ? `Answer within ${minutes} minutes` : "Answer within a minute";
}

function drawAsks(approvals) {
  if (!changed("asks", approvals.map((a) => [a.id, timeLeft(a.expires)]))) return;
  $("asks").replaceChildren(...approvals.map((a) => el("article", { class: "ask" },
    el("div", { class: "ask-words" },
      el("h2", {}, `${a.title}?`),
      a.lines.length > 1 ? el("ol", {}, a.lines.map((line) => el("li", {}, line))) : el("p", {}, a.lines[0] ?? ""),
      el("p", { class: "hint" }, timeLeft(a.expires))),
    el("div", { class: "ask-buttons" },
      el("button", { class: "approve", onclick: press(() => answer(a, true)) }, "Approve"),
      el("button", { class: "decline", onclick: press(() => answer(a, false)) }, "Decline")))));
}

async function answer(approval, approve) {
  const done = await post(`approvals/${approval.id}`, { approve });
  if (showing("chat")) return; // the chat already says what happened
  toast(approve ? `${done.title}: ${done.result}` : `Declined: ${done.title}`, approve && done.status !== "done");
}

const EXAMPLES = {
  practice: ["Turn everything off downstairs", "When Amina gets home after dark, turn on the hall light",
    "Unlock the front door", "What’s still on?"],
  real: ["What’s still on?", "Turn everything off downstairs", "At sunset, turn on the outside lights",
    "Have you found any new devices?"],
};

function drawTalk({ chat, busy, ai, house }) {
  const thinking = busy || state.sending !== null;
  if (!changed("talk", [chat, thinking, ai, state.sending])) return;
  const items = chat.map(bubble);
  if (state.sending !== null && chat.findLast((c) => c.role === "you")?.text !== state.sending) {
    items.push(el("p", { class: "you" }, state.sending));
  }
  if (thinking) items.push(el("p", { class: "thinking" }, "Thinking", el("i"), el("i"), el("i")));
  if (!items.length) items.push(welcome(ai, house));
  const talk = $("talk");
  const atEnd = talk.scrollHeight - talk.scrollTop - talk.clientHeight < 80;
  talk.replaceChildren(...items);
  scrollTalk(atEnd);
}

function welcome(ai, house) {
  const words = house.note ?? (house.practice
    ? "This is a practice house. Nothing here is real, so try anything."
    : "Boma is connected to your home. Say what you want in your own words.");
  return el("div", { class: "welcome" },
    el("h2", {}, "What should your home do?"),
    el("p", {}, words),
    ai.ready ? null : el("p", { class: "setup" }, "To chat, Boma needs a Claude key. Put ANTHROPIC_API_KEY in the .env " +
      "file and restart Boma. House, Rules and Log work without it."),
    el("ul", {}, (house.examples ?? EXAMPLES[house.practice ? "practice" : "real"]).map((text) => el("li", {},
      el("button", { onclick: () => { $("words").value = text; grow(); $("words").focus(); } }, text)))));
}

const MARKS = { done: "Done", unconfirmed: "Not confirmed", failed: "Failed", refused: "Not done" };

function bubble({ role, text }) {
  if (role === "doing") {
    const [what, status, detail] = text.split("\n");
    return el("p", { class: `doing ${status}` }, el("span", {}, what), el("b", {}, MARKS[status] ?? status),
      status !== "done" && detail ? el("small", {}, detail) : null);
  }
  return el("p", { class: role }, text);
}

function scrollTalk(yes) {
  if (yes) $("talk").scrollTop = $("talk").querySelector(".welcome") ? 0 : $("talk").scrollHeight;
}

function grow() {
  const box = $("words");
  box.style.height = "auto";
  box.style.height = `${Math.min(box.scrollHeight + 2, 160)}px`;
}
$("words").addEventListener("input", grow);
$("words").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    $("say").requestSubmit();
  }
});

$("say").addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = $("words").value.trim();
  if (!text || state.sending !== null) return;
  state.sending = text;
  $("words").value = "";
  grow();
  $("send").disabled = true;
  if (state.overview) drawTalk(state.overview);
  scrollTalk(true);
  try {
    const reader = (await call("chat", { text })).body.getReader();
    while (!(await reader.read()).done) await refresh(); // each piece of news is already in the transcript
  } catch (error) {
    if (error instanceof Problem) {
      $("words").value = text; // it never arrived, so give it back
      grow();
      toast(error.message, true);
    } // otherwise the connection dropped part-way: Boma carries on, and the next refresh shows the result
  } finally {
    state.sending = null;
    $("send").disabled = false;
    await refresh();
    scrollTalk(true);
  }
});

// --- house -----------------------------------------------------------

const LIT = new Set(["on", "playing", "heat", "cool", "auto", "heat_cool", "dry", "fan_only", "cleaning", "buffering"]);
const lit = (d) => d.button && LIT.has(d.state);
const ajar = (d) => (d.kind === "lock" && d.state === "unlocked")
  || (d.kind === "cover" && d.device_class !== "curtain" && ["open", "opening"].includes(d.state)
    && ["garage", "door", "gate"].includes(d.device_class));

function height(floor) {
  if (/attic|loft|roof|top/i.test(floor)) return 9;
  if (/outside|outdoor|garden|yard/i.test(floor)) return -9;
  if (/base|cellar|lower/i.test(floor)) return -5;
  if (/ground|down|main/i.test(floor)) return 0;
  const number = floor.match(/\d+/);
  return number ? Number(number[0]) : /up|first/i.test(floor) ? 1 : 0.5;
}

async function drawHouse() {
  get("connections").then((answer) => { state.connections = answer.connections; layHouse(); }).catch(() => {});
  try {
    const [{ devices }, { devices: found }] = await Promise.all([get("devices"),
      get("new-devices").catch(() => ({ devices: [] }))]); // not being able to look for new ones shouldn't hide the rest
    state.house = { devices, found };
  } catch (error) {
    state.house = null;
    return cannotShow("house")(error);
  }
  layHouse();
}

function layHouse() {
  if (!state.house || $("house").querySelector("select:focus, input:focus")) return; // don't take away what someone is using
  const { devices, found } = state.house;
  if (!changed("house", [devices, found, state.connections])) return;
  const floors = new Map();
  const loose = [];
  for (const d of devices) {
    if (!d.room) { loose.push(d); continue; }
    const floor = d.floor ?? "";
    if (!floors.has(floor)) floors.set(floor, new Map());
    const rooms = floors.get(floor);
    if (!rooms.has(d.room)) rooms.set(d.room, []);
    rooms.get(d.room).push(d);
  }
  const stacked = [...floors].sort((a, b) => height(b[0]) - height(a[0]));
  const inside = stacked.filter(([floor]) => height(floor) > -9 || stacked.length === 1);
  const outside = stacked.filter((entry) => !inside.includes(entry));
  const kept = $("house").scrollTop;
  $("house").replaceChildren(
    stacked.length ? drawing(inside, outside, devices)
      : devices.length ? el("div", { class: "house-top" }, el("p", { class: "scene-line" }, howMany(devices)), connectButton()) : "",
    devices.length && !stacked.length ? el("p", { class: "hint tip" },
      "Give your devices rooms in Home Assistant and Boma will draw your home here.") : "",
    found.length ? el("section", { class: "room found" }, el("h3", {}, "Found nearby"), el("ul", {}, found.map((n) =>
      el("li", {}, el("div", {}, el("b", {}, n.name), el("span", {}, `${n.maker}, found by ${n.found_by}`)),
        el("button", { "aria-label": `Add ${n.name}`, onclick: press(() => addFound(n)) }, "Add"))))) : "",
    ...stacked.flatMap(([, rooms]) => [...rooms].map(([name, things]) => room(name, things))),
    loose.length ? room(stacked.length ? "People and everything else" : "Devices", loose) : "",
    devices.length ? "" : el("div", { class: "empty" }, el("h2", {}, "No devices yet"),
      el("p", {}, "Connect the systems you own and their devices will show up here."),
      connectButton("primary")),
    connected(state.connections),
    otherHome(),
  );
  $("house").scrollTop = kept;
}

const connectButton = (kind = "") => el("button", { class: kind, onclick: openSheet }, "Connect a system");
const howMany = (devices) => {
  const on = devices.filter(lit).length;
  return on ? `${on} ${on === 1 ? "thing is" : "things are"} on` : "Everything is off";
};
const slug = (name) => `room-${name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-")}`;

// The home itself: floors stacked under a roof, each room a window that glows when its lights are on.
function drawing(inside, outside, devices) {
  const windowFor = ([name, things]) => {
    const glows = things.some((d) => d.kind === "light" && d.state === "on");
    const count = things.filter(lit).length;
    const open = things.filter(ajar);
    const words = open.length ? open.map((d) => (d.kind === "lock" ? "Unlocked" : "Open"))[0] : count ? `${count} on` : "All off";
    return el("button", {
      class: `pane${glows ? " glows" : ""}${open.length ? " ajar" : ""}`,
      onclick: () => document.getElementById(slug(name))?.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }),
    }, el("span", { class: "glass", "aria-hidden": true }), el("b", {}, name), el("small", {}, words));
  };
  return el("div", { class: "scene" },
    el("div", { class: "house-top" }, el("p", { class: "scene-line" }, howMany(devices)), connectButton()),
    el("div", { class: "building" }, el("div", { class: "roof", "aria-hidden": true }),
      inside.map(([floor, rooms]) => el("div", { class: "floor" }, floor ? el("h2", {}, floor) : null,
        el("div", { class: "panes" }, [...rooms].map(windowFor))))),
    outside.length ? el("div", { class: "yard" }, outside.map(([floor, rooms]) => [el("h2", {}, floor),
      el("div", { class: "panes" }, [...rooms].map(windowFor))])) : null);
}

function room(name, things) {
  return el("section", { class: "room", id: slug(name) }, el("h3", {}, name), el("ul", {}, things.map(thing)));
}

function about(d) {
  const x = d.details;
  const words = [d.state === "unavailable" ? "offline" : d.words];
  if (["sensor", "number", "input_number"].includes(d.kind) && x.unit && words[0] !== "offline") {
    words[0] += x.unit === "%" ? "%" : ` ${x.unit}`;
  }
  if (d.kind === "weather" && x.temperature != null) words.push(`${x.temperature} ${x.unit ?? "°"}`);
  if (d.state === "on" && x.brightness_percent != null) words.push(`${x.brightness_percent}% bright`);
  if (d.kind === "climate" && x.current_temperature != null) words.push(`room is ${x.current_temperature}°`);
  if (d.kind === "climate" && d.state !== "off" && x.temperature != null) words.push(`set to ${x.temperature}°`);
  if (d.kind === "media_player" && lit(d) && x.volume_percent != null) words.push(`volume ${x.volume_percent}%`);
  return words.join(", ");
}

function thing(d) {
  const button = d.button && el("button", {
    "aria-label": `${d.button.words} ${d.name}`,
    onclick: press(() => post(`devices/${encodeURIComponent(d.id)}`, { command: d.button.command })),
  }, d.button.words);
  const pretend = d.pretend && el("button", { class: "pretend",
    onclick: press(() => post("pretend", { device_id: d.id, state: d.pretend.state })) }, `Pretend: ${d.pretend.words}`);
  const online = d.state !== "unavailable";
  const pick = online && picker(d);
  return el("li", { class: online ? (lit(d) ? "lit" : "") : "offline" },
    el("div", {}, el("b", {}, d.name), el("span", {}, about(d)), pick || null), button || pretend || null);
}

// Things with a list or a number to set, rather than one obvious button.
function picker(d) {
  const x = d.details, send = (body) => press(() => post(`devices/${encodeURIComponent(d.id)}`, body()));
  const choices = d.kind === "media_player" ? (d.state !== "off" && x.sources) : x.options;
  if (choices?.length) {
    const now = d.kind === "media_player" ? x.source : d.state;
    const list = el("select", { "aria-label": d.kind === "media_player" ? `What ${d.name} plays from` : d.name,
      onchange: (event) => { list.blur(); send(() => ({ command: d.kind === "media_player" ? "choose_source" : "choose",
        choice: list.value }))(event); } },
      choices.includes(now) ? null : el("option", { value: "" }, "Choose"),
      choices.map((c) => el("option", { value: c, selected: c === now }, c.replaceAll("_", " "))));
    return list;
  }
  if (d.kind === "number" || d.kind === "input_number") {
    const box = el("input", { type: "number", min: x.min, max: x.max, step: x.step ?? "any", value: d.state, "aria-label": d.name });
    return el("form", { class: "set", onsubmit: (event) => {
      event.preventDefault();
      box.blur();
      send(() => ({ command: "set_value", value: Number(box.value) }))({ currentTarget: event.submitter ?? box });
    } }, box, el("button", {}, "Set"));
  }
  return null;
}

// --- connecting systems ------------------------------------------------
// The server says what to ask, one step at a time. What someone types goes back to it and is never kept here.

const sheet = $("sheet");
const setup = { key: "", timer: null, asked: 0, drawn: "" };
const at = (key) => `connecting/${encodeURIComponent(key)}`;

function frame(title, ...inside) {
  const top = el("div", { class: "sheet-top" }, el("h2", { id: "sheet-title", tabindex: "-1" }, title),
    el("button", { onclick: closeSheet }, "Close"));
  sheet.replaceChildren(top, el("div", { class: "sheet-body" }, inside));
  if (!sheet.open) sheet.showModal();
}

function leaveStep() {
  clearTimeout(setup.timer);
  setup.asked += 1; // answers still on their way are for a step nobody is looking at
  if (setup.key) post(`${at(setup.key)}/close`).catch(() => {});
  setup.key = setup.drawn = "";
}

function closeSheet() {
  leaveStep();
  sheet.close();
  sheet.replaceChildren();
  refresh();
}
sheet.addEventListener("cancel", (event) => { event.preventDefault(); closeSheet(); });

// Someone's own words can't be trusted as a page, so only links, bold and lists are understood, and all of it is text.
function rich(text) {
  const line = (words) => words.split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s<>"')]+[^\s<>"').,;:!?])/).map((part) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    const address = link ? link[2] : part;
    if (/^https?:\/\//.test(address)) return away(address, link ? link[1] : part);
    if (link) return link[1];
    if (/^\*\*.+\*\*$/.test(part)) return el("b", {}, part.slice(2, -2));
    return /^`.+`$/.test(part) ? el("code", {}, part.slice(1, -1)) : part;
  });
  return (text || "").replace(/\s*```\w*\n([^`]+?)\n?```\s*/g, "\n\n`$1`\n\n").split(/\n{2,}/).filter((p) => p.trim()).map((block) => {
    const lines = block.split("\n").filter((l) => l.trim());
    if (lines.every((l) => /^\s*(?:[-*]|\d+[.)])\s/.test(l))) {
      return el(/^\s*\d/.test(lines[0]) ? "ol" : "ul", {}, lines.map((l) => el("li", {}, line(l.replace(/^\s*(?:[-*]|\d+[.)])\s+/, "")))));
    }
    return el("p", {}, lines.flatMap((l, i) => (i ? [el("br"), ...line(l.replace(/^#+ /, ""))] : line(l.replace(/^#+ /, "")))));
  });
}
const away = (address, words, props = {}) => el("a", { href: address, target: "_blank", rel: "noopener noreferrer", ...props }, words);

let typing;
function openSheet() {
  leaveStep();
  const results = el("div", { class: "found-systems", "aria-live": "polite" });
  const box = el("input", { type: "search", id: "system-name", placeholder: "Such as Tapo, Hue or Zigbee", autocomplete: "off",
    spellcheck: "false", enterkeyhint: "search", oninput: () => { clearTimeout(typing); typing = setTimeout(look, 250); } });
  const look = async () => {
    const mine = setup.asked += 1;
    try {
      const found = await get(`systems?q=${encodeURIComponent(box.value.trim())}`);
      if (mine === setup.asked) results.replaceChildren(...drawSystems(found, box.value.trim()));
    } catch (error) {
      if (mine === setup.asked) results.replaceChildren(el("p", { class: "problem" }, error.message));
    }
  };
  frame("Connect a system", el("form", { onsubmit: (event) => { event.preventDefault(); clearTimeout(typing); look(); } },
    el("label", { for: "system-name" }, "Brand or system"), box), results);
  results.append(el("p", { class: "hint" }, "Getting the list."));
  if (wide.matches) box.focus();
  look();
}

function drawSystems({ systems, note, more, total }, words) {
  return [
    note && el("p", { class: "aside" }, note),
    !words && el("h3", {}, "Popular"),
    el("ul", {}, systems.map((s) => el("li", {}, el("button", { onclick: () => connect(s) },
      el("b", {}, s.name),
      el("span", {}, [s.maker, s.pairs ? "Connected. Press to add a device" : s.connected ? "Connected. Press to add another"
        : s.here ? "" : "Set up by editing a file"].filter(Boolean).join(". ")))))),
    more ? el("p", { class: "hint" }, `And ${more} more. Type a little more of the name.`) : null,
    words ? null : el("p", { class: "hint" }, `Boma can connect ${total.toLocaleString()} brands and systems. Type a name to find yours.`),
  ].filter(Boolean);
}

const connect = (system) => goOn(system.name, () => post(`systems/${encodeURIComponent(system.id)}`), true);

async function addFound(found) {
  const report = await post(`new-devices/${encodeURIComponent(found.id)}`);
  if (report.status === "more") goOn(found.name, () => get(at(report.key)), true);
  return report;
}

// Ask for the next step and draw it. `fresh` shows that something is happening before the first answer.
async function goOn(name, ask, fresh = false) {
  clearTimeout(setup.timer);
  const mine = setup.asked += 1;
  if (fresh) frame(name, waiting("Getting this ready."));
  try {
    const page = await ask();
    if (mine === setup.asked) drawStep(page);
    else if (page.key && page.key !== setup.key) post(`${at(page.key)}/close`).catch(() => {}); // closed meanwhile
  } catch (error) {
    if (mine !== setup.asked) return;
    setup.key = "";
    frame(name, el("p", { class: "problem", role: "alert" }, error.message),
      el("div", { class: "row" }, el("button", { onclick: openSheet }, "Back to the list")));
  }
}

const waiting = (...words) => el("div", { class: "thinking waiting" }, el("div", {}, words), el("i"), el("i"), el("i"));
const again = (name, seconds) => {
  const { key } = setup, mine = setup.asked;
  setup.timer = setTimeout(() => { if (mine === setup.asked) goOn(name, () => get(at(key))); }, seconds * 1000);
};

function drawStep(page) {
  const name = page.system || $("sheet-title")?.textContent || "";
  setup.key = page.key;
  const same = JSON.stringify(page) === setup.drawn;
  setup.drawn = JSON.stringify(page);
  if (page.type === "wait") again(name, 2);
  if (page.type === "open" || page.type === "pair") again(name, 3);
  if (same && page.type !== "form") return;
  const title = page.title || name;
  const links = page.links?.length ? el("p", { class: "links" }, page.links.map((l) => away(l.url, l.label))) : null;
  const next = (body) => goOn(name, () => post(at(page.key), body));
  if (page.type === "form") return drawForm(page, title, links, next);
  if (page.type === "menu") {
    frame(title, rich(page.text), el("ul", { class: "found-systems" }, page.options.map((o) => el("li", {},
      el("button", { onclick: () => next({ answers: { choice: o.value } }) }, el("b", {}, o.label))))));
  } else if (page.type === "open") {
    frame(title, rich(page.text), el("div", { class: "row" }, away(page.url, `Open the ${name} page`, { class: "button primary" }),
      el("button", { onclick: () => next({ again: true }) }, "I’ve finished there")));
  } else if (page.type === "wait") {
    frame(title, waiting(rich(page.text)));
  } else if (page.type === "pair") {
    frame(title, rich(page.text),
      page.found.length ? el("ul", { class: "joined" }, page.found.map((f) => el("li", {}, `${f} has joined`))) : null,
      page.seconds ? waiting(`Listening for ${page.seconds} more seconds`) : el("p", {}, page.found.length ? "Finished listening."
        : "Nothing joined. Reset the device, bring it closer and try again."),
      el("div", { class: "row" }, el("button", { onclick: closeSheet }, "Done")));
  } else {
    setup.key = "";
    const done = page.type === "done";
    frame(done ? `${title} is connected` : title, done ? el("p", {}, "Its devices show up on the House tab in a moment. Give them "
      + "rooms in Home Assistant and Boma will draw them in your home.") : rich(page.text), links,
      el("div", { class: "row" }, done ? el("button", { class: "primary", onclick: closeSheet }, "Done") : null,
        el("button", { onclick: openSheet }, done ? "Connect another" : "Back to the list")));
    if (done) refresh();
  }
  $("sheet-title").focus();
}

function drawForm(page, title, links, next) {
  const readers = new Map(), groups = new Map();
  for (const f of page.fields) {
    const [node, read] = question(f, page.errors[f.id]);
    readers.set(f.id, read);
    if (!groups.has(f.group)) groups.set(f.group, []);
    groups.get(f.group).push([node, page.errors[f.id] || (f.required && f.value === undefined)]);
  }
  const go = el("button", { class: "primary" }, page.last || !page.fields.length ? "Connect" : "Continue");
  frame(title, rich(page.text), links,
    page.errors[""] ? el("p", { class: "problem", role: "alert" }, page.errors[""]) : null,
    el("form", { class: "questions", novalidate: true, onsubmit: async (event) => {
      event.preventDefault();
      go.disabled = true;
      go.textContent = "Checking";
      const answers = {};
      for (const [id, read] of readers) answers[id] = await read();
      next({ answers });
    } },
    [...groups].map(([group, nodes]) => (group ? el("details", { open: nodes.some(([, needed]) => needed) },
      el("summary", {}, group), nodes.map(([node]) => node)) : nodes.map(([node]) => node))), go));
  (sheet.querySelector("[aria-invalid=true]") ?? $("sheet-title")).focus();
}

const NAMES = (kind) => { try { return new Intl.DisplayNames(undefined, { type: kind }); } catch { return { of: (code) => code }; } };

// One question as [what to show, how to read the answer].
function question(f, wrong) {
  const id = `q-${f.id}`, notes = [f.help && `${id}-help`, wrong && `${id}-wrong`].filter(Boolean).join(" ");
  const common = { id, "aria-describedby": notes || null, "aria-invalid": wrong ? "true" : null, required: f.required };
  const label = (words = f.label) => el("label", { for: id }, words, f.required ? null : el("small", {}, " (optional)"));
  const after = [f.help ? el("div", { class: "hint", id: `${id}-help` }, rich(f.help)) : null,
    wrong ? el("p", { class: "problem", id: `${id}-wrong` }, wrong) : null];
  const plain = (props) => el("input", { ...common, value: f.value ?? "", autocapitalize: "none", autocomplete: "off", spellcheck: "false", ...props });
  const wrap = (...inside) => el("div", { class: "question" }, inside, after);

  if (f.kind === "yesno") {
    const box = el("input", { ...common, required: null, type: "checkbox", checked: f.value === true });
    return [wrap(el("label", { class: "tick" }, box, f.label)), () => box.checked];
  }
  if (f.kind === "choice") {
    const names = f.names && NAMES(f.names);
    const options = f.options.map((o) => ({ ...o, label: names ? names.of(o.label) ?? o.label : o.label }));
    if (names) options.sort((a, b) => a.label.localeCompare(b.label));
    const list = el("select", common, f.value ? null : el("option", { value: "" }, "Choose"),
      options.map((o) => el("option", { value: o.value, selected: o.value === f.value }, o.label)));
    return [wrap(label(), list, options.length ? null : el("p", { class: "hint" }, "There is nothing to choose from yet.")), () => list.value];
  }
  if (f.kind === "choices") {
    const boxes = f.options.map((o) => el("input", { type: "checkbox", value: o.value, checked: f.value?.includes(o.value) }));
    return [el("fieldset", { class: "question" }, el("legend", {}, f.label), el("div", { class: "ticks" },
      boxes.map((box, i) => el("label", { class: "tick" }, box, f.options[i].label))), after),
    () => boxes.filter((b) => b.checked).map((b) => b.value)];
  }
  if (f.kind === "qr") {
    return [el("div", { class: "question" }, el("img", { class: "qr", src: f.picture, width: 240, height: 240, alt: "Code to scan" }),
      el("p", { class: "hint" }, "Scan this with the maker’s app. If that app is on this phone, take a screenshot and open it from the app’s scanner.")), () => null];
  }
  if (f.kind === "file") {
    const box = el("input", { ...common, type: "file", accept: f.accept });
    return [wrap(label(), box), async () => {
      if (!box.files[0]) return null;
      const bytes = new Uint8Array(await box.files[0].arrayBuffer());
      let text = "";
      for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return { name: box.files[0].name, data: btoa(text) };
    }];
  }
  if (f.kind === "secret") {
    const box = plain({ type: "password", autocomplete: "new-password" });
    const show = el("button", { type: "button", "aria-pressed": "false", onclick: () => {
      box.type = box.type === "password" ? "text" : "password";
      show.setAttribute("aria-pressed", box.type === "text");
    } }, "Show");
    return [wrap(label(), el("div", { class: "field" }, box, show)), () => box.value];
  }
  if (f.kind === "long" || f.kind === "lines") {
    const box = el("textarea", { ...common, rows: 3, spellcheck: "false" }, f.value ?? "");
    return [wrap(label(), box, f.kind === "lines" ? el("p", { class: "hint" }, "One on each line") : null), () => box.value];
  }
  const kinds = { number: { type: "number", step: "any", inputmode: "decimal" }, date: { type: "date" }, time: { type: "time" },
    "datetime-local": { type: "datetime-local" } };
  const box = plain({ type: "text", placeholder: f.example && `Such as ${f.example}`, list: f.suggestions && `${id}-list`, ...kinds[f.kind] });
  return [wrap(label(f.unit ? `${f.label} (${f.unit})` : f.label), box,
    f.suggestions ? el("datalist", { id: `${id}-list` }, f.suggestions.map((s) => el("option", { value: s }))) : null), () => box.value];
}

// What is connected, on the House tab. Closed unless something needs a person.
function connected(rows) {
  if (!rows.length) return "";
  const wrong = rows.filter((r) => !r.ok).length;
  const was = $("house").querySelector(".connections");
  return el("details", { class: "room connections", open: was ? was.open || (wrong > 0 && !was.dataset.wrong) : wrong > 0, "data-wrong": wrong > 0 },
    el("summary", {}, el("h3", {}, wrong ? `Connected systems: ${wrong} ${wrong === 1 ? "needs" : "need"} a look` : `Connected systems (${rows.length})`)),
    el("ul", {}, rows.map((r) => {
      const name = r.title || r.name, button = (words, work, props = {}) => el("button", { ...props, "aria-label": `${words}: ${name}`, onclick: work }, words);
      const send = (what) => press(() => post(`connections/${encodeURIComponent(r.id)}`, { do: what }));
      const remove = button("Disconnect", () => { remove.replaceWith(button("Yes, disconnect", send("disconnect"), { class: "danger" })); });
      return el("li", { class: r.ok ? "lit" : "offline" },
        el("div", {}, el("b", {}, name), el("span", {}, r.title && r.title !== r.name ? `${r.name}. ${r.words}` : r.words),
          el("div", { class: "row" },
            r.sign_in ? button("Sign in again", () => goOn(name, () => get(at(r.sign_in)), true), { class: "primary" })
              : r.pairs ? button("Add a device", () => connect({ id: r.system, name: r.name }))
                : r.ok ? null : button("Try again", send("retry")),
            remove)));
    })));
}

// --- rules and log ---------------------------------------------------

function when(time) {
  const date = new Date(typeof time === "number" ? time * 1000 : time);
  const clock = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return date.toDateString() === new Date().toDateString() ? clock
    : `${date.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}, ${clock}`;
}

function drawRules({ rules }) {
  if (!changed("rules", rules)) return;
  if (!rules.length) {
    $("rules").replaceChildren(el("div", { class: "empty" }, el("h2", {}, "No rules yet"),
      el("p", {}, "A rule is something your home does by itself. Describe one in the chat and Boma will show it to you before saving it."),
      el("button", { class: "primary", onclick: () => {
        open("chat");
        $("words").value = "At sunset, turn on ";
        grow();
        $("words").focus();
      } }, "Write a rule")));
    return;
  }
  $("rules").replaceChildren(...rules.map((r) => {
    const button = (words, what, props = {}) => el("button", { ...props,
      onclick: press(() => post(`rules/${r.id}`, { do: what })) }, words);
    const remove = el("button", { onclick: () => {
      remove.replaceWith(button("Delete for good", "delete", { class: "danger" }));
    } }, "Delete");
    return el("article", { class: `rule${r.enabled ? "" : " paused"}` },
      el("h2", {}, r.name),
      el("ol", {}, r.lines.map((line) => el("li", {}, line))),
      el("p", { class: "hint" }, `${r.enabled ? "" : "Paused. "}${r.last_ran ? `Last ran ${when(r.last_ran)}` : "Hasn’t run yet"}`),
      el("div", { class: "row" }, r.enabled ? button("Pause", "pause") : button("Resume", "resume"),
        button("Run now", "run"), remove));
  }));
}

function drawLog({ entries }) {
  if (!changed("log", entries)) return;
  $("log").replaceChildren(entries.length
    ? el("ol", { class: "log" }, entries.map((e) => el("li", { class: /^(Failed|Refused|Sent, but|Not)/.test(e.result) ? "bad" : "" },
      el("time", {}, when(e.at)), el("div", {}, el("b", {}, e.what), el("span", {}, `${e.who}. ${e.result}`)))))
    : el("div", { class: "empty" }, el("h2", {}, "Nothing has happened yet"),
      el("p", {}, "Everything you or the AI does shows up here.")));
}

// --- start -----------------------------------------------------------

get("session").then(({ signed_in }) => (signed_in ? showHome() : showDoor())).catch(showDoor);
