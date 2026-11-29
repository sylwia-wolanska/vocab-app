import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "../App";
import { getMe } from "../api/auth";
import { createCourse, listCourses } from "../api/courses";
import { ApiError } from "../api/errors";
import { renderWithProviders } from "../test/render";

vi.mock("../api/auth");
vi.mock("../api/courses");

const GERMAN = {
  id: 1,
  name: "German B1",
  source_language: "de",
  target_language: "pl",
  created_at: "2026-01-01T12:00:00Z",
  updated_at: "2026-01-01T12:00:00Z",
};

describe("CoursesPage", () => {
  beforeEach(() => {
    localStorage.setItem("vocab.token", "test-token");
    vi.mocked(getMe).mockResolvedValue({
      id: 1,
      email: "sylwia@example.com",
      is_active: true,
      created_at: "2026-01-01T12:00:00Z",
    });
    vi.mocked(listCourses).mockResolvedValue([]);
  });

  it("shows a message when there are no courses", async () => {
    renderWithProviders(<App />);
    expect(
      await screen.findByText("You have no courses yet."),
    ).toBeInTheDocument();
  });

  it("lists courses with links to them", async () => {
    vi.mocked(listCourses).mockResolvedValue([GERMAN]);
    renderWithProviders(<App />);
    const link = await screen.findByRole("link", { name: /German B1/ });
    expect(link).toHaveAttribute("href", "/courses/1");
    expect(link).toHaveTextContent("de → pl");
  });

  it("shows an error when the courses cannot be loaded", async () => {
    vi.mocked(listCourses).mockRejectedValue(
      new ApiError("Could not load your courses", 500),
    );
    renderWithProviders(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load your courses",
    );
  });

  it("shows the logged-in user in the header", async () => {
    renderWithProviders(<App />);
    expect(await screen.findByText("sylwia@example.com")).toBeInTheDocument();
  });

  it("logs out and returns to the login page", async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />);
    await user.click(await screen.findByRole("button", { name: "Log out" }));
    expect(
      await screen.findByRole("heading", { name: "Log in" }),
    ).toBeInTheDocument();
    expect(localStorage.getItem("vocab.token")).toBeNull();
  });

  it("creates a course and shows it in the list", async () => {
    vi.mocked(listCourses)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([GERMAN]);
    vi.mocked(createCourse).mockResolvedValue(GERMAN);
    const user = userEvent.setup();
    renderWithProviders(<App />);

    await user.type(await screen.findByLabelText("Course name"), "German B1");
    await user.type(screen.getByLabelText("Word language"), "de");
    await user.type(screen.getByLabelText("Translation language"), "pl");
    await user.click(screen.getByRole("button", { name: "Create course" }));

    expect(
      await screen.findByRole("link", { name: /German B1/ }),
    ).toBeInTheDocument();
    expect(createCourse).toHaveBeenCalledWith({
      name: "German B1",
      source_language: "de",
      target_language: "pl",
    });
    expect(screen.getByLabelText("Course name")).toHaveValue("");
  });

  it("shows an error when the name is already used", async () => {
    vi.mocked(createCourse).mockRejectedValue(
      new ApiError("You already have a course with this name", 409),
    );
    const user = userEvent.setup();
    renderWithProviders(<App />);

    await user.type(await screen.findByLabelText("Course name"), "German B1");
    await user.type(screen.getByLabelText("Word language"), "de");
    await user.type(screen.getByLabelText("Translation language"), "pl");
    await user.click(screen.getByRole("button", { name: "Create course" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You already have a course with this name",
    );
    expect(screen.getByLabelText("Course name")).toHaveValue("German B1");
  });
});
