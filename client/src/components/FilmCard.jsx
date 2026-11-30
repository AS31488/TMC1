// client/src/components/FilmCard.jsx
const POSTER_BASE = 'https://image.tmdb.org/t/p/w500';

export default function FilmCard({
  film,
  inWatchlist,
  isWatched,
  onOpen,
  onToggleWatchlist,
  onToggleWatched
}) {
  const year = film.release_date ? film.release_date.slice(0, 4) : 'Future';
  const isFuture = film.release_date && film.release_date > '2026-11-30';

  return (
    <article className="film-card">
      <div className="poster-wrap" onClick={onOpen}>
        {film.poster_path ? (
          <img src={`${POSTER_BASE}${film.poster_path}`} alt={film.title} loading="lazy" />
        ) : (
          <div className="poster-fallback">{film.title}</div>
        )}
        <span className="rating-badge">
          {isFuture ? 'UPCOMING' : `★ ${(film.vote_average || 0).toFixed(1)}`}
        </span>
      </div>

      <div className="card-body">
        <h3 onClick={onOpen}>{film.title}</h3>
        <div className="card-meta">
          <span>{year}</span>
          <div className="card-actions">
            <button
              title="Toggle Watchlist"
              className={inWatchlist ? 'icon-btn active' : 'icon-btn'}
              onClick={onToggleWatchlist}
            >
              {inWatchlist ? '★' : '☆'}
            </button>
            <button
              title="Mark Watched"
              className={isWatched ? 'icon-btn active' : 'icon-btn'}
              onClick={onToggleWatched}
            >
              ✓
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}