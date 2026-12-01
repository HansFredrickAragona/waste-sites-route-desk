export default function MapEditingTools({ firingLines, selectedFeatureId, editingFeatureId, onSelectFeature, onEditFeature, onDeleteFeature }) {
  const areas = firingLines.filter((feature) => feature.feature_type === "bounded_area");
  if (areas.length === 0) return null;
  return (
    <section className="map-feature-list-panel" aria-labelledby="map-features-title">
      <div className="map-tool-heading"><h3 id="map-features-title">Bounded areas</h3></div>
      <ul className="firing-feature-list" aria-label="Bounded areas">
        {areas.map((feature, index) => (
          <li key={feature.id} className={selectedFeatureId === feature.id ? "firing-feature firing-feature--selected" : "firing-feature"}>
            <button type="button" className="firing-feature-select" onClick={() => onSelectFeature(feature.id)}>
              <span><strong>{feature.name || `Bounded area ${index + 1}`}</strong><small>Bounded area · {feature.coordinates?.length ?? 0} points</small></span>
            </button>
            <div className="firing-feature-actions">
              <button type="button" className="quiet-small-button" onClick={() => onEditFeature(editingFeatureId === feature.id ? null : feature.id)}>
                {editingFeatureId === feature.id ? "Done" : "Edit points"}
              </button>
              <button type="button" className="danger-text-button" onClick={() => {
                if (window.confirm(`Delete ${feature.name || "bounded area"}?`)) onDeleteFeature(feature.id);
              }}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
