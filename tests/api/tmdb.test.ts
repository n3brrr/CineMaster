import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { GET } from '../../api/tmdb.ts';

const API_KEY = 'fake-server-key';
const originalKey = process.env.TMDB_API_KEY;

// TMDB is never called: every test replaces the global fetch.
function mockUpstream(respond: () => Promise<Response>) {
  return mock.method(globalThis, 'fetch', (url: URL, init: RequestInit) => {
    void url;
    void init;
    return respond();
  });
}

function mockUpstreamJson(body: unknown, status = 200) {
  return mockUpstream(async () => new Response(JSON.stringify(body), { status }));
}

function callProxy(params: Record<string, string>): Promise<Response> {
  return GET(new Request(`http://localhost/api/tmdb?${new URLSearchParams(params)}`));
}

describe('GET /api/tmdb', () => {
  beforeEach(() => {
    process.env.TMDB_API_KEY = API_KEY;
  });

  afterEach(() => {
    mock.restoreAll();
    if (originalKey === undefined) delete process.env.TMDB_API_KEY;
    else process.env.TMDB_API_KEY = originalKey;
  });

  it('returns 500 without calling TMDB when the key is not configured', async () => {
    delete process.env.TMDB_API_KEY;
    const upstream = mockUpstreamJson({});

    const response = await callProxy({ path: 'discover/movie' });

    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { error: 'TMDB_API_KEY is not configured' });
    assert.equal(upstream.mock.callCount(), 0);
  });

  for (const path of ['discover/movie', 'search/movie', 'movie/101']) {
    it(`forwards the allowed path "${path}" with the server key`, async () => {
      const upstream = mockUpstreamJson({ ok: true });

      const response = await callProxy({ path });

      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { ok: true });
      assert.equal(upstream.mock.callCount(), 1);
      assert.equal(
        String(upstream.mock.calls[0].arguments[0]),
        `https://api.themoviedb.org/3/${path}?api_key=${API_KEY}`,
      );
    });
  }

  for (const path of [
    '',
    'account',
    'discover/tv',
    'movie/',
    'movie/abc',
    'movie/101/credits',
    'movie/101\n',
    'movie/../account',
    '/discover/movie',
    'discover/movie?api_key=other',
    'https://example.com/discover/movie',
  ]) {
    it(`rejects the path ${JSON.stringify(path)} without calling TMDB`, async () => {
      const upstream = mockUpstreamJson({});

      const response = await callProxy({ path });

      assert.equal(response.status, 400);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.deepEqual(await response.json(), { error: 'Path not allowed' });
      assert.equal(upstream.mock.callCount(), 0);
    });
  }

  it('rejects a request without a path', async () => {
    const upstream = mockUpstreamJson({});

    const response = await callProxy({});

    assert.equal(response.status, 400);
    assert.equal(upstream.mock.callCount(), 0);
  });

  it('forwards only the allowed parameters and ignores a key sent by the client', async () => {
    const upstream = mockUpstreamJson({});
    const allowed = {
      page: '2',
      language: 'en-US',
      sort_by: 'popularity.desc',
      with_genres: '28',
      query: 'night & harbor',
    };

    await callProxy({
      path: 'search/movie',
      ...allowed,
      api_key: 'client-key',
      include_adult: 'true',
    });

    const url = new URL(String(upstream.mock.calls[0].arguments[0]));
    assert.deepEqual(Object.fromEntries(url.searchParams), { ...allowed, api_key: API_KEY });
    assert.deepEqual(url.searchParams.getAll('api_key'), [API_KEY]);
  });

  it('lets the CDN cache successful responses', async () => {
    mockUpstreamJson({ results: [] });

    const response = await callProxy({ path: 'discover/movie' });

    assert.equal(response.headers.get('content-type'), 'application/json');
    assert.equal(
      response.headers.get('cache-control'),
      'public, s-maxage=300, stale-while-revalidate=600',
    );
  });

  it('keeps the TMDB error status and body, and does not cache them', async () => {
    const body = { status_message: 'The resource you requested could not be found.' };
    mockUpstreamJson(body, 404);

    const response = await callProxy({ path: 'movie/999999' });

    assert.equal(response.status, 404);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), body);
  });

  it('returns 502 without leaking the key when TMDB cannot be reached', async () => {
    mockUpstream(async () => {
      throw new Error(`connect failed: https://api.themoviedb.org/3?api_key=${API_KEY}`);
    });

    const response = await callProxy({ path: 'discover/movie' });

    assert.equal(response.status, 502);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { error: 'Upstream request failed' });
  });
});
