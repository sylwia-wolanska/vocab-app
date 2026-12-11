import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "../App";
import { getMe } from "../api/auth";
import {
  getCharacters,
  getLearnRound,
  markKnown,
  submitLearnAnswer,
} from "../api/study";
import { renderWithProviders } from "../test/render";

vi.mock("../api/auth");
vi.mock("../api/study");

const DOG = { id: 7, word: "der Hund", translation: "pies", description: null };

const ROUND = {
  cards: [DOG],
  exercises: [
    {
      card_id: 7,
      exercise: "choose_translation" as const,
      prompt: "der Hund",
      description: null,
      options: ["kot", "pies"],
      answer: "pies",
    },
    {
      card_id: 7,
      exercise: "type_word" as const,
      prompt: "pies",
      description: null,
      options: [],
      answer: "der Hund",
    },
  ],
};

function result(correct: boolean, learned: boolean) {
  return { correct, learned, card: DOG, due_at: null };
}

describe("LearnPage", () => {
  beforeEach(() => {
    localStorage.setItem("vocab.token", "test-token");
    vi.mocked(getMe).mockResolvedValue({
      id: 1,
      email: "sylwia@example.com",
      is_active: true,
      created_at: "2026-01-01T12:00:00Z",
    });
    vi.mocked(getLearnRound).mockResolvedValue(ROUND);
    vi.mocked(getCharacters).mockResolvedValue(["ü"]);
  });

  it("shows a new word on a flashcard before its first exercise", async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: "/courses/1/learn" });

    expect(await screen.findByText("New word")).toBeInTheDocument();
    expect(screen.getByText("der Hund")).toBeInTheDocument();
    expect(screen.getByText("pies")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Got it" }));

    expect(screen.getByText("What does this mean?")).toBeInTheDocument();
  });

  it("goes through the round and counts the learned word", async () => {
    const user = userEvent.setup();
    vi.mocked(submitLearnAnswer)
      .mockResolvedValueOnce(result(true, false))
      .mockResolvedValueOnce(result(true, true));
    renderWithProviders(<App />, { route: "/courses/1/learn" });

    await user.click(await screen.findByRole("button", { name: "Got it" }));
    await user.click(screen.getByRole("button", { name: "pies" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Correct!");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    await user.type(screen.getByLabelText("Your answer"), "der Hund");
    await user.click(screen.getByRole("button", { name: "Check" }));
    await user.click(await screen.findByRole("button", { name: "Continue" }));

    expect(
      screen.getByRole("heading", { name: "Round finished" }),
    ).toBeInTheDocument();
    expect(screen.getByText("You learned 1 new word.")).toBeInTheDocument();
    expect(submitLearnAnswer).toHaveBeenNthCalledWith(
      1,
      1,
      7,
      "choose_translation",
      "pies",
    );
    expect(submitLearnAnswer).toHaveBeenNthCalledWith(
      2,
      1,
      7,
      "type_word",
      "der Hund",
    );
  });

  it("brings a wrong answer back later in the round", async () => {
    const user = userEvent.setup();
    vi.mocked(submitLearnAnswer)
      .mockResolvedValueOnce(result(false, false))
      .mockResolvedValueOnce(result(true, false));
    renderWithProviders(<App />, { route: "/courses/1/learn" });

    await user.click(await screen.findByRole("button", { name: "Got it" }));
    await user.click(screen.getByRole("button", { name: "kot" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Not quite. The answer is pies",
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));

    await user.type(screen.getByLabelText("Your answer"), "der Hund");
    await user.click(screen.getByRole("button", { name: "Check" }));
    await user.click(await screen.findByRole("button", { name: "Continue" }));

    expect(screen.getByText("What does this mean?")).toBeInTheDocument();
    expect(screen.getByText("3 of 3")).toBeInTheDocument();
  });

  it("skips the exercises of a word marked as known", async () => {
    const user = userEvent.setup();
    vi.mocked(markKnown).mockResolvedValue({
      card: DOG,
      due_at: "2026-12-25T12:00:00Z",
    });
    renderWithProviders(<App />, { route: "/courses/1/learn" });

    await user.click(
      await screen.findByRole("button", { name: "I already know this" }),
    );

    expect(
      await screen.findByRole("heading", { name: "Round finished" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/marked as known/)).toBeInTheDocument();
    expect(markKnown).toHaveBeenCalledWith(1, 7);
    expect(submitLearnAnswer).not.toHaveBeenCalled();
  });
});
