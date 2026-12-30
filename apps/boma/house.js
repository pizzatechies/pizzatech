// The practice house, the safety rules and the approvals, for the demo that runs in a browser.
// This mirrors boma/catalog.py, rules.py, practice.py and steward.py. The tables come from those files through
// scripts/build_demo.py, and tests/test_demo.py checks that both give the same answers.

import DATA from "./data.js";

export const { COMMANDS, AI_OFF, COLOR_NAMES, UNKNOWN_SYSTEM } = DATA;
export const AI = "Boma AI";
const DEVICE_TTL = 5 * 60;
const OTHER_TTL = 24 * 3600;
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const OFFLINE = ["unavailable", "unknown"];

export class HouseError extends Error {}

const g = (n) => String(Number(Number(n).toPrecision(6)));
const now = () => Date.now() / 1000;
const isOffline = (d) => d.state === "unavailable";
const settingsOf = ({ device_id, command, ...rest }) => Object.fromEntries(
  Object.entries(rest).filter(([, v]) => v !== undefined && v !== null));
const has = (v) => v !== undefined && v !== null;

// --- catalog.py ------------------------------------------------------

export function mentions(device, words) {
  const text = `${device.name} ${device.id.split(".").slice(1).join(".")}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ");
  return new RegExp(`\\b(?:${words})s?\\b`).test(text);
}

function risk(device, action, command, unattended) {
  const { kind } = device, name = action.command, w = DATA.WORDS, heats = DATA.HEATS;
  if (command.asks) return command.asks;
  if (kind === "climate") {
    if (name === "set_mode" && !DATA.COOL_MODES.includes(action.mode)) return heats;
    if (name === "set_temperature") {
      const mode = action.mode || (unattended ? "" : device.state);
      return DATA.COOL_MODES.includes(mode) && mode !== "off" ? "" : heats;
    }
  }
  if (kind === "cover" && (name === "open" || (name === "set_position" && action.position_percent))) {
    if (!DATA.WINDOW_COVERINGS.includes(device.device_class) || mentions(device, w.ENTRY)) {
      return "it opens a way into your home";
    }
  }
  if (name === "turn_on") {
    if (mentions(device, kind === "light" ? "heat|heater" : w.HEAT)) return "it gets hot";
    if (kind !== "light" && mentions(device, w.ENTRY) && !mentions(device, w.LIGHT)) {
      return "it may open a way into your home";
    }
  }
  if (name === "turn_off" && kind !== "light" && mentions(device, w.KEEP_ON)) return "it usually has to stay on";
  return "";
}

function impossible(device, action, command) {
  const settings = settingsOf(action), x = device.details;
  for (const name of command.required) {
    if (!(name in settings)) return `${device.name} needs a ${name.split("_")[0]} for that.`;
  }
  for (const [name, value] of Object.entries(settings)) {
    if (![...command.optional, ...command.required].includes(name)) {
      const words = name.replaceAll("_", " ");
      return `${words[0].toUpperCase()}${words.slice(1)} doesn't apply to '${action.command}' on ${device.name}.`;
    }
    const [ability, sorry] = DATA.ABILITIES[name] ?? ["", ""];
    if (ability && !(x.can ?? [ability]).includes(ability)) return `${device.name} ${sorry}.`;
    if (name in DATA.PERCENTS && !(value >= 0 && value <= 100)) return `${DATA.PERCENTS[name]} has to be 0 to 100.`;
  }
  if (action.color && !COLOR_NAMES.includes(action.color.toLowerCase()) && !/^#[0-9a-fA-F]{6}$/.test(action.color)) {
    return "That colour isn't one Boma knows. Use a simple colour name or #rrggbb.";
  }
  if (has(action.warmth_kelvin) && !(action.warmth_kelvin >= 1500 && action.warmth_kelvin <= 9000)) {
    return "Warmth has to be 1500 to 9000 kelvin.";
  }
  if (has(action.temperature)) {
    const low = x.min_temperature ?? 5, high = x.max_temperature ?? 75;
    if (!(action.temperature >= low && action.temperature <= high)) {
      return `${device.name} only takes ${g(low)} to ${g(high)} degrees.`;
    }
  }
  if (action.mode && x.modes?.length && !x.modes.includes(action.mode)) {
    return `${device.name} has no '${action.mode}' mode. It has: ${x.modes.join(", ")}.`;
  }
  if (action.mode && !/^[a-z0-9_]{1,40}$/.test(action.mode)) return `${device.name} doesn't have that mode.`;
  if (has(action.choice)) {
    const choices = x[device.kind === "media_player" ? "sources" : "options"] ?? [];
    if (!choices.length) return `${device.name} has nothing to choose from right now.`;
    if (!choices.includes(action.choice)) return `${device.name} has no '${action.choice}'. It has: ${choices.slice(0, 30).join(", ")}.`;
  }
  if (has(action.value)) {
    if (!has(x.min) || !has(x.max)) return `${device.name} doesn't say which numbers it takes.`;
    if (!(action.value >= x.min && action.value <= x.max)) return `${device.name} only takes ${g(x.min)} to ${g(x.max)}.`;
  }
  if (has(action.button) && !/^[A-Za-z0-9_ .+:/-]{1,60}$/.test(action.button)) return `${device.name} doesn't have that button.`;
  return "";
}

export function check(device, action, unattended = false) {
  const verdict = (level, reason = "") => ({ level, reason });
  const commands = COMMANDS[device.kind];
  if (!commands) return verdict("refuse", `Boma can see ${device.name} but can't control it.`);
  const command = Object.hasOwn(commands, action.command) ? commands[action.command] : null;
  if (!command) {
    return verdict("refuse", `Boma can't '${action.command}' ${device.name}. It can: ${Object.keys(commands).join(", ")}.`);
  }
  if (isOffline(device) && !unattended) return verdict("refuse", `${device.name} is offline.`);
  const problem = impossible(device, action, command);
  if (problem) return verdict("refuse", problem);
  const reason = risk(device, action, command, unattended);
  return reason ? verdict("ask", reason) : verdict("allow");
}

export function label(device) {
  if (!device.room || device.name.toLowerCase().includes(device.room.toLowerCase())) return device.name;
  return `${device.name} (${device.room})`;
}

export function describe(device, action) {
  const { words } = COMMANDS[device.kind][action.command], name = label(device);
  if (action.command === "set_mode") return `${words} ${name} to ${action.mode}`;
  if (action.command === "return_to_base" || action.command === "dock") return `Send ${name} home`;
  if (has(action.choice)) return `${words} ${name} to ${action.choice.replaceAll("_", " ")}`;
  if (has(action.value)) return `${words} ${name} to ${g(action.value)} ${device.details.unit || ""}`.trim();
  if (has(action.button)) return `${words} ${action.button.replaceAll("_", " ")} on ${name}`;
  const amounts = [];
  if (has(action.temperature)) amounts.push(`${g(action.temperature)}°`);
  if (has(action.position_percent)) amounts.push(`${g(action.position_percent)}% open`);
  if (has(action.volume_percent)) amounts.push(`${g(action.volume_percent)}% volume`);
  if (has(action.humidity_percent)) amounts.push(`${g(action.humidity_percent)}% humidity`);
  if (amounts.length) return `${words} ${name} to ${amounts[0]}${action.mode ? `, ${action.mode} mode` : ""}`;
  const extras = [];
  if (has(action.brightness_percent)) extras.push(`${g(action.brightness_percent)}% brightness`);
  if (action.color) extras.push(action.color);
  if (has(action.warmth_kelvin)) extras.push(`${g(action.warmth_kelvin)}K white`);
  if (has(action.speed_percent)) extras.push(`${g(action.speed_percent)}% speed`);
  return [`${words} ${name}`, ...extras].join(", ");
}

function nextStep(device) {
  const commands = COMMANDS[device.kind] ?? {};
  if (isOffline(device) || !Object.keys(commands).length) return null;
  let command;
  if (device.kind in DATA.BUTTONS) {
    const [[states, first], otherwise] = DATA.BUTTONS[device.kind];
    command = states.includes(device.state) ? first : otherwise;
  } else if ("turn_on" in commands) {
    command = ["off", "standby", "unknown"].includes(device.state) ? "turn_on" : "turn_off";
  } else return null;
  return { command, words: commands[command].words };
}

// --- rules.py --------------------------------------------------------

export function stateWords(device, state) {
  if (device.kind === "binary_sensor" && (state === "on" || state === "off")) {
    return (DATA.SENSOR_WORDS[device.device_class] ?? ["on", "off"])[state === "off" ? 1 : 0];
  }
  if (device.kind === "person") return { home: "at home", not_home: "away" }[state] ?? `at ${state}`;
  if (device.kind === "sun") return { above_horizon: "daytime", below_horizon: "night" }[state] ?? state;
  if (device.kind === "weather") return { partlycloudy: "partly cloudy" }[state] ?? state.replaceAll("-", " ");
  return state.replaceAll("_", " ");
}

function length(seconds) {
  for (const [size, unit] of [[3600, "hour"], [60, "minute"], [1, "second"]]) {
    if (seconds >= size && seconds % size === 0) return `${seconds / size} ${unit}${seconds === size ? "" : "s"}`;
  }
  return `${g(seconds)} seconds`;
}

function numberWords(part, name, unit, verb) {
  const after = unit && unit !== "%" ? ` ${unit}` : unit ?? "";
  const limits = ["above", "below"].filter((k) => has(part[k])).map((k) => `${k} ${g(part[k])}${after}`);
  return `${name} ${verb} ${limits.join(" and ")}`;
}

function triggerWords(t, devices) {
  const device = devices.get(t.device_id ?? t.person_id);
  switch (t.kind) {
    case "time": return `it is ${t.at}`;
    case "sun": {
      if (!t.offset_minutes) return `it is ${t.event}`;
      return `it is ${length(Math.abs(t.offset_minutes) * 60)} ${t.offset_minutes < 0 ? "before" : "after"} ${t.event}`;
    }
    case "person": return `${device.name} ${t.event === "arrives" ? "arrives" : "leaves"} home`;
    case "device": {
      const words = stateWords(device, t.becomes), shows = device.kind === "binary_sensor";
      if (t.for_minutes) return `${device.name} ${shows ? "has shown" : "has been"} ${words} for ${length(t.for_minutes * 60)}`;
      return `${device.name} ${shows ? "shows" : "becomes"} ${words}`;
    }
    case "number": return numberWords(t, device.name, device.details.unit, "goes");
  }
}

const DAY_NAMES = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday",
  sun: "Sunday" };

function conditionWords(c, devices) {
  const device = devices.get(c.device_id);
  switch (c.kind) {
    case "daylight": return `it is ${c.is} outside`;
    case "time_between": return `it is between ${c.after} and ${c.before}`;
    case "days": {
      const names = c.days.map((d) => DAY_NAMES[d]);
      return `it is ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`}`;
    }
    case "device": return `${device.name} ${device.kind === "binary_sensor" ? "shows" : "is"} ${stateWords(device, c.is)}`;
    case "number": return numberWords(c, label(device), device.details.unit, "is");
  }
}

export function describeRule(rule, devices) {
  return [
    `When ${rule.triggers.map((t) => triggerWords(t, devices)).join(", or ")}`,
    ...(rule.conditions ?? []).map((c) => `Only if ${conditionWords(c, devices)}`),
    ...rule.steps.flatMap((s) => (s.kind === "wait" ? [`Wait ${length(s.seconds)}`]
      : s.actions.map((a) => describe(devices.get(a.device_id), a)))),
  ];
}

export function problems(rule, devices) {
  const found = [];
  const known = (id) => {
    if (!devices.has(id)) found.push(`There is no device with the id ${id}.`);
    return devices.get(id);
  };
  const stateExists = (id, state) => {
    const device = known(id), allowed = device && DATA.KNOWN_STATES[device.kind];
    if (allowed && !allowed.includes(state)) {
      found.push(`${device.name} is never '${state}'. It can be: ${allowed.join(", ")}.`);
    }
  };
  const hasNumber = (part) => {
    const device = known(part.device_id);
    if (!has(part.above) && !has(part.below)) found.push("A number check needs an above or below value.");
    if (device && !OFFLINE.includes(device.state) && Number.isNaN(Number(device.state))) {
      found.push(`${device.name} doesn't report a number.`);
    }
  };
  if (!rule.triggers.length) found.push("The rule needs something to start it.");
  if (!rule.steps.some((s) => s.kind === "do")) found.push("The rule has to do something.");
  for (const t of rule.triggers) {
    if (t.kind === "person") {
      const person = known(t.person_id);
      if (person && person.kind !== "person") found.push(`${person.name} is not a person.`);
    } else if (t.kind === "device") stateExists(t.device_id, t.becomes);
    else if (t.kind === "number") hasNumber(t);
  }
  for (const c of rule.conditions ?? []) {
    if (c.kind === "device") stateExists(c.device_id, c.is);
    else if (c.kind === "number") hasNumber(c);
  }
  for (const action of rule.steps.flatMap((s) => s.actions ?? [])) {
    const device = known(action.device_id);
    if (!device) continue;
    const verdict = check(device, action, true);
    if (verdict.level === "refuse") found.push(verdict.reason);
    else if (verdict.level === "ask") {
      found.push(`'${describe(device, action)}' needs your OK every time because ${verdict.reason}, `
        + "so it can't be in a rule that runs by itself.");
    }
  }
  return found;
}

// --- practice.py -----------------------------------------------------

const within = (part, state) => {
  const value = Number.parseFloat(state);
  return !Number.isNaN(value) && (!has(part.above) || value > part.above) && (!has(part.below) || value < part.below);
};
const clock = (date) => `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

class PracticeHouse {
  constructor() {
    const copy = structuredClone(DATA);
    this.devices = new Map(copy.DEVICES.map((d) => [d.id, d]));
    this.found = new Map(copy.FOUND.map((f) => [f.new.id, f]));
    this.rules = new Map();
  }

  start() {
    let last = clock(new Date());
    setInterval(() => {
      const time = clock(new Date());
      if (time !== last) this.startRules((t) => t.kind === "time" && t.at === time);
      last = time;
    }, 5000);
  }

  perform(device, action) {
    const current = this.devices.get(device.id);
    if (!current) throw new HouseError(`${device.name} is no longer in the house.`);
    if (isOffline(current)) throw new HouseError(`${device.name} is offline.`);
    const states = {
      turn_on: { climate: "heat", media_player: "idle" }[device.kind] ?? "on",
      turn_off: "off", open: "open", close: "closed", lock: "locked", unlock: "unlocked", play: "playing",
      pause: "paused", stop: device.kind === "media_player" ? "idle" : current.state, start: "cleaning",
      return_to_base: "docked",
    };
    let state = action.mode || (states[action.command] ?? current.state);
    const details = { ...current.details };
    for (const [k, v] of Object.entries(settingsOf(action))) if (k in details) details[k] = v;
    if (device.kind === "cover") {
      const position = { open: 100, close: 0 }[action.command] ?? action.position_percent;
      if (has(position)) {
        details.position_percent = position;
        state = position ? "open" : "closed";
      }
    }
    if (has(action.choice) && device.kind === "media_player") details.source = action.choice;
    else if (has(action.choice)) state = action.choice;
    if (has(action.value)) state = g(action.value);
    this.change({ ...current, state, details });
  }

  pretend(id, state) {
    if (!this.devices.has(id)) throw new HouseError("There is nothing like that in the practice house.");
    this.change({ ...this.devices.get(id), state });
  }

  change(after) {
    const before = this.devices.get(after.id);
    this.devices.set(after.id, after);
    if (before.state !== after.state) this.startRules((t) => this.triggered(t, before, after));
  }

  rule(id) {
    if (!this.rules.has(id)) throw new HouseError("That rule no longer exists.");
    return this.rules.get(id);
  }

  savedRules() {
    return [...this.rules].map(([id, r]) => ({ id, name: r.rule.name, lines: describeRule(r.rule, this.devices),
      enabled: r.enabled, last_ran: r.last_ran }));
  }

  saveRule(id, rule) {
    if (this.rules.has(id)) this.stop(this.rules.get(id));
    this.rules.set(id, { rule, enabled: true, last_ran: null, run: 0 });
  }

  setRuleEnabled(id, enabled) {
    const saved = this.rule(id);
    saved.enabled = enabled;
    if (!enabled) this.stop(saved);
  }

  deleteRule(id) {
    this.stop(this.rule(id));
    this.rules.delete(id);
  }

  stop(saved) { saved.run += 1; } // a waiting run notices that it is no longer the latest

  startRules(started) {
    for (const saved of [...this.rules.values()].filter((r) => r.enabled)) {
      for (const t of saved.rule.triggers) {
        if (!started(t)) continue;
        if (t.kind === "device" && t.for_minutes) this.later(saved, t);
        else if (this.allowed(saved.rule)) {
          this.run(saved);
          break;
        }
      }
    }
  }

  later(saved, t) {
    const since = this.devices.get(t.device_id);
    setTimeout(() => {
      const unchanged = this.devices.get(t.device_id) === since;
      if (unchanged && saved.enabled && [...this.rules.values()].includes(saved) && this.allowed(saved.rule)) this.run(saved);
    }, t.for_minutes * 60000);
  }

  triggered(t, before, after) {
    if (isOffline(before) || isOffline(after)) return false;
    switch (t.kind) {
      case "person": {
        const was = before.state === "home", is = after.state === "home";
        return t.person_id === after.id && was !== is && is === (t.event === "arrives");
      }
      case "device": return t.device_id === after.id && after.state === t.becomes;
      case "number": return t.device_id === after.id && within(t, after.state) && !within(t, before.state);
      case "sun": return after.id === "sun.sun"
        && after.state === { sunset: "below_horizon", sunrise: "above_horizon" }[t.event];
    }
    return false;
  }

  allowed(rule) {
    const time = clock(new Date());
    return (rule.conditions ?? []).every((c) => {
      const device = this.devices.get(c.device_id);
      switch (c.kind) {
        case "daylight": return (this.devices.get("sun.sun").state === "below_horizon") === (c.is === "dark");
        case "time_between": return c.after <= c.before ? c.after <= time && time < c.before : time >= c.after || time < c.before;
        case "days": return c.days.includes(DAYS[new Date().getDay()]);
        case "device": return device?.state === c.is;
        case "number": return Boolean(device) && within(c, device.state);
      }
      return false;
    });
  }

  async run(saved) {
    this.stop(saved);
    const mine = saved.run;
    saved.last_ran = new Date().toISOString();
    for (const step of saved.rule.steps) {
      if (step.kind === "wait") await new Promise((done) => { setTimeout(done, step.seconds * 1000); });
      if (saved.run !== mine) return;
      for (const action of step.actions ?? []) {
        const device = this.devices.get(action.device_id);
        if (device && !isOffline(device)) this.perform(device, action);
      }
    }
  }

  addDevice(id) {
    if (!this.found.has(id)) throw new HouseError("That device is no longer nearby.");
    const { device } = this.found.get(id);
    this.found.delete(id);
    this.devices.set(device.id, device);
    return device.name;
  }
}

// --- connect.py ------------------------------------------------------

const simple = (text) => text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const order = (a, b) => { for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1; return 0; };
const systemById = new Map(DATA.SYSTEMS.map((s) => [s.id, s]));
const pick = (ids) => ids.map((id) => systemById.get(id)).filter(Boolean);

function matches(wanted) {
  if (!wanted) return [null, []];
  let scored = [];
  for (const s of DATA.SYSTEMS) {
    const name = simple(s.name), rest = ` ${simple(`${s.maker} ${s.id}`)} ${DATA.ALSO_CALLED[s.id] ?? ""}`;
    const score = name === wanted ? 0 : name.startsWith(wanted) ? 1 : ` ${name}`.includes(` ${wanted}`) ? 2
      : rest.includes(` ${wanted}`) ? 3
        : wanted.length > 2 && name.replaceAll(" ", "").includes(wanted.replaceAll(" ", "")) ? 4 : null;
    const popular = DATA.POPULAR.indexOf(s.id);
    if (score !== null) scored.push([score, popular < 0 ? 999 : popular, s.name.toLowerCase(), s.id]);
  }
  if (scored.some(([score]) => score < 4)) scored = scored.filter(([score]) => score < 4);
  const found = pick(scored.sort(order).map((s) => s[3]));
  const known = DATA.SYSTEM_NOTES.find(([pattern]) => new RegExp(`\\b(?:${pattern})\\b`).test(wanted));
  if (!known) return [null, found];
  const first = pick(known[2]);
  return [known[1], [...first, ...found.filter((s) => !first.includes(s))]];
}

export function search(words) {
  const typed = simple(words);
  let note = null, found = pick(DATA.POPULAR);
  if (typed) {
    [note, found] = matches(typed);
    if (!found.length) [note, found] = matches(typed.split(" ").filter((w) => !DATA.EVERYDAY.includes(w)).join(" "));
    if (!found.length) [note, found] = [DATA.UNKNOWN_SYSTEM, pick(DATA.BY_STANDARD)];
  }
  return { note, total: DATA.SYSTEMS.length, more: Math.max(0, found.length - DATA.SYSTEMS_SHOWN), practice: true,
    systems: found.slice(0, DATA.SYSTEMS_SHOWN).map((s) => ({ ...s, connected: false, pairs: false })) };
}

class Connector {
  constructor(house) { Object.assign(this, { house, connected: new Map() }); }

  rows() {
    return [...this.connected.values()].map((s) => ({ id: s.id, name: s.name, title: "", words: "Pretend connection", ok: true,
      sign_in: null, pairs: false, system: s.id }));
  }

  connect(id) {
    const s = systemById.get(id);
    if (!s) throw new HouseError("Boma doesn't know that system.");
    if (!s.here) {
      return { key: "", type: "stop", system: s.name, title: s.name, text: DATA.BY_FILE,
        links: [{ label: "Read the guide", url: `${DATA.GUIDES}${s.via}/` }] };
    }
    return { key: `practice:${id}`, type: "form", system: s.name, title: `Connect ${s.name}`, text: DATA.PRETEND_CONNECT,
      fields: [], errors: {}, last: true };
  }

  finish(id) {
    const s = systemById.get(id);
    if (!s?.here) throw new HouseError("That set-up was closed. Please start it again.");
    this.connected.set(id, s);
    const lamp = `light.${id.replaceAll("+", "_")}`;
    this.house.devices.set(lamp, { id: lamp, name: `${s.name} lamp`, kind: "light", state: "off", room: null, floor: null,
      device_class: null, details: { can: ["brightness"], brightness_percent: 100 } });
    return { key: "", type: "done", system: s.name, title: s.name, text: "" };
  }

  disconnect(id) {
    if (this.connected.delete(id)) this.house.devices.delete(`light.${id.replaceAll("+", "_")}`);
  }
}

// --- steward.py and store.py ------------------------------------------

const report = (what, status, detail = "", approval_id = null) => ({ what, status, detail, approval_id });
const trimDot = (words) => words.replace(/\.+$/, "");

export class Boma {
  constructor() {
    this.house = new PracticeHouse();
    this.connector = new Connector(this.house);
    this.aiEnabled = true;
    this.logged = [];
    this.chat = [];
    this.asked = new Map();
    this.count = 0;
  }

  id(prefix = "") { this.count += 1; return `${prefix}${this.count}`; }
  log(who, what, result) { this.logged.unshift({ id: this.id(), at: now(), who, what, result }); }
  say(role, text) { this.chat.push({ id: this.id(), at: now(), role, text }); }

  logReport(who, r) {
    this.log(who, r.what, { done: "Done", failed: `Failed: ${r.detail}` }[r.status]);
  }

  setAi(enabled) {
    this.aiEnabled = enabled;
    this.log("You", `Turned the AI ${enabled ? "on" : "off"}`, "Done");
    if (enabled) return;
    for (const a of this.approvals().filter((x) => x.who === AI)) {
      Object.assign(a, { status: "declined", result: "The AI was turned off" });
      this.log("You", a.title, "Declined: the AI was turned off");
    }
  }

  approvals() {
    for (const a of this.asked.values()) {
      if (a.status === "waiting" && a.expires <= now()) {
        Object.assign(a, { status: "expired", result: "Nobody answered in time" });
        this.log(a.who, a.title, "Not done: nobody answered in time");
      }
    }
    return [...this.asked.values()].filter((a) => a.status === "waiting");
  }

  act(actions, who) {
    const before = new Map(this.house.devices);
    return actions.map((action) => {
      const device = before.get(action.device_id);
      if (!device) return report(action.device_id, "refused", `There is no device with the id ${action.device_id}.`);
      const verdict = check(device, action);
      if (verdict.level === "refuse") {
        const words = action.command.replaceAll("_", " ");
        this.log(who, `${words[0].toUpperCase()}${words.slice(1).toLowerCase()} ${label(device)}`, `Refused: ${verdict.reason}`);
        return report(label(device), "refused", verdict.reason);
      }
      if (verdict.level === "ask") {
        return this.ask("device", describe(device, action), [`Asking because ${verdict.reason}.`], { action }, DEVICE_TTL, who);
      }
      const done = this.perform(device, action);
      this.logReport(who, done);
      return done;
    });
  }

  perform(device, action) {
    const what = describe(device, action);
    try {
      this.house.perform(device, action);
    } catch (error) {
      if (!(error instanceof HouseError)) throw error;
      return report(what, "failed", error.message);
    }
    return report(what, "done");
  }

  ask(kind, title, lines, payload, ttl, who) {
    const same = JSON.stringify([kind, payload, who]);
    const earlier = this.approvals().find((a) => a.same === same);
    if (earlier) return report(title, "waiting", "", earlier.id);
    const a = { id: this.id("ask"), kind, title, lines, payload, same, who, created: now(), expires: now() + ttl,
      status: "waiting", result: "" };
    this.asked.set(a.id, a);
    this.log(who, title, "Asked for your OK");
    return report(title, "waiting", "", a.id);
  }

  suggestRule(rule, who) {
    const wrong = problems(rule, this.house.devices);
    if (wrong.length) return report(rule.name, "refused", wrong.join(" "));
    return this.ask("save_rule", `Save the rule “${rule.name}”`, describeRule(rule, this.house.devices), { rule }, OTHER_TTL, who);
  }

  findRule(id) { return this.house.savedRules().find((r) => r.id === id); }

  switchRule(id, on, who) {
    const rule = this.findRule(id);
    if (!rule) return report(id, "refused", `There is no rule with the id ${id}.`);
    this.house.setRuleEnabled(id, on);
    const done = report(`${on ? "Turn on" : "Pause"} the rule “${rule.name}”`, "done");
    this.logReport(who, done);
    return done;
  }

  byHand(what, doing) {
    doing();
    const done = report(what, "done");
    this.logReport("You", done);
    return done;
  }

  suggestDeleteRule(id, who) {
    const rule = this.findRule(id);
    if (!rule) return report(id, "refused", `There is no rule with the id ${id}.`);
    return this.ask("delete_rule", `Delete the rule “${rule.name}”`, rule.lines, { id }, OTHER_TTL, who);
  }

  suggestAddDevice(id, who) {
    const found = this.house.found.get(id)?.new;
    if (!found) return report(id, "refused", "That device is no longer nearby.");
    return this.ask("add_device", `Add ${found.name}`, [`${found.maker}, found by ${found.found_by}`], { id }, OTHER_TTL, who);
  }

  answer(id, approve) {
    const a = this.approvals().find((x) => x.id === id);
    if (!a) throw new HouseError("That request was already answered, or it ran out of time.");
    let status = "declined", result = "Declined";
    if (approve) {
      try {
        [status, result] = this.carryOut(a);
      } catch (error) {
        if (!(error instanceof HouseError)) throw error;
        [status, result] = ["failed", `Failed: ${error.message}`];
      }
    }
    this.log("You", a.title, result);
    this.say("note", `You ${approve ? "approved" : "declined"}: ${a.title}.${approve ? ` ${trimDot(result)}.` : ""}`);
    return Object.assign(a, { status, result });
  }

  carryOut({ kind, payload }) {
    if (kind === "device") {
      const device = this.house.devices.get(payload.action.device_id);
      if (!device) throw new HouseError("That device is no longer in the house.");
      const verdict = check(device, payload.action);
      if (verdict.level === "refuse") throw new HouseError(verdict.reason);
      const done = this.perform(device, payload.action);
      return done.status === "done" ? ["done", "Done"] : [done.status, `Failed: ${done.detail}`];
    }
    if (kind === "save_rule") {
      const wrong = problems(payload.rule, this.house.devices);
      if (wrong.length) throw new HouseError(wrong.join(" "));
      this.house.saveRule(this.id("rule"), payload.rule);
      return ["done", "Saved"];
    }
    if (kind === "delete_rule") {
      this.house.deleteRule(payload.id);
      return ["done", "Deleted"];
    }
    return ["done", `Added ${this.house.addDevice(payload.id)}`];
  }

  forPage(device) {
    const other = DATA.PRETEND[device.kind]?.find((s) => s !== device.state);
    return { ...device, words: stateWords(device, device.state), button: nextStep(device),
      pretend: other ? { state: other, words: stateWords(device, other) } : null };
  }
}

const shown = ({ payload, same, ...rest }) => rest;

// The same addresses as boma/app.py. Returns [status, body].
export function handle(boma, method, path, body) {
  const { house, connector } = boma, [place, query] = path.split("?");
  const [what, id, more] = place.split("/").map(decodeURIComponent);
  try {
    if (method === "GET") {
      switch (what) {
        case "session": return [200, { signed_in: true }];
        case "devices": return [200, { devices: [...house.devices.values()].map((d) => boma.forPage(d)) }];
        case "new-devices": return [200, { devices: [...house.found.values()].map((f) => f.new) }];
        case "rules": return [200, { rules: house.savedRules() }];
        case "systems": return [200, search(new URLSearchParams(query).get("q") ?? "")];
        case "connecting": return [200, connector.connect(id.replace("practice:", ""))];
        case "connections": return [200, { connections: connector.rows() }];
        case "log": return [200, { entries: boma.logged.slice(0, 200) }];
        case "overview": return [200, {
          house: { name: "Practice house", practice: true, note: DATA.NOTE, examples: DATA.EXAMPLES },
          ai: { enabled: boma.aiEnabled, ready: true }, busy: false, approvals: boma.approvals().map(shown),
          chat: boma.chat.slice(-80),
        }];
      }
    } else {
      switch (what) {
        case "ai": boma.setAi(body.enabled); return [200, { enabled: boma.aiEnabled }];
        case "approvals": return [200, shown(boma.answer(id, body.approve))];
        case "devices": return [200, boma.act([{ ...body, device_id: id }], "You")[0]];
        case "pretend": {
          if (!DATA.PRETEND[body.device_id.split(".")[0]]?.includes(body.state)) {
            throw new HouseError("That can only be pretended in the practice house.");
          }
          house.pretend(body.device_id, body.state);
          return [200, { ok: true }];
        }
        case "new-devices": {
          const found = house.found.get(id);
          if (!found) throw new HouseError("That device is no longer nearby.");
          return [200, boma.byHand(`Add ${found.new.name}`, () => house.addDevice(id))];
        }
        case "systems": return [200, connector.connect(id)];
        case "connecting": {
          if (more === "close") return [200, { ok: true }];
          const page = connector.finish(id.replace("practice:", ""));
          boma.log("You", `Connect ${page.system}`, "Done");
          return [200, page];
        }
        case "connections": {
          const row = connector.rows().find((r) => r.id === id);
          if (!row) throw new HouseError("That system is no longer connected.");
          if (body.do === "retry") return [200, boma.byHand(`Try ${row.name} again`, () => {})];
          return [200, boma.byHand(`Disconnect ${row.name}`, () => connector.disconnect(id))];
        }
        case "rules": {
          const rule = boma.findRule(id);
          if (!rule) throw new HouseError("That rule no longer exists.");
          if (body.do === "pause" || body.do === "resume") return [200, boma.switchRule(id, body.do === "resume", "You")];
          if (body.do === "run") return [200, boma.byHand(`Run the rule “${rule.name}”`, () => { house.run(house.rule(id)); })];
          return [200, boma.byHand(`Delete the rule “${rule.name}”`, () => house.deleteRule(id))];
        }
      }
    }
  } catch (error) {
    if (error instanceof HouseError) return [409, { error: error.message }];
    throw error;
  }
  return [404, { error: "Not found" }];
}
