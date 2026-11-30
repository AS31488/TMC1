// client/src/components/FilmModal.jsx
import { useEffect, useState } from 'react';

const PROFILE_BASE = 'https://image.tmdb.org/t/p/w185';
const POSTER_BASE = 'https://image.tmdb.org/t/p/w342';

export default function FilmModal({ filmId, onClose, onSelectFilm, onSelectPerson }) {
  const [film, setFilm] = useState(null);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [creditTab, setCreditTab] = useState('cast'); // cast | crew | similar
  const [showAllCredits, setShowAllCredits] = useState(false);

  useEffect(() => {
    setFilm(null);
    setShowAllCredits(false);
    fetch(`/api/movies/${filmId}`)
      .then((r) => r.json())
      .then((data) => {
        setFilm(data);
        setSelectedVideo(data.videos?.[0] || null);
      });
  }, [filmId]);

  if (!film) {
    return (
      <div className="modal-backdrop" onClick={onClose}>
        <div className="modal-box loading-box">Loading trailers, cast, and crew...</div>
      </div>
    );
  }

  const visibleCast = showAllCredits ? film.cast : film.cast.slice(0, 18);
  const visibleCrew = showAllCredits ? film.fullCrew : film.featuredCrew;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>

        <div className="modal-header">
          {film.poster_path && (
            <img className="modal-poster" src={`${POSTER_BASE}${film.poster_path}`} alt={film.title} />
          )}
          <div>
            <h2>{film.title}</h2>
            {film.tagline && <p className="tagline">“{film.tagline}”</p>}
            <p className="meta-line">
              {film.release_date || 'Release TBA'} • {film.runtime ? `${film.runtime} min` : 'Runtime TBA'} • ★ {(film.vote_average || 0).toFixed(1)}
            </p>
            <div className="pill-row">
              {(film.genres || []).map((g) => (
                <span key={g.id} className="mini-pill">{g.name}</span>
              ))}
            </div>
            <p className="overview">{film.overview}</p>
          </div>
        </div>

        {/* Multi-Trailer & Clip Player (YouTube Error 153 Safe) */}
        <section className="trailer-section">
          <h3>Trailers, Teasers & Clips ({film.videos.length})</h3>
          {selectedVideo ? (
            <>
              <div className="video-frame">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${selectedVideo.key}?rel=0`}
                  title={selectedVideo.name}
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
              {film.videos.length > 1 && (
                <div className="video-switcher">
                  {film.videos.map((v) => (
                    <button
                      key={v.id}
                      className={selectedVideo.id === v.id ? 'chip active' : 'chip'}
                      onClick={() => setSelectedVideo(v)}
                    >
                      {v.type}: {v.name}
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="muted">No YouTube trailers archived for this title yet.</p>
          )}
        </section>

        {/* Interactive Cast, Crew & Similar Films Tabs */}
        <section className="credits-section">
          <div className="tab-bar">
            <button
              className={creditTab === 'cast' ? 'active' : ''}
              onClick={() => setCreditTab('cast')}
            >
              Cast ({film.cast.length})
            </button>
            <button
              className={creditTab === 'crew' ? 'active' : ''}
              onClick={() => setCreditTab('crew')}
            >
              Crew ({film.fullCrew.length})
            </button>
            <button
              className={creditTab === 'similar' ? 'active' : ''}
              onClick={() => setCreditTab('similar')}
            >
              Related Films
            </button>
          </div>

          {creditTab === 'cast' && (
            <>
              <div className="people-grid">
                {visibleCast.map((actor) => (
                  <div
                    key={`${actor.id}-${actor.credit_id}`}
                    className="person-card"
                    onClick={() => onSelectPerson(actor.id)}
                  >
                    {actor.profile_path ? (
                      <img src={`${PROFILE_BASE}${actor.profile_path}`} alt={actor.name} loading="lazy" />
                    ) : (
                      <div className="avatar-fallback">{actor.name[0]}</div>
                    )}
                    <strong>{actor.name}</strong>
                    <span>{actor.character || 'Cast'}</span>
                  </div>
                ))}
              </div>
              {film.cast.length > 18 && (
                <button className="btn-secondary" onClick={() => setShowAllCredits(!showAllCredits)}>
                  {showAllCredits ? 'Show Top Billed' : `Show All ${film.cast.length} Cast Members`}
                </button>
              )}
            </>
          )}

          {creditTab === 'crew' && (
            <>
              <div className="people-grid">
                {visibleCrew.map((member) => (
                  <div
                    key={`${member.id}-${member.credit_id}`}
                    className="person-card"
                    onClick={() => onSelectPerson(member.id)}
                  >
                    {member.profile_path ? (
                      <img src={`${PROFILE_BASE}${member.profile_path}`} alt={member.name} loading="lazy" />
                    ) : (
                      <div className="avatar-fallback">{member.name[0]}</div>
                    )}
                    <strong>{member.name}</strong>
                    <span>{member.job}</span>
                  </div>
                ))}
              </div>
              {film.fullCrew.length > film.featuredCrew.length && (
                <button className="btn-secondary" onClick={() => setShowAllCredits(!showAllCredits)}>
                  {showAllCredits ? 'Show Key Department Heads' : `Show All ${film.fullCrew.length} Crew`}
                </button>
              )}
            </>
          )}

          {creditTab === 'similar' && (
            <div className="people-grid">
              {(film.similar?.results || []).slice(0, 12).map((sim) => (
                <div key={sim.id} className="person-card" onClick={() => onSelectFilm(sim.id)}>
                  {sim.poster_path ? (
                    <img src={`${PROFILE_BASE}${sim.poster_path}`} alt={sim.title} loading="lazy" />
                  ) : (
                    <div className="avatar-fallback">🎬</div>
                  )}
                  <strong>{sim.title}</strong>
                  <span>{sim.release_date?.slice(0, 4) || 'TBA'}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}