// Reads simple requests for the demo. This is not the AI: at home, Boma uses Claude and understands ordinary speech.
// It must account for every word it is given. If any are left over it does nothing and says so, because acting on
// half a sentence ("turn off the TV in an hour") would be worse than not acting.

import { AI, check, COLOR_NAMES, COMMANDS, search, stateWords, UNKNOWN_SYSTEM } from "./house.js";

const PLACES = {
  downstairs: ["floor", "Downstairs"], upstairs: ["floor", "Upstairs"], outside: ["floor", "Outside"],
  hall: ["room", "Hall"], hallway: ["room", "Hall"], lounge: ["room", "Lounge"], "living room": ["room", "Lounge"],
  "sitting room": ["room", "Lounge"], kitchen: ["room", "Kitchen"], bedroom: ["room", "Bedroom"], study: ["room", "Study"],
  landing: ["room", "Landing"], garage: ["room", "Garage"], garden: ["room", "Garden"],
};
const ALIASES = {
  "light.lounge": ["lounge light", "lamp"], "media_player.tv": ["television", "telly"], "cover.lounge_curtains": ["curtain"],
  "climate.lounge": ["heater", "heating", "lounge heating"], "fan.bedroom": ["fan"], "cover.garage_door": ["garage"],
  "vacuum.robot": ["vacuum", "robot", "vacuum cleaner", "hoover", "robot vacuum cleaner"], "light.garden": ["garden light"],
  "light.hall": ["hallway light"], "media_player.kitchen": ["speaker"], "sensor.lounge_temperature": ["temperature"],
};
const KINDS = {
  light: ["light"], lamp: ["light"], bulb: ["light"], fan: ["fan"], lock: ["lock"], door: ["lock"], curtain: ["cover"],
  tv: ["media_player"], heater: ["climate"], heating: ["climate"], switch: ["switch"],
};
const EVERYTHING = /^(everything|every thing|all|it all|the lot|all of it|all things)$/;
const NUMBERS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, "forty-five": 45, fifty: 50, sixty: 60, half: 50 };
const N = `(\\d+|${Object.keys(NUMBERS).join("|")})`;
const VERBS = "turn|switch|put|dim|brighten|set|make|change|lock|unlock|open|close|shut|play|pause|resume|stop|start|send|run";
const WHITES = { "warm white": 2700, "cool white": 5000, white: 4000 };
const COLORS = [...Object.keys(WHITES), ...COLOR_NAMES].sort((a, b) => b.length - a.length).join("|");

class Lost extends Error {} // the demo doesn't follow, and the message says which part
const number = (word) => NUMBERS[word] ?? Number(word);
const singular = (words) => words.replace(/\b(\w{2,}[^s\W])s\b/g, "$1");
const tidy = (words) => words.trim().replace(/^(?:(?:all|every|each|both)(?: of)? )?(?:(?:the|my|our|your|a) )?/, "");
const list = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const the = (d) => (d.kind === "person" || /^[A-Z]{2}/.test(d.name) && d.name !== "TV" ? d.name
  : `the ${d.name === "TV" ? "TV" : d.name.toLowerCase()}`);
const plural = (d) => /[^s]s$/.test(d.name);
const capital = (words) => words[0].toUpperCase() + words.slice(1);

function clean(text) {
  let said = text.toLowerCase().replace(/[‘’`]/g, "'").replace(/[“”"]/g, "").replace(/[?!]+/g, "").replace(/\s+/g, " ").trim()
    .replace(/[.,]+$/, "");
  let before;
  do {
    before = said;
    said = said.replace(/^(?:hey|hi|hello|ok|okay|please|kindly|boma|now|and|so)[ ,]+(?=\S)/, "")
      .replace(/^(?:can|could|would|will) you (?:please )?/, "").replace(/^i(?:'d like| want| would like) you to /, "")
      .replace(/,? (?:please|now|for me|thanks|thank you|right now|boma)$/, "");
  } while (said !== before);
  // "lights off" and "bedroom light on" are short for "turn …"
  const short = new RegExp(`^(?!(?:${VERBS}|is|are|what|what's|which|when|whenever|if|once|at|every|after|anything|delete|remove|don't|do|never|not) ).+ (?:on|off)(?: .+)?$`);
  return short.test(said) ? `turn ${said}` : said;
}

// --- which devices ---------------------------------------------------

const near = (d, [where, name]) => d[where] === name;

function place(words) {
  const found = words.match(new RegExp(`(?:^| )(?:(?:in|on|at|from) )?(?:the )?(${Object.keys(PLACES).join("|")})$`));
  return found ? { place: PLACES[found[1]], rest: words.slice(0, found.index).trim() } : null;
}

// Returns { devices, group, words }. A group is "the lights" or "everything" rather than one named thing.
function target(phrase, boma) {
  const all = [...boma.house.devices.values()];
  let words = tidy(phrase).replace(/ (?:in|around|of) the (?:whole )?(?:house|home)$| at home$/, "");
  if (/^(?:whole )?(?:house|home)$/.test(words)) words = "everything";
  const named = all.filter((d) => [d.name.toLowerCase(), ...(ALIASES[d.id] ?? [])].some((n) => singular(n) === singular(words)));
  if (named.length) return { devices: named, group: false, words };
  const at = place(words);
  const inside = at ? all.filter((d) => near(d, at.place)) : all;
  let thing = tidy(at ? at.rest : words);
  if (!at) { // "kitchen light": the room comes first
    const first = Object.keys(PLACES).find((p) => words.startsWith(`${p} `));
    if (first) {
      const devices = inKind(all.filter((d) => near(d, PLACES[first])), tidy(words.slice(first.length)));
      if (devices.length) return { devices, group: devices.length > 1, words };
    }
  }
  if (EVERYTHING.test(thing) || (at && !thing)) return { devices: inside, group: true, everything: true, words, at };
  const exact = inside.filter((d) => [d.name.toLowerCase(), ...(ALIASES[d.id] ?? [])].some((n) => singular(n) === singular(thing)));
  const devices = exact.length ? exact : inKind(inside, thing);
  if (!devices.length) throw new Lost(`I don't know “${phrase.trim()}”. The names of everything here are in the House tab.`);
  return { devices, group: !exact.length, words, at };
}

const inKind = (devices, thing) => devices.filter((d) => KINDS[singular(thing)]?.includes(d.kind));

function targets(phrase, boma) {
  try {
    return [target(phrase, boma)];
  } catch (error) {
    const parts = phrase.split(/,? and |, /);
    if (parts.length < 2) throw error;
    return parts.map((p) => target(p, boma));
  }
}

// --- what to do ------------------------------------------------------

const SWITCHED = ["light", "media_player", "fan", "switch", "climate"]; // what people mean by "everything"
const OFF = ["off", "standby", "idle"];

// One verb and what it applies to, as a list of actions. `notes` collects anything worth telling the person.
function clause(said, boma, notes) {
  let m;
  const each = (phrase, build) => targets(phrase, boma).flatMap((t) => t.devices.map((d) => build(d, t)).filter(Boolean));
  const only = (d, t, command, more = {}) => {
    if (COMMANDS[d.kind]?.[command]) return { device_id: d.id, command, ...more };
    if (t.group) return null;
    throw new Lost(`${capital(the(d))} can't do that.`);
  };

  if ((m = said.match(/^(?:turn|switch|put|shut) (on|off) (.+)$/))
      || (m = said.match(/^(?:turn|switch|put|shut) (.+?) (on|off)(?: (.+))?$/))) {
    const on = m[1] === "on" || m[2] === "on";
    let phrase = /^(on|off)$/.test(m[1]) ? m[2] : `${m[1]} ${m[3] ?? ""}`.trim(), more = {}, amount;
    if ((amount = phrase.match(new RegExp(`,? (?:to|at|with) ${N} ?(?:%|percent)(?: brightness| bright)?$`))) && on) {
      more = { brightness_percent: number(amount[1]) };
      phrase = phrase.slice(0, amount.index);
    }
    const found = targets(phrase, boma);
    return found.flatMap((t) => {
      if (!t.group) return t.devices.map((d) => only(d, t, on ? "turn_on" : "turn_off", more));
      const kinds = t.everything ? (on ? ["light", "media_player", "fan"] : SWITCHED) : [...new Set(t.devices.map((d) => d.kind))];
      const those = t.devices.filter((d) => kinds.includes(d.kind) && COMMANDS[d.kind]?.turn_on);
      const change = those.filter((d) => (on ? OFF.includes(d.state) || (!t.everything && d.state === "unavailable")
        : !OFF.includes(d.state) && d.state !== "unavailable"));
      if (!change.length) {
        const area = t.at ? ` ${PLACE_WORDS(t.at.place)}` : "";
        notes.push(t.everything ? `Everything${area} is already ${on ? "on" : "off"}.` : `They're already ${on ? "on" : "off"}.`);
      }
      return change.flatMap((d) => {
        const action = { device_id: d.id, command: on ? "turn_on" : "turn_off", ...(d.kind === "light" ? more : {}) };
        const verdict = check(d, action);
        if (t.everything && verdict.level === "ask") {
          notes.push(`I left ${the(d)} ${on ? "off" : "on"}, because ${verdict.reason}.`);
          return [];
        }
        return [action];
      });
    });
  }
  if ((m = said.match(new RegExp(`^(dim|brighten) (.+?)(?: (?:to|by) ${N} ?(?:%|percent)?)?$`)))) {
    const level = m[3] ? number(m[3]) : m[1] === "dim" ? 30 : 100;
    // "Dim the lights" is about the ones that are on.
    return each(m[2], (d, t) => (t.group && d.state !== "on" ? null
      : only(d, t, "turn_on", { brightness_percent: level })));
  }
  if ((m = said.match(new RegExp(`^(?:set|make|change|turn|put) (.+?)(?: to)? (${COLORS})$`)))) {
    const more = m[2] in WHITES ? { warmth_kelvin: WHITES[m[2]] } : { color: m[2] };
    return each(m[1], (d, t) => (d.kind === "light" ? only(d, t, "turn_on", more) : only(d, t, "")));
  }
  if ((m = said.match(new RegExp(`^(?:set|make|change|turn|put) (.+?)(?: (?:up|down))?(?: to)? ${N} ?(%|percent|degrees|°c?|c)?(?: volume| brightness| open)?$`)))) {
    const amount = number(m[2]), phrase = m[1].replace(/ (?:volume|brightness|temperature|speed|position)$/, "")
      .replace(/^(?:the )?(?:volume|brightness|temperature|speed) (?:of|on|in) /, "").replace(/^(?:the )?temperature$/, "heating")
      .replace(/^(?:the )?volume$/, "tv");
    return each(phrase, (d, t) => only(d, t, ...({
      light: ["turn_on", { brightness_percent: amount }], fan: ["turn_on", { speed_percent: amount }],
      climate: ["set_temperature", { temperature: amount }], media_player: ["set_volume", { volume_percent: amount }],
      cover: ["set_position", { position_percent: amount }],
    }[d.kind] ?? [""])));
  }
  if (/^lock (?:up|everything)$/.test(said)) return clause("lock the doors", boma, notes);
  if ((m = said.match(/^(lock|unlock|open|close|shut) (?:up )?(.+)$/))) {
    const verb = m[1] === "shut" ? "close" : m[1];
    return each(m[2], (d, t) => only(d, t, d.kind === "lock" ? { open: "unlock", close: "lock" }[verb] ?? verb : verb));
  }
  if (/^(?:vacuum|hoover|clean)(?: (?:the )?(?:house|floor|floors|up))?$/.test(said)) return clause("start the vacuum", boma, notes);
  if ((m = said.match(/^send (.+?) (?:home|back|to (?:its |the )?(?:dock|base|charger))$/))) {
    return each(m[1], (d, t) => only(d, t, "return_to_base"));
  }
  if ((m = said.match(/^(play|pause|resume|start|stop|run) (.+)$/))) {
    return each(m[2], (d, t) => only(d, t, d.kind === "vacuum" ? { stop: "return_to_base", pause: "pause" }[m[1]] ?? "start"
      : { resume: "play", start: "play", run: "" }[m[1]] ?? m[1]));
  }
  throw new Lost("");
}

const parts = (said) => said.split(new RegExp(`(?:,| and| then|\\.)+ (?=(?:${VERBS}) )`)).map((part) => part.trim());
const clauses = (said, boma, notes) => parts(said).flatMap((part) => clause(part, boma, notes));

// --- rules -----------------------------------------------------------

const DARK = /,? ?\b(?:(?:and|but|only|if|when|while) )*(?:it(?:'s| is) dark(?: outside)?|after dark|after sunset|at night|(?:it(?:'s| is) )?night ?time)\b/;
const LIGHT = /,? ?\b(?:(?:and|but|only|if|when|while) )*(?:it(?:'s| is) (?:light|daytime)(?: outside)?|during the day|in the day ?time)\b/;
const WEEK = [[/,? ?\b(?:on |every )?week ?days?\b/, ["mon", "tue", "wed", "thu", "fri"]], [/,? ?\b(?:on |at |every )?(?:the )?weekends?\b/, ["sat", "sun"]]];

function timeOf(words) {
  const daily = /\b(?:every ?day|daily|each day|every (morning|afternoon|evening|night)|in the (morning|afternoon|evening)|tonight)\b/;
  const part = words.match(daily), rest = words.replace(daily, "").replace(/\s+/g, " ").trim();
  if (/^(?:at )?noon$/.test(rest)) return "12:00";
  if (/^(?:at )?midnight$/.test(rest)) return "00:00";
  const m = rest.match(/^(?:when it(?:'s| is) )?(?:at )?(\d{1,2})(?:[:.](\d\d))? ?(am|pm|a\.m|p\.m|o'clock)?$/);
  if (!m) return null;
  let hour = Number(m[1]);
  const late = m[3]?.startsWith("p") || (!m[3] && /afternoon|evening|night/.test(part?.[0] ?? "") && hour < 12 && hour > 3);
  if (m[3]?.startsWith("a") && hour === 12) hour = 0;
  if (late && hour < 12) hour += 12;
  if (hour > 23 || Number(m[2] ?? 0) > 59) return null;
  return `${String(hour).padStart(2, "0")}:${m[2] ?? "00"}`;
}

function trigger(words, boma) {
  const said = words.replace(/^(?:when|whenever|if|once|as soon as|every time|after) /, "").trim();
  const people = [...boma.house.devices.values()].filter((d) => d.kind === "person");
  let m;
  if ((m = said.match(/^(\w+) (?:gets?|comes?|arrives?|is|am|are|returns?)(?: back)?(?: at)? home$/))
      || (m = said.match(/^(\w+) (leaves?|goes out|go out|goes away)(?: (?:the )?(?:house|home))?$/))) {
    const who = people.find((p) => p.name.toLowerCase() === m[1])
      ?? (/^(i|we|someone|somebody|anyone|anybody|everyone)$/.test(m[1]) ? people[0] : null);
    if (!who) throw new Lost(`I don't know ${capital(m[1])}. The only person in this practice house is ${people[0].name}.`);
    const arrives = !m[2];
    return [{ kind: "person", person_id: who.id, event: arrives ? "arrives" : "leaves" }, `When ${who.name} ${arrives ? "gets home" : "leaves"}`];
  }
  if ((m = said.match(new RegExp(`^(?:at |it's |it is |the |every )*(?:${N} (minutes?|hours?) (before|after) )?(?:the )?(sunset|sunrise|dusk|dawn|nightfall|sun (?:sets|goes down|rises|comes up)|(?:it )?gets (?:dark|light))$`)))) {
    const event = /sunrise|dawn|rises|up|light/.test(m[4]) ? "sunrise" : "sunset";
    const offset = m[1] ? number(m[1]) * (m[2].startsWith("h") ? 60 : 1) * (m[3] === "before" ? -1 : 1) : 0;
    return [{ kind: "sun", event, offset_minutes: offset }, offset ? `${capital(said.replace(/^at /, ""))}` : `At ${event}`];
  }
  const at = timeOf(said);
  if (at) return [{ kind: "time", at }, `Every day at ${at}`];
  let minutes = null, rest = said;
  if ((m = said.match(new RegExp(`(?: for|after) ${N} (minutes?|hours?)$`)))) {
    minutes = number(m[1]) * (m[2].startsWith("h") ? 60 : 1);
    rest = said.slice(0, m.index).trim();
  }
  const lasting = minutes ? { for_minutes: minutes } : {};
  if ((m = rest.match(/^(?:there(?:'s| is) )?(no |any )?(?:motion|movement)(?: is (?:seen|detected))?(?: in the (?:hall|hallway))?$/))
      || (m = rest.match(/^(?:the )?hall motion$/)) || (m = rest.match(/^(no ?body|some ?one|something|any ?one) (?:moves|walks|is)(?: (?:in|into|through) the (?:hall|hallway))?$/))) {
    const none = /^no/.test(m[1] ?? "");
    return [{ kind: "device", device_id: "binary_sensor.hall_motion", becomes: none ? "off" : "on", ...lasting },
      none ? "When the hall is empty" : "When there is motion in the hall"];
  }
  if ((m = rest.match(/^(?:the )?(?:lounge |living room )?(?:temperature|it) (?:goes|is|gets|rises|drops|falls|reaches)? ?(above|over|below|under|higher than|lower than) (\d+)(?: ?(?:degrees|°c?))?$/))) {
    const side = /above|over|higher/.test(m[1]) ? "above" : "below";
    return [{ kind: "number", device_id: "sensor.lounge_temperature", [side]: Number(m[2]) }, `When the lounge is ${side} ${m[2]}°`];
  }
  if ((m = rest.match(/^(.+?) (?:is |gets |has been |becomes |goes |turns |is left )?(on|off|locked|unlocked|open|opens|opened|closed|closes|playing|paused)$/))) {
    const { devices } = target(m[1], boma);
    if (devices.length !== 1) throw new Lost("A rule here can only watch one thing at a time.");
    const [device] = devices, word = { opens: "open", opened: "open", closes: "closed" }[m[2]] ?? m[2];
    const becomes = device.kind === "lock" ? { open: "unlocked", closed: "locked" }[word] ?? word : word;
    return [{ kind: "device", device_id: device.id, becomes, ...lasting }, `When ${the(device)} is ${becomes}`];
  }
  throw new Lost("");
}

function ruleFrom(said, boma) {
  const starts = "(?:when|whenever|if|once|as soon as|every|at|after|on|during|daily)";
  const timed = `(?:when|whenever|if|once|as soon as|every ?(?:day|night|morning|evening|afternoon|weekday|weekend|time)|daily|at (?:\\d+(?! ?(?:%|percent)|\\d)\\S*|noon|midnight|night|sunset|sunrise|dusk|dawn|the weekend)|on week|${N} (?:minutes?|hours?) (?:before|after) sun|after dark|after sunset)`;
  let first, rest, m;
  if ((m = said.match(new RegExp(`^(${starts}\\b.*?|${N} (?:minutes?|hours?) (?:before|after) .*?)(?:,? then|,)? ((?:${VERBS}) .+)$`)))) [first, rest] = [m[1], m.at(-1)];
  else if ((m = said.match(new RegExp(`^((?:${VERBS}) .+?),? (${timed}\\b.*)$`)))) [rest, first] = [m[1], m[2]];
  else return null;

  const conditions = [];
  const pull = (pattern, condition) => {
    if (pattern.test(first)) first = first.replace(pattern, "").trim();
    else if (pattern.test(rest)) rest = rest.replace(pattern, "").trim();
    else return;
    conditions.push(condition);
  };
  for (const [pattern, days] of WEEK) pull(pattern, { kind: "days", days });
  if (!/^(?:when |once |as soon as |after )?(?:it )?gets/.test(first)) {
    pull(DARK, { kind: "daylight", is: "dark" });
    pull(LIGHT, { kind: "daylight", is: "light" });
  }
  first = first.replace(/^,|,$/g, "").trim();
  let start, name;
  if (/^(?:every ?(?:day|night|evening))?$/.test(first) && conditions.some((c) => c.is === "dark")) {
    conditions.splice(conditions.findIndex((c) => c.is === "dark"), 1); // "at night, …" means when it gets dark
    [start, name] = trigger("sunset", boma);
  } else [start, name] = trigger(first, boma);

  const steps = [], notes = [];
  let lasts;
  if ((lasts = rest.match(new RegExp(` for ${N} (seconds?|minutes?|hours?)$`)))) rest = rest.slice(0, lasts.index);
  // A rule names what it does whatever the house looks like today, so "everything" is written out in full.
  const actions = parts(rest).flatMap((part) => everyOne(part, boma) ?? clause(part, boma, notes));
  if (!actions.length) throw new Lost("I can't find anything for that rule to change.");
  steps.push({ kind: "do", actions });
  if (lasts) {
    if (actions.some((a) => a.command !== "turn_on")) throw new Lost("“For” only works here with turning things on.");
    steps.push({ kind: "wait", seconds: number(lasts[1]) * { s: 1, m: 60, h: 3600 }[lasts[2][0]] });
    steps.push({ kind: "do", actions: actions.map((a) => ({ device_id: a.device_id, command: "turn_off" })) });
  }
  return { name: name.slice(0, 80), triggers: [start], conditions, steps };
}

function everyOne(rest, boma) {
  const m = rest.match(/^(?:turn|switch|put) (?:(on|off) (.+)|(.+?) (on|off)(?: (.+))?)$/);
  if (!m) return null;
  const on = (m[1] ?? m[4]) === "on", found = targets(m[2] ?? `${m[3]} ${m[5] ?? ""}`.trim(), boma);
  if (!found.some((t) => t.group)) return null;
  const command = on ? "turn_on" : "turn_off";
  return found.flatMap((t) => t.devices.filter((d) => !t.group || (t.everything ? SWITCHED : [d.kind]).includes(d.kind))
    .filter((d) => COMMANDS[d.kind]?.[command] && (!t.everything || check(d, { device_id: d.id, command }, true).level === "allow"))
    .map((d) => ({ device_id: d.id, command })));
}

// --- questions -------------------------------------------------------

const PLACE_WORDS = ([where, name]) => (where === "floor" ? name.toLowerCase() : `in the ${name.toLowerCase()}`);

function question(said, boma) {
  const all = [...boma.house.devices.values()], rules = boma.house.savedRules();
  let m;
  if (/^(?:hi|hello|hey|jambo|habari|sasa|mambo|good (?:morning|afternoon|evening))$/.test(said)) {
    return "Hello. Tell me what you want your home to do, such as “Turn off the TV”.";
  }
  if (/^good ?night$/.test(said)) return "Good night. Say “Turn off everything” and I'll do that.";
  if (/^(?:thanks|thank you|asante)\b/.test(said)) return "You're welcome.";
  if (/^(?:yes|ok|okay|sure|approve(?: it)?|do it|go ahead|confirm)$/.test(said)) {
    return boma.approvals().length ? "Only a person can approve that, so press Approve on the card." : "There's nothing waiting for your OK.";
  }
  if (/^(?:help|what can (?:you|i) (?:do|say)|who are you|what are you)$/.test(said)) {
    return "I control the devices in this practice house and set up rules that run by themselves. Try “Dim the bedroom light to "
      + "30%”, “Set the heating to 22” or “At sunset, turn on the garden lights”.";
  }
  if ((m = said.match(/^(?:what(?:'s| is| are)?|which|is|are)(?: (?:things|lights|devices|anything|everything|any lights|any))*(?: are| is)?(?: still| left)*(?: running)?(?: turned)?(?: on)?(?: (.+?))?(?: still| left)?(?: on)?$/))
      && /\b(?:on|running)\b/.test(said) && !target0(m[1], boma)) {
    const at = m[1] ? place(m[1].replace(/ on$/, "")) : null;
    if (m[1] && (!at || at.rest)) throw new Lost("");
    const lights = /\blights?\b/.test(said);
    const on = all.filter((d) => SWITCHED.includes(d.kind) && (!lights || d.kind === "light") && (!at || near(d, at.place))
      && !OFF.includes(d.state) && d.state !== "unavailable");
    const area = at ? ` ${PLACE_WORDS(at.place)}` : "";
    return on.length ? `${capital(list(on.map(the)))} ${on.length > 1 || plural(on[0]) ? "are" : "is"} on${area}.`
      : `${lights ? "No lights are" : "Nothing is"} on${area}.`;
  }
  if ((m = said.match(/^(?:is|are) (.+?) (?:on|off|locked|unlocked|open|closed|playing|running|home|at home|away|in|out)$/))) {
    const { devices } = target(m[1], boma);
    return `${capital(list(devices.map((d) => `${the(d)} ${plural(d) ? "are" : "is"} ${stateWords(d, d.state).replace("unavailable", "offline")}`)))}.`;
  }
  if (/^(?:where(?:'s| is) amina|who(?:'s| is) (?:at )?home)$/.test(said)) {
    return `${list(all.filter((d) => d.kind === "person").map((d) => `${d.name} is ${stateWords(d, d.state)}`))}.`;
  }
  if (/^(?:what(?:'s| is) the temperature|how (?:warm|hot|cold) is it)(?: (?:in|inside)(?: the (?:lounge|house|living room))?| at home)?$/.test(said)) {
    return `It is ${boma.house.devices.get("sensor.lounge_temperature").state} °C in the lounge.`;
  }
  if (/^(?:have you found|did you find|are there|find|show(?: me)?|look for|scan for|search for|any)(?: any)?(?: new| nearby| bluetooth)+(?: devices?)?(?: nearby)?$/.test(said)) {
    const found = [...boma.house.found.values()].map((f) => f.new);
    return found.length ? `Yes: ${list(found.map((n) => `${/^[aeiou]/i.test(n.name) ? "an" : "a"} ${n.name.toLowerCase()}`))}. Say “Add the ${found[0].name.toLowerCase()}” to add it.`
      : "No new devices are nearby.";
  }
  if ((m = said.match(/^(?:add|connect|pair|link|set up)(?: to)? (?!.*\brule\b)(?:(?:the|a|an|my|our) )*(.+)$/))
      && ![...boma.house.found.values()].some((f) => f.new.name.toLowerCase() === m[1])) {
    const { systems, note } = search(m[1]);
    if (note && note !== UNKNOWN_SYSTEM) return `${note} Those are on the House tab, under Connect a system.`;
    if (!note) return `To connect ${systems[0].name}, open the House tab and press Connect a system. It's in that list.`;
  }
  if (/^(?:what|which|list|show(?: me)?)(?: are)?(?: all)?(?: the| my)? rules(?: do i have| are there)?$/.test(said)) {
    return rules.length ? `You have ${rules.length === 1 ? "one rule" : `${rules.length} rules`}: ${list(rules.map((r) => `“${r.name}”`))}.`
      : "There are no rules yet. Try “At sunset, turn on the garden lights”.";
  }
  return null;
}

const target0 = (words, boma) => {
  try { return Boolean(words) && !target(words.replace(/ on$/, ""), boma).everything; } catch { return false; }
};

// --- one message -----------------------------------------------------

function say(boma, reports) {
  for (const r of reports) if (r.status !== "waiting") boma.say("doing", `${r.what}\n${r.status}\n${r.detail}`);
}

function sumUp(reports, notes) {
  const waiting = reports.filter((r) => r.status === "waiting").length;
  const wrong = reports.filter((r) => r.status === "refused" || r.status === "failed");
  const done = reports.length - waiting - wrong.length;
  const words = [];
  if (done) words.push(wrong.length ? `Done, except for one thing. ${wrong[0].detail}` : "Done.");
  else if (wrong.length) words.push(wrong[0].detail);
  if (waiting) words.push(waiting === 1 ? `${done ? "One thing is" : "That's"} waiting for your OK on the card.` : "Those are waiting for your OK on the cards.");
  return [...words, ...notes].join(" ");
}

function manage(said, boma) {
  let m;
  if ((m = said.match(/^(?:add|connect|pair)(?: the| a| my)? (.+)$/))) {
    const found = [...boma.house.found.values()].map((f) => f.new).find((n) => n.name.toLowerCase() === m[1]);
    if (!found) throw new Lost(`I haven't found “${m[1]}” nearby. Ask me “Have you found any new devices?”`);
    return boma.suggestAddDevice(found.id, AI);
  }
  if ((m = said.match(/^(pause|stop|resume|turn on|turn off|delete|remove)(?: the| my)?(?: rule)? (.+?)(?: rule)?$/))) {
    const rules = boma.house.savedRules(), names = m[2].replace(/^the /, "");
    const rule = rules.find((r) => r.name.toLowerCase() === names) ?? (/^(?:rule|it|that rule)$/.test(names) && rules.length === 1 ? rules[0] : null);
    if (rule) {
      if (/delete|remove/.test(m[1])) return boma.suggestDeleteRule(rule.id, AI);
      return boma.switchRule(rule.id, /resume|on/.test(m[1]), AI);
    }
    if (/delete|remove/.test(m[1])) throw new Lost("I can't find that rule. Their names are in the Rules tab.");
  }
  return null;
}

export function respond(boma, text) {
  const said = clean(text);
  try {
    const answer = question(said, boma);
    if (answer) return answer;
    const managed = manage(said, boma);
    if (managed) {
      say(boma, [managed]);
      return sumUp([managed], []);
    }
    const rule = ruleFrom(said, boma);
    if (rule) {
      const report = boma.suggestRule(rule, AI);
      say(boma, [report]);
      return report.status === "waiting" ? "I've written that as a rule. It's waiting for your OK on the card."
        : "I can't save that as a rule. Rules run when nobody may be there to give an OK.";
    }
    if (/ for \w+ (?:seconds?|minutes?|hours?)$/.test(said)) {
      throw new Lost("“For ten minutes” only works in a rule here, such as “At sunset, turn on the hall light for ten minutes”.");
    }
    const notes = [], actions = clauses(said, boma, notes);
    const reports = boma.act(actions, AI);
    say(boma, reports);
    return sumUp(reports, notes) || "There was nothing to change.";
  } catch (error) {
    if (!(error instanceof Lost)) throw error;
    return `${error.message || "I didn't follow that, so I changed nothing."} This demo only reads simple requests, like “Turn off `
      + "the TV”. At home, Boma uses Claude, so you can say it your own way.";
  }
}
