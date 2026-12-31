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

function pure$protocols_sip_dialog_is_invite($msg) {
  limit($msg, "string", 1024, "msg");
  return $msg.startsWith("INVITE ");
}

/**
 * Kernel "protocols_sip_dialog_is_invite".
 * @param {string} $msg Text, max 1024 bytes in UTF-8
 * @returns {Returned<boolean>} Bool
 */
export function kernel$protocols_sip_dialog_is_invite($msg) {
  return attempt(() => {
    const input = accept("input", pick([["msg", text]]), { msg: $msg });
    return Object.freeze({ status: "returned", value: pure$protocols_sip_dialog_is_invite(input.msg) });
  });
}

function pure$protocols_sip_dialog_is_ok_invite($msg) {
  limit($msg, "string", 1024, "msg");
  return $msg.startsWith("SIP/2.0 200 OK INVITE");
}

/**
 * Kernel "protocols_sip_dialog_is_ok_invite".
 * @param {string} $msg Text, max 1024 bytes in UTF-8
 * @returns {Returned<boolean>} Bool
 */
export function kernel$protocols_sip_dialog_is_ok_invite($msg) {
  return attempt(() => {
    const input = accept("input", pick([["msg", text]]), { msg: $msg });
    return Object.freeze({ status: "returned", value: pure$protocols_sip_dialog_is_ok_invite(input.msg) });
  });
}

function pure$protocols_sip_dialog_is_ack($msg) {
  limit($msg, "string", 1024, "msg");
  return $msg.startsWith("ACK ");
}

/**
 * Kernel "protocols_sip_dialog_is_ack".
 * @param {string} $msg Text, max 1024 bytes in UTF-8
 * @returns {Returned<boolean>} Bool
 */
export function kernel$protocols_sip_dialog_is_ack($msg) {
  return attempt(() => {
    const input = accept("input", pick([["msg", text]]), { msg: $msg });
    return Object.freeze({ status: "returned", value: pure$protocols_sip_dialog_is_ack(input.msg) });
  });
}

function pure$protocols_sip_dialog_is_bye($msg) {
  limit($msg, "string", 1024, "msg");
  return $msg.startsWith("BYE ");
}

/**
 * Kernel "protocols_sip_dialog_is_bye".
 * @param {string} $msg Text, max 1024 bytes in UTF-8
 * @returns {Returned<boolean>} Bool
 */
export function kernel$protocols_sip_dialog_is_bye($msg) {
  return attempt(() => {
    const input = accept("input", pick([["msg", text]]), { msg: $msg });
    return Object.freeze({ status: "returned", value: pure$protocols_sip_dialog_is_bye(input.msg) });
  });
}

function pure$protocols_sip_dialog_is_ok_bye($msg) {
  limit($msg, "string", 1024, "msg");
  return $msg.startsWith("SIP/2.0 200 OK BYE");
}

/**
 * Kernel "protocols_sip_dialog_is_ok_bye".
 * @param {string} $msg Text, max 1024 bytes in UTF-8
 * @returns {Returned<boolean>} Bool
 */
export function kernel$protocols_sip_dialog_is_ok_bye($msg) {
  return attempt(() => {
    const input = accept("input", pick([["msg", text]]), { msg: $msg });
    return Object.freeze({ status: "returned", value: pure$protocols_sip_dialog_is_ok_bye(input.msg) });
  });
}

/**
 * Params of system "protocols_sip_dialog_SipCaller".
 * - "callee_addr": Text, max 1024 bytes in UTF-8
 * - "call_id": Text, max 1024 bytes in UTF-8
 * @typedef {{
 *   readonly callee_addr: string,
 *   readonly call_id: string,
 * }} Params$protocols_sip_dialog_SipCaller
 */

/**
 * State of system "protocols_sip_dialog_SipCaller".
 * - "phase": enum protocols_sip_dialog_CallState
 * - "invites_sent": Int64
 * - "acks_sent": Int64
 * @typedef {{
 *   readonly phase: "calling" | "established" | "idle" | "terminated" | "terminating",
 *   readonly invites_sent: bigint,
 *   readonly acks_sent: bigint,
 * }} State$protocols_sip_dialog_SipCaller
 */

/**
 * Effects of system "protocols_sip_dialog_SipCaller".
 * @typedef {{ readonly kind: "NetSend", readonly payload: { readonly body: string, readonly peer: string } }} Effect$protocols_sip_dialog_SipCaller
 */

const readParams$protocols_sip_dialog_SipCaller = pick([["callee_addr", text], ["call_id", text]]);
const readState$protocols_sip_dialog_SipCaller = struct([["phase", variant("calling", "established", "idle", "terminated", "terminating")], ["invites_sent", int64], ["acks_sent", int64]]);

function violated$protocols_sip_dialog_SipCaller(params, state) {
  if (!(state.invites_sent >= 0n)) return "invariant_0";
  if (!(state.acks_sent >= 0n)) return "invariant_1";
  if (!((state.phase !== "established") || (state.acks_sent >= 1n))) return "invariant_2";
  return null;
}

function settle$protocols_sip_dialog_SipCaller(params, next, effects) {
  const invariant = violated$protocols_sip_dialog_SipCaller(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$protocols_sip_dialog_SipCaller(params, next, effects) {
  return settle$protocols_sip_dialog_SipCaller(params, next, effects);
}

/**
 * The declared defaults of the params of system "protocols_sip_dialog_SipCaller".
 * @returns {Params$protocols_sip_dialog_SipCaller}
 */
export function defaultParams$protocols_sip_dialog_SipCaller() {
  return Object.freeze({ callee_addr: "10.0.0.2:5060", call_id: "call-1001" });
}

/**
 * The initial state of system "protocols_sip_dialog_SipCaller". It can break an invariant.
 * @param {Params$protocols_sip_dialog_SipCaller} params
 * @returns {Outcome<State$protocols_sip_dialog_SipCaller, never>}
 */
export function init$protocols_sip_dialog_SipCaller(params) {
  return attempt(() =>
    settle$protocols_sip_dialog_SipCaller(accept("params", readParams$protocols_sip_dialog_SipCaller, params), { phase: "idle", invites_sent: 0n, acks_sent: 0n }, []),
  );
}

/**
 * Checks the invariants of system "protocols_sip_dialog_SipCaller".
 * @param {Params$protocols_sip_dialog_SipCaller} params
 * @param {State$protocols_sip_dialog_SipCaller} state
 * @returns {Checked}
 */
export function checkInvariants$protocols_sip_dialog_SipCaller(params, state) {
  return attempt(() => {
    const invariant = violated$protocols_sip_dialog_SipCaller(
      accept("params", readParams$protocols_sip_dialog_SipCaller, params),
      accept("state", readState$protocols_sip_dialog_SipCaller, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "place_call" of system "protocols_sip_dialog_SipCaller".
 * @typedef {{}} Inputs$protocols_sip_dialog_SipCaller$place_call
 */

const readInput$protocols_sip_dialog_SipCaller$place_call = pick([]);

function run$protocols_sip_dialog_SipCaller$place_call(params, state, input, effects) {
  let state$phase = state.phase;
  let state$invites_sent = state.invites_sent;
  if (!(state$phase === "idle")) return refused("busy");
  if (!(state$invites_sent < 9223372036854775807n)) return refused("invite_limit");
  effects.push(Object.freeze({ kind: "NetSend", payload: Object.freeze({ peer: params.callee_addr, body: "INVITE " + params.call_id }) }));
  const $__entaxis_upd_0 = "calling";
  const $__entaxis_upd_1 = checked(state$invites_sent + 1n);
  state$phase = $__entaxis_upd_0;
  state$invites_sent = $__entaxis_upd_1;
  return commit$protocols_sip_dialog_SipCaller(params, { phase: state$phase, invites_sent: state$invites_sent, acks_sent: state.acks_sent }, effects);
}

/**
 * One step: operation "place_call" of system "protocols_sip_dialog_SipCaller".
 * @param {Params$protocols_sip_dialog_SipCaller} params
 * @param {State$protocols_sip_dialog_SipCaller} state
 * @param {Inputs$protocols_sip_dialog_SipCaller$place_call} [inputs]
 * @returns {Outcome<State$protocols_sip_dialog_SipCaller, Effect$protocols_sip_dialog_SipCaller>}
 */
export function step$protocols_sip_dialog_SipCaller$place_call(params, state, inputs) {
  return attempt(() =>
    run$protocols_sip_dialog_SipCaller$place_call(
      accept("params", readParams$protocols_sip_dialog_SipCaller, params),
      accept("state", readState$protocols_sip_dialog_SipCaller, state),
      accept("input", readInput$protocols_sip_dialog_SipCaller$place_call, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "on_tick" of system "protocols_sip_dialog_SipCaller".
 * @typedef {{}} Inputs$protocols_sip_dialog_SipCaller$on_tick
 */

const readInput$protocols_sip_dialog_SipCaller$on_tick = pick([]);

function run$protocols_sip_dialog_SipCaller$on_tick(params, state, input, effects) {
  let state$invites_sent = state.invites_sent;
  if ((state.phase === "calling") && (state$invites_sent < 9223372036854775807n)) {
    effects.push(Object.freeze({ kind: "NetSend", payload: Object.freeze({ peer: params.callee_addr, body: "INVITE " + params.call_id }) }));
    state$invites_sent = checked(state$invites_sent + 1n);
  } else if (state.phase === "terminating") {
    effects.push(Object.freeze({ kind: "NetSend", payload: Object.freeze({ peer: params.callee_addr, body: "BYE " + params.call_id }) }));
  } else {
    return refused("no_matching_outcome");
  }
  return commit$protocols_sip_dialog_SipCaller(params, { phase: state.phase, invites_sent: state$invites_sent, acks_sent: state.acks_sent }, effects);
}

/**
 * One step: operation "on_tick" of system "protocols_sip_dialog_SipCaller".
 * @param {Params$protocols_sip_dialog_SipCaller} params
 * @param {State$protocols_sip_dialog_SipCaller} state
 * @param {Inputs$protocols_sip_dialog_SipCaller$on_tick} [inputs]
 * @returns {Outcome<State$protocols_sip_dialog_SipCaller, Effect$protocols_sip_dialog_SipCaller>}
 */
export function step$protocols_sip_dialog_SipCaller$on_tick(params, state, inputs) {
  return attempt(() =>
    run$protocols_sip_dialog_SipCaller$on_tick(
      accept("params", readParams$protocols_sip_dialog_SipCaller, params),
      accept("state", readState$protocols_sip_dialog_SipCaller, state),
      accept("input", readInput$protocols_sip_dialog_SipCaller$on_tick, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "hangup" of system "protocols_sip_dialog_SipCaller".
 * @typedef {{}} Inputs$protocols_sip_dialog_SipCaller$hangup
 */

const readInput$protocols_sip_dialog_SipCaller$hangup = pick([]);

function run$protocols_sip_dialog_SipCaller$hangup(params, state, input, effects) {
  let state$phase = state.phase;
  if (!(state$phase === "established")) return refused("not_established");
  effects.push(Object.freeze({ kind: "NetSend", payload: Object.freeze({ peer: params.callee_addr, body: "BYE " + params.call_id }) }));
  state$phase = "terminating";
  return commit$protocols_sip_dialog_SipCaller(params, { phase: state$phase, invites_sent: state.invites_sent, acks_sent: state.acks_sent }, effects);
}

/**
 * One step: operation "hangup" of system "protocols_sip_dialog_SipCaller".
 * @param {Params$protocols_sip_dialog_SipCaller} params
 * @param {State$protocols_sip_dialog_SipCaller} state
 * @param {Inputs$protocols_sip_dialog_SipCaller$hangup} [inputs]
 * @returns {Outcome<State$protocols_sip_dialog_SipCaller, Effect$protocols_sip_dialog_SipCaller>}
 */
export function step$protocols_sip_dialog_SipCaller$hangup(params, state, inputs) {
  return attempt(() =>
    run$protocols_sip_dialog_SipCaller$hangup(
      accept("params", readParams$protocols_sip_dialog_SipCaller, params),
      accept("state", readState$protocols_sip_dialog_SipCaller, state),
      accept("input", readInput$protocols_sip_dialog_SipCaller$hangup, inputs),
      [],
    ),
  );
}

/**
 * Inputs of operation "on_receive" of system "protocols_sip_dialog_SipCaller".
 * - "from": Text, max 1024 bytes in UTF-8
 * - "body": Text, max 1024 bytes in UTF-8
 * @typedef {{
 *   readonly from: string,
 *   readonly body: string,
 * }} Inputs$protocols_sip_dialog_SipCaller$on_receive
 */

const readInput$protocols_sip_dialog_SipCaller$on_receive = pick([["from", text], ["body", text]]);

function run$protocols_sip_dialog_SipCaller$on_receive(params, state, input, effects) {
  let state$phase = state.phase;
  let state$acks_sent = state.acks_sent;
  let $__entaxis_upd_2, $__entaxis_upd_3;
  if (!(input.from !== "")) return refused("empty_peer");
  if ((state$phase === "calling") && pure$protocols_sip_dialog_is_ok_invite(input.body) && (state$acks_sent < 9223372036854775807n)) {
    effects.push(Object.freeze({ kind: "NetSend", payload: Object.freeze({ peer: input.from, body: "ACK " + params.call_id }) }));
    $__entaxis_upd_2 = "established";
    $__entaxis_upd_3 = checked(state$acks_sent + 1n);
    state$phase = $__entaxis_upd_2;
    state$acks_sent = $__entaxis_upd_3;
  } else if ((state$phase === "established") && pure$protocols_sip_dialog_is_ok_invite(input.body) && (state$acks_sent < 9223372036854775807n)) {
    effects.push(Object.freeze({ kind: "NetSend", payload: Object.freeze({ peer: input.from, body: "ACK " + params.call_id }) }));
    state$acks_sent = checked(state$acks_sent + 1n);
  } else if ((state$phase === "terminating") && pure$protocols_sip_dialog_is_ok_bye(input.body)) {
    state$phase = "terminated";
  } else {
    return refused("no_matching_outcome");
  }
  return commit$protocols_sip_dialog_SipCaller(params, { phase: state$phase, invites_sent: state.invites_sent, acks_sent: state$acks_sent }, effects);
}

/**
 * One step: operation "on_receive" of system "protocols_sip_dialog_SipCaller".
 * @param {Params$protocols_sip_dialog_SipCaller} params
 * @param {State$protocols_sip_dialog_SipCaller} state
 * @param {Inputs$protocols_sip_dialog_SipCaller$on_receive} inputs
 * @returns {Outcome<State$protocols_sip_dialog_SipCaller, Effect$protocols_sip_dialog_SipCaller>}
 */
export function step$protocols_sip_dialog_SipCaller$on_receive(params, state, inputs) {
  return attempt(() =>
    run$protocols_sip_dialog_SipCaller$on_receive(
      accept("params", readParams$protocols_sip_dialog_SipCaller, params),
      accept("state", readState$protocols_sip_dialog_SipCaller, state),
      accept("input", readInput$protocols_sip_dialog_SipCaller$on_receive, inputs),
      [],
    ),
  );
}

/**
 * Params of system "protocols_sip_dialog_SipCallee".
 * @typedef {{}} Params$protocols_sip_dialog_SipCallee
 */

/**
 * State of system "protocols_sip_dialog_SipCallee".
 * - "phase": enum protocols_sip_dialog_CallState
 * - "active_calls": Int64
 * - "completed_calls": Int64
 * @typedef {{
 *   readonly phase: "calling" | "established" | "idle" | "terminated" | "terminating",
 *   readonly active_calls: bigint,
 *   readonly completed_calls: bigint,
 * }} State$protocols_sip_dialog_SipCallee
 */

/**
 * Effects of system "protocols_sip_dialog_SipCallee".
 * @typedef {{ readonly kind: "NetSend", readonly payload: { readonly body: string, readonly peer: string } }} Effect$protocols_sip_dialog_SipCallee
 */

const readParams$protocols_sip_dialog_SipCallee = pick([]);
const readState$protocols_sip_dialog_SipCallee = struct([["phase", variant("calling", "established", "idle", "terminated", "terminating")], ["active_calls", int64], ["completed_calls", int64]]);

function violated$protocols_sip_dialog_SipCallee(params, state) {
  if (!(state.active_calls >= 0n)) return "invariant_0";
  if (!(state.active_calls <= 1n)) return "invariant_1";
  if (!(state.completed_calls >= 0n)) return "invariant_2";
  return null;
}

function settle$protocols_sip_dialog_SipCallee(params, next, effects) {
  const invariant = violated$protocols_sip_dialog_SipCallee(params, next);
  if (invariant !== null) return violation(invariant);
  return committed(next, effects);
}

function commit$protocols_sip_dialog_SipCallee(params, next, effects) {
  return settle$protocols_sip_dialog_SipCallee(params, next, effects);
}

/**
 * The declared defaults of the params of system "protocols_sip_dialog_SipCallee".
 * @returns {Params$protocols_sip_dialog_SipCallee}
 */
export function defaultParams$protocols_sip_dialog_SipCallee() {
  return Object.freeze({});
}

/**
 * The initial state of system "protocols_sip_dialog_SipCallee". It can break an invariant.
 * @param {Params$protocols_sip_dialog_SipCallee} params
 * @returns {Outcome<State$protocols_sip_dialog_SipCallee, never>}
 */
export function init$protocols_sip_dialog_SipCallee(params) {
  return attempt(() =>
    settle$protocols_sip_dialog_SipCallee(accept("params", readParams$protocols_sip_dialog_SipCallee, params), { phase: "idle", active_calls: 0n, completed_calls: 0n }, []),
  );
}

/**
 * Checks the invariants of system "protocols_sip_dialog_SipCallee".
 * @param {Params$protocols_sip_dialog_SipCallee} params
 * @param {State$protocols_sip_dialog_SipCallee} state
 * @returns {Checked}
 */
export function checkInvariants$protocols_sip_dialog_SipCallee(params, state) {
  return attempt(() => {
    const invariant = violated$protocols_sip_dialog_SipCallee(
      accept("params", readParams$protocols_sip_dialog_SipCallee, params),
      accept("state", readState$protocols_sip_dialog_SipCallee, state),
    );
    return invariant === null ? Object.freeze({ status: "holds" }) : violation(invariant);
  });
}

/**
 * Inputs of operation "on_receive" of system "protocols_sip_dialog_SipCallee".
 * - "from": Text, max 1024 bytes in UTF-8
 * - "body": Text, max 1024 bytes in UTF-8
 * @typedef {{
 *   readonly from: string,
 *   readonly body: string,
 * }} Inputs$protocols_sip_dialog_SipCallee$on_receive
 */

const readInput$protocols_sip_dialog_SipCallee$on_receive = pick([["from", text], ["body", text]]);

function run$protocols_sip_dialog_SipCallee$on_receive(params, state, input, effects) {
  let state$phase = state.phase;
  let state$active_calls = state.active_calls;
  let state$completed_calls = state.completed_calls;
  let $__entaxis_upd_4, $__entaxis_upd_5, $__entaxis_upd_6, $__entaxis_upd_7, $__entaxis_upd_8;
  if (!(input.from !== "")) return refused("empty_peer");
  if ((state$phase === "idle") && pure$protocols_sip_dialog_is_invite(input.body)) {
    effects.push(Object.freeze({ kind: "NetSend", payload: Object.freeze({ peer: input.from, body: "SIP/2.0 200 OK INVITE" }) }));
    $__entaxis_upd_4 = "calling";
    $__entaxis_upd_5 = 1n;
    state$phase = $__entaxis_upd_4;
    state$active_calls = $__entaxis_upd_5;
  } else if ((state$phase === "calling") && pure$protocols_sip_dialog_is_invite(input.body)) {
    effects.push(Object.freeze({ kind: "NetSend", payload: Object.freeze({ peer: input.from, body: "SIP/2.0 200 OK INVITE" }) }));
  } else if ((state$phase === "calling") && pure$protocols_sip_dialog_is_ack(input.body)) {
    state$phase = "established";
  } else if (((state$phase === "established") || (state$phase === "calling")) && pure$protocols_sip_dialog_is_bye(input.body) && (state$completed_calls < 9223372036854775807n)) {
    effects.push(Object.freeze({ kind: "NetSend", payload: Object.freeze({ peer: input.from, body: "SIP/2.0 200 OK BYE" }) }));
    $__entaxis_upd_6 = "terminated";
    $__entaxis_upd_7 = 0n;
    $__entaxis_upd_8 = checked(state$completed_calls + 1n);
    state$phase = $__entaxis_upd_6;
    state$active_calls = $__entaxis_upd_7;
    state$completed_calls = $__entaxis_upd_8;
  } else if ((state$phase === "terminated") && pure$protocols_sip_dialog_is_bye(input.body)) {
    effects.push(Object.freeze({ kind: "NetSend", payload: Object.freeze({ peer: input.from, body: "SIP/2.0 200 OK BYE" }) }));
  } else {
    return refused("no_matching_outcome");
  }
  return commit$protocols_sip_dialog_SipCallee(params, { phase: state$phase, active_calls: state$active_calls, completed_calls: state$completed_calls }, effects);
}

/**
 * One step: operation "on_receive" of system "protocols_sip_dialog_SipCallee".
 * @param {Params$protocols_sip_dialog_SipCallee} params
 * @param {State$protocols_sip_dialog_SipCallee} state
 * @param {Inputs$protocols_sip_dialog_SipCallee$on_receive} inputs
 * @returns {Outcome<State$protocols_sip_dialog_SipCallee, Effect$protocols_sip_dialog_SipCallee>}
 */
export function step$protocols_sip_dialog_SipCallee$on_receive(params, state, inputs) {
  return attempt(() =>
    run$protocols_sip_dialog_SipCallee$on_receive(
      accept("params", readParams$protocols_sip_dialog_SipCallee, params),
      accept("state", readState$protocols_sip_dialog_SipCallee, state),
      accept("input", readInput$protocols_sip_dialog_SipCallee$on_receive, inputs),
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
    case "protocols_sip_dialog_SipCaller":
      switch (op) {
        case "place_call":
          return step$protocols_sip_dialog_SipCaller$place_call(params, state, inputs);
        case "on_tick":
          return step$protocols_sip_dialog_SipCaller$on_tick(params, state, inputs);
        case "hangup":
          return step$protocols_sip_dialog_SipCaller$hangup(params, state, inputs);
        case "on_receive":
          return step$protocols_sip_dialog_SipCaller$on_receive(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    case "protocols_sip_dialog_SipCallee":
      switch (op) {
        case "on_receive":
          return step$protocols_sip_dialog_SipCallee$on_receive(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    default:
      return unknown("system", system);
  }
}
