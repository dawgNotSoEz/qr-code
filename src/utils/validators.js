export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isPhone(value) {
  // Basic international-ish phone check
  return /^\+?[0-9\-\s]{6,20}$/.test(value);
}

export function isNotEmpty(value) {
  return value != null && String(value).trim().length > 0;
}
