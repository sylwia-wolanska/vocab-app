import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "../App";
import { getMe } from "../api/auth";
import { getCourse } from "../api/courses";
import { ApiError } from "../api/errors";
import { importFile } from "../api/imports";
import { getStudyCounts } from "../api/study";
import { renderWithProviders } from "../test/render";

vi.mock("../api/auth");
vi.mock("../api/courses");
vi.mock("../api/imports");
vi.mock("../api/study");

const FILE = new File(["excel"], "german.xlsx", {
  type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
});

const SUMMARY = {
  added: 3,
  updated: 1,
  unchanged: 10,
  deactivated: 0,
  reactivated: 0,
  changes: [],
};

describe("ImportSection", () => {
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
    vi.mocked(importFile).mockResolvedValue(SUMMARY);
    vi.mocked(getStudyCounts).mockResolvedValue({
      due: 0,
      learn_new: 0,
      new_total: 0,
    });
  });

  async function chooseFileAndPreview() {
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: "/courses/1" });
    await user.upload(await screen.findByLabelText("Excel file (.xlsx)"), FILE);
    await user.click(screen.getByRole("button", { name: "Preview changes" }));
    return user;
  }

  it("previews the changes and imports after confirming", async () => {
    const user = await chooseFileAndPreview();

    expect(
      await screen.findByText("Changes in german.xlsx"),
    ).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(importFile).toHaveBeenLastCalledWith(1, FILE, { dryRun: true });

    await user.click(screen.getByRole("button", { name: "Import" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Import finished",
    );
    expect(importFile).toHaveBeenLastCalledWith(1, FILE, { dryRun: false });
    expect(importFile).toHaveBeenCalledTimes(2);
  });

  it("saves nothing when the preview is cancelled", async () => {
    const user = await chooseFileAndPreview();

    await user.click(await screen.findByRole("button", { name: "Cancel" }));

    expect(
      screen.queryByText("Changes in german.xlsx"),
    ).not.toBeInTheDocument();
    expect(importFile).toHaveBeenCalledTimes(1);
  });

  it("lists the row errors of an invalid file", async () => {
    vi.mocked(importFile).mockRejectedValue(
      new ApiError(
        "The file has errors. Fix them in Excel and upload it again.",
        422,
        ["Row 3: Translation is required", "Row 7: ID must be a whole number"],
      ),
    );
    await chooseFileAndPreview();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("The file has errors");
    expect(alert).toHaveTextContent("Row 3: Translation is required");
    expect(alert).toHaveTextContent("Row 7: ID must be a whole number");
    expect(
      screen.queryByRole("button", { name: "Import" }),
    ).not.toBeInTheDocument();
  });

  it("lists the rows that change in the preview", async () => {
    vi.mocked(importFile).mockResolvedValue({
      ...SUMMARY,
      changes: [
        {
          kind: "updated" as const,
          excel_id: 4,
          before: {
            word: "der Hund",
            translation: "the dog",
            description: null,
          },
          after: {
            word: "der Hund",
            translation: "the hound",
            description: null,
          },
        },
        {
          kind: "deactivated" as const,
          excel_id: 9,
          before: {
            word: "die Katze",
            translation: "the cat",
            description: null,
          },
          after: null,
        },
      ],
    });
    await chooseFileAndPreview();

    expect(
      await screen.findByText("Show the 2 changed rows"),
    ).toBeInTheDocument();
    expect(screen.getByText("der Hund – the hound")).toBeInTheDocument();
    expect(screen.getByText("die Katze – the cat")).toBeInTheDocument();
  });
});
