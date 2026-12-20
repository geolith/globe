// The host's side of the GlobeDataSource contract: the fixture's field index
// and grid files, read through one typed fetcher each. The error carries the
// HTTP status as `status` (the globe's 404-means-empty rule).
async function fetchWithStatus(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok)
    throw Object.assign(new Error(url), { status: response.status });
  return response;
}

/** One model's field index (`index.json`). */
export async function fetchFieldIndex(url: string): Promise<unknown> {
  return (await fetchWithStatus(url)).json();
}

/** One day's grid bytes. */
export async function fetchFieldGrid(url: string): Promise<Uint8Array> {
  return new Uint8Array(await (await fetchWithStatus(url)).arrayBuffer());
}
