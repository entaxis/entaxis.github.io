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

function pure$__entaxis_mod($a, $b) {
  const $r = remainder($a, $b);
  if (($r !== 0n) && (($r < 0n) !== ($b < 0n))) {
    return checked($r + $b);
  } else {
    return $r;
  }
}

/**
 * Kernel "__entaxis_mod".
 * @param {bigint} $a Int64
 * @param {bigint} $b Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$__entaxis_mod($a, $b) {
  return attempt(() => {
    const input = accept("input", pick([["a", int64], ["b", int64]]), { a: $a, b: $b });
    return Object.freeze({ status: "returned", value: pure$__entaxis_mod(input.a, input.b) });
  });
}

function pure$replicas_receive($mode, $local, $previous, $incoming) {
  const $larger = ($previous > $incoming) ? $previous : $incoming;
  const $combined = checked($local + $incoming);
  return ($mode === 1n) ? (($previous > $combined) ? $previous : $combined) : (($mode === 2n) ? $larger : checked($previous + $incoming));
}

/**
 * Kernel "replicas_receive".
 * @param {bigint} $mode Int64
 * @param {bigint} $local Int64
 * @param {bigint} $previous Int64
 * @param {bigint} $incoming Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$replicas_receive($mode, $local, $previous, $incoming) {
  return attempt(() => {
    const input = accept("input", pick([["mode", int64], ["local", int64], ["previous", int64], ["incoming", int64]]), { mode: $mode, local: $local, previous: $previous, incoming: $incoming });
    return Object.freeze({ status: "returned", value: pure$replicas_receive(input.mode, input.local, input.previous, input.incoming) });
  });
}

function pure$replicas_simulate($c) {
  let $turn;
  let $count = $c.right;
  for (let iter = 0n; iter < 4n; iter += 1n) {
    $turn = iter;
    if (!($turn < $c.deliveries)) break;
    $count = pure$replicas_receive($c.strategy, $c.right, $count, $c.left);
  }
  const $expected = checked($c.left + $c.right);
  return Object.freeze({ expected: $expected, first: pure$replicas_receive($c.strategy, $c.right, $c.right, $c.left), observed: $count, error_count: checked($count - $expected) });
}

/**
 * Kernel "replicas_simulate".
 * @param {{ readonly deliveries: bigint, readonly left: bigint, readonly right: bigint, readonly strategy: bigint }} $c struct replicas_Exchange
 * @returns {Returned<{ readonly error_count: bigint, readonly expected: bigint, readonly first: bigint, readonly observed: bigint }>} struct replicas_Result
 */
export function kernel$replicas_simulate($c) {
  return attempt(() => {
    const input = accept("input", pick([["c", struct([["deliveries", int64], ["left", int64], ["right", int64], ["strategy", int64]])]]), { c: $c });
    return Object.freeze({ status: "returned", value: pure$replicas_simulate(input.c) });
  });
}

function pure$resilience_coordinate($i, $stride, $width) {
  const $digit = pure$__entaxis_mod(divide($i, $stride), $width);
  return (pure$__entaxis_mod(divide($i, checked($stride * $width)), 2n) === 0n) ? $digit : checked(checked($width - 1n) - $digit);
}

/**
 * Kernel "resilience_coordinate".
 * @param {bigint} $i Int64
 * @param {bigint} $stride Int64
 * @param {bigint} $width Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$resilience_coordinate($i, $stride, $width) {
  return attempt(() => {
    const input = accept("input", pick([["i", int64], ["stride", int64], ["width", int64]]), { i: $i, stride: $stride, width: $width });
    return Object.freeze({ status: "returned", value: pure$resilience_coordinate(input.i, input.stride, input.width) });
  });
}

function pure$resilience_candidate($i) {
  return Object.freeze({ primary: checked(2n + pure$resilience_coordinate($i, 512n, 4n)), standby: checked(1n + pure$resilience_coordinate($i, 128n, 4n)), lanes: checked(1n + pure$resilience_coordinate($i, 32n, 4n)), cache: pure$resilience_coordinate($i, 8n, 4n), detection: checked(4n - pure$resilience_coordinate($i, 2n, 4n)), defer_jobs: pure$resilience_coordinate($i, 1n, 2n) === 1n });
}

/**
 * Kernel "resilience_candidate".
 * @param {bigint} $i Int64
 * @returns {Returned<{ readonly cache: bigint, readonly defer_jobs: boolean, readonly detection: bigint, readonly lanes: bigint, readonly primary: bigint, readonly standby: bigint }>} struct resilience_Deployment
 */
export function kernel$resilience_candidate($i) {
  return attempt(() => {
    const input = accept("input", pick([["i", int64]]), { i: $i });
    return Object.freeze({ status: "returned", value: pure$resilience_candidate(input.i) });
  });
}

function pure$resilience_credits($c) {
  return checked(checked(checked(checked(checked(checked(2n * $c.primary) + checked(3n * $c.standby)) + checked(2n * $c.lanes)) + $c.cache) + checked(4n - $c.detection)) + ($c.defer_jobs ? 2n : 0n));
}

/**
 * Kernel "resilience_credits".
 * @param {{ readonly cache: bigint, readonly defer_jobs: boolean, readonly detection: bigint, readonly lanes: bigint, readonly primary: bigint, readonly standby: bigint }} $c struct resilience_Deployment
 * @returns {Returned<bigint>} Int64
 */
export function kernel$resilience_credits($c) {
  return attempt(() => {
    const input = accept("input", pick([["c", struct([["cache", int64], ["defer_jobs", bool], ["detection", int64], ["lanes", int64], ["primary", int64], ["standby", int64]])]]), { c: $c });
    return Object.freeze({ status: "returned", value: pure$resilience_credits(input.c) });
  });
}

function pure$resilience_limit($a, $b) {
  return ($a < $b) ? $a : $b;
}

/**
 * Kernel "resilience_limit".
 * @param {bigint} $a Int64
 * @param {bigint} $b Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$resilience_limit($a, $b) {
  return attempt(() => {
    const input = accept("input", pick([["a", int64], ["b", int64]]), { a: $a, b: $b });
    return Object.freeze({ status: "returned", value: pure$resilience_limit(input.a, input.b) });
  });
}

function pure$resilience_period($minutes, $demand, $app, $writer, $cache) {
  const $cached = pure$resilience_limit(divide($demand, 2n), $cache);
  const $missed = checked($demand - pure$resilience_limit($demand, checked($cached + pure$resilience_limit($app, $writer))));
  const $down = (checked(20n * $missed) > $demand) ? $minutes : 0n;
  return Object.freeze({ minutes: $minutes, down: $down, lost: checked($minutes * $missed) });
}

/**
 * Kernel "resilience_period".
 * @param {bigint} $minutes Int64
 * @param {bigint} $demand Int64
 * @param {bigint} $app Int64
 * @param {bigint} $writer Int64
 * @param {bigint} $cache Int64
 * @returns {Returned<{ readonly down: bigint, readonly lost: bigint, readonly minutes: bigint }>} struct resilience_Period
 */
export function kernel$resilience_period($minutes, $demand, $app, $writer, $cache) {
  return attempt(() => {
    const input = accept("input", pick([["minutes", int64], ["demand", int64], ["app", int64], ["writer", int64], ["cache", int64]]), { minutes: $minutes, demand: $demand, app: $app, writer: $writer, cache: $cache });
    return Object.freeze({ status: "returned", value: pure$resilience_period(input.minutes, input.demand, input.app, input.writer, input.cache) });
  });
}

function pure$resilience_together($a, $b) {
  return Object.freeze({ minutes: checked($a.minutes + $b.minutes), down: checked($a.down + $b.down), lost: checked($a.lost + $b.lost) });
}

/**
 * Kernel "resilience_together".
 * @param {{ readonly down: bigint, readonly lost: bigint, readonly minutes: bigint }} $a struct resilience_Period
 * @param {{ readonly down: bigint, readonly lost: bigint, readonly minutes: bigint }} $b struct resilience_Period
 * @returns {Returned<{ readonly down: bigint, readonly lost: bigint, readonly minutes: bigint }>} struct resilience_Period
 */
export function kernel$resilience_together($a, $b) {
  return attempt(() => {
    const input = accept("input", pick([["a", struct([["down", int64], ["lost", int64], ["minutes", int64]])], ["b", struct([["down", int64], ["lost", int64], ["minutes", int64]])]]), { a: $a, b: $b });
    return Object.freeze({ status: "returned", value: pure$resilience_together(input.a, input.b) });
  });
}

function pure$resilience_incidents($c) {
  const $active = checked($c.primary * 32n);
  const $warm = checked($c.standby * 24n);
  const $hits = checked($c.cache * 8n);
  const $diversion = ($c.detection === 1n) ? 1n : 0n;
  const $election = checked($c.detection + checked(4n - $c.lanes));
  const $recovery = $c.defer_jobs ? 112n : 68n;
  return limit(push(push(push(push(push(push(push(push(Object.freeze([]), pure$resilience_period(6n, 64n, $active, 110n, $hits)), pure$resilience_together(pure$resilience_period(checked(2n - $diversion), 72n, $active, 110n, $hits), pure$resilience_period($diversion, 72n, $warm, 36n, $hits))), pure$resilience_period(7n, 110n, checked($active + divide($warm, 2n)), 100n, $hits)), pure$resilience_together(pure$resilience_period($election, 80n, 0n, 0n, $hits), pure$resilience_period(checked(12n - $election), 80n, $warm, checked(52n + checked($c.lanes * 9n)), $hits))), pure$resilience_period(7n, 80n, $warm, checked(20n + checked($c.lanes * 12n)), $hits)), pure$resilience_period(6n, 94n, checked($active + divide($warm, 2n)), pure$resilience_limit($recovery, checked(44n + checked($c.lanes * 14n))), $hits)), pure$resilience_period(4n, 82n, $active, $recovery, 0n)), pure$resilience_period(4n, 64n, $active, 110n, $hits)), "array", 1024, "resilience_incidents");
}

/**
 * Kernel "resilience_incidents".
 * @param {{ readonly cache: bigint, readonly defer_jobs: boolean, readonly detection: bigint, readonly lanes: bigint, readonly primary: bigint, readonly standby: bigint }} $c struct resilience_Deployment
 * @returns {Returned<ReadonlyArray<{ readonly down: bigint, readonly lost: bigint, readonly minutes: bigint }>>} list, max 1024 (struct resilience_Period)
 */
export function kernel$resilience_incidents($c) {
  return attempt(() => {
    const input = accept("input", pick([["c", struct([["cache", int64], ["defer_jobs", bool], ["detection", int64], ["lanes", int64], ["primary", int64], ["standby", int64]])]]), { c: $c });
    return Object.freeze({ status: "returned", value: pure$resilience_incidents(input.c) });
  });
}

function pure$resilience_measureDeployment($c) {
  let $i, $w;
  const $drill = pure$resilience_incidents($c);
  let $minutes = 0n;
  let $downtime = 0n;
  let $lost = 0n;
  let $breakdown = Object.freeze([]);
  for (let iter = 0n; iter < 8n; iter += 1n) {
    $i = iter;
    if (!true) break;
    $w = at($drill, $i)?.some ?? Object.freeze({ minutes: 0n, down: 0n, lost: 0n });
    $minutes = checked($minutes + $w.minutes);
    $downtime = checked($downtime + $w.down);
    $lost = checked($lost + $w.lost);
    $breakdown = push($breakdown, $w.down);
  }
  return Object.freeze({ config: $c, minutes: $minutes, cost: pure$resilience_credits($c), downtime: $downtime, lost: $lost, by_incident: $breakdown });
}

/**
 * Kernel "resilience_measureDeployment".
 * @param {{ readonly cache: bigint, readonly defer_jobs: boolean, readonly detection: bigint, readonly lanes: bigint, readonly primary: bigint, readonly standby: bigint }} $c struct resilience_Deployment
 * @returns {Returned<{ readonly by_incident: ReadonlyArray<bigint>, readonly config: { readonly cache: bigint, readonly defer_jobs: boolean, readonly detection: bigint, readonly lanes: bigint, readonly primary: bigint, readonly standby: bigint }, readonly cost: bigint, readonly downtime: bigint, readonly lost: bigint, readonly minutes: bigint }>} struct resilience_Reading
 */
export function kernel$resilience_measureDeployment($c) {
  return attempt(() => {
    const input = accept("input", pick([["c", struct([["cache", int64], ["defer_jobs", bool], ["detection", int64], ["lanes", int64], ["primary", int64], ["standby", int64]])]]), { c: $c });
    return Object.freeze({ status: "returned", value: pure$resilience_measureDeployment(input.c) });
  });
}

function pure$resilience_budgets() {
  return limit(push(push(push(Object.freeze([]), 16n), 22n), 28n), "array", 1024, "resilience_budgets");
}

/**
 * Kernel "resilience_budgets".
 * @returns {Returned<ReadonlyArray<bigint>>} list, max 1024 (Int64)
 */
export function kernel$resilience_budgets() {
  return attempt(() => {
    return Object.freeze({ status: "returned", value: pure$resilience_budgets() });
  });
}

function pure$resilience_labels() {
  return limit(push(push(push(push(push(push(push(push(Object.freeze([]), "Steady traffic"), "Probe fault"), "Traffic surge"), "Primary zone lost"), "Link degraded"), "Replica catch-up"), "Cache cold"), "Traffic restored"), "array", 1024, "resilience_labels");
}

/**
 * Kernel "resilience_labels".
 * @returns {Returned<ReadonlyArray<string>>} list, max 1024 (Text, max 1024 bytes in UTF-8)
 */
export function kernel$resilience_labels() {
  return attempt(() => {
    return Object.freeze({ status: "returned", value: pure$resilience_labels() });
  });
}

function pure$routing_baseline() {
  return Object.freeze({ fanout: 1n, stride: 1n, patience: 2n, packet_size: 2n, selection: 1n });
}

/**
 * Kernel "routing_baseline".
 * @returns {Returned<{ readonly fanout: bigint, readonly packet_size: bigint, readonly patience: bigint, readonly selection: bigint, readonly stride: bigint }>} struct routing_Policy
 */
export function kernel$routing_baseline() {
  return attempt(() => {
    return Object.freeze({ status: "returned", value: pure$routing_baseline() });
  });
}

function pure$routing_candidate($i) {
  return Object.freeze({ fanout: checked(1n + divide($i, 360n)), stride: checked(1n + pure$__entaxis_mod(divide($i, 72n), 5n)), patience: checked(1n + pure$__entaxis_mod(divide($i, 18n), 4n)), packet_size: checked(1n + pure$__entaxis_mod(divide($i, 3n), 6n)), selection: checked(1n + pure$__entaxis_mod($i, 3n)) });
}

/**
 * Kernel "routing_candidate".
 * @param {bigint} $i Int64
 * @returns {Returned<{ readonly fanout: bigint, readonly packet_size: bigint, readonly patience: bigint, readonly selection: bigint, readonly stride: bigint }>} struct routing_Policy
 */
export function kernel$routing_candidate($i) {
  return attempt(() => {
    const input = accept("input", pick([["i", int64]]), { i: $i });
    return Object.freeze({ status: "returned", value: pure$routing_candidate(input.i) });
  });
}

function pure$routing_initial($stride) {
  let $i;
  let $agents = Object.freeze([]);
  for (let iter = 0n; iter < 6n; iter += 1n) {
    $i = iter;
    if (!true) break;
    $agents = push($agents, Object.freeze({ tiles: push(Object.freeze([]), $i), offset: $stride, misses: 0n }));
  }
  return limit($agents, "array", 1024, "routing_initial");
}

/**
 * Kernel "routing_initial".
 * @param {bigint} $stride Int64
 * @returns {Returned<ReadonlyArray<{ readonly misses: bigint, readonly offset: bigint, readonly tiles: ReadonlyArray<bigint> }>>} list, max 1024 (struct routing_Mapper)
 */
export function kernel$routing_initial($stride) {
  return attempt(() => {
    const input = accept("input", pick([["stride", int64]]), { stride: $stride });
    return Object.freeze({ status: "returned", value: pure$routing_initial(input.stride) });
  });
}

function pure$routing_hasTile($tiles, $tile) {
  limit($tiles, "array", 1024, "tiles");
  let $i;
  for (let iter = 0n; iter < 6n; iter += 1n) {
    $i = iter;
    if (!($i < len($tiles))) break;
    if ((at($tiles, $i)?.some ?? -1n) === $tile) {
      return true;
    }
  }
  return false;
}

/**
 * Kernel "routing_hasTile".
 * @param {ReadonlyArray<bigint>} $tiles list, max 1024 (Int64)
 * @param {bigint} $tile Int64
 * @returns {Returned<boolean>} Bool
 */
export function kernel$routing_hasTile($tiles, $tile) {
  return attempt(() => {
    const input = accept("input", pick([["tiles", list(int64)], ["tile", int64]]), { tiles: $tiles, tile: $tile });
    return Object.freeze({ status: "returned", value: pure$routing_hasTile(input.tiles, input.tile) });
  });
}

function pure$routing_send($sender, $peer, $tick, $tiles, $known) {
  limit($tiles, "array", 1024, "tiles");
  limit($known, "array", 1024, "known");
  let $i;
  const $ok = pure$__entaxis_mod(checked(checked(checked(2n * $sender) + checked(3n * $peer)) + $tick), 7n) > 1n;
  let $fresh = 0n;
  for (let iter = 0n; iter < 6n; iter += 1n) {
    $i = iter;
    if (!($ok && ($i < len($tiles)))) break;
    if (!pure$routing_hasTile($known, at($tiles, $i)?.some ?? -1n)) {
      $fresh = checked($fresh + 1n);
    }
  }
  return Object.freeze({ from: $sender, to: $peer, delivered: $ok, tiles: $tiles, fresh: $fresh });
}

/**
 * Kernel "routing_send".
 * @param {bigint} $sender Int64
 * @param {bigint} $peer Int64
 * @param {bigint} $tick Int64
 * @param {ReadonlyArray<bigint>} $tiles list, max 1024 (Int64)
 * @param {ReadonlyArray<bigint>} $known list, max 1024 (Int64)
 * @returns {Returned<{ readonly delivered: boolean, readonly fresh: bigint, readonly from: bigint, readonly tiles: ReadonlyArray<bigint>, readonly to: bigint }>} struct routing_Packet
 */
export function kernel$routing_send($sender, $peer, $tick, $tiles, $known) {
  return attempt(() => {
    const input = accept("input", pick([["sender", int64], ["peer", int64], ["tick", int64], ["tiles", list(int64)], ["known", list(int64)]]), { sender: $sender, peer: $peer, tick: $tick, tiles: $tiles, known: $known });
    return Object.freeze({ status: "returned", value: pure$routing_send(input.sender, input.peer, input.tick, input.tiles, input.known) });
  });
}

function pure$routing_payload($known, $p, $tick) {
  limit($known, "array", 1024, "known");
  let $i, $j;
  let $result = Object.freeze([]);
  for (let iter = 0n; iter < 6n; iter += 1n) {
    $j = iter;
    if (!(($j < len($known)) && ($j < $p.packet_size))) break;
    $i = ($p.selection === 1n) ? $j : (($p.selection === 2n) ? checked(checked(len($known) - 1n) - $j) : pure$__entaxis_mod(checked(checked($tick - 1n) + $j), len($known)));
    $result = push($result, at($known, $i)?.some ?? -1n);
  }
  return limit($result, "array", 1024, "routing_payload");
}

/**
 * Kernel "routing_payload".
 * @param {ReadonlyArray<bigint>} $known list, max 1024 (Int64)
 * @param {{ readonly fanout: bigint, readonly packet_size: bigint, readonly patience: bigint, readonly selection: bigint, readonly stride: bigint }} $p struct routing_Policy
 * @param {bigint} $tick Int64
 * @returns {Returned<ReadonlyArray<bigint>>} list, max 1024 (Int64)
 */
export function kernel$routing_payload($known, $p, $tick) {
  return attempt(() => {
    const input = accept("input", pick([["known", list(int64)], ["p", struct([["fanout", int64], ["packet_size", int64], ["patience", int64], ["selection", int64], ["stride", int64]])], ["tick", int64]]), { known: $known, p: $p, tick: $tick });
    return Object.freeze({ status: "returned", value: pure$routing_payload(input.known, input.p, input.tick) });
  });
}

function pure$routing_transmit($agents, $p, $tick) {
  limit($agents, "array", 1024, "agents");
  let $agent, $i, $j, $peer, $receiver, $tiles;
  let $packets = Object.freeze([]);
  const $empty = Object.freeze({ tiles: Object.freeze([]), offset: 1n, misses: 0n });
  for (let iter = 0n; iter < 6n; iter += 1n) {
    $i = iter;
    if (!true) break;
    $agent = at($agents, $i)?.some ?? $empty;
    $tiles = pure$routing_payload($agent.tiles, $p, $tick);
    for (let iter = 0n; iter < 5n; iter += 1n) {
      $j = iter;
      if (!($j < $p.fanout)) break;
      $peer = pure$__entaxis_mod(checked(checked($i + 1n) + pure$__entaxis_mod(checked(checked($agent.offset - 1n) + $j), 5n)), 6n);
      $receiver = at($agents, $peer)?.some ?? $empty;
      $packets = push($packets, pure$routing_send($i, $peer, $tick, $tiles, $receiver.tiles));
    }
  }
  return limit($packets, "array", 1024, "routing_transmit");
}

/**
 * Kernel "routing_transmit".
 * @param {ReadonlyArray<{ readonly misses: bigint, readonly offset: bigint, readonly tiles: ReadonlyArray<bigint> }>} $agents list, max 1024 (struct routing_Mapper)
 * @param {{ readonly fanout: bigint, readonly packet_size: bigint, readonly patience: bigint, readonly selection: bigint, readonly stride: bigint }} $p struct routing_Policy
 * @param {bigint} $tick Int64
 * @returns {Returned<ReadonlyArray<{ readonly delivered: boolean, readonly fresh: bigint, readonly from: bigint, readonly tiles: ReadonlyArray<bigint>, readonly to: bigint }>>} list, max 1024 (struct routing_Packet)
 */
export function kernel$routing_transmit($agents, $p, $tick) {
  return attempt(() => {
    const input = accept("input", pick([["agents", list(struct([["misses", int64], ["offset", int64], ["tiles", list(int64)]]))], ["p", struct([["fanout", int64], ["packet_size", int64], ["patience", int64], ["selection", int64], ["stride", int64]])], ["tick", int64]]), { agents: $agents, p: $p, tick: $tick });
    return Object.freeze({ status: "returned", value: pure$routing_transmit(input.agents, input.p, input.tick) });
  });
}

function pure$routing_receive($agent, $packets, $index, $patience) {
  limit($packets, "array", 1024, "packets");
  let $j, $k, $packet, $t, $tile;
  let $incoming = Object.freeze([]);
  let $primary = true;
  let $misses = $agent.misses;
  for (let iter = 0n; iter < 30n; iter += 1n) {
    $j = iter;
    if (!($j < len($packets))) break;
    $packet = at($packets, $j)?.some ?? Object.freeze({ from: -1n, to: -1n, delivered: false, fresh: 0n, tiles: Object.freeze([]) });
    if ($primary && ($packet.from === $index)) {
      $misses = ($packet.fresh > 0n) ? 0n : checked($misses + 1n);
      $primary = false;
    }
    if (($packet.to === $index) && $packet.delivered) {
      for (let iter = 0n; iter < 6n; iter += 1n) {
        $k = iter;
        if (!($k < len($packet.tiles))) break;
        $tile = at($packet.tiles, $k)?.some ?? -1n;
        if (!pure$routing_hasTile($incoming, $tile)) {
          $incoming = push($incoming, $tile);
        }
      }
    }
  }
  let $tiles = $agent.tiles;
  for (let iter = 0n; iter < 6n; iter += 1n) {
    $t = iter;
    if (!true) break;
    if (pure$routing_hasTile($incoming, $t) && !pure$routing_hasTile($tiles, $t)) {
      $tiles = push($tiles, $t);
    }
  }
  const $rotate = $misses >= $patience;
  return Object.freeze({ tiles: $tiles, offset: $rotate ? checked(1n + pure$__entaxis_mod($agent.offset, 5n)) : $agent.offset, misses: $rotate ? 0n : $misses });
}

/**
 * Kernel "routing_receive".
 * @param {{ readonly misses: bigint, readonly offset: bigint, readonly tiles: ReadonlyArray<bigint> }} $agent struct routing_Mapper
 * @param {ReadonlyArray<{ readonly delivered: boolean, readonly fresh: bigint, readonly from: bigint, readonly tiles: ReadonlyArray<bigint>, readonly to: bigint }>} $packets list, max 1024 (struct routing_Packet)
 * @param {bigint} $index Int64
 * @param {bigint} $patience Int64
 * @returns {Returned<{ readonly misses: bigint, readonly offset: bigint, readonly tiles: ReadonlyArray<bigint> }>} struct routing_Mapper
 */
export function kernel$routing_receive($agent, $packets, $index, $patience) {
  return attempt(() => {
    const input = accept("input", pick([["agent", struct([["misses", int64], ["offset", int64], ["tiles", list(int64)]])], ["packets", list(struct([["delivered", bool], ["fresh", int64], ["from", int64], ["tiles", list(int64)], ["to", int64]]))], ["index", int64], ["patience", int64]]), { agent: $agent, packets: $packets, index: $index, patience: $patience });
    return Object.freeze({ status: "returned", value: pure$routing_receive(input.agent, input.packets, input.index, input.patience) });
  });
}

function pure$routing_simulate($p) {
  let $i, $j, $known, $links, $next, $old, $packet, $round, $tick, $updated;
  let $agents = pure$routing_initial($p.stride);
  let $coverage = 6n;
  let $messages = 0n;
  let $rewires = 0n;
  let $traffic = 0n;
  let $delay = 0n;
  let $frames = Object.freeze([]);
  for (let iter = 0n; iter < 6n; iter += 1n) {
    $round = iter;
    if (!true) break;
    $tick = checked($round + 1n);
    $links = Object.freeze([]);
    if ($coverage < 36n) {
      $links = pure$routing_transmit($agents, $p, $tick);
    }
    $messages = checked($messages + len($links));
    for (let iter = 0n; iter < 30n; iter += 1n) {
      $j = iter;
      if (!($j < len($links))) break;
      $packet = at($links, $j)?.some ?? Object.freeze({ from: -1n, to: -1n, delivered: false, fresh: 0n, tiles: Object.freeze([]) });
      $traffic = checked($traffic + len($packet.tiles));
    }
    $next = Object.freeze([]);
    $known = Object.freeze([]);
    $coverage = 0n;
    for (let iter = 0n; iter < 6n; iter += 1n) {
      $i = iter;
      if (!true) break;
      $old = at($agents, $i)?.some ?? Object.freeze({ tiles: Object.freeze([]), offset: 1n, misses: 0n });
      $updated = (len($links) > 0n) ? pure$routing_receive($old, $links, $i, $p.patience) : $old;
      if ($old.offset !== $updated.offset) {
        $rewires = checked($rewires + 1n);
      }
      $next = push($next, $updated);
      $known = push($known, len($updated.tiles));
      $coverage = checked($coverage + len($updated.tiles));
    }
    $agents = $next;
    $delay = checked(checked($delay + 36n) - $coverage);
    $frames = push($frames, Object.freeze({ tick: $tick, known: $known, links: $links, coverage: $coverage, messages: $messages, rewires: $rewires }));
  }
  return Object.freeze({ frames: $frames, coverage: $coverage, messages: $messages, traffic: $traffic, delay: $delay, rewires: $rewires, score: checked(checked(checked(checked(10n * $coverage) - $messages) - $delay) - divide($traffic, 4n)) });
}

/**
 * Kernel "routing_simulate".
 * @param {{ readonly fanout: bigint, readonly packet_size: bigint, readonly patience: bigint, readonly selection: bigint, readonly stride: bigint }} $p struct routing_Policy
 * @returns {Returned<{ readonly coverage: bigint, readonly delay: bigint, readonly frames: ReadonlyArray<{ readonly coverage: bigint, readonly known: ReadonlyArray<bigint>, readonly links: ReadonlyArray<{ readonly delivered: boolean, readonly fresh: bigint, readonly from: bigint, readonly tiles: ReadonlyArray<bigint>, readonly to: bigint }>, readonly messages: bigint, readonly rewires: bigint, readonly tick: bigint }>, readonly messages: bigint, readonly rewires: bigint, readonly score: bigint, readonly traffic: bigint }>} struct routing_Trial
 */
export function kernel$routing_simulate($p) {
  return attempt(() => {
    const input = accept("input", pick([["p", struct([["fanout", int64], ["packet_size", int64], ["patience", int64], ["selection", int64], ["stride", int64]])]]), { p: $p });
    return Object.freeze({ status: "returned", value: pure$routing_simulate(input.p) });
  });
}

function pure$routing_policyIndex($p) {
  return checked(checked(checked(checked(checked(checked(checked($p.fanout - 1n) * 360n) + checked(checked($p.stride - 1n) * 72n)) + checked(checked($p.patience - 1n) * 18n)) + checked(checked($p.packet_size - 1n) * 3n)) + $p.selection) - 1n);
}

/**
 * Kernel "routing_policyIndex".
 * @param {{ readonly fanout: bigint, readonly packet_size: bigint, readonly patience: bigint, readonly selection: bigint, readonly stride: bigint }} $p struct routing_Policy
 * @returns {Returned<bigint>} Int64
 */
export function kernel$routing_policyIndex($p) {
  return attempt(() => {
    const input = accept("input", pick([["p", struct([["fanout", int64], ["packet_size", int64], ["patience", int64], ["selection", int64], ["stride", int64]])]]), { p: $p });
    return Object.freeze({ status: "returned", value: pure$routing_policyIndex(input.p) });
  });
}

function pure$routing_mutations($index) {
  let $i, $level, $size, $stride;
  const $axes = push(push(push(push(push(Object.freeze([]), 360n), 72n), 18n), 3n), 1n);
  const $sizes = push(push(push(push(push(Object.freeze([]), 5n), 5n), 4n), 6n), 3n);
  let $steps = Object.freeze([]);
  for (let iter = 0n; iter < 5n; iter += 1n) {
    $i = iter;
    if (!true) break;
    $stride = at($axes, $i)?.some ?? 1n;
    $size = at($sizes, $i)?.some ?? 1n;
    $level = pure$__entaxis_mod(divide($index, $stride), $size);
    if ($level > 0n) {
      $steps = push($steps, checked($index - $stride));
    }
    if (checked($level + 1n) < $size) {
      $steps = push($steps, checked($index + $stride));
    }
  }
  return limit($steps, "array", 1024, "routing_mutations");
}

/**
 * Kernel "routing_mutations".
 * @param {bigint} $index Int64
 * @returns {Returned<ReadonlyArray<bigint>>} list, max 1024 (Int64)
 */
export function kernel$routing_mutations($index) {
  return attempt(() => {
    const input = accept("input", pick([["index", int64]]), { index: $index });
    return Object.freeze({ status: "returned", value: pure$routing_mutations(input.index) });
  });
}

function pure$routing_improves($score, $current) {
  return $score > $current;
}

/**
 * Kernel "routing_improves".
 * @param {bigint} $score Int64
 * @param {bigint} $current Int64
 * @returns {Returned<boolean>} Bool
 */
export function kernel$routing_improves($score, $current) {
  return attempt(() => {
    const input = accept("input", pick([["score", int64], ["current", int64]]), { score: $score, current: $current });
    return Object.freeze({ status: "returned", value: pure$routing_improves(input.score, input.current) });
  });
}

function pure$thermal_watts($setting) {
  return ($setting === 0n) ? 300n : checked(250n + checked($setting * 250n));
}

/**
 * Kernel "thermal_watts".
 * @param {bigint} $setting Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$thermal_watts($setting) {
  return attempt(() => {
    const input = accept("input", pick([["setting", int64]]), { setting: $setting });
    return Object.freeze({ status: "returned", value: pure$thermal_watts(input.setting) });
  });
}

function pure$thermal_flow($c, $temp) {
  const $demand = checked(checked($c.gain * 100n) * checked(21000000000n - $temp));
  const $capacity = checked(pure$thermal_watts($c.limit) * 1000000000n);
  const $power = ($demand <= 0n) ? 0n : (($demand < $capacity) ? $demand : $capacity);
  return Object.freeze({ power: $power, net: checked($power - checked(60n * checked($temp - 2000000000n))) });
}

/**
 * Kernel "thermal_flow".
 * @param {{ readonly gain: bigint, readonly limit: bigint }} $c struct thermal_Heater
 * @param {bigint} $temp Int64
 * @returns {Returned<{ readonly net: bigint, readonly power: bigint }>} struct thermal_Flow
 */
export function kernel$thermal_flow($c, $temp) {
  return attempt(() => {
    const input = accept("input", pick([["c", struct([["gain", int64], ["limit", int64]])], ["temp", int64]]), { c: $c, temp: $temp });
    return Object.freeze({ status: "returned", value: pure$thermal_flow(input.c, input.temp) });
  });
}

function pure$thermal_initial() {
  return Object.freeze({ temp: 15000000000n, energy: 0n, cold: 0n });
}

/**
 * Kernel "thermal_initial".
 * @returns {Returned<{ readonly cold: bigint, readonly energy: bigint, readonly temp: bigint }>} struct thermal_Room
 */
export function kernel$thermal_initial() {
  return attempt(() => {
    return Object.freeze({ status: "returned", value: pure$thermal_initial() });
  });
}

function pure$thermal_minute($c, $r) {
  const $a = pure$thermal_flow($c, $r.temp);
  const $b = pure$thermal_flow($c, checked($r.temp + divide(checked($a.net * 30n), 2000000n)));
  const $third = pure$thermal_flow($c, checked($r.temp + divide(checked($b.net * 30n), 2000000n)));
  const $fourth = pure$thermal_flow($c, checked($r.temp + divide(checked($third.net * 60n), 2000000n)));
  const $t = checked($r.temp + divide(checked(checked(checked(checked($a.net + checked(2n * $b.net)) + checked(2n * $third.net)) + $fourth.net) * 10n), 2000000n));
  const $heating = checked(checked(checked(checked($a.power + checked(2n * $b.power)) + checked(2n * $third.power)) + $fourth.power) * 10n);
  const $deficit = checked(20000000000n - divide(checked($r.temp + $t), 2n));
  return Object.freeze({ temp: $t, energy: checked($r.energy + $heating), cold: checked($r.cold + (($deficit > 0n) ? $deficit : 0n)) });
}

/**
 * Kernel "thermal_minute".
 * @param {{ readonly gain: bigint, readonly limit: bigint }} $c struct thermal_Heater
 * @param {{ readonly cold: bigint, readonly energy: bigint, readonly temp: bigint }} $r struct thermal_Room
 * @returns {Returned<{ readonly cold: bigint, readonly energy: bigint, readonly temp: bigint }>} struct thermal_Room
 */
export function kernel$thermal_minute($c, $r) {
  return attempt(() => {
    const input = accept("input", pick([["c", struct([["gain", int64], ["limit", int64]])], ["r", struct([["cold", int64], ["energy", int64], ["temp", int64]])]]), { c: $c, r: $r });
    return Object.freeze({ status: "returned", value: pure$thermal_minute(input.c, input.r) });
  });
}

function pure$thermal_sample($c, $r) {
  return Object.freeze({ temperature: divide(checked($r.temp + 500000n), 1000000n), power: divide(checked(pure$thermal_flow($c, $r.temp).power + 500000n), 1000000n), energy: divide(checked($r.energy + 1800000000000n), 3600000000000n) });
}

/**
 * Kernel "thermal_sample".
 * @param {{ readonly gain: bigint, readonly limit: bigint }} $c struct thermal_Heater
 * @param {{ readonly cold: bigint, readonly energy: bigint, readonly temp: bigint }} $r struct thermal_Room
 * @returns {Returned<{ readonly energy: bigint, readonly power: bigint, readonly temperature: bigint }>} struct thermal_Sample
 */
export function kernel$thermal_sample($c, $r) {
  return attempt(() => {
    const input = accept("input", pick([["c", struct([["gain", int64], ["limit", int64]])], ["r", struct([["cold", int64], ["energy", int64], ["temp", int64]])]]), { c: $c, r: $r });
    return Object.freeze({ status: "returned", value: pure$thermal_sample(input.c, input.r) });
  });
}

function pure$thermal_simulate($c) {
  let $i, $n;
  let $room = pure$thermal_initial();
  let $frames = push(Object.freeze([]), pure$thermal_sample($c, $room));
  for (let iter = 0n; iter < 36n; iter += 1n) {
    $n = iter;
    if (!true) break;
    for (let iter = 0n; iter < 40n; iter += 1n) {
      $i = iter;
      if (!true) break;
      $room = pure$thermal_minute($c, $room);
    }
    $frames = push($frames, pure$thermal_sample($c, $room));
  }
  const $final = pure$thermal_sample($c, $room);
  return Object.freeze({ frames: $frames, temperature: $final.temperature, energy: $final.energy, cold: divide(checked($room.cold + 30000000n), 60000000n), rated: pure$thermal_watts($c.limit) });
}

/**
 * Kernel "thermal_simulate".
 * @param {{ readonly gain: bigint, readonly limit: bigint }} $c struct thermal_Heater
 * @returns {Returned<{ readonly cold: bigint, readonly energy: bigint, readonly frames: ReadonlyArray<{ readonly energy: bigint, readonly power: bigint, readonly temperature: bigint }>, readonly rated: bigint, readonly temperature: bigint }>} struct thermal_Day
 */
export function kernel$thermal_simulate($c) {
  return attempt(() => {
    const input = accept("input", pick([["c", struct([["gain", int64], ["limit", int64]])]]), { c: $c });
    return Object.freeze({ status: "returned", value: pure$thermal_simulate(input.c) });
  });
}

function pure$thermal_candidate($i) {
  const $limits = push(push(push(push(Object.freeze([]), 3n), 5n), 7n), 11n);
  return Object.freeze({ gain: checked(checked($i - checked(divide($i, 20n) * 20n)) + 1n), limit: at($limits, divide($i, 20n))?.some ?? 3n });
}

/**
 * Kernel "thermal_candidate".
 * @param {bigint} $i Int64
 * @returns {Returned<{ readonly gain: bigint, readonly limit: bigint }>} struct thermal_Heater
 */
export function kernel$thermal_candidate($i) {
  return attempt(() => {
    const input = accept("input", pick([["i", int64]]), { i: $i });
    return Object.freeze({ status: "returned", value: pure$thermal_candidate(input.i) });
  });
}

function pure$thermal_consider($goal, $best, $gain, $day) {
  const $fits = $day.cold < checked($goal.hours * 1000n);
  const $improve = ($best.qualified === 0n) || ($day.energy < $best.energy) || (($day.energy === $best.energy) && ($day.rated < $best.rated));
  return !$fits ? $best : ($improve ? Object.freeze({ qualified: checked($best.qualified + 1n), gain_w: checked($gain * 100n), rated: $day.rated, energy: $day.energy, cold: $day.cold }) : Object.freeze({ qualified: checked($best.qualified + 1n), gain_w: $best.gain_w, rated: $best.rated, energy: $best.energy, cold: $best.cold }));
}

/**
 * Kernel "thermal_consider".
 * @param {{ readonly hours: bigint }} $goal struct thermal_Budget
 * @param {{ readonly cold: bigint, readonly energy: bigint, readonly gain_w: bigint, readonly qualified: bigint, readonly rated: bigint }} $best struct thermal_Best
 * @param {bigint} $gain Int64
 * @param {{ readonly cold: bigint, readonly energy: bigint, readonly frames: ReadonlyArray<{ readonly energy: bigint, readonly power: bigint, readonly temperature: bigint }>, readonly rated: bigint, readonly temperature: bigint }} $day struct thermal_Day
 * @returns {Returned<{ readonly cold: bigint, readonly energy: bigint, readonly gain_w: bigint, readonly qualified: bigint, readonly rated: bigint }>} struct thermal_Best
 */
export function kernel$thermal_consider($goal, $best, $gain, $day) {
  return attempt(() => {
    const input = accept("input", pick([["goal", struct([["hours", int64]])], ["best", struct([["cold", int64], ["energy", int64], ["gain_w", int64], ["qualified", int64], ["rated", int64]])], ["gain", int64], ["day", struct([["cold", int64], ["energy", int64], ["frames", list(struct([["energy", int64], ["power", int64], ["temperature", int64]]))], ["rated", int64], ["temperature", int64]])]]), { goal: $goal, best: $best, gain: $gain, day: $day });
    return Object.freeze({ status: "returned", value: pure$thermal_consider(input.goal, input.best, input.gain, input.day) });
  });
}

function pure$thermal_empty() {
  return Object.freeze({ qualified: 0n, gain_w: 0n, rated: 0n, energy: 0n, cold: 0n });
}

/**
 * Kernel "thermal_empty".
 * @returns {Returned<{ readonly cold: bigint, readonly energy: bigint, readonly gain_w: bigint, readonly qualified: bigint, readonly rated: bigint }>} struct thermal_Best
 */
export function kernel$thermal_empty() {
  return attempt(() => {
    return Object.freeze({ status: "returned", value: pure$thermal_empty() });
  });
}

function pure$thermal_optimize($goal) {
  let $c, $i;
  let $best = pure$thermal_empty();
  for (let iter = 0n; iter < 80n; iter += 1n) {
    $i = iter;
    if (!true) break;
    $c = pure$thermal_candidate($i);
    $best = pure$thermal_consider($goal, $best, $c.gain, pure$thermal_simulate($c));
  }
  return $best;
}

/**
 * Kernel "thermal_optimize".
 * @param {{ readonly hours: bigint }} $goal struct thermal_Budget
 * @returns {Returned<{ readonly cold: bigint, readonly energy: bigint, readonly gain_w: bigint, readonly qualified: bigint, readonly rated: bigint }>} struct thermal_Best
 */
export function kernel$thermal_optimize($goal) {
  return attempt(() => {
    const input = accept("input", pick([["goal", struct([["hours", int64]])]]), { goal: $goal });
    return Object.freeze({ status: "returned", value: pure$thermal_optimize(input.goal) });
  });
}

function pure$warehouse_shiftIndex($s) {
  return checked(checked(checked(checked(checked(checked(checked(checked($s.pickers - 1n) * 1024n) + checked(checked($s.packers - 1n) * 256n)) + checked(checked($s.dispatch_every - 1n) * 64n)) + checked(checked($s.inspectors - 1n) * 16n)) + checked(checked($s.replenishment - 1n) * 4n)) + $s.loaders) - 1n);
}

/**
 * Kernel "warehouse_shiftIndex".
 * @param {{ readonly dispatch_every: bigint, readonly inspectors: bigint, readonly loaders: bigint, readonly packers: bigint, readonly pickers: bigint, readonly replenishment: bigint }} $s struct warehouse_Shift
 * @returns {Returned<bigint>} Int64
 */
export function kernel$warehouse_shiftIndex($s) {
  return attempt(() => {
    const input = accept("input", pick([["s", struct([["dispatch_every", int64], ["inspectors", int64], ["loaders", int64], ["packers", int64], ["pickers", int64], ["replenishment", int64]])]]), { s: $s });
    return Object.freeze({ status: "returned", value: pure$warehouse_shiftIndex(input.s) });
  });
}

function pure$warehouse_validShift($s, $index) {
  return ($s.pickers >= 1n) && ($s.pickers <= 4n) && ($s.packers >= 1n) && ($s.packers <= 4n) && ($s.dispatch_every >= 1n) && ($s.dispatch_every <= 4n) && ($s.inspectors >= 1n) && ($s.inspectors <= 4n) && ($s.replenishment >= 1n) && ($s.replenishment <= 4n) && ($s.loaders >= 1n) && ($s.loaders <= 4n) && (pure$warehouse_shiftIndex($s) === $index);
}

/**
 * Kernel "warehouse_validShift".
 * @param {{ readonly dispatch_every: bigint, readonly inspectors: bigint, readonly loaders: bigint, readonly packers: bigint, readonly pickers: bigint, readonly replenishment: bigint }} $s struct warehouse_Shift
 * @param {bigint} $index Int64
 * @returns {Returned<boolean>} Bool
 */
export function kernel$warehouse_validShift($s, $index) {
  return attempt(() => {
    const input = accept("input", pick([["s", struct([["dispatch_every", int64], ["inspectors", int64], ["loaders", int64], ["packers", int64], ["pickers", int64], ["replenishment", int64]])], ["index", int64]]), { s: $s, index: $index });
    return Object.freeze({ status: "returned", value: pure$warehouse_validShift(input.s, input.index) });
  });
}

function pure$warehouse_distance($a, $b) {
  return ($a >= $b) ? checked($a - $b) : checked($b - $a);
}

/**
 * Kernel "warehouse_distance".
 * @param {bigint} $a Int64
 * @param {bigint} $b Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$warehouse_distance($a, $b) {
  return attempt(() => {
    const input = accept("input", pick([["a", int64], ["b", int64]]), { a: $a, b: $b });
    return Object.freeze({ status: "returned", value: pure$warehouse_distance(input.a, input.b) });
  });
}

function pure$warehouse_neighbors($a, $b) {
  return checked(checked(checked(checked(checked(pure$warehouse_distance($a.pickers, $b.pickers) + pure$warehouse_distance($a.packers, $b.packers)) + pure$warehouse_distance($a.dispatch_every, $b.dispatch_every)) + pure$warehouse_distance($a.inspectors, $b.inspectors)) + pure$warehouse_distance($a.replenishment, $b.replenishment)) + pure$warehouse_distance($a.loaders, $b.loaders)) === 1n;
}

/**
 * Kernel "warehouse_neighbors".
 * @param {{ readonly dispatch_every: bigint, readonly inspectors: bigint, readonly loaders: bigint, readonly packers: bigint, readonly pickers: bigint, readonly replenishment: bigint }} $a struct warehouse_Shift
 * @param {{ readonly dispatch_every: bigint, readonly inspectors: bigint, readonly loaders: bigint, readonly packers: bigint, readonly pickers: bigint, readonly replenishment: bigint }} $b struct warehouse_Shift
 * @returns {Returned<boolean>} Bool
 */
export function kernel$warehouse_neighbors($a, $b) {
  return attempt(() => {
    const input = accept("input", pick([["a", struct([["dispatch_every", int64], ["inspectors", int64], ["loaders", int64], ["packers", int64], ["pickers", int64], ["replenishment", int64]])], ["b", struct([["dispatch_every", int64], ["inspectors", int64], ["loaders", int64], ["packers", int64], ["pickers", int64], ["replenishment", int64]])]]), { a: $a, b: $b });
    return Object.freeze({ status: "returned", value: pure$warehouse_neighbors(input.a, input.b) });
  });
}

function pure$warehouse_shiftCost($s, $departed) {
  const $dispatch = ($departed > 0n) ? 14n : 0n;
  return checked(checked(checked(3n * checked(checked($s.pickers + $s.packers) + $s.inspectors)) + checked(2n * checked($s.replenishment + $s.loaders))) + $dispatch);
}

/**
 * Kernel "warehouse_shiftCost".
 * @param {{ readonly dispatch_every: bigint, readonly inspectors: bigint, readonly loaders: bigint, readonly packers: bigint, readonly pickers: bigint, readonly replenishment: bigint }} $s struct warehouse_Shift
 * @param {bigint} $departed Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$warehouse_shiftCost($s, $departed) {
  return attempt(() => {
    const input = accept("input", pick([["s", struct([["dispatch_every", int64], ["inspectors", int64], ["loaders", int64], ["packers", int64], ["pickers", int64], ["replenishment", int64]])], ["departed", int64]]), { s: $s, departed: $departed });
    return Object.freeze({ status: "returned", value: pure$warehouse_shiftCost(input.s, input.departed) });
  });
}

function pure$warehouse_arrivals() {
  return limit(push(push(push(push(push(push(push(push(Object.freeze([]), 10n), 18n), 26n), 18n), 10n), 6n), 0n), 0n), "array", 1024, "warehouse_arrivals");
}

/**
 * Kernel "warehouse_arrivals".
 * @returns {Returned<ReadonlyArray<bigint>>} list, max 1024 (Int64)
 */
export function kernel$warehouse_arrivals() {
  return attempt(() => {
    return Object.freeze({ status: "returned", value: pure$warehouse_arrivals() });
  });
}

function pure$warehouse_opening() {
  return Object.freeze({ frame: Object.freeze({ period: 0n, arrived: 0n, shipped: 0n, backlog: 0n, stock: 0n, unpicked: 0n, inspection_queue: 0n, rework_queue: 0n, packing_queue: 0n, dock_queue: 0n, loaded: 0n }), inspected: 0n, waiting: 0n, cost: 0n });
}

/**
 * Kernel "warehouse_opening".
 * @returns {Returned<{ readonly cost: bigint, readonly frame: { readonly arrived: bigint, readonly backlog: bigint, readonly dock_queue: bigint, readonly inspection_queue: bigint, readonly loaded: bigint, readonly packing_queue: bigint, readonly period: bigint, readonly rework_queue: bigint, readonly shipped: bigint, readonly stock: bigint, readonly unpicked: bigint }, readonly inspected: bigint, readonly waiting: bigint }>} struct warehouse_Progress
 */
export function kernel$warehouse_opening() {
  return attempt(() => {
    return Object.freeze({ status: "returned", value: pure$warehouse_opening() });
  });
}

function pure$warehouse_take($available, $capacity) {
  return ($available < $capacity) ? $available : $capacity;
}

/**
 * Kernel "warehouse_take".
 * @param {bigint} $available Int64
 * @param {bigint} $capacity Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$warehouse_take($available, $capacity) {
  return attempt(() => {
    const input = accept("input", pick([["available", int64], ["capacity", int64]]), { available: $available, capacity: $capacity });
    return Object.freeze({ status: "returned", value: pure$warehouse_take(input.available, input.capacity) });
  });
}

function pure$warehouse_advance($s, $progress, $incoming) {
  const $old = $progress.frame;
  const $period = checked($old.period + 1n);
  const $kits = pure$warehouse_take(checked($old.stock + checked(5n * $s.replenishment)), 24n);
  const $orders = checked($old.unpicked + $incoming);
  const $picked = pure$warehouse_take(pure$warehouse_take($orders, $kits), checked(5n * $s.pickers));
  const $repaired = pure$warehouse_take($old.rework_queue, pure$warehouse_take(2n, checked(4n * $s.inspectors)));
  const $checked = pure$warehouse_take($old.inspection_queue, checked(checked(4n * $s.inspectors) - $repaired));
  const $inspected = checked($progress.inspected + $checked);
  const $failed = checked(divide($inspected, 7n) - divide($progress.inspected, 7n));
  const $cleared = checked(checked($repaired + $checked) - $failed);
  const $sealed = pure$warehouse_take($old.packing_queue, checked(4n * $s.packers));
  const $ready = checked($old.dock_queue + $sealed);
  const $loading = pure$warehouse_take($ready, checked(5n * $s.loaders));
  const $truck = checked($old.loaded + $loading);
  const $departed = (($s.dispatch_every > 0n) && (pure$__entaxis_mod($period, $s.dispatch_every) === 0n)) ? $truck : 0n;
  const $arrived = checked($old.arrived + $incoming);
  const $shipped = checked($old.shipped + $departed);
  const $frame = Object.freeze({ period: $period, arrived: $arrived, shipped: $shipped, backlog: checked($arrived - $shipped), stock: checked($kits - $picked), unpicked: checked($orders - $picked), inspection_queue: checked(checked($old.inspection_queue + $picked) - $checked), rework_queue: checked(checked($old.rework_queue - $repaired) + $failed), packing_queue: checked(checked($old.packing_queue + $cleared) - $sealed), dock_queue: checked($ready - $loading), loaded: checked($truck - $departed) });
  return Object.freeze({ frame: $frame, inspected: $inspected, waiting: checked($progress.waiting + $frame.backlog), cost: checked($progress.cost + pure$warehouse_shiftCost($s, $departed)) });
}

/**
 * Kernel "warehouse_advance".
 * @param {{ readonly dispatch_every: bigint, readonly inspectors: bigint, readonly loaders: bigint, readonly packers: bigint, readonly pickers: bigint, readonly replenishment: bigint }} $s struct warehouse_Shift
 * @param {{ readonly cost: bigint, readonly frame: { readonly arrived: bigint, readonly backlog: bigint, readonly dock_queue: bigint, readonly inspection_queue: bigint, readonly loaded: bigint, readonly packing_queue: bigint, readonly period: bigint, readonly rework_queue: bigint, readonly shipped: bigint, readonly stock: bigint, readonly unpicked: bigint }, readonly inspected: bigint, readonly waiting: bigint }} $progress struct warehouse_Progress
 * @param {bigint} $incoming Int64
 * @returns {Returned<{ readonly cost: bigint, readonly frame: { readonly arrived: bigint, readonly backlog: bigint, readonly dock_queue: bigint, readonly inspection_queue: bigint, readonly loaded: bigint, readonly packing_queue: bigint, readonly period: bigint, readonly rework_queue: bigint, readonly shipped: bigint, readonly stock: bigint, readonly unpicked: bigint }, readonly inspected: bigint, readonly waiting: bigint }>} struct warehouse_Progress
 */
export function kernel$warehouse_advance($s, $progress, $incoming) {
  return attempt(() => {
    const input = accept("input", pick([["s", struct([["dispatch_every", int64], ["inspectors", int64], ["loaders", int64], ["packers", int64], ["pickers", int64], ["replenishment", int64]])], ["progress", struct([["cost", int64], ["frame", struct([["arrived", int64], ["backlog", int64], ["dock_queue", int64], ["inspection_queue", int64], ["loaded", int64], ["packing_queue", int64], ["period", int64], ["rework_queue", int64], ["shipped", int64], ["stock", int64], ["unpicked", int64]])], ["inspected", int64], ["waiting", int64]])], ["incoming", int64]]), { s: $s, progress: $progress, incoming: $incoming });
    return Object.freeze({ status: "returned", value: pure$warehouse_advance(input.s, input.progress, input.incoming) });
  });
}

function pure$warehouse_simulate($s) {
  let $i;
  const $arrivals_by_time = pure$warehouse_arrivals();
  let $progress = pure$warehouse_opening();
  let $frames = Object.freeze([]);
  for (let iter = 0n; iter < 8n; iter += 1n) {
    $i = iter;
    if (!true) break;
    $progress = pure$warehouse_advance($s, $progress, at($arrivals_by_time, $i)?.some ?? 0n);
    $frames = push($frames, $progress.frame);
  }
  const $final = $progress.frame;
  return Object.freeze({ frames: $frames, shipped: $final.shipped, backlog: $final.backlog, waiting: $progress.waiting, cost: $progress.cost, score: checked(checked(checked(20n * $final.shipped) - $progress.waiting) - $progress.cost) });
}

/**
 * Kernel "warehouse_simulate".
 * @param {{ readonly dispatch_every: bigint, readonly inspectors: bigint, readonly loaders: bigint, readonly packers: bigint, readonly pickers: bigint, readonly replenishment: bigint }} $s struct warehouse_Shift
 * @returns {Returned<{ readonly backlog: bigint, readonly cost: bigint, readonly frames: ReadonlyArray<{ readonly arrived: bigint, readonly backlog: bigint, readonly dock_queue: bigint, readonly inspection_queue: bigint, readonly loaded: bigint, readonly packing_queue: bigint, readonly period: bigint, readonly rework_queue: bigint, readonly shipped: bigint, readonly stock: bigint, readonly unpicked: bigint }>, readonly score: bigint, readonly shipped: bigint, readonly waiting: bigint }>} struct warehouse_ShiftRun
 */
export function kernel$warehouse_simulate($s) {
  return attempt(() => {
    const input = accept("input", pick([["s", struct([["dispatch_every", int64], ["inspectors", int64], ["loaders", int64], ["packers", int64], ["pickers", int64], ["replenishment", int64]])]]), { s: $s });
    return Object.freeze({ status: "returned", value: pure$warehouse_simulate(input.s) });
  });
}

function pure$warehouse_candidate($i) {
  return Object.freeze({ pickers: checked(1n + divide($i, 1024n)), packers: checked(1n + pure$__entaxis_mod(divide($i, 256n), 4n)), dispatch_every: checked(1n + pure$__entaxis_mod(divide($i, 64n), 4n)), inspectors: checked(1n + pure$__entaxis_mod(divide($i, 16n), 4n)), replenishment: checked(1n + pure$__entaxis_mod(divide($i, 4n), 4n)), loaders: checked(1n + pure$__entaxis_mod($i, 4n)) });
}

/**
 * Kernel "warehouse_candidate".
 * @param {bigint} $i Int64
 * @returns {Returned<{ readonly dispatch_every: bigint, readonly inspectors: bigint, readonly loaders: bigint, readonly packers: bigint, readonly pickers: bigint, readonly replenishment: bigint }>} struct warehouse_Shift
 */
export function kernel$warehouse_candidate($i) {
  return attempt(() => {
    const input = accept("input", pick([["i", int64]]), { i: $i });
    return Object.freeze({ status: "returned", value: pure$warehouse_candidate(input.i) });
  });
}

function pure$warehouse_mutations($i) {
  let $k, $stride;
  const $axes = push(push(push(push(push(push(Object.freeze([]), 1024n), 256n), 64n), 16n), 4n), 1n);
  let $steps = Object.freeze([]);
  for (let iter = 0n; iter < 6n; iter += 1n) {
    $k = iter;
    if (!true) break;
    $stride = at($axes, $k)?.some ?? 1n;
    if (pure$__entaxis_mod(divide($i, $stride), 4n) > 0n) {
      $steps = push($steps, checked($i - $stride));
    }
  }
  for (let iter = 0n; iter < 6n; iter += 1n) {
    $k = iter;
    if (!true) break;
    $stride = at($axes, checked(5n - $k))?.some ?? 1n;
    if (pure$__entaxis_mod(divide($i, $stride), 4n) < 3n) {
      $steps = push($steps, checked($i + $stride));
    }
  }
  return limit($steps, "array", 1024, "warehouse_mutations");
}

/**
 * Kernel "warehouse_mutations".
 * @param {bigint} $i Int64
 * @returns {Returned<ReadonlyArray<bigint>>} list, max 1024 (Int64)
 */
export function kernel$warehouse_mutations($i) {
  return attempt(() => {
    const input = accept("input", pick([["i", int64]]), { i: $i });
    return Object.freeze({ status: "returned", value: pure$warehouse_mutations(input.i) });
  });
}

function pure$warehouse_rank($score, $index) {
  return checked(checked(4096n * $score) - $index);
}

/**
 * Kernel "warehouse_rank".
 * @param {bigint} $score Int64
 * @param {bigint} $index Int64
 * @returns {Returned<bigint>} Int64
 */
export function kernel$warehouse_rank($score, $index) {
  return attempt(() => {
    const input = accept("input", pick([["score", int64], ["index", int64]]), { score: $score, index: $index });
    return Object.freeze({ status: "returned", value: pure$warehouse_rank(input.score, input.index) });
  });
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
    default:
      return unknown("system", system);
  }
}
