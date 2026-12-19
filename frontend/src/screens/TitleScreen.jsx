import Menu from "../components/Menu.jsx";

export default function TitleScreen({ hasSave, onNew, onContinue }) {
  const items = [{ label: "NEW GAME" }, { label: "CONTINUE", disabled: !hasSave }];

  return (
    <div className="hud title-hud">
      <div className="title-block">
        <p className="eyebrow">Bureau of Exchange presents</p>
        <h1 className="title-logo">
          Arbitrage <em>Quest</em>
        </h1>
        <p className="tagline">Catch the glitch. Beat the market. Keep the loop.</p>
      </div>
      <div className="title-menu panel">
        <Menu items={items} columns={1} onPick={(i) => (i === 0 ? onNew() : onContinue())} />
      </div>
      <p className="press">Arrow keys and Enter, or click</p>
    </div>
  );
}
