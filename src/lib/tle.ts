// Decode the fixed-width UTC field even with older servers that sent download time.
export function tleEpochMs(line: string): number {
  const field = line.slice(18, 32);
  if (!line.startsWith('1 ') || !/^\d{5}\.\d{8}$/.test(field)) return NaN;
  const yy = Number(field.slice(0, 2));
  const year = yy + (yy >= 57 ? 1900 : 2000);
  const start = Date.UTC(year, 0, 1);
  const ms = start + (Number(field.slice(2)) - 1) * 86400000;
  return ms < Date.UTC(year + 1, 0, 1) ? Math.round(ms) : NaN;
}
