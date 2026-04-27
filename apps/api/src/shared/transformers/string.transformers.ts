export function trimString(value: unknown) {
  return typeof value === 'string' ? value.trim() : value;
}

export function trimLowercaseString(value: unknown) {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export function trimOptionalString(value: unknown) {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}
