import type { Page } from '@playwright/test';

export interface FakeMovie {
  id: number;
  title: string;
  poster_path: string;
  backdrop_path: string;
  vote_average: number;
  release_date: string;
  genres: { id: number; name: string }[];
  overview: string;
  runtime: number;
}

// Invented titles and data. The e2e suite never calls TMDB.
export const fakeMovies: FakeMovie[] = [
  {
    id: 101,
    title: 'Night Harbor',
    poster_path: '/night-harbor.jpg',
    backdrop_path: '/night-harbor-backdrop.jpg',
    vote_average: 7.8,
    release_date: '2024-03-15',
    genres: [{ id: 28, name: 'Action' }],
    overview: 'A harbor pilot uncovers a smuggling ring.',
    runtime: 125,
  },
  {
    id: 102,
    title: 'Laser Kitchen',
    poster_path: '/laser-kitchen.jpg',
    backdrop_path: '/laser-kitchen-backdrop.jpg',
    vote_average: 6.4,
    release_date: '2023-11-02',
    genres: [{ id: 35, name: 'Comedy' }],
    overview: 'A chef builds a robot that cooks too well.',
    runtime: 98,
  },
  {
    id: 103,
    title: 'The Quiet Engine',
    poster_path: '/quiet-engine.jpg',
    backdrop_path: '/quiet-engine-backdrop.jpg',
    vote_average: 5.1,
    release_date: '2022-07-21',
    genres: [{ id: 27, name: 'Horror' }],
    overview: 'Something in the factory is still running at night.',
    runtime: 110,
  },
  {
    id: 104,
    title: 'Little Moth',
    poster_path: '/little-moth.jpg',
    backdrop_path: '/little-moth-backdrop.jpg',
    vote_average: 8.2,
    release_date: '2025-01-10',
    genres: [{ id: 16, name: 'Animation' }],
    overview: 'A moth crosses a city to find its lost lamp.',
    runtime: 84,
  },
];

type Endpoint = 'discover' | 'search' | 'detail';

export interface TmdbMockOptions {
  /** HTTP status per endpoint. Any value other than 200 fails that request. */
  status?: Partial<Record<Endpoint, number>>;
  /** Results returned for search requests. Defaults to every fake movie. */
  searchResults?: FakeMovie[];
}

export interface TmdbMock {
  /** Query parameters of every request sent to /api/tmdb, in order. */
  requests: URLSearchParams[];
}

const PROXY_URL = /\/api\/tmdb\?/;
const TMDB_IMAGES = /image\.tmdb\.org/;

function endpointOf(path: string): Endpoint {
  if (path === 'search/movie') return 'search';
  if (path.startsWith('movie/')) return 'detail';
  return 'discover';
}

function respond(
  endpoint: Endpoint,
  path: string,
  params: URLSearchParams,
  options: TmdbMockOptions,
): { status: number; body: unknown } {
  const httpStatus = options.status?.[endpoint] ?? 200;
  if (httpStatus !== 200) {
    return { status: httpStatus, body: { error: 'mocked failure' } };
  }

  if (endpoint === 'detail') {
    const id = Number(path.split('/')[1]);
    const movie = fakeMovies.find((m) => m.id === id);
    return movie
      ? { status: 200, body: movie }
      : { status: 404, body: { status_message: 'The resource you requested could not be found.' } };
  }

  if (endpoint === 'search') {
    const results = options.searchResults ?? fakeMovies;
    return { status: 200, body: { page: 1, results, total_pages: 1, total_results: results.length } };
  }

  // Discover: two pages of two movies each.
  const page = Number(params.get('page') ?? '1');
  const results = page === 1 ? fakeMovies.slice(0, 2) : fakeMovies.slice(2);
  return { status: 200, body: { page, results, total_pages: 2, total_results: fakeMovies.length } };
}

/**
 * Intercepts the /api/tmdb proxy and answers with fake data.
 * Call it before page.goto(). Poster images are aborted so the suite never
 * depends on image.tmdb.org.
 */
export async function mockTmdb(page: Page, options: TmdbMockOptions = {}): Promise<TmdbMock> {
  const requests: URLSearchParams[] = [];

  await page.route(TMDB_IMAGES, (route) => route.abort());

  await page.route(PROXY_URL, (route) => {
    const params = new URL(route.request().url()).searchParams;
    requests.push(params);

    const path = params.get('path') ?? '';
    const { status, body } = respond(endpointOf(path), path, params, options);
    return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });

  return { requests };
}
