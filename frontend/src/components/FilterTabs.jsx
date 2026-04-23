const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "completed", label: "Completed" },
];

export default function FilterTabs({ active, onChange, counts }) {
  return (
    <div className="filter-tabs" role="tablist">
      {FILTERS.map((f) => (
        <button
          key={f.key}
          role="tab"
          aria-selected={active === f.key}
          className={`filter-tab${active === f.key ? " filter-tab-active" : ""}`}
          onClick={() => onChange(f.key)}
        >
          {f.label}
          <span className={`tab-count${active === f.key ? " tab-count-active" : ""}`}>
            {counts[f.key] ?? 0}
          </span>
        </button>
      ))}
    </div>
  );
}
