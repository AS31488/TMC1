require('dotenv').config();
const express = require('express');
const cors = require('cors');
const compression = require('compression');
const path = require('path');
const NodeCache = require('node-cache');

const app = express();
const cache = new NodeCache({ stdTTL: 1800, checkperiod: 300 }); // 30-min cache
const PORT = process.env.PORT || 3001;
const TMDB_KEY = process.env.TMDB_API_KEY;
const TMDB_BASE = 'https://api.themoviedb.org/3';

app.use(cors());
app.use(compression());
app.use(express.json());

// 8 chronological partitions bypass TMDB's 500-page (10,000-item) ceiling
const FILM_ERAS = [
  { id: 'all', label: 'All Eras (1888–Future)', gte: '1888-01-01', lte: '2032-12-31' },
  { id: 'silent', label: 'Silent Era (1888–1929)', gte: '1888-01-01', lte: '1929-12-31' },
  { id: 'golden', label: 'Golden Age (1930–1949)', gte: '1930-01-01', lte: '1949-12-31' },
  { id: 'classic', label: 'Mid-Century & New Wave (1950–1969)', gte: '1950-01-01', lte: '1969-12-31' },
  { id: 'newhollywood', label: 'New Hollywood & 80s (1970–1989)', gte: '1970-01-01', lte: '1989-12-31' },
  { id: 'modern', label: 'Modern Cinema (1990–2009)', gte: '1990-01-01', lte: '2009-12-31' },
  { id: 'streaming', label: 'Contemporary (2010–2025)', gte: '2010-01-01', lte: '2025-12-31' },
  { id: 'releases2026', label: '2026 Releases', gte: '2026-01-01', lte: '2026-12-31' },
  { id: 'future', label: 'Upcoming & Future (2027+)', gte: '2027-01-01', lte: '2035-12-31' }
];

async function tmdbFetch(endpoint, params = {}) {
  const url = new URL(`${TMDB_BASE}${endpoint}`);
  url.searchParams.set('api_key', TMDB_KEY);
  url.searchParams.set('language', 'en-US');
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  });

  const cacheKey = url.toString();
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`TMDB HTTP ${res.status}: ${res.statusText}`);
  }
  const data = await res.json();
  cache.set(cacheKey, data);
  return data;
}

// 1. Live Archive Stats across all eras (verifies 100,000+ indexed films)
app.get('/api/stats', async (_req, res) => {
  try {
    const specificEras = FILM_ERAS.filter((e) => e.id !== 'all');
    const eraCounts = await Promise.all(
      specificEras.map(async (era) => {
        const data = await tmdbFetch('/discover/movie', {
          'primary_release_date.gte': era.gte,
          'primary_release_date.lte': era.lte,
          page: 1
        });
        return {
          ...era,
          totalAvailable: data.total_results || 0,
          discoverableCap: Math.min(data.total_results || 0, 10000)
        };
      })
    );

    const totalCatalog = eraCounts.reduce((acc, e) => acc + e.totalAvailable, 0);
    res.json({
      totalCatalog,
      targetMilestone: 100000,
      eras: [FILM_ERAS[0], ...eraCounts]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Genres list
app.get('/api/genres', async (_req, res) => {
  try {
    const data = await tmdbFetch('/genre/movie/list');
    res.json(data.genres || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Era-Partitioned Discovery & Full-Catalog Search
app.get('/api/movies', async (req, res) => {
  try {
    const {
      query = '',
      era = 'all',
      genre = '',
      sort = 'popularity.desc',
      page = 1
    } = req.query;

    const safePage = Math.min(Math.max(Number(page) || 1, 1), 500);

    if (query.trim()) {
      const searchData = await tmdbFetch('/search/movie', {
        query: query.trim(),
        include_adult: false,
        page: safePage
      });
      return res.json({
        results: searchData.results || [],
        page: searchData.page,
        totalPages: Math.min(searchData.total_pages || 1, 500),
        totalResults: searchData.total_results || 0
      });
    }

    const selectedEra = FILM_ERAS.find((e) => e.id === era) || FILM_ERAS[0];
    const discoverParams = {
      sort_by: sort,
      'primary_release_date.gte': selectedEra.gte,
      'primary_release_date.lte': selectedEra.lte,
      with_genres: genre,
      include_adult: false,
      page: safePage
    };

    // Require minimum vote count for rating sort so obscure entries don't skew top rated
    if (sort === 'vote_average.desc' && !['silent', 'future'].includes(selectedEra.id)) {
      discoverParams['vote_count.gte'] = 50;
    }

    const data = await tmdbFetch('/discover/movie', discoverParams);
    res.json({
      results: data.results || [],
      page: data.page,
      totalPages: Math.min(data.total_pages || 1, 500),
      totalResults: data.total_results || 0
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Full Film Details + All Trailers/Clips + Full Cast & Crew
app.get('/api/movies/:id', async (req, res) => {
  try {
    const data = await tmdbFetch(`/movie/${req.params.id}`, {
      append_to_response: 'videos,credits,similar,release_dates'
    });

    const youtubeVideos = (data.videos?.results || [])
      .filter((v) => v.site === 'YouTube')
      .sort((a, b) => {
        const priority = { Trailer: 1, Teaser: 2, Clip: 3, Featurette: 4 };
        return (priority[a.type] || 9) - (priority[b.type] || 9);
      });

    const keyRoles = ['Director', 'Screenplay', 'Writer', 'Director of Photography', 'Original Music Composer', 'Producer'];
    const crew = data.credits?.crew || [];
    const featuredCrew = crew.filter((c) => keyRoles.includes(c.job));

    res.json({
      ...data,
      videos: youtubeVideos,
      cast: data.credits?.cast || [],
      featuredCrew,
      fullCrew: crew
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Cast & Crew Member Profile + Complete Filmography
app.get('/api/person/:id', async (req, res) => {
  try {
    const data = await tmdbFetch(`/person/${req.params.id}`, {
      append_to_response: 'movie_credits'
    });
    const castCredits = (data.movie_credits?.cast || []).sort(
      (a, b) => (b.popularity || 0) - (a.popularity || 0)
    );
    const crewCredits = (data.movie_credits?.crew || []).sort(
      (a, b) => (b.popularity || 0) - (a.popularity || 0)
    );
    res.json({
      ...data,
      castCredits,
      crewCredits
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve built React app in production
const clientDist = path.join(__dirname, 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`TMC1 Server running on http://localhost:${PORT}`);
});