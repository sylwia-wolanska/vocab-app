import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "../App";
import { getMe } from "../api/auth";
import { getCourse, listCourses } from "../api/courses";
import { ApiError } from "../api/errors";
import { getStudyCounts } from "../api/study";
import { renderWithProviders } from "../test/render";

vi.mock("../api/auth");
vi.mock("../api/courses");
vi.mock("../api/study");

const GERMAN = {
  id: 1,
  name: "German B1",
  source_language: "de",
  target_language: "pl",
  created_at: "2026-01-01T12:00:00Z",
  updated_at: "2026-01-01T12:00:00Z",
};

describe("CoursePage", () => {
  beforeEach(() => {
    localStorage.setItem("vocab.token", "test-token");
    vi.mocked(getMe).mockResolvedValue({
      id: 1,
      email: "sylwia@example.com",
      is_active: true,
      created_at: "2026-01-01T12:00:00Z",
    });
    vi.mocked(getCourse).mockResolvedValue(GERMAN);
    vi.mocked(listCourses).mockResolvedValue([GERMAN]);
    vi.mocked(getStudyCounts).mockResolvedValue({
      due: 0,
      learn_new: 0,
      new_total: 0,
    });
  });

  it("shows the course name and languages", async () => {
    renderWithProviders(<App />, { route: "/courses/1" });
    expect(
      await screen.findByRole("heading", { name: "German B1" }),
    ).toBeInTheDocument();
    expect(screen.getByText("de → pl")).toBeInTheDocument();
    expect(getCourse).toHaveBeenCalledWith(1);
  });

  it("shows an error for a course that is not found", async () => {
    vi.mocked(getCourse).mockRejectedValue(
      new ApiError("This course does not exist", 404),
    );
    renderWithProviders(<App />, { route: "/courses/99" });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This course does not exist",
    );
  });

  it("does not call the API for an invalid id", async () => {
    renderWithProviders(<App />, { route: "/courses/abc" });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This course does not exist",
    );
    expect(getCourse).not.toHaveBeenCalled();
  });

  it("goes back to the course list", async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: "/courses/1" });
    await user.click(await screen.findByRole("link", { name: "← My courses" }));
    expect(
      await screen.findByRole("heading", { name: "My courses" }),
    ).toBeInTheDocument();
  });
});
