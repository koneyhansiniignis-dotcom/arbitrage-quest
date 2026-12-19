import { useCallback, useState } from "react";
import { useKeys } from "../game/hooks.js";
import { sfx } from "../game/sfx.js";

export default function Menu({ items, onPick, onBack, columns = 2, title }) {
  const [index, setIndex] = useState(0);

  const pick = useCallback(
    (i) => {
      const item = items[i];
      if (!item || item.disabled) {
        sfx.hurt();
        return;
      }
      sfx.confirm();
      onPick(i);
    },
    [items, onPick]
  );

  const handleKey = useCallback(
    (event) => {
      const last = items.length - 1;
      const move = (next) => {
        if (next !== index) sfx.select();
        setIndex(next);
      };
      if (event.key === "ArrowRight") move(Math.min(last, index + 1));
      else if (event.key === "ArrowLeft") move(Math.max(0, index - 1));
      else if (event.key === "ArrowDown") move(index + columns <= last ? index + columns : index);
      else if (event.key === "ArrowUp") move(index - columns >= 0 ? index - columns : index);
      else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        pick(index);
      } else if ((event.key === "Escape" || event.key === "Backspace") && onBack) onBack();
    },
    [items.length, index, columns, pick, onBack]
  );

  useKeys(handleKey);

  return (
    <div className="menu">
      {title && <p className="menu-title">{title}</p>}
      <div className={`menu-grid columns-${columns}`}>
        {items.map((item, i) => (
          <button
            key={item.label}
            className={`menu-item${i === index ? " menu-item-on" : ""}${item.disabled ? " menu-item-off" : ""}`}
            onMouseEnter={() => setIndex(i)}
            onClick={(event) => {
              event.currentTarget.blur();
              pick(i);
            }}
          >
            <span className="cursor">{i === index ? "▶" : ""}</span>
            <span className="menu-label">{item.label}</span>
            {item.hint && <small>{item.hint}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}
