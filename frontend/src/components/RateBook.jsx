export default function RateBook({ currencies, rates, onClose }) {
  const lookup = {};
  rates.forEach((item) => {
    lookup[`${item.source}>${item.target}`] = item.rate;
  });

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(event) => event.stopPropagation()}>
        <h2>Rate book</h2>
        <p className="muted">1 unit of the row currency buys this many units of the column currency.</p>
        <table className="rate-table">
          <thead>
            <tr>
              <th>from \ to</th>
              {currencies.map((code) => (
                <th key={code}>{code}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {currencies.map((from) => (
              <tr key={from}>
                <th>{from}</th>
                {currencies.map((to) => (
                  <td key={to}>{from === to ? "—" : lookup[`${from}>${to}`]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <button className="button" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
