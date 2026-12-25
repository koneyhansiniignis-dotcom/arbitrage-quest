import { useState } from "react";
import DialogueBox from "../components/DialogueBox.jsx";

const STEPS = [
  { say: ["Bellman. I run the night desk. Don't salute — the stamps are already crooked."] },
  {
    say: [
      "Markets lie in loops. You ride a chain of rates and, if the books disagree, you come home richer.",
      "That leftover money is a Glitch. It shows up in the gap and sulks until someone closes the loop.",
      "I need a few facts for the ledger. Keep it short. Ink is expensive.",
    ],
  },
  {
    say: [
      "A quick example: 1,000 INR becomes 1,860 JPY at 1.86 JPY per INR.",
      "Trade that into USD at 0.006666, then back to INR at 83. You return with about 1,029 INR: roughly 29 INR profit.",
      "The order matters, and each quote is a directed edge. Now, a few words for your case file.",
    ],
  },
  { say: ["First, what is your name, young trader?"], ask: "name", placeholder: "Your name" },
  { say: ["Which country are you trading from?"], ask: "place", placeholder: "Your country" },
  { say: ["Pick a lucky number."], ask: "number", placeholder: "A lucky number" },
];

export default function IntroScreen({ onDone }) {
  const [step, setStep] = useState(0);
  const [asking, setAsking] = useState(false);
  const [answers, setAnswers] = useState({});
  const [text, setText] = useState("");

  const name = answers.name || "trader";
  const closing = {
    say: [
      `Alright, ${name}. You're on the board.`,
      "Three routes. Badges if you survive them. XP if you close a loop or walk away from a fair market.",
      "A loop only counts when it ends in the currency you started with. Don't come back with a half-loop.",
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
