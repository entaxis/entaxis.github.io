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
  const $__entaxis_upd_0 = checked(state$on_loan + 1n);
  const $__entaxis_upd_1 = checked(state$total_loans + 1n);
  state$on_loan = $__entaxis_upd_0;
  state$total_loans = $__entaxis_upd_1;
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
    case "library_LibraryBookShelf":
      switch (op) {
        case "lend":
          return step$library_LibraryBookShelf$lend(params, state, inputs);
        case "returnCopy":
          return step$library_LibraryBookShelf$returnCopy(params, state, inputs);
        default:
          return unknown("operation", op);
      }
    default:
      return unknown("system", system);
  }
}
