import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "../App";
import { getMe } from "../api/auth";
import { getCourse } from "../api/courses";
import { importFile } from "../api/imports";
import { getCharacters, getReviseRound, getStudyCounts } from "../api/study";
import { renderWithProviders } from "../test/render";

vi.mock("../api/auth");
vi.mock("../api/courses");
vi.mock("../api/imports");
vi.mock("../api/study");

const FILE = new File(["excel"], "german.xlsx", {
  type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
});

describe("StudySection", () => {
  beforeEach(() => {
    localStorage.setItem("vocab.token", "test-token");
    vi.mocked(getMe).mockResolvedValue({
      id: 1,
      email: "sylwia@example.com",
      is_active: true,
      created_at: "2026-01-01T12:00:00Z",
    });
    vi.mocked(getCourse).mockResolvedValue({
      id: 1,
      name: "German B1",
      source_language: "de",
      target_language: "pl",
      created_at: "2026-01-01T12:00:00Z",
      updated_at: "2026-01-01T12:00:00Z",
    });
    vi.mocked(getStudyCounts).mockResolvedValue({
      due: 12,
      learn_new: 10,
      new_total: 40,
    });
  });

  it("links to revise and learn when there is something to study", async () => {
    renderWithProviders(<App />, { route: "/courses/1" });

    const revise = await screen.findByRole("link", { name: /Revise \(12\)/ });
    expect(revise).toHaveAttribute("href", "/courses/1/revise");
    const learn = screen.getByRole("link", { name: /Learn new \(10\)/ });
    expect(learn).toHaveAttribute("href", "/courses/1/learn");
    expect(learn).toHaveTextContent("40 new words in this course");
  });

  it("disables the buttons when there is nothing to study", async () => {
    vi.mocked(getStudyCounts).mockResolvedValue({
      due: 0,
      learn_new: 0,
      new_total: 0,
    });
    renderWithProviders(<App />, { route: "/courses/1" });

    expect(
      await screen.findByText("Nothing to revise right now"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No new words. Add some from Excel."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Revise/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Learn new/ }),
    ).not.toBeInTheDocument();
  });

  it("updates the counts after an import", async () => {
    vi.mocked(getStudyCounts)
      .mockResolvedValueOnce({ due: 0, learn_new: 0, new_total: 0 })
      .mockResolvedValue({ due: 0, learn_new: 3, new_total: 3 });
    vi.mocked(importFile).mockResolvedValue({
      added: 3,
      updated: 0,
      unchanged: 0,
      deactivated: 0,
      reactivated: 0,
      changes: [],
    });
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: "/courses/1" });

    expect(await screen.findByText(/Learn new \(0\)/)).toBeInTheDocument();
    await user.upload(screen.getByLabelText("Excel file (.xlsx)"), FILE);
    await user.click(screen.getByRole("button", { name: "Preview changes" }));
    await user.click(await screen.findByRole("button", { name: "Import" }));

    expect(
      await screen.findByRole("link", { name: /Learn new \(3\)/ }),
    ).toBeInTheDocument();
  });

  it("opens the revise screen from the course page", async () => {
    const user = userEvent.setup();
    vi.mocked(getReviseRound).mockResolvedValue([]);
    vi.mocked(getCharacters).mockResolvedValue([]);
    renderWithProviders(<App />, { route: "/courses/1" });

    await user.click(await screen.findByRole("link", { name: /Revise/ }));

    expect(
      await screen.findByText("Nothing to revise right now."),
    ).toBeInTheDocument();
  });
});
