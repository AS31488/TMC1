// client/src/components/EraTimeline.jsx
export default function EraTimeline({ eras, activeEra, onSelectEra }) {
  if (!eras.length) return null;

  return (
    <section className="era-timeline" aria-label="Cinema History Timeline">
      {eras.map((era) => (
        <button
          key={era.id}
          className={`era-pill ${activeEra === era.id ? 'active' : ''}`}
          onClick={() => onSelectEra(era.id)}
        >
          <span className="era-title">{era.label}</span>
          {era.totalAvailable !== undefined && (
            <span className="era-count">{era.totalAvailable.toLocaleString()} films</span>
          )}
        </button>
      ))}
    </section>
  );
}