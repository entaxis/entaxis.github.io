// Generated deterministically by entaxis-codegen from `entaxis-ir/1` module "unit".
// Do not edit by hand.
//
// A pure ES module: no imports, no I/O, no clock, no state between calls.
//
//   defaultParams$S()                 the declared params of system S
//   init$S(params)                    the first state
//   checkInvariants$S(params, state)  the invariants of a state
//   step$S$op(params, state, inputs)  one step of operation op
//   step(system, params, state, op, inputs)
//   kernel$K(...args)                 one pure kernel
//
// A character outside [A-Za-z0-9_] in S, op or K is written `$$` + its code point in hex + `_`.
//
// No function throws for a bad argument. Each returns a frozen object with a `status`:
//
//   committed            next_state, effects
//   refused              code
//   invariant_violated   invariant
//   error                code, message
//   holds                (checkInvariants)
//   returned             value (kernel)
//
// `error` codes: overflow, division_by_zero, bound_exceeded, type_mismatch, unknown_var, unknown_system,
// unknown_operation, missing_input, invalid_input, missing_params, invalid_params, invalid_state.
//
// Values: every integer, duration, timestamp and handle is a BigInt; a decimal is the BigInt of its smallest
// unit; Text is a string without lone surrogates; Octets are a Uint8Array; Secret is an instance of the class
// Secret of this module; a list or set is an array; a map is a Map in the order of the UTF-8 bytes of its keys;
// Unit is null; an option is null or { some }; an enum value is the name of its variant, or { variant, payload }.
// Returned objects and arrays are frozen. A Map or Uint8Array cannot be frozen, so each one is a new copy.

/**
 * @typedef {{ readonly status: "refused", readonly code: string }} Refused
 * @typedef {{ readonly status: "invariant_violated", readonly invariant: string }} Violated
 * @typedef {{ readonly status: "error", readonly code: string, readonly message: string }} Failed
 * @typedef {{ readonly status: "holds" } | Violated | Failed} Checked
 */

/**
 * @template State, Effect
 * @typedef {{ readonly status: "committed", readonly next_state: State, readonly effects: ReadonlyArray<Effect> }
 *   | Refused | Violated | Failed} Outcome
 */

/**
 * @template Value
 * @typedef {{ readonly status: "returned", readonly value: Value } | Failed} Returned
 */

/** Secret bytes. Every printed or serialized form is `<redacted>`; only `expose` gives the bytes. */
export class Secret {
  #bytes;

  /** @param {Uint8Array} bytes copied; anything else throws a TypeError */
  constructor(bytes) {
    if (kindOf(bytes) !== "bytes") throw new TypeError("a Secret takes a Uint8Array");
    this.#bytes = new Uint8Array(bytes);
    Object.freeze(this);
  }

  /** @param {unknown} value @returns {value is Secret} */
  static is(value) {
    return typeof value === "object" && value !== null && #bytes in value;
  }

  /** A copy of the bytes. @returns {Uint8Array} */
  expose() {
    return new Uint8Array(this.#bytes);
  }

  /** @returns {string} */
  toString() {
    return "<redacted>";
  }

  /** @returns {string} */
  toJSON() {
    return "<redacted>";
  }

  /** What `console.log` prints. @returns {string} */
  [Symbol.for("nodejs.util.inspect.custom")]() {
    return "<redacted>";
  }
}

/** An error on its way to the `error` outcome. It never leaves this module. */
class Fault {
  constructor(code, message) {
    this.code = code;
    this.message = message;
  }
}

function attempt(run) {
  try {
    return run();
  } catch (fault) {
    if (!(fault instanceof Fault)) throw fault;
    return Object.freeze({ status: "error", code: fault.code, message: fault.message });
  }
}

const refused = (code) => Object.freeze({ status: "refused", code });

const violation = (invariant) => Object.freeze({ status: "invariant_violated", invariant });

const committed = (state, effects) =>
  Object.freeze({
    status: "committed",
    next_state: Object.freeze(state),
    effects: Object.freeze(effects),
  });

/** The form of a value. No place in this module can hold two IR types of the same form. */
function kindOf(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (value instanceof Map) return "map";
  if (Secret.is(value)) return "secret";
  if (ArrayBuffer.isView(value) && Object.prototype.toString.call(value) === "[object Uint8Array]") {
    return "bytes";
  }
  return typeof value;
}

// Evaluation

function mismatch(...values) {
  return new Fault("type_mismatch", `the operation does not take ${values.map(kindOf).join(" and ")}`);
}

/** Runs the first case whose form every operand has. */
function choose(operands, ...cases) {
  for (const [kind, run] of cases) {
    if (operands.every((value) => kindOf(value) === kind)) return run(...operands);
  }
  throw mismatch(...operands);
}

function demand(value, kind) {
  if (kindOf(value) !== kind) throw mismatch(value);
  return value;
}

function unset(name) {
  throw new Fault("unknown_var", `${name} has no value`);
}

function known(value, name) {
  return value === undefined ? unset(name) : value;
}

function field(value, name) {
  demand(value, "object");
  return Object.hasOwn(value, name) ? value[name] : unset(`field ${name}`);
}

/** @returns {bigint} */
function checked(n) {
  if (BigInt.asIntN(64, n) !== n) throw new Fault("overflow", "the result is outside Int64");
  return n;
}

/** @returns {bigint} */
function divide(a, b) {
  if (b === 0n) throw new Fault("division_by_zero", "division by zero");
  return checked(a / b);
}

/** @param {bigint} a @param {bigint} b @returns {bigint} */
function remainder(a, b) {
  divide(a, b);
  return a % b;
}

/** The length in UTF-8 bytes. A surrogate pair is two units here and four bytes there. */
function utf8Length(text) {
  let bytes = text.length;
  for (let i = 0; i < text.length; i += 1) {
    const unit = text.charCodeAt(i);
    if (unit >= 0x80) bytes += unit >= 0x800 && (unit < 0xd800 || unit > 0xdfff) ? 2 : 1;
  }
  return bytes;
}

/** The order of the UTF-8 bytes: that of the code points, so a surrogate comes after every other unit. */
function compareText(a, b) {
  const shared = Math.min(a.length, b.length);
  for (let i = 0; i < shared; i += 1) {
    const x = a.charCodeAt(i);
    const y = b.charCodeAt(i);
    if (x !== y) {
      const high = x >= 0xd800 && x <= 0xdfff;
      return high === (y >= 0xd800 && y <= 0xdfff) ? x - y : high ? 1 : -1;
    }
  }
  return a.length - b.length;
}

function sizeOf(value) {
  if (typeof value === "string") return utf8Length(value);
  if (Secret.is(value)) return value.expose().length;
  return value instanceof Map ? value.size : value.length;
}

const len = (value) => BigInt(sizeOf(value));

function limit(value, kind, max, name) {
  if (kindOf(value) === kind && sizeOf(value) > max) {
    throw new Fault("bound_exceeded", `${name}: ${sizeOf(value)} is over the maximum ${max}`);
  }
  return value;
}

function equal(a, b) {
  const kind = kindOf(a);
  if (kind !== kindOf(b)) return false;
  switch (kind) {
    case "secret":
      return equal(a.expose(), b.expose());
    case "bytes":
      return a.length === b.length && a.every((byte, i) => byte === b[i]);
    case "array":
      return a.length === b.length && a.every((item, i) => equal(item, b[i]));
    case "map":
      return a.size === b.size && [...a].every(([key, item]) => b.has(key) && equal(item, b.get(key)));
    case "object": {
      const names = Object.keys(a);
      return (
        names.length === Object.keys(b).length &&
        names.every((name) => Object.hasOwn(b, name) && equal(a[name], b[name]))
      );
    }
    default:
      return a === b;
  }
}

function concatBytes(a, b) {
  const joined = new Uint8Array(a.length + b.length);
  joined.set(a);
  joined.set(b, a.length);
  return joined;
}

const get = (map, key) => (map.has(key) ? Object.freeze({ some: map.get(key) }) : null);

function put(map, key, value) {
  if (map.has(key)) return new Map(map).set(key, value);
  const entries = [...map];
  const after = entries.findIndex(([other]) => compareText(other, key) > 0);
  entries.splice(after < 0 ? entries.length : after, 0, [key, value]);
  return new Map(entries);
}

function remove(map, key) {
  const rest = new Map(map);
  rest.delete(key);
  return rest;
}

/** The value in the option, or what `other` gives if there is none. */
const unwrapOr = (option, other) => (option === null ? other() : demand(option, "object").some);

const push = (list, item) => Object.freeze([...list, item]);

const at = (list, index) =>
  index >= 0n && index < BigInt(list.length) ? Object.freeze({ some: list[Number(index)] }) : null;

/** A copy that shares no `Map` and no `Uint8Array` with the original. */
function detach(value) {
  switch (kindOf(value)) {
    case "bytes":
      return new Uint8Array(value);
    case "array":
      return Object.freeze(value.map((item) => detach(item)));
    case "map": {
      const copy = new Map();
      for (const [key, item] of value) copy.set(key, detach(item));
      return copy;
    }
    case "object":
      return Object.freeze(
        Object.fromEntries(Object.entries(value).map(([name, item]) => [name, detach(item)])),
      );
    default:
      return value;
  }
}

// Readers: each checks a caller's value and copies it. A message names the place, never the content.

function accept(label, reader, value) {
  try {
    return reader(value, label);
  } catch (fault) {
    if (fault instanceof Fault) throw new Fault(`${fault.code}_${label}`, fault.message);
    throw new Fault(`invalid_${label}`, `${label}: cannot be read`);
  }
}

function refuse(path, expected, value) {
  throw new Fault("invalid", `${path}: expected ${expected}, got ${kindOf(value)}`);
}

const leaf = (expected, test) => (value, path) => (test(value) ? value : refuse(path, expected, value));

const nothing = leaf("no value", () => false);
const nil = leaf("null", (value) => value === null);
const bool = leaf("a boolean", (value) => typeof value === "boolean");
const int64 = leaf("a BigInt in Int64", (n) => typeof n === "bigint" && BigInt.asIntN(64, n) === n);
const uint64 = leaf("a BigInt in Uint64", (n) => typeof n === "bigint" && BigInt.asUintN(64, n) === n);
const int128 = leaf("a BigInt in 128 bits", (n) => typeof n === "bigint" && BigInt.asIntN(128, n) === n);
const text = leaf("a string without lone surrogates", (s) => typeof s === "string" && s.isWellFormed());
const variant = (...names) => leaf(`one of ${names.join(", ")}`, (value) => names.includes(value));

const bytes = (value, path) =>
  kindOf(value) === "bytes" ? new Uint8Array(value) : refuse(path, "a Uint8Array", value);

const secret = (value, path) =>
  kindOf(value) === "secret" ? value : refuse(path, "a Secret", value);

const list = (item) => (value, path) =>
  kindOf(value) === "array"
    ? Object.freeze(Array.from(value, (entry, i) => item(entry, `${path}[${i}]`)))
    : refuse(path, "an array", value);

const map = (item) => (value, path) => {
  if (kindOf(value) !== "map") refuse(path, "a Map", value);
  const entries = Array.from(value, ([key, entry]) => ({
    key: text(key, `${path}: key`),
    entry: item(entry, `${path}: entry`),
  }));
  const copy = new Map();
  for (const { key, entry } of entries.sort((a, b) => compareText(a.key, b.key))) copy.set(key, entry);
  return copy;
};

/** An object with exactly these fields; a field marked `true` can be absent. */
const struct = (fields) => (value, path) => {
  if (kindOf(value) !== "object") refuse(path, "an object", value);
  const own = [];
  for (const [name, reader, optional] of fields) {
    if (Object.hasOwn(value, name)) own.push([name, reader(value[name], `${path}.${name}`)]);
    else if (!optional) throw new Fault("invalid", `${path}.${name}: missing`);
  }
  if (Object.keys(value).length !== own.length) throw new Fault("invalid", `${path}: unknown field`);
  return Object.freeze(Object.fromEntries(own));
};

const some = (item) => (value, path) =>
  kindOf(value) === "object" && Object.hasOwn(value, "some")
    ? Object.freeze({ some: item(value.some, `${path}.some`) })
    : refuse(path, "null or { some }", value);

const tagged = (...variants) => (value, path) => {
  if (kindOf(value) === "object" && Object.hasOwn(value, "variant") && Object.hasOwn(value, "payload")) {
    const name = value.variant;
    const found = variants.find(([known]) => known === name);
    if (found) return Object.freeze({ variant: name, payload: found[1](value.payload, `${path}.payload`) });
  }
  return refuse(path, "a variant with its payload", value);
};

const oneOf = (readers) => (value, path) => {
  const kind = kindOf(value);
  return Object.hasOwn(readers, kind)
    ? readers[kind](value, path)
    : refuse(path, Object.keys(readers).join(" or "), value);
};

/** The named values of `value`. Other names in it are ignored; without names, `value` is not read. */
const pick = (fields) => (value, path) => {
  if (fields.length === 0) return Object.freeze({});
  if (kindOf(value) !== "object") refuse(path, "an object", value);
  const own = fields.map(([name, reader]) => {
    const given = Object.hasOwn(value, name) ? value[name] : undefined;
    if (given === undefined) throw new Fault("missing", `${path}.${name}: missing`);
    return [name, reader(given, `${path}.${name}`)];
  });
  return Object.freeze(Object.fromEntries(own));
};

function pure$website_v2_warehouseScore($shipped, $waiting, $cost) {
  return checked(checked(checked(20n * $shipped) - $waiting) - $cost);
}

/**
 * Kernel "website_v2_warehouseScore".
 * @param {bigint} $shipped Int64
 * @param {bigint} $waiting Int64
 * @param {bigint} $cost Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$website_v2_warehouseScore($shipped, $waiting, $cost) {
  return attempt(() => {
    const input = accept("input", pick([["shipped", int64], ["waiting", int64], ["cost", int64]]), { shipped: $shipped, waiting: $waiting, cost: $cost });
    return Object.freeze({ status: "returned", value: pure$website_v2_warehouseScore(input.shipped, input.waiting, input.cost) });
  });
}

function pure$website_v2_inboxClaimValid($requests, $retries, $orders) {
  return ($orders === 1n) && ($requests > 1n) && ($retries === checked($requests - $orders));
}

/**
 * Kernel "website_v2_inboxClaimValid".
 * @param {bigint} $requests Int64
 * @param {bigint} $retries Int64
 * @param {bigint} $orders Int64
 * @returns {Returned<boolean>} Bool
 */
export function kernel$website_v2_inboxClaimValid($requests, $retries, $orders) {
  return attempt(() => {
    const input = accept("input", pick([["requests", int64], ["retries", int64], ["orders", int64]]), { requests: $requests, retries: $retries, orders: $orders });
    return Object.freeze({ status: "returned", value: pure$website_v2_inboxClaimValid(input.requests, input.retries, input.orders) });
  });
}

function pure$website_v2_censusValid($packages, $systems_count, $scenarios) {
  return ($packages > 0n) && ($systems_count >= $packages) && ($scenarios >= $systems_count);
}

/**
 * Kernel "website_v2_censusValid".
 * @param {bigint} $packages Int64
 * @param {bigint} $systems_count Int64
 * @param {bigint} $scenarios Int64
 * @returns {Returned<boolean>} Bool
 */
export function kernel$website_v2_censusValid($packages, $systems_count, $scenarios) {
  return attempt(() => {
    const input = accept("input", pick([["packages", int64], ["systems_count", int64], ["scenarios", int64]]), { packages: $packages, systems_count: $systems_count, scenarios: $scenarios });
    return Object.freeze({ status: "returned", value: pure$website_v2_censusValid(input.packages, input.systems_count, input.scenarios) });
  });
}

function pure$website_v2_coverageValid($proven, $cells) {
  return ($proven > 0n) && ($proven <= $cells);
}

/**
 * Kernel "website_v2_coverageValid".
 * @param {bigint} $proven Int64
 * @param {bigint} $cells Int64
 * @returns {Returned<boolean>} Bool
 */
export function kernel$website_v2_coverageValid($proven, $cells) {
  return attempt(() => {
    const input = accept("input", pick([["proven", int64], ["cells", int64]]), { proven: $proven, cells: $cells });
    return Object.freeze({ status: "returned", value: pure$website_v2_coverageValid(input.proven, input.cells) });
  });
}

function pure$website_v2_warehouseImproved($baseline, $candidate) {
  return $candidate > $baseline;
}

/**
 * Kernel "website_v2_warehouseImproved".
 * @param {bigint} $baseline Int64
 * @param {bigint} $candidate Int64
 * @returns {Returned<boolean>} Bool
 */
export function kernel$website_v2_warehouseImproved($baseline, $candidate) {
  return attempt(() => {
    const input = accept("input", pick([["baseline", int64], ["candidate", int64]]), { baseline: $baseline, candidate: $candidate });
    return Object.freeze({ status: "returned", value: pure$website_v2_warehouseImproved(input.baseline, input.candidate) });
  });
}

function pure$website_v2_available($copies, $on_loan) {
  return checked($copies - $on_loan);
}

/**
 * Kernel "website_v2_available".
 * @param {bigint} $copies Int64
 * @param {bigint} $on_loan Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$website_v2_available($copies, $on_loan) {
  return attempt(() => {
    const input = accept("input", pick([["copies", int64], ["on_loan", int64]]), { copies: $copies, on_loan: $on_loan });
    return Object.freeze({ status: "returned", value: pure$website_v2_available(input.copies, input.on_loan) });
  });
}

function pure$consensus_hasQuorum($healthy, $nodes) {
  return checked($healthy * 2n) > $nodes;
}

/**
 * Kernel "consensus_hasQuorum".
 * @param {bigint} $healthy Int64
 * @param {bigint} $nodes Int64
 * @returns {Returned<boolean>} Bool
 */
export function kernel$consensus_hasQuorum($healthy, $nodes) {
  return attempt(() => {
    const input = accept("input", pick([["healthy", int64], ["nodes", int64]]), { healthy: $healthy, nodes: $nodes });
    return Object.freeze({ status: "returned", value: pure$consensus_hasQuorum(input.healthy, input.nodes) });
  });
}

function pure$hero_ramp($start, $goal, $phase) {
  const $x = ($phase < 0n) ? 0n : (($phase > 1000n) ? 1000n : $phase);
  return checked($start + divide(checked(checked(checked(checked($goal - $start) * $x) * $x) * checked(3000n - checked(2n * $x))), 1000000000n));
}

/**
 * Kernel "hero_ramp".
 * @param {bigint} $start Int64
 * @param {bigint} $goal Int64
 * @param {bigint} $phase Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$hero_ramp($start, $goal, $phase) {
  return attempt(() => {
    const input = accept("input", pick([["start", int64], ["goal", int64], ["phase", int64]]), { start: $start, goal: $goal, phase: $phase });
    return Object.freeze({ status: "returned", value: pure$hero_ramp(input.start, input.goal, input.phase) });
  });
}

function pure$hero_doors($position, $goal, $initial, $elapsed, $arrival) {
  return ($elapsed < 500n) ? pure$hero_ramp($initial, 0n, checked($elapsed * 2n)) : ((($position === $goal) && ($elapsed >= $arrival)) ? pure$hero_ramp(0n, 1000n, checked(checked($elapsed - $arrival) * 2n)) : 0n);
}

/**
 * Kernel "hero_doors".
 * @param {bigint} $position Int64
 * @param {bigint} $goal Int64
 * @param {bigint} $initial Int64
 * @param {bigint} $elapsed Int64
 * @param {bigint} $arrival Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$hero_doors($position, $goal, $initial, $elapsed, $arrival) {
  return attempt(() => {
    const input = accept("input", pick([["position", int64], ["goal", int64], ["initial", int64], ["elapsed", int64], ["arrival", int64]]), { position: $position, goal: $goal, initial: $initial, elapsed: $elapsed, arrival: $arrival });
    return Object.freeze({ status: "returned", value: pure$hero_doors(input.position, input.goal, input.initial, input.elapsed, input.arrival) });
  });
}

function pure$hero_scale($sample) {
  return divide(checked($sample * 19661n), 32768n);
}

/**
 * Kernel "hero_scale".
 * @param {bigint} $sample Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$hero_scale($sample) {
  return attempt(() => {
    const input = accept("input", pick([["sample", int64]]), { sample: $sample });
    return Object.freeze({ status: "returned", value: pure$hero_scale(input.sample) });
  });
}

function pure$library_available($copies, $on_loan) {
  return checked($copies - $on_loan);
}

/**
 * Kernel "library_available".
 * @param {bigint} $copies Int64
 * @param {bigint} $on_loan Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$library_available($copies, $on_loan) {
  return attempt(() => {
    const input = accept("input", pick([["copies", int64], ["on_loan", int64]]), { copies: $copies, on_loan: $on_loan });
    return Object.freeze({ status: "returned", value: pure$library_available(input.copies, input.on_loan) });
  });
}

function pure$orders_inOrder($placed, $booked, $audited) {
  return ($audited <= $booked) && ($booked <= $placed);
}

/**
 * Kernel "orders_inOrder".
 * @param {bigint} $placed Int64
 * @param {bigint} $booked Int64
 * @param {bigint} $audited Int64
 * @returns {Returned<boolean>} Bool
 */
export function kernel$orders_inOrder($placed, $booked, $audited) {
  return attempt(() => {
    const input = accept("input", pick([["placed", int64], ["booked", int64], ["audited", int64]]), { placed: $placed, booked: $booked, audited: $audited });
    return Object.freeze({ status: "returned", value: pure$orders_inOrder(input.placed, input.booked, input.audited) });
  });
}

function pure$swarm_coveragePercent($mapped, $tiles) {
  return divide(checked($mapped * 100n), $tiles);
}

/**
 * Kernel "swarm_coveragePercent".
 * @param {bigint} $mapped Int64
 * @param {bigint} $tiles Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$swarm_coveragePercent($mapped, $tiles) {
  return attempt(() => {
    const input = accept("input", pick([["mapped", int64], ["tiles", int64]]), { mapped: $mapped, tiles: $tiles });
    return Object.freeze({ status: "returned", value: pure$swarm_coveragePercent(input.mapped, input.tiles) });
  });
}

function pure$tenants_allowed($delegated, $requested) {
  return ($delegated > 0n) && ($delegated === $requested);
}

/**
 * Kernel "tenants_allowed".
 * @param {bigint} $delegated Int64
 * @param {bigint} $requested Int64
 * @returns {Returned<boolean>} Bool
 */
export function kernel$tenants_allowed($delegated, $requested) {
  return attempt(() => {
    const input = accept("input", pick([["delegated", int64], ["requested", int64]]), { delegated: $delegated, requested: $requested });
    return Object.freeze({ status: "returned", value: pure$tenants_allowed(input.delegated, input.requested) });
  });
}

function pure$todo_total($open_items, $done_items) {
  return checked($open_items + $done_items);
}

/**
 * Kernel "todo_total".
 * @param {bigint} $open_items Int64
 * @param {bigint} $done_items Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$todo_total($open_items, $done_items) {
  return attempt(() => {
    const input = accept("input", pick([["open_items", int64], ["done_items", int64]]), { open_items: $open_items, done_items: $done_items });
    return Object.freeze({ status: "returned", value: pure$todo_total(input.open_items, input.done_items) });
  });
}

/**
 * Params of system "website_v2_LibraryShelf".
 * @typedef {{}} Params$website_v2_LibraryShelf
 */

/**
 * State of system "website_v2_LibraryShelf".
 * - "copies": Int64
 * - "on_loan": Int64
 * @typedef {{
 *   readonly copies: bigint,
 *   readonly on_loan: bigint,
 * }} State$website_v2_LibraryShelf
 */

/**
 * Effects of system "website_v2_LibraryShelf".
 * @typedef {never} Effect$website_v2_LibraryShelf
 */

const readParams$website_v2_LibraryShelf = pick([]);
const readState$website_v2_LibraryShelf = struct([["copies", int64], ["on_loan", int64]]);

function violated$website_v2_LibraryShelf(params, state) {
  if (!(state.copies === 3n)) return "invariant_0";
  if (!((state.on_loan >= 0n) && (state.on_loan <= state.copies))) return "invariant_1";
  return null;
}

function settle$website_v2_LibraryShelf(params, next, effects) {
  const invariant = violated$website_v2_LibraryShelf(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$website_v2_LibraryShelf(params, next, effects) {
  return settle$website_v2_LibraryShelf(params, next, effects);
}

/**
 * The declared defaults of the params of system "website_v2_LibraryShelf".
 * @returns {Params$website_v2_LibraryShelf}
 */
export function defaultParams$website_v2_LibraryShelf() {
  return Object.freeze({});
}

/**
 * The initial state of system "website_v2_LibraryShelf". It can break an invariant.
 * @param {Params$website_v2_LibraryShelf} params
 * @returns {Outcome<State$website_v2_LibraryShelf, never>}
 */
export function init$website_v2_LibraryShelf(params) {
  return attempt(() =>
    settle$website_v2_LibraryShelf(accept("params", readParams$website_v2_LibraryShelf, params), { copies: 3n, on_loan: 0n }, []),
  );
}

/**
 * Checks the invariants of system "website_v2_LibraryShelf".
 * @param {Params$website_v2_LibraryShelf} params
 * @param {State$website_v2_LibraryShelf} state
 * @returns {Checked}
 */
export function checkInvariants$website_v2_LibraryShelf(params, state) {
  return attempt(() => {
    const invariant = violated$website_v2_LibraryShelf(
      accept("params", readParams$website_v2_LibraryShelf, params),
      accept("state", readState$website_v2_LibraryShelf, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "lend" of system "website_v2_LibraryShelf".
 * @typedef {{}} Inputs$website_v2_LibraryShelf$lend
 */

const readInput$website_v2_LibraryShelf$lend = pick([]);

function run$website_v2_LibraryShelf$lend(params, state, input, effects) {
  let state$on_loan = state.on_loan;
  if (!(state$on_loan < state.copies)) return refused("none-left");
  state$on_loan = checked(state$on_loan + 1n);
  return commit$website_v2_LibraryShelf(params, { copies: state.copies, on_loan: state$on_loan }, effects);
}

/**
 * One step: operation "lend" of system "website_v2_LibraryShelf".
 * @param {Params$website_v2_LibraryShelf} params
 * @param {State$website_v2_LibraryShelf} state
 * @param {Inputs$website_v2_LibraryShelf$lend} [inputs]
 * @returns {Outcome<State$website_v2_LibraryShelf, Effect$website_v2_LibraryShelf>}
 */
export function step$website_v2_LibraryShelf$lend(params, state, inputs) {
  return attempt(() =>
    run$website_v2_LibraryShelf$lend(
      accept("params", readParams$website_v2_LibraryShelf, params),
      accept("state", readState$website_v2_LibraryShelf, state),
      accept("input", readInput$website_v2_LibraryShelf$lend, inputs),
      [],
    ),
  );
}

/**
 * Params of system "website_v2_DispatchWarehouse".
 * @typedef {{}} Params$website_v2_DispatchWarehouse
 */

/**
 * State of system "website_v2_DispatchWarehouse".
 * - "shifts": Int64
 * - "shipped": Int64
 * - "waiting": Int64
 * - "cost": Int64
 * @typedef {{
 *   readonly shifts: bigint,
 *   readonly shipped: bigint,
 *   readonly waiting: bigint,
 *   readonly cost: bigint,
 * }} State$website_v2_DispatchWarehouse
 */

/**
 * Effects of system "website_v2_DispatchWarehouse".
 * @typedef {never} Effect$website_v2_DispatchWarehouse
 */

const readParams$website_v2_DispatchWarehouse = pick([]);
const readState$website_v2_DispatchWarehouse = struct([["shifts", int64], ["shipped", int64], ["waiting", int64], ["cost", int64]]);

function violated$website_v2_DispatchWarehouse(params, state) {
  if (!((state.shipped >= 21n) && (state.waiting >= 0n) && (state.cost >= 0n) && (state.shifts >= 0n))) return "invariant_0";
  return null;
}

function settle$website_v2_DispatchWarehouse(params, next, effects) {
  const invariant = violated$website_v2_DispatchWarehouse(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$website_v2_DispatchWarehouse(params, next, effects) {
  return settle$website_v2_DispatchWarehouse(params, next, effects);
}

/**
 * The declared defaults of the params of system "website_v2_DispatchWarehouse".
 * @returns {Params$website_v2_DispatchWarehouse}
 */
export function defaultParams$website_v2_DispatchWarehouse() {
  return Object.freeze({});
}

/**
 * The initial state of system "website_v2_DispatchWarehouse". It can break an invariant.
 * @param {Params$website_v2_DispatchWarehouse} params
 * @returns {Outcome<State$website_v2_DispatchWarehouse, never>}
 */
export function init$website_v2_DispatchWarehouse(params) {
  return attempt(() =>
    settle$website_v2_DispatchWarehouse(accept("params", readParams$website_v2_DispatchWarehouse, params), { shifts: 0n, shipped: 21n, waiting: 435n, cost: 188n }, []),
  );
}

/**
 * Checks the invariants of system "website_v2_DispatchWarehouse".
 * @param {Params$website_v2_DispatchWarehouse} params
 * @param {State$website_v2_DispatchWarehouse} state
 * @returns {Checked}
 */
export function checkInvariants$website_v2_DispatchWarehouse(params, state) {
  return attempt(() => {
    const invariant = violated$website_v2_DispatchWarehouse(
      accept("params", readParams$website_v2_DispatchWarehouse, params),
      accept("state", readState$website_v2_DispatchWarehouse, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "applyPlan" of system "website_v2_DispatchWarehouse".
 * - "new_shipped": Int64
 * - "new_waiting": Int64
 * - "new_cost": Int64
 * - "tested_shifts": Int64
 * @typedef {{
 *   readonly new_shipped: bigint,
 *   readonly new_waiting: bigint,
 *   readonly new_cost: bigint,
 *   readonly tested_shifts: bigint,
 * }} Inputs$website_v2_DispatchWarehouse$applyPlan
 */

const readInput$website_v2_DispatchWarehouse$applyPlan = pick([["new_shipped", int64], ["new_waiting", int64], ["new_cost", int64], ["tested_shifts", int64]]);

function run$website_v2_DispatchWarehouse$applyPlan(params, state, input, effects) {
  let state$shifts = state.shifts;
  let state$shipped = state.shipped;
  let state$waiting = state.waiting;
  let state$cost = state.cost;
  if (!(input.new_shipped >= state$shipped)) return refused("worse-throughput");
  if (!((input.new_waiting >= 0n) && (input.new_cost >= 0n) && (input.tested_shifts > 0n))) return refused("invalid-plan");
  if (!(input.tested_shifts <= checked(9223372036854775807n - state$shifts))) return refused("too-many-shifts");
  if (!(input.new_shipped <= 461168601842738790n)) return refused("score-overflow");
  if (!(input.new_waiting <= checked(9223372036854775807n - input.new_cost))) return refused("score-overflow");
  const $__entaxis_upd_0 = input.new_shipped;
  const $__entaxis_upd_1 = input.new_waiting;
  const $__entaxis_upd_2 = input.new_cost;
  const $__entaxis_upd_3 = checked(state$shifts + input.tested_shifts);
  state$shipped = $__entaxis_upd_0;
  state$waiting = $__entaxis_upd_1;
  state$cost = $__entaxis_upd_2;
  state$shifts = $__entaxis_upd_3;
  return commit$website_v2_DispatchWarehouse(params, { shifts: state$shifts, shipped: state$shipped, waiting: state$waiting, cost: state$cost }, effects);
}

/**
 * One step: operation "applyPlan" of system "website_v2_DispatchWarehouse".
 * @param {Params$website_v2_DispatchWarehouse} params
 * @param {State$website_v2_DispatchWarehouse} state
 * @param {Inputs$website_v2_DispatchWarehouse$applyPlan} inputs
 * @returns {Outcome<State$website_v2_DispatchWarehouse, Effect$website_v2_DispatchWarehouse>}
 */
export function step$website_v2_DispatchWarehouse$applyPlan(params, state, inputs) {
  return attempt(() =>
    run$website_v2_DispatchWarehouse$applyPlan(
      accept("params", readParams$website_v2_DispatchWarehouse, params),
      accept("state", readState$website_v2_DispatchWarehouse, state),
      accept("input", readInput$website_v2_DispatchWarehouse$applyPlan, inputs),
      [],
    ),
  );
}

/**
 * Params of system "website_v2_LandingEvidence".
 * @typedef {{}} Params$website_v2_LandingEvidence
 */

/**
 * State of system "website_v2_LandingEvidence".
 * - "ready": Bool
 * - "requests": Int64
 * - "retries": Int64
 * @typedef {{
 *   readonly ready: boolean,
 *   readonly requests: bigint,
 *   readonly retries: bigint,
 * }} State$website_v2_LandingEvidence
 */

/**
 * Effects of system "website_v2_LandingEvidence".
 * @typedef {never} Effect$website_v2_LandingEvidence
 */

const readParams$website_v2_LandingEvidence = pick([]);
const readState$website_v2_LandingEvidence = struct([["ready", bool], ["requests", int64], ["retries", int64]]);

function violated$website_v2_LandingEvidence(params, state) {
  if (!(!state.ready || ((state.requests > 1n) && (state.retries === checked(state.requests - 1n))))) return "invariant_0";
  return null;
}

function settle$website_v2_LandingEvidence(params, next, effects) {
  const invariant = violated$website_v2_LandingEvidence(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$website_v2_LandingEvidence(params, next, effects) {
  return settle$website_v2_LandingEvidence(params, next, effects);
}

/**
 * The declared defaults of the params of system "website_v2_LandingEvidence".
 * @returns {Params$website_v2_LandingEvidence}
 */
export function defaultParams$website_v2_LandingEvidence() {
  return Object.freeze({});
}

/**
 * The initial state of system "website_v2_LandingEvidence". It can break an invariant.
 * @param {Params$website_v2_LandingEvidence} params
 * @returns {Outcome<State$website_v2_LandingEvidence, never>}
 */
export function init$website_v2_LandingEvidence(params) {
  return attempt(() =>
    settle$website_v2_LandingEvidence(accept("params", readParams$website_v2_LandingEvidence, params), { ready: false, requests: 0n, retries: 0n }, []),
  );
}

/**
 * Checks the invariants of system "website_v2_LandingEvidence".
 * @param {Params$website_v2_LandingEvidence} params
 * @param {State$website_v2_LandingEvidence} state
 * @returns {Checked}
 */
export function checkInvariants$website_v2_LandingEvidence(params, state) {
  return attempt(() => {
    const invariant = violated$website_v2_LandingEvidence(
      accept("params", readParams$website_v2_LandingEvidence, params),
      accept("state", readState$website_v2_LandingEvidence, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "confirm" of system "website_v2_LandingEvidence".
 * - "requests": Int64
 * - "retries": Int64
 * - "orders": Int64
 * - "baseline": Int64
 * - "candidate": Int64
 * @typedef {{
 *   readonly requests: bigint,
 *   readonly retries: bigint,
 *   readonly orders: bigint,
 *   readonly baseline: bigint,
 *   readonly candidate: bigint,
 * }} Inputs$website_v2_LandingEvidence$confirm
 */

const readInput$website_v2_LandingEvidence$confirm = pick([["requests", int64], ["retries", int64], ["orders", int64], ["baseline", int64], ["candidate", int64]]);

function run$website_v2_LandingEvidence$confirm(params, state, input, effects) {
  let state$ready = state.ready;
  let state$requests = state.requests;
  let state$retries = state.retries;
  if (!((input.orders === 1n) && (input.requests > 1n))) return refused("invalid-orders");
  if (!(input.retries === checked(input.requests - 1n))) return refused("inconsistent-orders");
  if (!pure$website_v2_warehouseImproved(input.baseline, input.candidate)) return refused("no-improvement");
  const $__entaxis_upd_4 = true;
  const $__entaxis_upd_5 = input.requests;
  const $__entaxis_upd_6 = input.retries;
  state$ready = $__entaxis_upd_4;
  state$requests = $__entaxis_upd_5;
  state$retries = $__entaxis_upd_6;
  return commit$website_v2_LandingEvidence(params, { ready: state$ready, requests: state$requests, retries: state$retries }, effects);
}

/**
 * One step: operation "confirm" of system "website_v2_LandingEvidence".
 * @param {Params$website_v2_LandingEvidence} params
 * @param {State$website_v2_LandingEvidence} state
 * @param {Inputs$website_v2_LandingEvidence$confirm} inputs
 * @returns {Outcome<State$website_v2_LandingEvidence, Effect$website_v2_LandingEvidence>}
 */
export function step$website_v2_LandingEvidence$confirm(params, state, inputs) {
  return attempt(() =>
    run$website_v2_LandingEvidence$confirm(
      accept("params", readParams$website_v2_LandingEvidence, params),
      accept("state", readState$website_v2_LandingEvidence, state),
      accept("input", readInput$website_v2_LandingEvidence$confirm, inputs),
      [],
    ),
  );
}

/**
 * Params of system "website_v2_OrderInbox".
 * @typedef {{}} Params$website_v2_OrderInbox
 */

/**
 * State of system "website_v2_OrderInbox".
 * - "orders": Int64
 * - "requests": Int64
 * - "retries": Int64
 * - "has_order": Bool
 * @typedef {{
 *   readonly orders: bigint,
 *   readonly requests: bigint,
 *   readonly retries: bigint,
 *   readonly has_order: boolean,
 * }} State$website_v2_OrderInbox
 */

/**
 * Effects of system "website_v2_OrderInbox".
 * @typedef {never} Effect$website_v2_OrderInbox
 */

const readParams$website_v2_OrderInbox = pick([]);
const readState$website_v2_OrderInbox = struct([["orders", int64], ["requests", int64], ["retries", int64], ["has_order", bool]]);

function violated$website_v2_OrderInbox(params, state) {
  if (!((state.orders >= 0n) && (state.orders <= 1n))) return "invariant_0";
  if (!(state.has_order === (state.orders === 1n))) return "invariant_1";
  if (!((state.retries >= 0n) && (state.retries <= state.requests))) return "invariant_2";
  if (!(state.requests === checked(state.orders + state.retries))) return "invariant_3";
  return null;
}

function settle$website_v2_OrderInbox(params, next, effects) {
  const invariant = violated$website_v2_OrderInbox(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$website_v2_OrderInbox(params, next, effects) {
  return settle$website_v2_OrderInbox(params, next, effects);
}

/**
 * The declared defaults of the params of system "website_v2_OrderInbox".
 * @returns {Params$website_v2_OrderInbox}
 */
export function defaultParams$website_v2_OrderInbox() {
  return Object.freeze({});
}

/**
 * The initial state of system "website_v2_OrderInbox". It can break an invariant.
 * @param {Params$website_v2_OrderInbox} params
 * @returns {Outcome<State$website_v2_OrderInbox, never>}
 */
export function init$website_v2_OrderInbox(params) {
  return attempt(() =>
    settle$website_v2_OrderInbox(accept("params", readParams$website_v2_OrderInbox, params), { orders: 0n, requests: 0n, retries: 0n, has_order: false }, []),
  );
}

/**
 * Checks the invariants of system "website_v2_OrderInbox".
 * @param {Params$website_v2_OrderInbox} params
 * @param {State$website_v2_OrderInbox} state
 * @returns {Checked}
 */
export function checkInvariants$website_v2_OrderInbox(params, state) {
  return attempt(() => {
    const invariant = violated$website_v2_OrderInbox(
      accept("params", readParams$website_v2_OrderInbox, params),
      accept("state", readState$website_v2_OrderInbox, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "receive" of system "website_v2_OrderInbox".
 * @typedef {{}} Inputs$website_v2_OrderInbox$receive
 */

const readInput$website_v2_OrderInbox$receive = pick([]);

function run$website_v2_OrderInbox$receive(params, state, input, effects) {
  let state$orders = state.orders;
  let state$requests = state.requests;
  let state$retries = state.retries;
  let state$has_order = state.has_order;
  if (!(state$requests < 9223372036854775807n)) return refused("inbox-full");
  const $__entaxis_upd_7 = checked(state$requests + 1n);
  const $__entaxis_upd_8 = !state$has_order ? checked(state$orders + 1n) : state$orders;
  const $__entaxis_upd_9 = state$has_order ? checked(state$retries + 1n) : state$retries;
  const $__entaxis_upd_10 = true;
  state$requests = $__entaxis_upd_7;
  state$orders = $__entaxis_upd_8;
  state$retries = $__entaxis_upd_9;
  state$has_order = $__entaxis_upd_10;
  return commit$website_v2_OrderInbox(params, { orders: state$orders, requests: state$requests, retries: state$retries, has_order: state$has_order }, effects);
}

/**
 * One step: operation "receive" of system "website_v2_OrderInbox".
 * @param {Params$website_v2_OrderInbox} params
 * @param {State$website_v2_OrderInbox} state
 * @param {Inputs$website_v2_OrderInbox$receive} [inputs]
 * @returns {Outcome<State$website_v2_OrderInbox, Effect$website_v2_OrderInbox>}
 */
export function step$website_v2_OrderInbox$receive(params, state, inputs) {
  return attempt(() =>
    run$website_v2_OrderInbox$receive(
      accept("params", readParams$website_v2_OrderInbox, params),
      accept("state", readState$website_v2_OrderInbox, state),
      accept("input", readInput$website_v2_OrderInbox$receive, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "restart" of system "website_v2_OrderInbox".
 * @typedef {{}} Inputs$website_v2_OrderInbox$restart
 */

const readInput$website_v2_OrderInbox$restart = pick([]);

function run$website_v2_OrderInbox$restart(params, state, input, effects) {
  let state$has_order = state.has_order;
  state$has_order = state$has_order;
  return commit$website_v2_OrderInbox(params, { orders: state.orders, requests: state.requests, retries: state.retries, has_order: state$has_order }, effects);
}

/**
 * One step: operation "restart" of system "website_v2_OrderInbox".
 * @param {Params$website_v2_OrderInbox} params
 * @param {State$website_v2_OrderInbox} state
 * @param {Inputs$website_v2_OrderInbox$restart} [inputs]
 * @returns {Outcome<State$website_v2_OrderInbox, Effect$website_v2_OrderInbox>}
 */
export function step$website_v2_OrderInbox$restart(params, state, inputs) {
  return attempt(() =>
    run$website_v2_OrderInbox$restart(
      accept("params", readParams$website_v2_OrderInbox, params),
      accept("state", readState$website_v2_OrderInbox, state),
      accept("input", readInput$website_v2_OrderInbox$restart, inputs),
      [],
    ),
  );
}

/**
 * Params of system "website_v2_TwoZoneResilience".
 * @typedef {{}} Params$website_v2_TwoZoneResilience
 */

/**
 * State of system "website_v2_TwoZoneResilience".
 * - "budget": Int64
 * - "spent": Int64
 * - "zones": Int64
 * - "replicated": Bool
 * - "downtime_mins": Int64
 * @typedef {{
 *   readonly budget: bigint,
 *   readonly spent: bigint,
 *   readonly zones: bigint,
 *   readonly replicated: boolean,
 *   readonly downtime_mins: bigint,
 * }} State$website_v2_TwoZoneResilience
 */

/**
 * Effects of system "website_v2_TwoZoneResilience".
 * @typedef {never} Effect$website_v2_TwoZoneResilience
 */

const readParams$website_v2_TwoZoneResilience = pick([]);
const readState$website_v2_TwoZoneResilience = struct([["budget", int64], ["spent", int64], ["zones", int64], ["replicated", bool], ["downtime_mins", int64]]);

function violated$website_v2_TwoZoneResilience(params, state) {
  if (!(state.budget === 100n)) return "invariant_0";
  if (!((state.spent >= 0n) && (state.spent <= state.budget))) return "invariant_1";
  if (!(state.downtime_mins >= 0n)) return "invariant_2";
  if (!(state.replicated === (state.zones === 2n))) return "invariant_3";
  return null;
}

function settle$website_v2_TwoZoneResilience(params, next, effects) {
  const invariant = violated$website_v2_TwoZoneResilience(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$website_v2_TwoZoneResilience(params, next, effects) {
  return settle$website_v2_TwoZoneResilience(params, next, effects);
}

/**
 * The declared defaults of the params of system "website_v2_TwoZoneResilience".
 * @returns {Params$website_v2_TwoZoneResilience}
 */
export function defaultParams$website_v2_TwoZoneResilience() {
  return Object.freeze({});
}

/**
 * The initial state of system "website_v2_TwoZoneResilience". It can break an invariant.
 * @param {Params$website_v2_TwoZoneResilience} params
 * @returns {Outcome<State$website_v2_TwoZoneResilience, never>}
 */
export function init$website_v2_TwoZoneResilience(params) {
  return attempt(() =>
    settle$website_v2_TwoZoneResilience(accept("params", readParams$website_v2_TwoZoneResilience, params), { budget: 100n, spent: 40n, zones: 1n, replicated: false, downtime_mins: 45n }, []),
  );
}

/**
 * Checks the invariants of system "website_v2_TwoZoneResilience".
 * @param {Params$website_v2_TwoZoneResilience} params
 * @param {State$website_v2_TwoZoneResilience} state
 * @returns {Checked}
 */
export function checkInvariants$website_v2_TwoZoneResilience(params, state) {
  return attempt(() => {
    const invariant = violated$website_v2_TwoZoneResilience(
      accept("params", readParams$website_v2_TwoZoneResilience, params),
      accept("state", readState$website_v2_TwoZoneResilience, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "enableFailover" of system "website_v2_TwoZoneResilience".
 * - "cost": Int64
 * - "new_downtime": Int64
 * @typedef {{
 *   readonly cost: bigint,
 *   readonly new_downtime: bigint,
 * }} Inputs$website_v2_TwoZoneResilience$enableFailover
 */

const readInput$website_v2_TwoZoneResilience$enableFailover = pick([["cost", int64], ["new_downtime", int64]]);

function run$website_v2_TwoZoneResilience$enableFailover(params, state, input, effects) {
  let state$spent = state.spent;
  let state$zones = state.zones;
  let state$replicated = state.replicated;
  let state$downtime_mins = state.downtime_mins;
  if (!((input.cost >= 0n) && (input.cost <= checked(state.budget - state$spent)))) return refused("over-budget");
  if (!((input.new_downtime >= 0n) && (input.new_downtime < state$downtime_mins))) return refused("no-improvement");
  const $__entaxis_upd_11 = checked(state$spent + input.cost);
  const $__entaxis_upd_12 = 2n;
  const $__entaxis_upd_13 = true;
  const $__entaxis_upd_14 = input.new_downtime;
  state$spent = $__entaxis_upd_11;
  state$zones = $__entaxis_upd_12;
  state$replicated = $__entaxis_upd_13;
  state$downtime_mins = $__entaxis_upd_14;
  return commit$website_v2_TwoZoneResilience(params, { budget: state.budget, spent: state$spent, zones: state$zones, replicated: state$replicated, downtime_mins: state$downtime_mins }, effects);
}

/**
 * One step: operation "enableFailover" of system "website_v2_TwoZoneResilience".
 * @param {Params$website_v2_TwoZoneResilience} params
 * @param {State$website_v2_TwoZoneResilience} state
 * @param {Inputs$website_v2_TwoZoneResilience$enableFailover} inputs
 * @returns {Outcome<State$website_v2_TwoZoneResilience, Effect$website_v2_TwoZoneResilience>}
 */
export function step$website_v2_TwoZoneResilience$enableFailover(params, state, inputs) {
  return attempt(() =>
    run$website_v2_TwoZoneResilience$enableFailover(
      accept("params", readParams$website_v2_TwoZoneResilience, params),
      accept("state", readState$website_v2_TwoZoneResilience, state),
      accept("input", readInput$website_v2_TwoZoneResilience$enableFailover, inputs),
      [],
    ),
  );
}

/**
 * Params of system "website_v2_LivingWorld".
 * @typedef {{}} Params$website_v2_LivingWorld
 */

/**
 * State of system "website_v2_LivingWorld".
 * - "generation": Int64
 * - "population": Int64
 * - "best_fitness": Int64
 * @typedef {{
 *   readonly generation: bigint,
 *   readonly population: bigint,
 *   readonly best_fitness: bigint,
 * }} State$website_v2_LivingWorld
 */

/**
 * Effects of system "website_v2_LivingWorld".
 * @typedef {never} Effect$website_v2_LivingWorld
 */

const readParams$website_v2_LivingWorld = pick([]);
const readState$website_v2_LivingWorld = struct([["generation", int64], ["population", int64], ["best_fitness", int64]]);

function violated$website_v2_LivingWorld(params, state) {
  if (!(state.generation >= 0n)) return "invariant_0";
  if (!((state.population > 0n) && (state.best_fitness >= 10n))) return "invariant_1";
  return null;
}

function settle$website_v2_LivingWorld(params, next, effects) {
  const invariant = violated$website_v2_LivingWorld(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$website_v2_LivingWorld(params, next, effects) {
  return settle$website_v2_LivingWorld(params, next, effects);
}

/**
 * The declared defaults of the params of system "website_v2_LivingWorld".
 * @returns {Params$website_v2_LivingWorld}
 */
export function defaultParams$website_v2_LivingWorld() {
  return Object.freeze({});
}

/**
 * The initial state of system "website_v2_LivingWorld". It can break an invariant.
 * @param {Params$website_v2_LivingWorld} params
 * @returns {Outcome<State$website_v2_LivingWorld, never>}
 */
export function init$website_v2_LivingWorld(params) {
  return attempt(() =>
    settle$website_v2_LivingWorld(accept("params", readParams$website_v2_LivingWorld, params), { generation: 0n, population: 12n, best_fitness: 10n }, []),
  );
}

/**
 * Checks the invariants of system "website_v2_LivingWorld".
 * @param {Params$website_v2_LivingWorld} params
 * @param {State$website_v2_LivingWorld} state
 * @returns {Checked}
 */
export function checkInvariants$website_v2_LivingWorld(params, state) {
  return attempt(() => {
    const invariant = violated$website_v2_LivingWorld(
      accept("params", readParams$website_v2_LivingWorld, params),
      accept("state", readState$website_v2_LivingWorld, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "evolve" of system "website_v2_LivingWorld".
 * - "next_population": Int64
 * - "delta_fitness": Int64
 * @typedef {{
 *   readonly next_population: bigint,
 *   readonly delta_fitness: bigint,
 * }} Inputs$website_v2_LivingWorld$evolve
 */

const readInput$website_v2_LivingWorld$evolve = pick([["next_population", int64], ["delta_fitness", int64]]);

function run$website_v2_LivingWorld$evolve(params, state, input, effects) {
  let state$generation = state.generation;
  let state$population = state.population;
  let state$best_fitness = state.best_fitness;
  if (!(input.next_population > 0n)) return refused("extinct");
  if (!(input.delta_fitness >= 0n)) return refused("fitness-regressed");
  if (!(input.delta_fitness <= checked(9223372036854775807n - state$best_fitness))) return refused("fitness-overflow");
  if (!(state$generation < 9223372036854775807n)) return refused("generation-limit");
  const $__entaxis_upd_15 = checked(state$generation + 1n);
  const $__entaxis_upd_16 = input.next_population;
  const $__entaxis_upd_17 = checked(state$best_fitness + input.delta_fitness);
  state$generation = $__entaxis_upd_15;
  state$population = $__entaxis_upd_16;
  state$best_fitness = $__entaxis_upd_17;
  return commit$website_v2_LivingWorld(params, { generation: state$generation, population: state$population, best_fitness: state$best_fitness }, effects);
}

/**
 * One step: operation "evolve" of system "website_v2_LivingWorld".
 * @param {Params$website_v2_LivingWorld} params
 * @param {State$website_v2_LivingWorld} state
 * @param {Inputs$website_v2_LivingWorld$evolve} inputs
 * @returns {Outcome<State$website_v2_LivingWorld, Effect$website_v2_LivingWorld>}
 */
export function step$website_v2_LivingWorld$evolve(params, state, inputs) {
  return attempt(() =>
    run$website_v2_LivingWorld$evolve(
      accept("params", readParams$website_v2_LivingWorld, params),
      accept("state", readState$website_v2_LivingWorld, state),
      accept("input", readInput$website_v2_LivingWorld$evolve, inputs),
      [],
    ),
  );
}

/**
 * Params of system "consensus_QuorumCluster".
 * @typedef {{}} Params$consensus_QuorumCluster
 */

/**
 * State of system "consensus_QuorumCluster".
 * - "nodes": Int64
 * - "healthy": Int64
 * - "term": Int64
 * - "committed": Int64
 * - "has_leader": Bool
 * @typedef {{
 *   readonly nodes: bigint,
 *   readonly healthy: bigint,
 *   readonly term: bigint,
 *   readonly committed: bigint,
 *   readonly has_leader: boolean,
 * }} State$consensus_QuorumCluster
 */

/**
 * Effects of system "consensus_QuorumCluster".
 * @typedef {never} Effect$consensus_QuorumCluster
 */

const readParams$consensus_QuorumCluster = pick([]);
const readState$consensus_QuorumCluster = struct([["nodes", int64], ["healthy", int64], ["term", int64], ["committed", int64], ["has_leader", bool]]);

function violated$consensus_QuorumCluster(params, state) {
  if (!(state.nodes === 5n)) return "invariant_0";
  if (!((state.term > 0n) && (state.committed >= 0n))) return "invariant_1";
  if (!((state.healthy >= 0n) && (state.healthy <= state.nodes))) return "invariant_2";
  if (!(!state.has_leader || (checked(state.healthy * 2n) > state.nodes))) return "invariant_3";
  return null;
}

function settle$consensus_QuorumCluster(params, next, effects) {
  const invariant = violated$consensus_QuorumCluster(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$consensus_QuorumCluster(params, next, effects) {
  return settle$consensus_QuorumCluster(params, next, effects);
}

/**
 * The declared defaults of the params of system "consensus_QuorumCluster".
 * @returns {Params$consensus_QuorumCluster}
 */
export function defaultParams$consensus_QuorumCluster() {
  return Object.freeze({});
}

/**
 * The initial state of system "consensus_QuorumCluster". It can break an invariant.
 * @param {Params$consensus_QuorumCluster} params
 * @returns {Outcome<State$consensus_QuorumCluster, never>}
 */
export function init$consensus_QuorumCluster(params) {
  return attempt(() =>
    settle$consensus_QuorumCluster(accept("params", readParams$consensus_QuorumCluster, params), { nodes: 5n, healthy: 5n, term: 1n, committed: 0n, has_leader: true }, []),
  );
}

/**
 * Checks the invariants of system "consensus_QuorumCluster".
 * @param {Params$consensus_QuorumCluster} params
 * @param {State$consensus_QuorumCluster} state
 * @returns {Checked}
 */
export function checkInvariants$consensus_QuorumCluster(params, state) {
  return attempt(() => {
    const invariant = violated$consensus_QuorumCluster(
      accept("params", readParams$consensus_QuorumCluster, params),
      accept("state", readState$consensus_QuorumCluster, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "partition" of system "consensus_QuorumCluster".
 * - "down": Int64
 * @typedef {{
 *   readonly down: bigint,
 * }} Inputs$consensus_QuorumCluster$partition
 */

const readInput$consensus_QuorumCluster$partition = pick([["down", int64]]);

function run$consensus_QuorumCluster$partition(params, state, input, effects) {
  let state$healthy = state.healthy;
  let state$has_leader = state.has_leader;
  if (!((input.down > 0n) && (input.down <= state$healthy))) return refused("invalid-partition");
  const $__entaxis_upd_18 = checked(state$healthy - input.down);
  const $__entaxis_upd_19 = state$has_leader && pure$consensus_hasQuorum(checked(state$healthy - input.down), state.nodes);
  state$healthy = $__entaxis_upd_18;
  state$has_leader = $__entaxis_upd_19;
  return commit$consensus_QuorumCluster(params, { nodes: state.nodes, healthy: state$healthy, term: state.term, committed: state.committed, has_leader: state$has_leader }, effects);
}

/**
 * One step: operation "partition" of system "consensus_QuorumCluster".
 * @param {Params$consensus_QuorumCluster} params
 * @param {State$consensus_QuorumCluster} state
 * @param {Inputs$consensus_QuorumCluster$partition} inputs
 * @returns {Outcome<State$consensus_QuorumCluster, Effect$consensus_QuorumCluster>}
 */
export function step$consensus_QuorumCluster$partition(params, state, inputs) {
  return attempt(() =>
    run$consensus_QuorumCluster$partition(
      accept("params", readParams$consensus_QuorumCluster, params),
      accept("state", readState$consensus_QuorumCluster, state),
      accept("input", readInput$consensus_QuorumCluster$partition, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "heal" of system "consensus_QuorumCluster".
 * - "up": Int64
 * @typedef {{
 *   readonly up: bigint,
 * }} Inputs$consensus_QuorumCluster$heal
 */

const readInput$consensus_QuorumCluster$heal = pick([["up", int64]]);

function run$consensus_QuorumCluster$heal(params, state, input, effects) {
  let state$healthy = state.healthy;
  if (!((input.up > 0n) && (input.up <= checked(state.nodes - state$healthy)))) return refused("invalid-heal");
  state$healthy = checked(state$healthy + input.up);
  return commit$consensus_QuorumCluster(params, { nodes: state.nodes, healthy: state$healthy, term: state.term, committed: state.committed, has_leader: state.has_leader }, effects);
}

/**
 * One step: operation "heal" of system "consensus_QuorumCluster".
 * @param {Params$consensus_QuorumCluster} params
 * @param {State$consensus_QuorumCluster} state
 * @param {Inputs$consensus_QuorumCluster$heal} inputs
 * @returns {Outcome<State$consensus_QuorumCluster, Effect$consensus_QuorumCluster>}
 */
export function step$consensus_QuorumCluster$heal(params, state, inputs) {
  return attempt(() =>
    run$consensus_QuorumCluster$heal(
      accept("params", readParams$consensus_QuorumCluster, params),
      accept("state", readState$consensus_QuorumCluster, state),
      accept("input", readInput$consensus_QuorumCluster$heal, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "electLeader" of system "consensus_QuorumCluster".
 * @typedef {{}} Inputs$consensus_QuorumCluster$electLeader
 */

const readInput$consensus_QuorumCluster$electLeader = pick([]);

function run$consensus_QuorumCluster$electLeader(params, state, input, effects) {
  let state$term = state.term;
  let state$has_leader = state.has_leader;
  if (!pure$consensus_hasQuorum(state.healthy, state.nodes)) return refused("no-quorum");
  if (!(state$term < 9223372036854775807n)) return refused("term-limit");
  const $__entaxis_upd_20 = checked(state$term + 1n);
  const $__entaxis_upd_21 = true;
  state$term = $__entaxis_upd_20;
  state$has_leader = $__entaxis_upd_21;
  return commit$consensus_QuorumCluster(params, { nodes: state.nodes, healthy: state.healthy, term: state$term, committed: state.committed, has_leader: state$has_leader }, effects);
}

/**
 * One step: operation "electLeader" of system "consensus_QuorumCluster".
 * @param {Params$consensus_QuorumCluster} params
 * @param {State$consensus_QuorumCluster} state
 * @param {Inputs$consensus_QuorumCluster$electLeader} [inputs]
 * @returns {Outcome<State$consensus_QuorumCluster, Effect$consensus_QuorumCluster>}
 */
export function step$consensus_QuorumCluster$electLeader(params, state, inputs) {
  return attempt(() =>
    run$consensus_QuorumCluster$electLeader(
      accept("params", readParams$consensus_QuorumCluster, params),
      accept("state", readState$consensus_QuorumCluster, state),
      accept("input", readInput$consensus_QuorumCluster$electLeader, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "commitEntry" of system "consensus_QuorumCluster".
 * @typedef {{}} Inputs$consensus_QuorumCluster$commitEntry
 */

const readInput$consensus_QuorumCluster$commitEntry = pick([]);

function run$consensus_QuorumCluster$commitEntry(params, state, input, effects) {
  let state$committed = state.committed;
  if (!(state.has_leader && pure$consensus_hasQuorum(state.healthy, state.nodes))) return refused("no-leader-quorum");
  if (!(state$committed < 9223372036854775807n)) return refused("log-full");
  state$committed = checked(state$committed + 1n);
  return commit$consensus_QuorumCluster(params, { nodes: state.nodes, healthy: state.healthy, term: state.term, committed: state$committed, has_leader: state.has_leader }, effects);
}

/**
 * One step: operation "commitEntry" of system "consensus_QuorumCluster".
 * @param {Params$consensus_QuorumCluster} params
 * @param {State$consensus_QuorumCluster} state
 * @param {Inputs$consensus_QuorumCluster$commitEntry} [inputs]
 * @returns {Outcome<State$consensus_QuorumCluster, Effect$consensus_QuorumCluster>}
 */
export function step$consensus_QuorumCluster$commitEntry(params, state, inputs) {
  return attempt(() =>
    run$consensus_QuorumCluster$commitEntry(
      accept("params", readParams$consensus_QuorumCluster, params),
      accept("state", readState$consensus_QuorumCluster, state),
      accept("input", readInput$consensus_QuorumCluster$commitEntry, inputs),
      [],
    ),
  );
}

/**
 * Params of system "library_LibraryBookShelf".
 * @typedef {{}} Params$library_LibraryBookShelf
 */

/**
 * State of system "library_LibraryBookShelf".
 * - "copies": Int64
 * - "on_loan": Int64
 * - "total_loans": Int64
 * @typedef {{
 *   readonly copies: bigint,
 *   readonly on_loan: bigint,
 *   readonly total_loans: bigint,
 * }} State$library_LibraryBookShelf
 */

/**
 * Effects of system "library_LibraryBookShelf".
 * @typedef {never} Effect$library_LibraryBookShelf
 */

const readParams$library_LibraryBookShelf = pick([]);
const readState$library_LibraryBookShelf = struct([["copies", int64], ["on_loan", int64], ["total_loans", int64]]);

function violated$library_LibraryBookShelf(params, state) {
  if (!(state.copies === 3n)) return "invariant_0";
  if (!((state.on_loan >= 0n) && (state.on_loan <= state.copies))) return "invariant_1";
  if (!(state.total_loans >= state.on_loan)) return "invariant_2";
  return null;
}

function settle$library_LibraryBookShelf(params, next, effects) {
  const invariant = violated$library_LibraryBookShelf(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$library_LibraryBookShelf(params, next, effects) {
  return settle$library_LibraryBookShelf(params, next, effects);
}

/**
 * The declared defaults of the params of system "library_LibraryBookShelf".
 * @returns {Params$library_LibraryBookShelf}
 */
export function defaultParams$library_LibraryBookShelf() {
  return Object.freeze({});
}

/**
 * The initial state of system "library_LibraryBookShelf". It can break an invariant.
 * @param {Params$library_LibraryBookShelf} params
 * @returns {Outcome<State$library_LibraryBookShelf, never>}
 */
export function init$library_LibraryBookShelf(params) {
  return attempt(() =>
    settle$library_LibraryBookShelf(accept("params", readParams$library_LibraryBookShelf, params), { copies: 3n, on_loan: 0n, total_loans: 0n }, []),
  );
}

/**
 * Checks the invariants of system "library_LibraryBookShelf".
 * @param {Params$library_LibraryBookShelf} params
 * @param {State$library_LibraryBookShelf} state
 * @returns {Checked}
 */
export function checkInvariants$library_LibraryBookShelf(params, state) {
  return attempt(() => {
    const invariant = violated$library_LibraryBookShelf(
      accept("params", readParams$library_LibraryBookShelf, params),
      accept("state", readState$library_LibraryBookShelf, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "lend" of system "library_LibraryBookShelf".
 * @typedef {{}} Inputs$library_LibraryBookShelf$lend
 */

const readInput$library_LibraryBookShelf$lend = pick([]);

function run$library_LibraryBookShelf$lend(params, state, input, effects) {
  let state$on_loan = state.on_loan;
  let state$total_loans = state.total_loans;
  if (!(state$on_loan < state.copies)) return refused("none-left");
  if (!(state$total_loans < 9223372036854775807n)) return refused("ledger-full");
  const $__entaxis_upd_22 = checked(state$on_loan + 1n);
  const $__entaxis_upd_23 = checked(state$total_loans + 1n);
  state$on_loan = $__entaxis_upd_22;
  state$total_loans = $__entaxis_upd_23;
  return commit$library_LibraryBookShelf(params, { copies: state.copies, on_loan: state$on_loan, total_loans: state$total_loans }, effects);
}

/**
 * One step: operation "lend" of system "library_LibraryBookShelf".
 * @param {Params$library_LibraryBookShelf} params
 * @param {State$library_LibraryBookShelf} state
 * @param {Inputs$library_LibraryBookShelf$lend} [inputs]
 * @returns {Outcome<State$library_LibraryBookShelf, Effect$library_LibraryBookShelf>}
 */
export function step$library_LibraryBookShelf$lend(params, state, inputs) {
  return attempt(() =>
    run$library_LibraryBookShelf$lend(
      accept("params", readParams$library_LibraryBookShelf, params),
      accept("state", readState$library_LibraryBookShelf, state),
      accept("input", readInput$library_LibraryBookShelf$lend, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "returnCopy" of system "library_LibraryBookShelf".
 * @typedef {{}} Inputs$library_LibraryBookShelf$returnCopy
 */

const readInput$library_LibraryBookShelf$returnCopy = pick([]);

function run$library_LibraryBookShelf$returnCopy(params, state, input, effects) {
  let state$on_loan = state.on_loan;
  if (!(state$on_loan > 0n)) return refused("none-on-loan");
  state$on_loan = checked(state$on_loan - 1n);
  return commit$library_LibraryBookShelf(params, { copies: state.copies, on_loan: state$on_loan, total_loans: state.total_loans }, effects);
}

/**
 * One step: operation "returnCopy" of system "library_LibraryBookShelf".
 * @param {Params$library_LibraryBookShelf} params
 * @param {State$library_LibraryBookShelf} state
 * @param {Inputs$library_LibraryBookShelf$returnCopy} [inputs]
 * @returns {Outcome<State$library_LibraryBookShelf, Effect$library_LibraryBookShelf>}
 */
export function step$library_LibraryBookShelf$returnCopy(params, state, inputs) {
  return attempt(() =>
    run$library_LibraryBookShelf$returnCopy(
      accept("params", readParams$library_LibraryBookShelf, params),
      accept("state", readState$library_LibraryBookShelf, state),
      accept("input", readInput$library_LibraryBookShelf$returnCopy, inputs),
      [],
    ),
  );
}

/**
 * Params of system "playback_GuidePlayback".
 * @typedef {{}} Params$playback_GuidePlayback
 */

/**
 * State of system "playback_GuidePlayback".
 * - "frame": Int64
 * - "total_frames": Int64
 * - "playing": Bool
 * @typedef {{
 *   readonly frame: bigint,
 *   readonly total_frames: bigint,
 *   readonly playing: boolean,
 * }} State$playback_GuidePlayback
 */

/**
 * Effects of system "playback_GuidePlayback".
 * @typedef {never} Effect$playback_GuidePlayback
 */

const readParams$playback_GuidePlayback = pick([]);
const readState$playback_GuidePlayback = struct([["frame", int64], ["total_frames", int64], ["playing", bool]]);

function violated$playback_GuidePlayback(params, state) {
  if (!(state.total_frames === 12n)) return "invariant_0";
  if (!((state.frame >= 0n) && (state.frame < state.total_frames))) return "invariant_1";
  return null;
}

function settle$playback_GuidePlayback(params, next, effects) {
  const invariant = violated$playback_GuidePlayback(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$playback_GuidePlayback(params, next, effects) {
  return settle$playback_GuidePlayback(params, next, effects);
}

/**
 * The declared defaults of the params of system "playback_GuidePlayback".
 * @returns {Params$playback_GuidePlayback}
 */
export function defaultParams$playback_GuidePlayback() {
  return Object.freeze({});
}

/**
 * The initial state of system "playback_GuidePlayback". It can break an invariant.
 * @param {Params$playback_GuidePlayback} params
 * @returns {Outcome<State$playback_GuidePlayback, never>}
 */
export function init$playback_GuidePlayback(params) {
  return attempt(() =>
    settle$playback_GuidePlayback(accept("params", readParams$playback_GuidePlayback, params), { frame: 0n, total_frames: 12n, playing: false }, []),
  );
}

/**
 * Checks the invariants of system "playback_GuidePlayback".
 * @param {Params$playback_GuidePlayback} params
 * @param {State$playback_GuidePlayback} state
 * @returns {Checked}
 */
export function checkInvariants$playback_GuidePlayback(params, state) {
  return attempt(() => {
    const invariant = violated$playback_GuidePlayback(
      accept("params", readParams$playback_GuidePlayback, params),
      accept("state", readState$playback_GuidePlayback, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "play" of system "playback_GuidePlayback".
 * @typedef {{}} Inputs$playback_GuidePlayback$play
 */

const readInput$playback_GuidePlayback$play = pick([]);

function run$playback_GuidePlayback$play(params, state, input, effects) {
  let state$playing = state.playing;
  state$playing = true;
  return commit$playback_GuidePlayback(params, { frame: state.frame, total_frames: state.total_frames, playing: state$playing }, effects);
}

/**
 * One step: operation "play" of system "playback_GuidePlayback".
 * @param {Params$playback_GuidePlayback} params
 * @param {State$playback_GuidePlayback} state
 * @param {Inputs$playback_GuidePlayback$play} [inputs]
 * @returns {Outcome<State$playback_GuidePlayback, Effect$playback_GuidePlayback>}
 */
export function step$playback_GuidePlayback$play(params, state, inputs) {
  return attempt(() =>
    run$playback_GuidePlayback$play(
      accept("params", readParams$playback_GuidePlayback, params),
      accept("state", readState$playback_GuidePlayback, state),
      accept("input", readInput$playback_GuidePlayback$play, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "stepForward" of system "playback_GuidePlayback".
 * @typedef {{}} Inputs$playback_GuidePlayback$stepForward
 */

const readInput$playback_GuidePlayback$stepForward = pick([]);

function run$playback_GuidePlayback$stepForward(params, state, input, effects) {
  let state$frame = state.frame;
  if (!(checked(state$frame + 1n) < state.total_frames)) return refused("end-of-trace");
  state$frame = checked(state$frame + 1n);
  return commit$playback_GuidePlayback(params, { frame: state$frame, total_frames: state.total_frames, playing: state.playing }, effects);
}

/**
 * One step: operation "stepForward" of system "playback_GuidePlayback".
 * @param {Params$playback_GuidePlayback} params
 * @param {State$playback_GuidePlayback} state
 * @param {Inputs$playback_GuidePlayback$stepForward} [inputs]
 * @returns {Outcome<State$playback_GuidePlayback, Effect$playback_GuidePlayback>}
 */
export function step$playback_GuidePlayback$stepForward(params, state, inputs) {
  return attempt(() =>
    run$playback_GuidePlayback$stepForward(
      accept("params", readParams$playback_GuidePlayback, params),
      accept("state", readState$playback_GuidePlayback, state),
      accept("input", readInput$playback_GuidePlayback$stepForward, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "seek" of system "playback_GuidePlayback".
 * - "target": Int64
 * @typedef {{
 *   readonly target: bigint,
 * }} Inputs$playback_GuidePlayback$seek
 */

const readInput$playback_GuidePlayback$seek = pick([["target", int64]]);

function run$playback_GuidePlayback$seek(params, state, input, effects) {
  let state$frame = state.frame;
  if (!((input.target >= 0n) && (input.target < state.total_frames))) return refused("out-of-range");
  state$frame = input.target;
  return commit$playback_GuidePlayback(params, { frame: state$frame, total_frames: state.total_frames, playing: state.playing }, effects);
}

/**
 * One step: operation "seek" of system "playback_GuidePlayback".
 * @param {Params$playback_GuidePlayback} params
 * @param {State$playback_GuidePlayback} state
 * @param {Inputs$playback_GuidePlayback$seek} inputs
 * @returns {Outcome<State$playback_GuidePlayback, Effect$playback_GuidePlayback>}
 */
export function step$playback_GuidePlayback$seek(params, state, inputs) {
  return attempt(() =>
    run$playback_GuidePlayback$seek(
      accept("params", readParams$playback_GuidePlayback, params),
      accept("state", readState$playback_GuidePlayback, state),
      accept("input", readInput$playback_GuidePlayback$seek, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "reset" of system "playback_GuidePlayback".
 * @typedef {{}} Inputs$playback_GuidePlayback$reset
 */

const readInput$playback_GuidePlayback$reset = pick([]);

function run$playback_GuidePlayback$reset(params, state, input, effects) {
  let state$frame = state.frame;
  let state$playing = state.playing;
  const $__entaxis_upd_24 = 0n;
  const $__entaxis_upd_25 = false;
  state$frame = $__entaxis_upd_24;
  state$playing = $__entaxis_upd_25;
  return commit$playback_GuidePlayback(params, { frame: state$frame, total_frames: state.total_frames, playing: state$playing }, effects);
}

/**
 * One step: operation "reset" of system "playback_GuidePlayback".
 * @param {Params$playback_GuidePlayback} params
 * @param {State$playback_GuidePlayback} state
 * @param {Inputs$playback_GuidePlayback$reset} [inputs]
 * @returns {Outcome<State$playback_GuidePlayback, Effect$playback_GuidePlayback>}
 */
export function step$playback_GuidePlayback$reset(params, state, inputs) {
  return attempt(() =>
    run$playback_GuidePlayback$reset(
      accept("params", readParams$playback_GuidePlayback, params),
      accept("state", readState$playback_GuidePlayback, state),
      accept("input", readInput$playback_GuidePlayback$reset, inputs),
      [],
    ),
  );
}

/**
 * Params of system "orders_Store".
 * @typedef {{}} Params$orders_Store
 */

/**
 * State of system "orders_Store".
 * - "in_cart": Bool
 * - "placed": Int64
 * - "booked": Int64
 * - "audited": Int64
 * @typedef {{
 *   readonly in_cart: boolean,
 *   readonly placed: bigint,
 *   readonly booked: bigint,
 *   readonly audited: bigint,
 * }} State$orders_Store
 */

/**
 * Effects of system "orders_Store".
 * @typedef {never} Effect$orders_Store
 */

const readParams$orders_Store = pick([]);
const readState$orders_Store = struct([["in_cart", bool], ["placed", int64], ["booked", int64], ["audited", int64]]);

function violated$orders_Store(params, state) {
  if (!((state.placed >= 0n) && (state.placed <= 2n))) return "invariant_0";
  if (!((state.booked >= 0n) && (state.audited >= 0n))) return "invariant_1";
  if (!pure$orders_inOrder(state.placed, state.booked, state.audited)) return "invariant_2";
  if (!(!state.in_cart || (state.placed < 2n))) return "invariant_3";
  return null;
}

function settle$orders_Store(params, next, effects) {
  const invariant = violated$orders_Store(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$orders_Store(params, next, effects) {
  return settle$orders_Store(params, next, effects);
}

/**
 * The declared defaults of the params of system "orders_Store".
 * @returns {Params$orders_Store}
 */
export function defaultParams$orders_Store() {
  return Object.freeze({});
}

/**
 * The initial state of system "orders_Store". It can break an invariant.
 * @param {Params$orders_Store} params
 * @returns {Outcome<State$orders_Store, never>}
 */
export function init$orders_Store(params) {
  return attempt(() =>
    settle$orders_Store(accept("params", readParams$orders_Store, params), { in_cart: false, placed: 0n, booked: 0n, audited: 0n }, []),
  );
}

/**
 * Checks the invariants of system "orders_Store".
 * @param {Params$orders_Store} params
 * @param {State$orders_Store} state
 * @returns {Checked}
 */
export function checkInvariants$orders_Store(params, state) {
  return attempt(() => {
    const invariant = violated$orders_Store(
      accept("params", readParams$orders_Store, params),
      accept("state", readState$orders_Store, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "add" of system "orders_Store".
 * @typedef {{}} Inputs$orders_Store$add
 */

const readInput$orders_Store$add = pick([]);

function run$orders_Store$add(params, state, input, effects) {
  let state$in_cart = state.in_cart;
  if (!!state$in_cart) return refused("already-in-cart");
  if (!(state.placed < 2n)) return refused("batch-full");
  state$in_cart = true;
  return commit$orders_Store(params, { in_cart: state$in_cart, placed: state.placed, booked: state.booked, audited: state.audited }, effects);
}

/**
 * One step: operation "add" of system "orders_Store".
 * @param {Params$orders_Store} params
 * @param {State$orders_Store} state
 * @param {Inputs$orders_Store$add} [inputs]
 * @returns {Outcome<State$orders_Store, Effect$orders_Store>}
 */
export function step$orders_Store$add(params, state, inputs) {
  return attempt(() =>
    run$orders_Store$add(
      accept("params", readParams$orders_Store, params),
      accept("state", readState$orders_Store, state),
      accept("input", readInput$orders_Store$add, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "place" of system "orders_Store".
 * @typedef {{}} Inputs$orders_Store$place
 */

const readInput$orders_Store$place = pick([]);

function run$orders_Store$place(params, state, input, effects) {
  let state$in_cart = state.in_cart;
  let state$placed = state.placed;
  if (!state$in_cart) return refused("empty-cart");
  const $__entaxis_upd_26 = false;
  const $__entaxis_upd_27 = checked(state$placed + 1n);
  state$in_cart = $__entaxis_upd_26;
  state$placed = $__entaxis_upd_27;
  return commit$orders_Store(params, { in_cart: state$in_cart, placed: state$placed, booked: state.booked, audited: state.audited }, effects);
}

/**
 * One step: operation "place" of system "orders_Store".
 * @param {Params$orders_Store} params
 * @param {State$orders_Store} state
 * @param {Inputs$orders_Store$place} [inputs]
 * @returns {Outcome<State$orders_Store, Effect$orders_Store>}
 */
export function step$orders_Store$place(params, state, inputs) {
  return attempt(() =>
    run$orders_Store$place(
      accept("params", readParams$orders_Store, params),
      accept("state", readState$orders_Store, state),
      accept("input", readInput$orders_Store$place, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "record" of system "orders_Store".
 * @typedef {{}} Inputs$orders_Store$record
 */

const readInput$orders_Store$record = pick([]);

function run$orders_Store$record(params, state, input, effects) {
  let state$booked = state.booked;
  if (!(state$booked < state.placed)) return refused("nothing-to-book");
  state$booked = checked(state$booked + 1n);
  return commit$orders_Store(params, { in_cart: state.in_cart, placed: state.placed, booked: state$booked, audited: state.audited }, effects);
}

/**
 * One step: operation "record" of system "orders_Store".
 * @param {Params$orders_Store} params
 * @param {State$orders_Store} state
 * @param {Inputs$orders_Store$record} [inputs]
 * @returns {Outcome<State$orders_Store, Effect$orders_Store>}
 */
export function step$orders_Store$record(params, state, inputs) {
  return attempt(() =>
    run$orders_Store$record(
      accept("params", readParams$orders_Store, params),
      accept("state", readState$orders_Store, state),
      accept("input", readInput$orders_Store$record, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "audit" of system "orders_Store".
 * @typedef {{}} Inputs$orders_Store$audit
 */

const readInput$orders_Store$audit = pick([]);

function run$orders_Store$audit(params, state, input, effects) {
  let state$audited = state.audited;
  if (!(state$audited < state.booked)) return refused("nothing-to-audit");
  state$audited = checked(state$audited + 1n);
  return commit$orders_Store(params, { in_cart: state.in_cart, placed: state.placed, booked: state.booked, audited: state$audited }, effects);
}

/**
 * One step: operation "audit" of system "orders_Store".
 * @param {Params$orders_Store} params
 * @param {State$orders_Store} state
 * @param {Inputs$orders_Store$audit} [inputs]
 * @returns {Outcome<State$orders_Store, Effect$orders_Store>}
 */
export function step$orders_Store$audit(params, state, inputs) {
  return attempt(() =>
    run$orders_Store$audit(
      accept("params", readParams$orders_Store, params),
      accept("state", readState$orders_Store, state),
      accept("input", readInput$orders_Store$audit, inputs),
      [],
    ),
  );
}

/**
 * Params of system "swarm_SwarmMapping".
 * @typedef {{}} Params$swarm_SwarmMapping
 */

/**
 * State of system "swarm_SwarmMapping".
 * - "agents": Int64
 * - "tiles_total": Int64
 * - "tiles_mapped": Int64
 * - "active_links": Int64
 * @typedef {{
 *   readonly agents: bigint,
 *   readonly tiles_total: bigint,
 *   readonly tiles_mapped: bigint,
 *   readonly active_links: bigint,
 * }} State$swarm_SwarmMapping
 */

/**
 * Effects of system "swarm_SwarmMapping".
 * @typedef {never} Effect$swarm_SwarmMapping
 */

const readParams$swarm_SwarmMapping = pick([]);
const readState$swarm_SwarmMapping = struct([["agents", int64], ["tiles_total", int64], ["tiles_mapped", int64], ["active_links", int64]]);

function violated$swarm_SwarmMapping(params, state) {
  if (!((state.agents === 6n) && (state.tiles_total === 64n))) return "invariant_0";
  if (!((state.tiles_mapped >= 0n) && (state.tiles_mapped <= state.tiles_total))) return "invariant_1";
  if (!((state.active_links >= 0n) && (state.active_links <= 15n))) return "invariant_2";
  return null;
}

function settle$swarm_SwarmMapping(params, next, effects) {
  const invariant = violated$swarm_SwarmMapping(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$swarm_SwarmMapping(params, next, effects) {
  return settle$swarm_SwarmMapping(params, next, effects);
}

/**
 * The declared defaults of the params of system "swarm_SwarmMapping".
 * @returns {Params$swarm_SwarmMapping}
 */
export function defaultParams$swarm_SwarmMapping() {
  return Object.freeze({});
}

/**
 * The initial state of system "swarm_SwarmMapping". It can break an invariant.
 * @param {Params$swarm_SwarmMapping} params
 * @returns {Outcome<State$swarm_SwarmMapping, never>}
 */
export function init$swarm_SwarmMapping(params) {
  return attempt(() =>
    settle$swarm_SwarmMapping(accept("params", readParams$swarm_SwarmMapping, params), { agents: 6n, tiles_total: 64n, tiles_mapped: 0n, active_links: 10n }, []),
  );
}

/**
 * Checks the invariants of system "swarm_SwarmMapping".
 * @param {Params$swarm_SwarmMapping} params
 * @param {State$swarm_SwarmMapping} state
 * @returns {Checked}
 */
export function checkInvariants$swarm_SwarmMapping(params, state) {
  return attempt(() => {
    const invariant = violated$swarm_SwarmMapping(
      accept("params", readParams$swarm_SwarmMapping, params),
      accept("state", readState$swarm_SwarmMapping, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "observe" of system "swarm_SwarmMapping".
 * - "new_tiles": Int64
 * @typedef {{
 *   readonly new_tiles: bigint,
 * }} Inputs$swarm_SwarmMapping$observe
 */

const readInput$swarm_SwarmMapping$observe = pick([["new_tiles", int64]]);

function run$swarm_SwarmMapping$observe(params, state, input, effects) {
  let state$tiles_mapped = state.tiles_mapped;
  if (!((input.new_tiles > 0n) && (input.new_tiles <= checked(state.tiles_total - state$tiles_mapped)))) return refused("invalid-tiles");
  if (!(state.active_links >= checked(state.agents - 1n))) return refused("disconnected-swarm");
  state$tiles_mapped = checked(state$tiles_mapped + input.new_tiles);
  return commit$swarm_SwarmMapping(params, { agents: state.agents, tiles_total: state.tiles_total, tiles_mapped: state$tiles_mapped, active_links: state.active_links }, effects);
}

/**
 * One step: operation "observe" of system "swarm_SwarmMapping".
 * @param {Params$swarm_SwarmMapping} params
 * @param {State$swarm_SwarmMapping} state
 * @param {Inputs$swarm_SwarmMapping$observe} inputs
 * @returns {Outcome<State$swarm_SwarmMapping, Effect$swarm_SwarmMapping>}
 */
export function step$swarm_SwarmMapping$observe(params, state, inputs) {
  return attempt(() =>
    run$swarm_SwarmMapping$observe(
      accept("params", readParams$swarm_SwarmMapping, params),
      accept("state", readState$swarm_SwarmMapping, state),
      accept("input", readInput$swarm_SwarmMapping$observe, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "dropLinks" of system "swarm_SwarmMapping".
 * - "lost": Int64
 * @typedef {{
 *   readonly lost: bigint,
 * }} Inputs$swarm_SwarmMapping$dropLinks
 */

const readInput$swarm_SwarmMapping$dropLinks = pick([["lost", int64]]);

function run$swarm_SwarmMapping$dropLinks(params, state, input, effects) {
  let state$active_links = state.active_links;
  if (!((input.lost > 0n) && (input.lost <= state$active_links))) return refused("invalid-drop");
  state$active_links = checked(state$active_links - input.lost);
  return commit$swarm_SwarmMapping(params, { agents: state.agents, tiles_total: state.tiles_total, tiles_mapped: state.tiles_mapped, active_links: state$active_links }, effects);
}

/**
 * One step: operation "dropLinks" of system "swarm_SwarmMapping".
 * @param {Params$swarm_SwarmMapping} params
 * @param {State$swarm_SwarmMapping} state
 * @param {Inputs$swarm_SwarmMapping$dropLinks} inputs
 * @returns {Outcome<State$swarm_SwarmMapping, Effect$swarm_SwarmMapping>}
 */
export function step$swarm_SwarmMapping$dropLinks(params, state, inputs) {
  return attempt(() =>
    run$swarm_SwarmMapping$dropLinks(
      accept("params", readParams$swarm_SwarmMapping, params),
      accept("state", readState$swarm_SwarmMapping, state),
      accept("input", readInput$swarm_SwarmMapping$dropLinks, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "repairLinks" of system "swarm_SwarmMapping".
 * - "added": Int64
 * @typedef {{
 *   readonly added: bigint,
 * }} Inputs$swarm_SwarmMapping$repairLinks
 */

const readInput$swarm_SwarmMapping$repairLinks = pick([["added", int64]]);

function run$swarm_SwarmMapping$repairLinks(params, state, input, effects) {
  let state$active_links = state.active_links;
  if (!((input.added > 0n) && (input.added <= checked(15n - state$active_links)))) return refused("invalid-repair");
  state$active_links = checked(state$active_links + input.added);
  return commit$swarm_SwarmMapping(params, { agents: state.agents, tiles_total: state.tiles_total, tiles_mapped: state.tiles_mapped, active_links: state$active_links }, effects);
}

/**
 * One step: operation "repairLinks" of system "swarm_SwarmMapping".
 * @param {Params$swarm_SwarmMapping} params
 * @param {State$swarm_SwarmMapping} state
 * @param {Inputs$swarm_SwarmMapping$repairLinks} inputs
 * @returns {Outcome<State$swarm_SwarmMapping, Effect$swarm_SwarmMapping>}
 */
export function step$swarm_SwarmMapping$repairLinks(params, state, inputs) {
  return attempt(() =>
    run$swarm_SwarmMapping$repairLinks(
      accept("params", readParams$swarm_SwarmMapping, params),
      accept("state", readState$swarm_SwarmMapping, state),
      accept("input", readInput$swarm_SwarmMapping$repairLinks, inputs),
      [],
    ),
  );
}

/**
 * Params of system "tenants_TenantGate".
 * @typedef {{}} Params$tenants_TenantGate
 */

/**
 * State of system "tenants_TenantGate".
 * - "delegated": Int64
 * - "served": Int64
 * @typedef {{
 *   readonly delegated: bigint,
 *   readonly served: bigint,
 * }} State$tenants_TenantGate
 */

/**
 * Effects of system "tenants_TenantGate".
 * @typedef {never} Effect$tenants_TenantGate
 */

const readParams$tenants_TenantGate = pick([]);
const readState$tenants_TenantGate = struct([["delegated", int64], ["served", int64]]);

function violated$tenants_TenantGate(params, state) {
  if (!((state.delegated >= 0n) && (state.delegated <= 2n))) return "invariant_0";
  if (!((state.served === 0n) || (state.served === state.delegated))) return "invariant_1";
  return null;
}

function settle$tenants_TenantGate(params, next, effects) {
  const invariant = violated$tenants_TenantGate(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$tenants_TenantGate(params, next, effects) {
  return settle$tenants_TenantGate(params, next, effects);
}

/**
 * The declared defaults of the params of system "tenants_TenantGate".
 * @returns {Params$tenants_TenantGate}
 */
export function defaultParams$tenants_TenantGate() {
  return Object.freeze({});
}

/**
 * The initial state of system "tenants_TenantGate". It can break an invariant.
 * @param {Params$tenants_TenantGate} params
 * @returns {Outcome<State$tenants_TenantGate, never>}
 */
export function init$tenants_TenantGate(params) {
  return attempt(() =>
    settle$tenants_TenantGate(accept("params", readParams$tenants_TenantGate, params), { delegated: 0n, served: 0n }, []),
  );
}

/**
 * Checks the invariants of system "tenants_TenantGate".
 * @param {Params$tenants_TenantGate} params
 * @param {State$tenants_TenantGate} state
 * @returns {Checked}
 */
export function checkInvariants$tenants_TenantGate(params, state) {
  return attempt(() => {
    const invariant = violated$tenants_TenantGate(
      accept("params", readParams$tenants_TenantGate, params),
      accept("state", readState$tenants_TenantGate, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "grantFirst" of system "tenants_TenantGate".
 * @typedef {{}} Inputs$tenants_TenantGate$grantFirst
 */

const readInput$tenants_TenantGate$grantFirst = pick([]);

function run$tenants_TenantGate$grantFirst(params, state, input, effects) {
  let state$delegated = state.delegated;
  let state$served = state.served;
  const $__entaxis_upd_28 = 1n;
  const $__entaxis_upd_29 = 0n;
  state$delegated = $__entaxis_upd_28;
  state$served = $__entaxis_upd_29;
  return commit$tenants_TenantGate(params, { delegated: state$delegated, served: state$served }, effects);
}

/**
 * One step: operation "grantFirst" of system "tenants_TenantGate".
 * @param {Params$tenants_TenantGate} params
 * @param {State$tenants_TenantGate} state
 * @param {Inputs$tenants_TenantGate$grantFirst} [inputs]
 * @returns {Outcome<State$tenants_TenantGate, Effect$tenants_TenantGate>}
 */
export function step$tenants_TenantGate$grantFirst(params, state, inputs) {
  return attempt(() =>
    run$tenants_TenantGate$grantFirst(
      accept("params", readParams$tenants_TenantGate, params),
      accept("state", readState$tenants_TenantGate, state),
      accept("input", readInput$tenants_TenantGate$grantFirst, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "grantSecond" of system "tenants_TenantGate".
 * @typedef {{}} Inputs$tenants_TenantGate$grantSecond
 */

const readInput$tenants_TenantGate$grantSecond = pick([]);

function run$tenants_TenantGate$grantSecond(params, state, input, effects) {
  let state$delegated = state.delegated;
  let state$served = state.served;
  const $__entaxis_upd_30 = 2n;
  const $__entaxis_upd_31 = 0n;
  state$delegated = $__entaxis_upd_30;
  state$served = $__entaxis_upd_31;
  return commit$tenants_TenantGate(params, { delegated: state$delegated, served: state$served }, effects);
}

/**
 * One step: operation "grantSecond" of system "tenants_TenantGate".
 * @param {Params$tenants_TenantGate} params
 * @param {State$tenants_TenantGate} state
 * @param {Inputs$tenants_TenantGate$grantSecond} [inputs]
 * @returns {Outcome<State$tenants_TenantGate, Effect$tenants_TenantGate>}
 */
export function step$tenants_TenantGate$grantSecond(params, state, inputs) {
  return attempt(() =>
    run$tenants_TenantGate$grantSecond(
      accept("params", readParams$tenants_TenantGate, params),
      accept("state", readState$tenants_TenantGate, state),
      accept("input", readInput$tenants_TenantGate$grantSecond, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "readFirst" of system "tenants_TenantGate".
 * @typedef {{}} Inputs$tenants_TenantGate$readFirst
 */

const readInput$tenants_TenantGate$readFirst = pick([]);

function run$tenants_TenantGate$readFirst(params, state, input, effects) {
  let state$served = state.served;
  if (!pure$tenants_allowed(state.delegated, 1n)) return refused("first-denied");
  state$served = 1n;
  return commit$tenants_TenantGate(params, { delegated: state.delegated, served: state$served }, effects);
}

/**
 * One step: operation "readFirst" of system "tenants_TenantGate".
 * @param {Params$tenants_TenantGate} params
 * @param {State$tenants_TenantGate} state
 * @param {Inputs$tenants_TenantGate$readFirst} [inputs]
 * @returns {Outcome<State$tenants_TenantGate, Effect$tenants_TenantGate>}
 */
export function step$tenants_TenantGate$readFirst(params, state, inputs) {
  return attempt(() =>
    run$tenants_TenantGate$readFirst(
      accept("params", readParams$tenants_TenantGate, params),
      accept("state", readState$tenants_TenantGate, state),
      accept("input", readInput$tenants_TenantGate$readFirst, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "readSecond" of system "tenants_TenantGate".
 * @typedef {{}} Inputs$tenants_TenantGate$readSecond
 */

const readInput$tenants_TenantGate$readSecond = pick([]);

function run$tenants_TenantGate$readSecond(params, state, input, effects) {
  let state$served = state.served;
  if (!pure$tenants_allowed(state.delegated, 2n)) return refused("second-denied");
  state$served = 2n;
  return commit$tenants_TenantGate(params, { delegated: state.delegated, served: state$served }, effects);
}

/**
 * One step: operation "readSecond" of system "tenants_TenantGate".
 * @param {Params$tenants_TenantGate} params
 * @param {State$tenants_TenantGate} state
 * @param {Inputs$tenants_TenantGate$readSecond} [inputs]
 * @returns {Outcome<State$tenants_TenantGate, Effect$tenants_TenantGate>}
 */
export function step$tenants_TenantGate$readSecond(params, state, inputs) {
  return attempt(() =>
    run$tenants_TenantGate$readSecond(
      accept("params", readParams$tenants_TenantGate, params),
      accept("state", readState$tenants_TenantGate, state),
      accept("input", readInput$tenants_TenantGate$readSecond, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "revoke" of system "tenants_TenantGate".
 * @typedef {{}} Inputs$tenants_TenantGate$revoke
 */

const readInput$tenants_TenantGate$revoke = pick([]);

function run$tenants_TenantGate$revoke(params, state, input, effects) {
  let state$delegated = state.delegated;
  let state$served = state.served;
  if (!(state$delegated !== 0n)) return refused("no-grant");
  const $__entaxis_upd_32 = 0n;
  const $__entaxis_upd_33 = 0n;
  state$delegated = $__entaxis_upd_32;
  state$served = $__entaxis_upd_33;
  return commit$tenants_TenantGate(params, { delegated: state$delegated, served: state$served }, effects);
}

/**
 * One step: operation "revoke" of system "tenants_TenantGate".
 * @param {Params$tenants_TenantGate} params
 * @param {State$tenants_TenantGate} state
 * @param {Inputs$tenants_TenantGate$revoke} [inputs]
 * @returns {Outcome<State$tenants_TenantGate, Effect$tenants_TenantGate>}
 */
export function step$tenants_TenantGate$revoke(params, state, inputs) {
  return attempt(() =>
    run$tenants_TenantGate$revoke(
      accept("params", readParams$tenants_TenantGate, params),
      accept("state", readState$tenants_TenantGate, state),
      accept("input", readInput$tenants_TenantGate$revoke, inputs),
      [],
    ),
  );
}

/**
 * Params of system "todo_TodoList".
 * @typedef {{}} Params$todo_TodoList
 */

/**
 * State of system "todo_TodoList".
 * - "open_items": Int64
 * - "done_items": Int64
 * - "max_items": Int64
 * @typedef {{
 *   readonly open_items: bigint,
 *   readonly done_items: bigint,
 *   readonly max_items: bigint,
 * }} State$todo_TodoList
 */

/**
 * Effects of system "todo_TodoList".
 * @typedef {never} Effect$todo_TodoList
 */

const readParams$todo_TodoList = pick([]);
const readState$todo_TodoList = struct([["open_items", int64], ["done_items", int64], ["max_items", int64]]);

function violated$todo_TodoList(params, state) {
  if (!(state.max_items === 50n)) return "invariant_0";
  if (!((state.open_items >= 0n) && (state.open_items <= state.max_items))) return "invariant_1";
  if (!((state.done_items >= 0n) && (state.done_items <= state.max_items))) return "invariant_2";
  if (!(checked(state.open_items + state.done_items) <= state.max_items)) return "invariant_3";
  return null;
}

function settle$todo_TodoList(params, next, effects) {
  const invariant = violated$todo_TodoList(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$todo_TodoList(params, next, effects) {
  return settle$todo_TodoList(params, next, effects);
}

/**
 * The declared defaults of the params of system "todo_TodoList".
 * @returns {Params$todo_TodoList}
 */
export function defaultParams$todo_TodoList() {
  return Object.freeze({});
}

/**
 * The initial state of system "todo_TodoList". It can break an invariant.
 * @param {Params$todo_TodoList} params
 * @returns {Outcome<State$todo_TodoList, never>}
 */
export function init$todo_TodoList(params) {
  return attempt(() =>
    settle$todo_TodoList(accept("params", readParams$todo_TodoList, params), { open_items: 0n, done_items: 0n, max_items: 50n }, []),
  );
}

/**
 * Checks the invariants of system "todo_TodoList".
 * @param {Params$todo_TodoList} params
 * @param {State$todo_TodoList} state
 * @returns {Checked}
 */
export function checkInvariants$todo_TodoList(params, state) {
  return attempt(() => {
    const invariant = violated$todo_TodoList(
      accept("params", readParams$todo_TodoList, params),
      accept("state", readState$todo_TodoList, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "add" of system "todo_TodoList".
 * @typedef {{}} Inputs$todo_TodoList$add
 */

const readInput$todo_TodoList$add = pick([]);

function run$todo_TodoList$add(params, state, input, effects) {
  let state$open_items = state.open_items;
  if (!(state$open_items < checked(state.max_items - state.done_items))) return refused("list-full");
  state$open_items = checked(state$open_items + 1n);
  return commit$todo_TodoList(params, { open_items: state$open_items, done_items: state.done_items, max_items: state.max_items }, effects);
}

/**
 * One step: operation "add" of system "todo_TodoList".
 * @param {Params$todo_TodoList} params
 * @param {State$todo_TodoList} state
 * @param {Inputs$todo_TodoList$add} [inputs]
 * @returns {Outcome<State$todo_TodoList, Effect$todo_TodoList>}
 */
export function step$todo_TodoList$add(params, state, inputs) {
  return attempt(() =>
    run$todo_TodoList$add(
      accept("params", readParams$todo_TodoList, params),
      accept("state", readState$todo_TodoList, state),
      accept("input", readInput$todo_TodoList$add, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "complete" of system "todo_TodoList".
 * @typedef {{}} Inputs$todo_TodoList$complete
 */

const readInput$todo_TodoList$complete = pick([]);

function run$todo_TodoList$complete(params, state, input, effects) {
  let state$open_items = state.open_items;
  let state$done_items = state.done_items;
  if (!(state$open_items > 0n)) return refused("none-open");
  const $__entaxis_upd_34 = checked(state$open_items - 1n);
  const $__entaxis_upd_35 = checked(state$done_items + 1n);
  state$open_items = $__entaxis_upd_34;
  state$done_items = $__entaxis_upd_35;
  return commit$todo_TodoList(params, { open_items: state$open_items, done_items: state$done_items, max_items: state.max_items }, effects);
}

/**
 * One step: operation "complete" of system "todo_TodoList".
 * @param {Params$todo_TodoList} params
 * @param {State$todo_TodoList} state
 * @param {Inputs$todo_TodoList$complete} [inputs]
 * @returns {Outcome<State$todo_TodoList, Effect$todo_TodoList>}
 */
export function step$todo_TodoList$complete(params, state, inputs) {
  return attempt(() =>
    run$todo_TodoList$complete(
      accept("params", readParams$todo_TodoList, params),
      accept("state", readState$todo_TodoList, state),
      accept("input", readInput$todo_TodoList$complete, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "clearDone" of system "todo_TodoList".
 * @typedef {{}} Inputs$todo_TodoList$clearDone
 */

const readInput$todo_TodoList$clearDone = pick([]);

function run$todo_TodoList$clearDone(params, state, input, effects) {
  let state$done_items = state.done_items;
  if (!(state$done_items > 0n)) return refused("none-done");
  state$done_items = 0n;
  return commit$todo_TodoList(params, { open_items: state.open_items, done_items: state$done_items, max_items: state.max_items }, effects);
}

/**
 * One step: operation "clearDone" of system "todo_TodoList".
 * @param {Params$todo_TodoList} params
 * @param {State$todo_TodoList} state
 * @param {Inputs$todo_TodoList$clearDone} [inputs]
 * @returns {Outcome<State$todo_TodoList, Effect$todo_TodoList>}
 */
export function step$todo_TodoList$clearDone(params, state, inputs) {
  return attempt(() =>
    run$todo_TodoList$clearDone(
      accept("params", readParams$todo_TodoList, params),
      accept("state", readState$todo_TodoList, state),
      accept("input", readInput$todo_TodoList$clearDone, inputs),
      [],
    ),
  );
}

function unknown(what, name) {
  const shown = typeof name === "string" ? JSON.stringify(name) : kindOf(name);
  return Object.freeze({ status: "error", code: `unknown_${what}`, message: `unknown ${what} ${shown}` });
}

/**
 * One step of operation `op` of system `system`.
 * @param {string} system
 * @param {any} params
 * @param {any} state
 * @param {string} op
 * @param {any} [inputs]
 * @returns {Outcome<any, any>}
 */
export function step(system, params, state, op, inputs) {
  switch (system) {
    case "website_v2_LibraryShelf":
      switch (op) {
        case "lend":
          return step$website_v2_LibraryShelf$lend(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    case "website_v2_DispatchWarehouse":
      switch (op) {
        case "applyPlan":
          return step$website_v2_DispatchWarehouse$applyPlan(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    case "website_v2_LandingEvidence":
      switch (op) {
        case "confirm":
          return step$website_v2_LandingEvidence$confirm(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    case "website_v2_OrderInbox":
      switch (op) {
        case "receive":
          return step$website_v2_OrderInbox$receive(params, state, inputs);
        case "restart":
          return step$website_v2_OrderInbox$restart(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    case "website_v2_TwoZoneResilience":
      switch (op) {
        case "enableFailover":
          return step$website_v2_TwoZoneResilience$enableFailover(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    case "website_v2_LivingWorld":
      switch (op) {
        case "evolve":
          return step$website_v2_LivingWorld$evolve(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    case "consensus_QuorumCluster":
      switch (op) {
        case "partition":
          return step$consensus_QuorumCluster$partition(params, state, inputs);
        case "heal":
          return step$consensus_QuorumCluster$heal(params, state, inputs);
        case "electLeader":
          return step$consensus_QuorumCluster$electLeader(params, state, inputs);
        case "commitEntry":
          return step$consensus_QuorumCluster$commitEntry(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    case "library_LibraryBookShelf":
      switch (op) {
        case "lend":
          return step$library_LibraryBookShelf$lend(params, state, inputs);
        case "returnCopy":
          return step$library_LibraryBookShelf$returnCopy(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    case "playback_GuidePlayback":
      switch (op) {
        case "play":
          return step$playback_GuidePlayback$play(params, state, inputs);
        case "stepForward":
          return step$playback_GuidePlayback$stepForward(params, state, inputs);
        case "seek":
          return step$playback_GuidePlayback$seek(params, state, inputs);
        case "reset":
          return step$playback_GuidePlayback$reset(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    case "orders_Store":
      switch (op) {
        case "add":
          return step$orders_Store$add(params, state, inputs);
        case "place":
          return step$orders_Store$place(params, state, inputs);
        case "record":
          return step$orders_Store$record(params, state, inputs);
        case "audit":
          return step$orders_Store$audit(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    case "swarm_SwarmMapping":
      switch (op) {
        case "observe":
          return step$swarm_SwarmMapping$observe(params, state, inputs);
        case "dropLinks":
          return step$swarm_SwarmMapping$dropLinks(params, state, inputs);
        case "repairLinks":
          return step$swarm_SwarmMapping$repairLinks(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    case "tenants_TenantGate":
      switch (op) {
        case "grantFirst":
          return step$tenants_TenantGate$grantFirst(params, state, inputs);
        case "grantSecond":
          return step$tenants_TenantGate$grantSecond(params, state, inputs);
        case "readFirst":
          return step$tenants_TenantGate$readFirst(params, state, inputs);
        case "readSecond":
          return step$tenants_TenantGate$readSecond(params, state, inputs);
        case "revoke":
          return step$tenants_TenantGate$revoke(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    case "todo_TodoList":
      switch (op) {
        case "add":
          return step$todo_TodoList$add(params, state, inputs);
        case "complete":
          return step$todo_TodoList$complete(params, state, inputs);
        case "clearDone":
          return step$todo_TodoList$clearDone(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    default:
      return unknown("system", system);
  }
}
