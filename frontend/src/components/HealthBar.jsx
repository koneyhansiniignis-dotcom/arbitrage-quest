export default function HealthBar({ label = "HP", value }) {
  const pct = Math.max(0, Math.min(100, value));
  const tone = pct > 50 ? "good" : pct > 20 ? "mid" : "low";

  return (
    <div className="hp">
      <span className="hp-label">{label}</span>
      <div className="hp-track">
        <div className={`hp-fill ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
