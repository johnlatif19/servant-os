export function badRequest(message) {
  return { status: 400, message };
}

export function pick(obj, keys) {
  const out = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}

export function requireFields(obj, fields) {
  for (const f of fields) {
    if (obj[f] === undefined || obj[f] === null || obj[f] === '') {
      throw badRequest(`Missing field: ${f}`);
    }
  }
}

export function parseId(value) {
  if (!value) return null;
  // Accept uuid or numeric
  return String(value);
}

export function parseBool(v) {
  if (v === 'true' || v === true) return true;
  if (v === 'false' || v === false) return false;
  return undefined;
}