export default function StatsBar({ todos }) {
  const total = todos.length;
  const completed = todos.filter((t) => t.completed).length;
  const active = total - completed;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="stats-bar">
      <div className="stat-chip">
        <span className="stat-value">{total}</span>
        <span className="stat-label">Total</span>
      </div>
      <div className="stat-chip stat-active">
        <span className="stat-value">{active}</span>
        <span className="stat-label">Remaining</span>
      </div>
      <div className="stat-chip stat-done">
        <span className="stat-value">{completed}</span>
        <span className="stat-label">Done</span>
      </div>
      <div className="progress-wrapper">
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${percent}%` }}
          />
        </div>
        <span className="progress-label">{percent}% complete</span>
      </div>
    </div>
  );
}
