import { useEffect, useState } from "react";
import { prefersStill } from "../game/motion.js";

const EXAMPLES = {
  profit: {
    label: "Profitable Loop (Mispriced Market)",
    summary: "Two desks disagree on the INR-to-USD rate, creating a loop that grows your money.",
    steps: [
      { from: "USD", to: "EUR", rate: 0.92, before: 1000, after: 920 },
      { from: "EUR", to: "INR", rate: 90.2, before: 920, after: 82984 },
      { from: "INR", to: "USD", rate: 0.0122, before: 82984, after: 1012.4 },
    ],
    final: 1012.4,
    net: "+$12.40 (+1.24%)",
  },
  loss: {
    label: "Losing Loop (Fair Market)",
    summary: "When prices agree, small spreads mean a round-trip leaves you with slightly less.",
    steps: [
      { from: "USD", to: "EUR", rate: 0.92, before: 1000, after: 920 },
      { from: "EUR", to: "INR", rate: 90.0, before: 920, after: 82800 },
      { from: "INR", to: "USD", rate: 0.01203, before: 82800, after: 996.08 },
    ],
    final: 996.08,
    net: "-$3.92 (-0.39%)",
  },
};

export default function ExplainerScreen({ onBack, onPlay }) {
  const [mode, setMode] = useState("profit");
  const [step, setStep] = useState(0);
  const example = EXAMPLES[mode];

  useEffect(() => {
    setStep(0);
    if (prefersStill()) {
      setStep(example.steps.length);
      return undefined;
    }
    const timer = setInterval(() => {
      setStep((prev) => (prev < example.steps.length ? prev + 1 : prev));
    }, 900);
    return () => clearInterval(timer);
  }, [mode, example.steps.length]);

  const currentAmount = step === 0 ? 1000 : example.steps[Math.min(step, example.steps.length) - 1].after;

  return (
    <div className="hud center-hud">
      <div className="panel explainer-panel">
        <p className="eyebrow">Field Guide</p>
        <h2>What is currency arbitrage?</h2>
        <p className="explainer-lead">
          Currency arbitrage means trading money around a closed loop of currencies and ending up with more than you started with.
        </p>

        <div className="explainer-tabs" role="tablist" aria-label="Loop comparison">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "profit"}
            className={`button ${mode === "profit" ? "" : "ghost"}`}
            onClick={() => setMode("profit")}
          >
            Profitable Loop
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "loss"}
            className={`button ${mode === "loss" ? "" : "ghost"}`}
            onClick={() => setMode("loss")}
          >
            Losing Loop
          </button>
        </div>

        <p className="muted">{example.summary}</p>

        <div className="explainer-flow">
          <div className="explainer-balance">
            <span>Current Capital</span>
            <strong>${currentAmount.toFixed(2)}</strong>
          </div>
          <div className="explainer-steps">
            {example.steps.map((leg, index) => {
              const active = index < step;
              return (
                <div key={`${leg.from}-${leg.to}`} className={`explainer-step ${active ? "is-active" : ""}`}>
                  <span className="explainer-pair">{leg.from} → {leg.to}</span>
                  <span className="explainer-rate">× {leg.rate}</span>
                  <span className="explainer-amount">
                    ${leg.before.toLocaleString()} → ${leg.after.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              );
            })}
          </div>
          {step >= example.steps.length && (
            <div className={`explainer-result ${mode === "profit" ? "is-profit" : "is-loss"}`}>
              Result after loop: <strong>{example.net}</strong>
            </div>
          )}
        </div>

        <div className="explainer-grid">
          <div className="explainer-card">
            <h3>Why the chance appears</h3>
            <p>
              Global markets are separate desks. When one desk updates its exchange rate slower than another, prices briefly disagree.
            </p>
          </div>
          <div className="explainer-card">
            <h3>Why it is hard in real life</h3>
            <p>
              Trading fees, bid-ask spreads, network latency, and automated bots that correct mispriced quotes within milliseconds.
            </p>
          </div>
        </div>

        <div className="row-actions">
          <button type="button" className="button ghost" onClick={onBack}>Back</button>
          {onPlay && <button type="button" className="button" onClick={onPlay}>Enter the Market</button>}
        </div>
      </div>
    </div>
  );
}
