import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useIsMobile } from "./use-mobile";

afterEach(() => { cleanup(); });

describe("mobile hook React module imports", () => {
  it("runs the imported React hooks at a mobile width", () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 545 });
    const { result } = renderHook(useIsMobile);
    expect(result.current).toBe(true);
  });
  it("runs the imported React hooks at a desktop width", () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1280 });
    const { result } = renderHook(useIsMobile);
    expect(result.current).toBe(false);
  });
});