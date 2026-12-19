import { useState } from "react";
import DialogueBox from "../components/DialogueBox.jsx";

const STEPS = [
  { say: ["Welcome to the Bureau of Exchange! I am Professor Bellman."] },
  {
    say: [
      "Every market hides a secret: a loop of trades that ends with more money than it began with.",
      "We call it arbitrage. And when two prices disagree, a wild Glitch appears in the gap.",
      "Before we begin, I need to know a little about you.",
    ],
  },
  { say: ["First, what is your name, young trader?"], ask: "name", placeholder: "Your name" },
  { say: ["And how would you describe yourself, in one word?"], ask: "adjective", placeholder: "An adjective" },
  { say: ["Every trader needs a companion. Which animal would you choose?"], ask: "animal", placeholder: "An animal" },
  { say: ["What do you do when the market is quiet? Give me a verb ending in -ing."], ask: "verb", placeholder: "A verb ending in -ing" },
  { say: ["Traders think better when fed. What is your favourite food?"], ask: "food", placeholder: "A food" },
  { say: ["And where in the world are you from?"], ask: "place", placeholder: "A place" },
  { say: ["Pick a lucky number."], ask: "number", placeholder: "A number" },
  { say: ["Last one. What do you shout when you are delighted?"], ask: "exclaim", placeholder: "An exclamation" },
];

export default function IntroScreen({ onDone }) {
  const [step, setStep] = useState(0);
  const [asking, setAsking] = useState(false);
  const [answers, setAnswers] = useState({});
  const [text, setText] = useState("");

  const name = answers.name || "trader";
  const closing = {
    say: [
      `Splendid, ${name}! Your adventure begins now.`,
      "Three routes lie ahead. Win battles to earn XP, badges and new routes.",
      "Remember: a loop only counts if it ends in the currency you started with. Good luck!",
    ],
    last: true,
  };
  const steps = [...STEPS, closing];
  const current = steps[step];

  function nextStep() {
    setAsking(false);
    setText("");
    setStep((value) => value + 1);
  }

  function submit(event) {
    event.preventDefault();
    const value = text.trim();
    if (current.ask === "name" && !value) return;
    setAnswers({ ...answers, [current.ask]: value });
    nextStep();
  }

  function finishLines() {
    if (current.last) onDone(answers);
    else if (current.ask) setAsking(true);
    else nextStep();
  }

  return (
    <div className="hud intro-hud">
      <div className="prof-card panel">
        <div className="prof-seal">PB</div>
        <p>Prof. Bellman</p>
      </div>
      <div className="bottom-bar">
        {asking ? (
          <form className="dialogue ask" onSubmit={submit}>
            <span className="speaker">Prof. Bellman</span>
            <input autoFocus value={text} onChange={(event) => setText(event.target.value)} placeholder={current.placeholder} maxLength={30} />
            <button className="button" type="submit">
              OK
            </button>
          </form>
        ) : (
          <DialogueBox key={step} speaker="Prof. Bellman" lines={current.say} onDone={finishLines} />
        )}
      </div>
    </div>
  );
}
