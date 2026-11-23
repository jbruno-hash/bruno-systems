import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import Popup from "./Popup";

afterEach(cleanup);

describe("Popup (S3-13)", () => {
  function show(extra: Partial<Parameters<typeof Popup>[0]> = {}) {
    const onSave = vi.fn();
    const onCancel = vi.fn();
    render(
      <Popup title="Credit total" onSave={onSave} onCancel={onCancel} {...extra}>
        <p>Form goes here</p>
      </Popup>,
    );
    return { onSave, onCancel };
  }

  test("shows the title, the form, and Save and Cancel", () => {
    show();
    const dialog = screen.getByRole("dialog", { name: "Credit total" });
    expect(dialog.textContent).toContain("Form goes here");
    expect(screen.getByRole("button", { name: "Save" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDefined();
  });

  test("Save and Cancel call back", () => {
    const { onSave, onCancel } = show();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  test("Escape means Cancel", () => {
    const { onCancel } = show();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  test("shows problems with their buttons", () => {
    const onAction = vi.fn();
    show({
      problems: [{ text: "You've picked 12 credits; your target is 15.", tone: "warn", actions: [{ label: "Keep these courses", kind: "accept", id: "credits" }] }],
      onAction,
    });
    expect(screen.getByRole("alert").textContent).toContain("You've picked 12 credits; your target is 15.");
    fireEvent.click(screen.getByRole("button", { name: "Keep these courses" }));
    expect(onAction).toHaveBeenCalledWith({ label: "Keep these courses", kind: "accept", id: "credits" });
  });
});
