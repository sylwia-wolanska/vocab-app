import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AnswerBox } from "./AnswerBox";

describe("AnswerBox", () => {
  it("inserts a special letter at the cursor", async () => {
    const user = userEvent.setup();
    render(<AnswerBox characters={["ã", "ç"]} onSubmit={vi.fn()} />);
    const input = screen.getByLabelText("Your answer");

    await user.type(input, "co");
    (input as HTMLInputElement).setSelectionRange(1, 1);
    await user.click(screen.getByRole("button", { name: "ã" }));

    expect(input).toHaveValue("cão");
  });

  it("submits the trimmed answer", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<AnswerBox characters={[]} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText("Your answer"), "  casa ");
    await user.click(screen.getByRole("button", { name: "Check" }));

    expect(onSubmit).toHaveBeenCalledWith("casa");
  });

  it("can't be checked while empty", () => {
    render(<AnswerBox characters={[]} onSubmit={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Check" })).toBeDisabled();
  });

  it("shows no letter row for a course without special letters", () => {
    render(<AnswerBox characters={[]} onSubmit={vi.fn()} />);

    expect(screen.queryByRole("group", { name: "Special letters" })).toBeNull();
  });
});
