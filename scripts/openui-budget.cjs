// Shared by the pinned OpenUI parser, evaluator, React renderer and functions.
// A scope only spans synchronous work. Actions carry their own budget across awaits.
const limits = {
  work: 32_768,
  depth: 64,
  collection: 512,
  iterations: 1_024,
  components: 256,
  text: 32_768,
};
const errorPrefix = "OpenUI budget exceeded: ";

class BudgetError extends Error {
  constructor(limit) {
    super(errorPrefix + limit);
    this.name = "OpenUIBudgetError";
  }
}

let active;

function create() {
  return { work: limits.work, iterations: limits.iterations, depth: 0 };
}

function run(fn, budget = active ?? create()) {
  const previous = active;
  active = budget;
  try {
    return fn();
  } finally {
    active = previous;
  }
}

function charge(count = 1) {
  if (active && (active.work -= count) < 0) throw new BudgetError("evaluation work");
}

function descend(fn) {
  if (!active) return fn();
  charge();
  if (active.depth >= limits.depth) throw new BudgetError("nesting depth");
  active.depth++;
  try {
    return fn();
  } finally {
    active.depth--;
  }
}

function collection(count) {
  if (!active) return;
  if (count > limits.collection) throw new BudgetError("collection size");
}

function expand(count) {
  if (!active) return;
  if ((active.iterations -= count) < 0) throw new BudgetError("collection iterations");
  charge(count);
}

function text(length) {
  if (!active) return;
  if (length > limits.text) throw new BudgetError("text length");
  charge(Math.ceil(length / 32));
}

function shallow(value) {
  if (typeof value === "string") text(value.length);
  if (Array.isArray(value)) collection(value.length);
  return value;
}

// Count every occurrence. Sharing a value does not reduce expanded render or serialization work.
function inspect(value, render = false) {
  let components = 0;
  function visit(item, depth) {
    charge();
    if (depth > limits.depth) throw new BudgetError("value depth");
    shallow(item);
    if (!item || typeof item !== "object") return;
    if (render && item.type === "element" && ++components > limits.components) {
      throw new BudgetError("rendered components");
    }
    const entries = Array.isArray(item) ? item : Object.values(item);
    collection(entries.length);
    for (const entry of entries) visit(entry, depth + 1);
  }
  if (active) visit(value, 0);
  return value;
}

function join(parts, separator) {
  if (active) {
    let length = Math.max(0, parts.length - 1) * separator.length;
    for (const part of parts) length += part.length;
    text(length);
  }
  return parts.join(separator);
}

function isError(error) {
  return error instanceof BudgetError;
}

function isErrorMessage(message) {
  return message.startsWith(errorPrefix);
}

module.exports = { charge, collection, create, descend, expand, inspect, isError, isErrorMessage, join, run, shallow };
