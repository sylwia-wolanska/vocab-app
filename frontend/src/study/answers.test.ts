import { describe, expect, it } from "vitest";

import { isCorrect } from "./answers";

const DECOMPOSED_MUEDE = "mu\u0308de";

describe("isCorrect", () => {
  it.each([
    ["der Hund", "der Hund"],
    ["  der   Hund ", "der Hund"],
    ["DER HUND", "der Hund"],
    ["der\tHund", "der Hund"],
    ["der\u00a0Hund", "der Hund"],
    ["müde", DECOMPOSED_MUEDE],
    ["der Hund", "  der Hund  "],
    ["das Auto", "das Auto / der Wagen"],
    ["der Wagen", "das Auto / der Wagen"],
    ["  DER   wagen ", "das Auto / der Wagen"],
    ["das Auto / der Wagen", "das Auto / der Wagen"],
  ])("accepts %j for %j", (answer, expected) => {
    expect(isCorrect(answer, expected)).toBe(true);
  });

  it.each([
    ["der Hunt", "der Hund"],
    ["mude", "müde"],
    ["strasse", "Straße"],
    ["derHund", "der Hund"],
    ["", "der Hund"],
    ["das", "das Auto / der Wagen"],
    ["Wagen", "das Auto / der Wagen"],
    ["", "das Auto /"],
  ])("rejects %j for %j", (answer, expected) => {
    expect(isCorrect(answer, expected)).toBe(false);
  });
});
