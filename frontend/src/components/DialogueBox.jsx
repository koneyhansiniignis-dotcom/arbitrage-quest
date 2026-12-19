import { useCallback, useState } from "react";
import { useKeys, useTypewriter } from "../game/hooks.js";

export default function DialogueBox({ lines, onDone, speaker }) {
  const [index, setIndex] = useState(0);
  const text = lines[index] ?? "";
  const { visible, done, finish } = useTypewriter(text);

  const advance = useCallback(() => {
    if (!done) {
      finish();
      return;
    }
    if (index + 1 < lines.length) setIndex(index + 1);
    else if (onDone) onDone();
  }, [done, finish, index, lines.length, onDone]);

  useKeys((event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      advance();
    }
  });

  return (
    <div className="dialogue" onClick={advance}>
      {speaker && <span className="speaker">{speaker}</span>}
      <p>{visible}</p>
      {done && <span className="more">▼</span>}
    </div>
  );
}
