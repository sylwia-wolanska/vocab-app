import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "../App";
import { getMe } from "../api/auth";
import {
  getCharacters,
  getReviseRound,
  submitReviseAnswer,
} from "../api/study";
import { renderWithProviders } from "../test/render";

vi.mock("../api/auth");
vi.mock("../api/study");

const DOG = { id: 7, word: "der Hund", translation: "pies", description: null };
const CAT = {
  id: 8,
  word: "die Katze",
  translation: "kot",
  description: "animal",
};

function inDays(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

describe("RevisePage", () => {
  beforeEach(() => {
    localStorage.setItem("vocab.token", "test-token");
    vi.mocked(getMe).mockResolvedValue({
      id: 1,
      email: "sylwia@example.com",
      is_active: true,
      created_at: "2026-01-01T12:00:00Z",
    });
    vi.mocked(getCharacters).mockResolvedValue([]);
  });

  it("goes through the due words and counts the correct ones", async () => {
    const user = userEvent.setup();
    vi.mocked(getReviseRound).mockResolvedValue([DOG, CAT]);
    vi.mocked(submitReviseAnswer)
      .mockResolvedValueOnce({
        correct: true,
        card: DOG,
        step: 3,
        due_at: inDays(3),
      })
      .mockResolvedValueOnce({
        correct: false,
        card: CAT,
        step: 0,
        due_at: inDays(0.5),
      });
    renderWithProviders(<App />, { route: "/courses/1/revise" });

    expect(await screen.findByText("pies")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Your answer"), "der Hund");
    await user.click(screen.getByRole("button", { name: "Check" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Correct!Next review in 3 days",
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByText("animal")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Your answer"), "die Kaze");
    await user.click(screen.getByRole("button", { name: "Check" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Not quite. The answer is die Katze.",
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByText("1 of 2 correct.")).toBeInTheDocument();
    expect(submitReviseAnswer).toHaveBeenNthCalledWith(1, 1, 7, "der Hund");
    expect(submitReviseAnswer).toHaveBeenNthCalledWith(2, 1, 8, "die Kaze");
  });

  it("says when there is nothing to revise", async () => {
    vi.mocked(getReviseRound).mockResolvedValue([]);
    renderWithProviders(<App />, { route: "/courses/1/revise" });

    expect(
      await screen.findByText("Nothing to revise right now."),
    ).toBeInTheDocument();
  });

  it("moves on by itself after a correct answer", async () => {
    const user = userEvent.setup();
    vi.mocked(getReviseRound).mockResolvedValue([DOG, CAT]);
    vi.mocked(submitReviseAnswer).mockResolvedValueOnce({
      correct: true,
      card: DOG,
      step: 3,
      due_at: inDays(3),
    });
    renderWithProviders(<App />, { route: "/courses/1/revise" });

    await user.type(await screen.findByLabelText("Your answer"), "der Hund");

    expect(
      await screen.findByText("animal", {}, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Your answer")).toHaveValue("");
  });
});
