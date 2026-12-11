import unicodedata


def normalize_answer(text: str) -> str:
    composed = unicodedata.normalize("NFC", text)
    return " ".join(composed.split()).lower()


def accepted_answers(expected: str) -> list[str]:
    parts = (normalize_answer(part) for part in expected.split("/"))
    return [part for part in parts if part]


def is_correct(answer: str, expected: str) -> bool:
    given = normalize_answer(answer)
    return given == normalize_answer(expected) or given in accepted_answers(expected)
