// client/src/components/PersonModal.jsx
import { useEffect, useState } from 'react';

const PROFILE_BASE = 'https://image.tmdb.org/t/p/w300';
const POSTER_BASE = 'https://image.tmdb.org/t/p/w185';

export default function PersonModal({ personId, onClose, onSelectFilm }) {
  const [person, setPerson] = useState(null);

  useEffect(() => {
    fetch(`/api/person/${personId}`).then((r) => r.json()).then(setPerson);
  }, [personId]);

  if (!person) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <div className="modal-header">
          {person.profile_path && (
            <img className="modal-poster" src={`${PROFILE_BASE}${person.profile_path}`} alt={person.name} />
          )}
          <div>
            <h2>{person.name}</h2>
            <p className="meta-line">
              {person.known_for_department} {person.birthday ? `• Born ${person.birthday}` : ''}
            </p>
            <p className="overview">{person.biography || 'Biography unavailable.'}</p>
          </div>
        </div>

        <h3>Filmography ({person.castCredits.length + person.crewCredits.length} Credits)</h3>
        <div className="people-grid">
          {person.castCredits.slice(0, 24).map((m) => (
            <div key={`c-${m.credit_id}`} className="person-card" onClick={() => onSelectFilm(m.id)}>
              {m.poster_path ? (
                <img src={`${POSTER_BASE}${m.poster_path}`} alt={m.title} loading="lazy" />
              ) : (
                <div className="avatar-fallback">🎬</div>
              )}
              <strong>{m.title}</strong>
              <span>{m.release_date?.slice(0, 4) || 'TBA'} • {m.character || 'Actor'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}