import { useEffect, useState } from "react";
import { sfx } from "./sfx.js";

export function useTypewriter(text, speed = 16) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    setCount(0);
    if (!text) return undefined;
    const timer = setInterval(() => {
      setCount((n) => {
        if (n >= text.length) {
          clearInterval(timer);
          return n;
        }
        return n + 1;
      });
    }, speed);
    return () => clearInterval(timer);
  }, [text, speed]);

  useEffect(() => {
    if (count > 0 && count % 4 === 0) sfx.blip();
  }, [count]);

  return {
    visible: text.slice(0, count),
    done: count >= text.length,
    finish: () => setCount(text.length),
  };
}

export function useKeys(handler, active = true) {
  useEffect(() => {
    if (!active) return undefined;
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handler, active]);
}
