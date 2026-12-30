// Boma's page. The server holds the truth; this draws it. Text is only ever set as text, never as HTML.

const $ = (id) => document.getElementById(id);
const wide = matchMedia("(min-width: 62rem)");
const state = { view: "chat", overview: null, sending: null, drawn: {}, timer: null };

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
const otherHome = () => inApp && el("p", { class: "hint other-home" }, `This phone opens ${location.host}. `,
  el("a", { href: "boma-app:home" }, "Open a different home"));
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
  let devices, found;
  try {
    [{ devices }, { devices: found }] = await Promise.all([get("devices"),
      get("new-devices").catch(() => ({ devices: [] }))]); // not being able to look for new ones shouldn't hide the rest
  } catch (error) {
    return cannotShow("house")(error);
  }
  if (!changed("house", [devices, found])) return;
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
      : devices.length ? el("p", { class: "hint tip" }, "Give your devices rooms in Home Assistant and Boma will draw your home here.") : "",
    found.length ? el("section", { class: "room found" }, el("h3", {}, "Found nearby"), el("ul", {}, found.map((n) =>
      el("li", {}, el("div", {}, el("b", {}, n.name), el("span", {}, `${n.maker}, found by ${n.found_by}`)),
        el("button", { onclick: press(() => post(`new-devices/${encodeURIComponent(n.id)}`)) }, "Add"))))) : "",
    ...stacked.flatMap(([, rooms]) => [...rooms].map(([name, things]) => room(name, things))),
    loose.length ? room(stacked.length ? "People and everything else" : "Devices", loose) : "",
    devices.length ? "" : el("div", { class: "empty" }, el("h2", {}, "No devices yet"),
      el("p", {}, "Add your first device in Home Assistant, or from Found nearby when it shows up here.")),
    otherHome(),
  );
  $("house").scrollTop = kept;
}

const slug = (name) => `room-${name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-")}`;

// The home itself: floors stacked under a roof, each room a window that glows when its lights are on.
function drawing(inside, outside, devices) {
  const on = devices.filter(lit).length;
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
    el("p", { class: "scene-line" }, on ? `${on} ${on === 1 ? "thing is" : "things are"} on` : "Everything is off"),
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
  if (d.kind === "sensor" && x.unit) words[0] += x.unit === "%" ? "%" : ` ${x.unit}`;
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
  return el("li", { class: d.state === "unavailable" ? "offline" : lit(d) ? "lit" : "" },
    el("div", {}, el("b", {}, d.name), el("span", {}, about(d))), button || pretend || null);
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
