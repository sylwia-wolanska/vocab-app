import { useEffect, useRef, useState, type FormEvent } from "react";

import { isCorrect } from "../study/answers";

const AUTO_SUBMIT_MS = 600;

type AnswerBoxProps = {
  characters: string[];
  onSubmit: (answer: string) => void;
  disabled?: boolean;
  label?: string;
  expected?: string;
  resetKey?: number;
};

export function AnswerBox({
  characters,
  onSubmit,
  disabled = false,
  label = "Your answer",
  expected,
  resetKey = 0,
}: AnswerBoxProps) {
  const [value, setValue] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [lastResetKey, setLastResetKey] = useState(resetKey);
  const inputRef = useRef<HTMLInputElement>(null);

  if (resetKey !== lastResetKey) {
    setLastResetKey(resetKey);
    setValue("");
    setSubmitted(false);
  }

  const locked = disabled || submitted;
  const matches = expected !== undefined && isCorrect(value, expected);

  function submit() {
    const answer = value.trim();
    if (answer === "" || locked) {
      return;
    }
    setSubmitted(true);
    onSubmit(answer);
  }

  useEffect(() => {
    if (!matches || locked) {
      return;
    }
    const timer = window.setTimeout(submit, AUTO_SUBMIT_MS);
    return () => window.clearTimeout(timer);
  });

  function insert(letter: string) {
    const input = inputRef.current;
    const start = input?.selectionStart ?? value.length;
    const end = input?.selectionEnd ?? value.length;
    setValue(value.slice(0, start) + letter + value.slice(end));
    requestAnimationFrame(() => {
      const caret = start + letter.length;
      input?.focus();
      input?.setSelectionRange(caret, caret);
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <input
          ref={inputRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          readOnly={locked}
          autoFocus
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={`mt-1 w-full rounded-lg border px-3 py-2 text-base ${
            matches
              ? "border-green-500 bg-green-50 text-green-900"
              : "border-gray-300"
          }`}
        />
      </label>
      {characters.length > 0 && (
        <div
          role="group"
          aria-label="Special letters"
          className="flex flex-wrap gap-2"
        >
          {characters.map((letter) => (
            <button
              key={letter}
              type="button"
              disabled={locked}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => insert(letter)}
              className="min-w-10 rounded-lg border border-gray-300 bg-white px-3 py-2 text-base"
            >
              {letter}
            </button>
          ))}
        </div>
      )}
      <button
        type="submit"
        disabled={locked || value.trim() === ""}
        className="w-full rounded-lg bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
      >
        Check
      </button>
    </form>
  );
}
