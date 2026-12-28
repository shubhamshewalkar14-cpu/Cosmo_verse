export async function geocodePlace(q: string, signal: AbortSignal) {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`,
    { headers: { Accept: 'application/json' }, signal }
  );
  if (!res.ok) throw new Error('Geocoder unavailable');
  const rows = (await res.json()) as Array<{ display_name: string; lat: string; lon: string; type?: string }>;
  return rows;
}
