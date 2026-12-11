import { useRef, useState, type FormEvent } from "react";

type AnswerBoxProps = {
  characters: string[];
  onSubmit: (answer: string) => void;
  disabled?: boolean;
  label?: string;
};

export function AnswerBox({
  characters,
  onSubmit,
  disabled = false,
  label = "Your answer",
}: AnswerBoxProps) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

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
    const answer = value.trim();
    if (answer !== "") {
      onSubmit(answer);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <input
          ref={inputRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          disabled={disabled}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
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
              disabled={disabled}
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
        disabled={disabled || value.trim() === ""}
        className="w-full rounded-lg bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
      >
        Check
      </button>
    </form>
  );
}
