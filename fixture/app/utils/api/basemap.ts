import type { StyleSpecification } from 'maplibre-gl';

/** The demo basemap style (`?basemap=demo`). */
export async function fetchDemoStyle(url: string): Promise<StyleSpecification> {
  const response = await fetch(url);
  if (!response.ok)
    throw Object.assign(new Error(url), { status: response.status });
  return (await response.json()) as StyleSpecification;
}
