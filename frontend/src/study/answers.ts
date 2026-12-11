export function normalizeAnswer(text: string) {
  return text
    .normalize("NFC")
    .split(/\s+/)
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function acceptedAnswers(expected: string) {
  return expected
    .split("/")
    .map(normalizeAnswer)
    .filter((part) => part !== "");
}

export function isCorrect(answer: string, expected: string) {
  const given = normalizeAnswer(answer);
  return (
    given !== "" &&
    (given === normalizeAnswer(expected) ||
      acceptedAnswers(expected).includes(given))
  );
}
