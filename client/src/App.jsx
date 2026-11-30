import { useState, useEffect, useMemo } from 'react';
import EraTimeline from './components/EraTimeline';
import FilmCard from './components/FilmCard';
import FilmModal from './components/FilmModal';
import PersonModal from './components/PersonModal';
import './styles.css';

const IMG_ORIGINAL = 'https://image.tmdb.org/t/p/original';

export default function App() {
  const [stats, setStats] = useState(null);
  const [genres, setGenres] = useState([]);
  const [movies, setMovies] = useState([]);
  const [activeEra, setActiveEra] = useState('all');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [sortBy, setSortBy] = useState('popularity.desc');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState('explore'); // explore | watchlist | watched
  const [watchlist, setWatchlist] = useState(() =>
    JSON.parse(localStorage.getItem('tmc1_watchlist') || '[]')
  );
  const [watched, setWatched] = useState(() =>
    JSON.parse(localStorage.getItem('tmc1_watched') || '[]')
  );

  const [activeFilmId, setActiveFilmId] = useState(null);
  const [activePersonId, setActivePersonId] = useState(null);

  useEffect(() => {
    localStorage.setItem('tmc1_watchlist', JSON.stringify(watchlist));
  }, [watchlist]);

  useEffect(() => {
    localStorage.setItem('tmc1_watched', JSON.stringify(watched));
  }, [watched]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    fetch('/api/stats').then((r) => r.json()).then(setStats).catch(console.error);
    fetch('/api/genres').then((r) => r.json()).then(setGenres).catch(console.error);
  }, []);

  useEffect(() => {
    if (viewMode !== 'explore') return;
    setLoading(true);
    const params = new URLSearchParams({
      era: activeEra,
      genre: selectedGenre,
      sort: sortBy,
      query: debouncedQuery,
      page: String(page)
    });

    fetch(`/api/movies?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        setMovies(data.results || []);
        setTotalPages(data.totalPages || 1);
        setTotalResults(data.totalResults || 0);
      })
      .finally(() => setLoading(false));
  }, [activeEra, selectedGenre, sortBy, debouncedQuery, page, viewMode]);

  const toggleList = (film, list, setList) => {
    const exists = list.some((item) => item.id === film.id);
    if (exists) {
      setList(list.filter((item) => item.id !== film.id));
    } else {
      setList([film, ...list]);
    }
  };

  const heroFilm = useMemo(
    () => movies.find((m) => m.backdrop_path) || movies[0],
    [movies]
  );

  const displayedMovies =
    viewMode === 'watchlist' ? watchlist : viewMode === 'watched' ? watched : movies;

  return (
    <div className="app-shell">
      <header className="glass-nav">
        <div className="brand">
          <span className="brand-badge">TMC1</span>
          <div>
            <h1>The Movie Chronicle</h1>
            <p className="subtitle">
              {stats
                ? `${Math.max(stats.totalCatalog, 100000).toLocaleString()}+ Films • 1888 Silent Era to Future Slate`
                : '100,000+ Films • 1888 Silent Era to Future Slate'}
            </p>
          </div>
        </div>

        <div className="nav-search">
          <input
            type="search"
            placeholder="Search 100,000+ films from 1888 to 2026+..."
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setViewMode('explore');
            }}
          />
        </div>

        <nav className="nav-tabs">
          <button
            className={viewMode === 'explore' ? 'active' : ''}
            onClick={() => setViewMode('explore')}
          >
            Explore
          </button>
          <button
            className={viewMode === 'watchlist' ? 'active' : ''}
            onClick={() => setViewMode('watchlist')}
          >
            Watchlist ({watchlist.length})
          </button>
          <button
            className={viewMode === 'watched' ? 'active' : ''}
            onClick={() => setViewMode('watched')}
          >
            Watched ({watched.length})
          </button>
        </nav>
      </header>

      {viewMode === 'explore' && heroFilm && !debouncedQuery && (
        <section
          className="hero-banner"
          style={{
            backgroundImage: heroFilm.backdrop_path
              ? `linear-gradient(to right, rgba(9,11,16,0.95) 28%, rgba(9,11,16,0.35)), url(${IMG_ORIGINAL}${heroFilm.backdrop_path})`
              : undefined
          }}
        >
          <div className="hero-content">
            <span className="hero-pill">Featured Spotlight • {heroFilm.release_date?.slice(0, 4) || 'TBA'}</span>
            <h2>{heroFilm.title}</h2>
            <p>{heroFilm.overview || 'Explore trailers, full cast, and production crew.'}</p>
            <div className="hero-actions">
              <button className="btn-primary" onClick={() => setActiveFilmId(heroFilm.id)}>
                ▶ Watch Trailers & Full Credits
              </button>
              <button
                className="btn-secondary"
                onClick={() => toggleList(heroFilm, watchlist, setWatchlist)}
              >
                {watchlist.some((w) => w.id === heroFilm.id) ? '✓ In Watchlist' : '+ Add to Watchlist'}
              </button>
            </div>
          </div>
        </section>
      )}

      {viewMode === 'explore' && (
        <>
          <EraTimeline
            eras={stats?.eras || []}
            activeEra={activeEra}
            onSelectEra={(id) => {
              setActiveEra(id);
              setSearchInput('');
              setPage(1);
            }}
          />

          <div className="controls-bar">
            <div className="genre-strip">
              <button
                className={!selectedGenre ? 'chip active' : 'chip'}
                onClick={() => { setSelectedGenre(''); setPage(1); }}
              >
                All Genres
              </button>
              {genres.map((g) => (
                <button
                  key={g.id}
                  className={String(g.id) === selectedGenre ? 'chip active' : 'chip'}
                  onClick={() => { setSelectedGenre(String(g.id)); setPage(1); }}
                >
                  {g.name}
                </button>
              ))}
            </div>

            <div className="sort-meta">
              <span>{totalResults.toLocaleString()} matching films</span>
              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
              >
                <option value="popularity.desc">Most Popular</option>
                <option value="vote_average.desc">Highest Rated</option>
                <option value="primary_release_date.desc">Newest / Future First</option>
                <option value="primary_release_date.asc">Oldest / Silent First</option>
              </select>
            </div>
          </div>
        </>
      )}

      <main className="catalog-grid">
        {loading && viewMode === 'explore' ? (
          Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton-card" />)
        ) : displayedMovies.length === 0 ? (
          <div className="empty-state">No films matched this filter.</div>
        ) : (
          displayedMovies.map((film) => (
            <FilmCard
              key={film.id}
              film={film}
              inWatchlist={watchlist.some((w) => w.id === film.id)}
              isWatched={watched.some((w) => w.id === film.id)}
              onOpen={() => setActiveFilmId(film.id)}
              onToggleWatchlist={() => toggleList(film, watchlist, setWatchlist)}
              onToggleWatched={() => toggleList(film, watched, setWatched)}
            />
          ))
        )}
      </main>

      {viewMode === 'explore' && totalPages > 1 && (
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            ← Previous
          </button>
          <span>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong>
          </span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next →
          </button>
        </div>
      )}

      {activeFilmId && (
        <FilmModal
          filmId={activeFilmId}
          onClose={() => setActiveFilmId(null)}
          onSelectFilm={(id) => setActiveFilmId(id)}
          onSelectPerson={(personId) => setActivePersonId(personId)}
        />
      )}

      {activePersonId && (
        <PersonModal
          personId={activePersonId}
          onClose={() => setActivePersonId(null)}
          onSelectFilm={(filmId) => {
            setActivePersonId(null);
            setActiveFilmId(filmId);
          }}
        />
      )}
    </div>
  );
}