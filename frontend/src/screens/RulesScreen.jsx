export default function RulesScreen({ route, onStart, onCancel }) {
  return (
    <div className="rules-scrim" role="presentation">
      <section className="rules-sheet panel" role="dialog" aria-modal="true" aria-labelledby="rules-title">
        <p className="eyebrow">Before the bell</p>
        <h2 id="rules-title">{route.name}: match rules</h2>
        <p>Trade between currencies, then close a loop back in your starting currency. A profitable loop hits the Glitch; a losing loop costs capital.</p>

        <div className="worked-example">
          <span>Worked example</span>
          <p>Start with 1,000 INR. Trade INR → JPY → USD → INR.</p>
          <strong>1,000 × 1.86 × 0.006666 × 83 ≈ 1,029 INR</strong>
          <small>About 29 INR profit before rounding. Your actual market rates appear in battle.</small>
        </div>

        <div className="rules-columns">
          <p><b>Your clock</b><br />90 seconds. It starts when you begin. Faster wins earn more points.</p>
          <p><b>Computer rival</b><br />The rival closes its best known loop in 78 seconds. Beat its score to top the board.</p>
          <p><b>Controls</b><br />Arrow keys and Enter, or click. Escape returns from a menu.</p>
          <p><b>Learning</b><br />Each trade shows the amount before and after. The result explains the algorithm.</p>
        </div>

        <div className="rules-actions">
          <button className="button button-quiet" onClick={onCancel}>Back to map</button>
          <button className="button" onClick={onStart}>Start 90-second match</button>
        </div>
      </section>
    </div>
  );
}