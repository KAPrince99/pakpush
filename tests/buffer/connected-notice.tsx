import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BufferConnectedNotice } from "@/features/buffer/components/buffer-connected-notice";

describe("BufferConnectedNotice", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("portals the saved modal into document.body with app blue check", () => {
    render(
      <BufferConnectedNotice
        message="Draft saved."
        tone="app"
        onDone={vi.fn()}
      />,
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText("Draft saved.")).toBeInTheDocument();
    expect(document.body.contains(dialog.parentElement)).toBe(true);
    expect(dialog.querySelector("svg")).toHaveClass("text-accent");
  });

  it("keeps Buffer tone green", () => {
    render(
      <BufferConnectedNotice
        message="Buffer is connected."
        tone="buffer"
        onDone={vi.fn()}
      />,
    );

    expect(screen.getByRole("dialog").querySelector("svg")).toHaveClass(
      "text-emerald-600",
    );
  });

  it("auto-dismisses after two seconds", () => {
    vi.useFakeTimers();
    const onDone = vi.fn();

    render(<BufferConnectedNotice message="Draft saved." onDone={onDone} />);

    expect(onDone).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
