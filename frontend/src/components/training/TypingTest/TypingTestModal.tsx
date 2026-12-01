import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  day: number | null;
};

const TEST_SECONDS = 60;
const WORD_COUNT = 60;
const CAPITAL_CHANCE = 0.2; // beech ke words me capital aane ka chance (0.2 = 20%)

// Random text banane ke liye words ki list (sab lowercase me rakho, capital code khud lagayega)
const WORDS = [
  "time",
  "people",
  "customer",
  "city",
  "the",
  "company",
  "driver",
  "manager",
  "employee",
  "product",
  "service",
  "walk",
  "market",
  "phone",
  "green",
  "call",
  "road",
  "water",
  "house",
  "light",
  "story",
  "family",
  "number",
  "price",
  "friend",
  "answer",
  "listen",
  "speak",
  "learn",
  "train",
  "ready",
  "simple",
  "quick",
  "small",
  "large",
  "early",
  "later",
  "today",
  "tomorrow",
  "morning",
  "evening",
  "office",
  "team",
  "leader",
  "target",
  "result",
  "report",
  "update",
  "detail",
  "review",
  "check",
  "write",
  "read",
  "open",
  "close",
  "start",
  "finish",
  "need",
  "want",
  "give",
  "take",
  "make",
  "find",
  "keep",
  "bring",
  "send",
  "visit",
  "plan",
  "idea",
  "work",
  "play",
  "help",
  "ask",
  "tell",
  "show",
  "move",
  "stand",
  "sit",
  "run",
  "drive",
  "ride",
  "stop",
  "wait",
  "buy",
  "sell",
  "pay",
  "save",
  "good",
  "best",
  "new",
  "old",
  "high",
  "low",
  "fast",
  "slow",
  "clear",
  "clean",
  "fresh",
  "warm",
  "cool",
  "bright",
  "dark",
  "strong",
  "soft",
  "hard",
  "easy",
  "busy",
  "happy",
  "kind",
  "sure",
  "safe",
  "river",
  "mountain",
  "forest",
  "garden",
  "window",
  "door",
  "table",
  "chair",
  "paper",
  "pencil",
  "screen",
  "keyboard",
  "mouse",
  "button",
  "letter",
  "word",
  "sentence",
  "question",
  "reason",
  "choice",
  "chance",
  "change",
  "habit",
  "skill",
  "speed",
  "focus",
  "practice",
  "effort",
  "daily",
  "every",
  "always",
  "often",
  "never",
  "again",
  "before",
  "after",
  "between",
  "around",
  "inside",
  "outside",
  "above",
  "below",
  "near",
  "far",
  "left",
  "right",
  "front",
  "back",
  "first",
  "second",
  "third",
  "last",
  "next",
  "other",
  "same",
  "different",
  "sound",
  "voice",
  "music",
  "dream",
  "smile",
  "laugh",
  "think",
  "know",
  "feel",
  "hope",
  "trust",
  "respect",
  "honest",
  "polite",
  "patient",
  "careful",
];

const capitalize = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

// Random paragraph: sentence ke shuru me capital, beech me kuch random capital,
// aur har 6-10 words ke baad full stop. Ek hi word lagatar do baar nahi aayega.
const generateText = (count = WORD_COUNT) => {
  const out: string[] = [];
  let startOfSentence = true;
  let sentenceLen = 0;
  let sentenceMax = 6 + Math.floor(Math.random() * 5);

  while (out.length < count) {
    let w = WORDS[Math.floor(Math.random() * WORDS.length)].toLowerCase();

    const prev = out.length
      ? out[out.length - 1].toLowerCase().replace(/\W/g, "")
      : "";
    if (prev === w) continue;

    if (startOfSentence || Math.random() < CAPITAL_CHANCE) w = capitalize(w);
    startOfSentence = false;
    sentenceLen++;

    if (sentenceLen >= sentenceMax || out.length === count - 1) {
      w += ".";
      startOfSentence = true;
      sentenceLen = 0;
      sentenceMax = 6 + Math.floor(Math.random() * 5);
    }
    out.push(w);
  }
  return out.join(" ");
};

export default function TypingTestModal({ open, onClose, day }: Props) {
  const [text, setText] = useState(() => generateText());
  const [typed, setTyped] = useState("");
  const [timeLeft, setTimeLeft] = useState(TEST_SECONDS);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const reset = () => {
    setText(generateText()); // har baar naya random text
    setTyped("");
    setTimeLeft(TEST_SECONDS);
    setStarted(false);
    setFinished(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  // modal khulte hi reset
  useEffect(() => {
    if (open) reset();
  }, [open]);

  // timer
  useEffect(() => {
    if (!started || finished) return;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(id);
          setFinished(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [started, finished]);

  // Esc se close
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (finished) return;
    if (!started) setStarted(true);
    const value = e.target.value.slice(0, text.length);
    setTyped(value);
    if (value.length === text.length) setFinished(true);
  };

  // result calculate
  const stats = useMemo(() => {
    let correct = 0;
    for (let i = 0; i < typed.length; i++) {
      if (typed[i] === text[i]) correct++;
    }
    const elapsed = TEST_SECONDS - timeLeft || 1;
    const wpm = Math.round(correct / 5 / (elapsed / 60));
    const accuracy = typed.length
      ? Math.round((correct / typed.length) * 100)
      : 100;
    return { wpm, accuracy, correct };
  }, [typed, timeLeft, text]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-2xl bg-slate-600 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 text-center text-3xl font-black italic text-white">
          1 Minute Typing Test {day ? `(Day ${day})` : ""}
        </h2>

        <div className="border border-cyan-300/60 bg-slate-500/60 p-6">
          {/* top bar */}
          <div className="mb-4 flex items-center justify-between text-cyan-300">
            <span className="text-lg font-bold">
              0:{String(timeLeft).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 font-bold hover:text-white"
            >
              CLOSE <X size={18} />
            </button>
          </div>

          {!finished ? (
            <>
              {/* paragraph with live colouring */}
              <p className="max-h-56 overflow-y-auto font-mono text-xl leading-9 text-white">
                {text.split("").map((ch, i) => {
                  let cls = "text-slate-300";
                  if (i < typed.length) {
                    cls =
                      typed[i] === ch
                        ? "text-cyan-300"
                        : "bg-red-500/60 text-white";
                  } else if (i === typed.length) {
                    cls = "border-l-2 border-cyan-300 text-white";
                  }
                  return (
                    <span key={i} className={cls}>
                      {ch}
                    </span>
                  );
                })}
              </p>

              {/* typing box */}
              <textarea
                ref={inputRef}
                value={typed}
                onChange={handleChange}
                onPaste={(e) => e.preventDefault()}
                autoFocus
                spellCheck={false}
                placeholder="Yahan type karna start karo..."
                className="mt-5 h-56 w-full resize-none rounded-lg border-2 border-slate-400 bg-slate-700 p-4 font-mono text-2xl leading-10 text-white outline-none focus:border-cyan-300"
              />
            </>
          ) : (
            /* RESULT */
            <div className="py-10 text-center text-white">
              <div className="text-6xl font-black text-cyan-300">
                {stats.wpm} WPM
              </div>
              <div className="mt-3 text-2xl font-bold">
                Accuracy: {stats.accuracy}%
              </div>
              <div className="mx-auto mt-6 max-w-md rounded-lg border border-amber-300/60 bg-amber-400/20 px-4 py-3 text-base font-semibold text-amber-200">
                📸 Please share this screenshot with HR.
              </div>
              <button
                type="button"
                onClick={reset}
                className="mt-8 rounded-lg bg-orange-500 px-8 py-3 text-lg font-bold hover:bg-orange-600"
              >
                Try Again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
