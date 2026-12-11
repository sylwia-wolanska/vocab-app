import { render, screen, waitFor } from "@testing-library/react";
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

  it("turns green and submits by itself when the answer is right", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <AnswerBox
        characters={[]}
        expected="das Auto / der Wagen"
        onSubmit={onSubmit}
      />,
    );
    const input = screen.getByLabelText("Your answer");

    await user.type(input, "der Wagen");

    expect(input).toHaveClass("bg-green-50");
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith("der Wagen"));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("doesn't submit a wrong answer by itself", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <AnswerBox characters={[]} expected="der Wagen" onSubmit={onSubmit} />,
    );

    await user.type(screen.getByLabelText("Your answer"), "der Wage");
    await new Promise((resolve) => setTimeout(resolve, 700));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("clears itself for the next word", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <AnswerBox characters={[]} resetKey={0} onSubmit={vi.fn()} />,
    );
    await user.type(screen.getByLabelText("Your answer"), "casa");

    rerender(<AnswerBox characters={[]} resetKey={1} onSubmit={vi.fn()} />);

    expect(screen.getByLabelText("Your answer")).toHaveValue("");
  });
});
