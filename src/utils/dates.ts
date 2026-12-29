// Gradebook dates represent calendar days in the student's time zone.
export const dateKey = (date = new Date()) =>
  [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');

export const dateFromKey = (key: string) => new Date(key + 'T12:00:00');

export function shortDate(key: string) {
  const date = dateFromKey(key);
  return date.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}
