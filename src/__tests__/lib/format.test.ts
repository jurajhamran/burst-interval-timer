import { describe, expect, it } from "vitest";
import { formatDurationLong } from "@/lib/format";

describe("formatDurationLong", () => {
  it("shows minutes and seconds under an hour", () => {
    expect(formatDurationLong(0)).toBe("0:00");
    expect(formatDurationLong(59)).toBe("0:59");
    expect(formatDurationLong(9 * 60 + 30)).toBe("9:30");
    expect(formatDurationLong(59 * 60 + 59)).toBe("59:59");
  });

  it("shows hours and minutes once the duration reaches an hour", () => {
    expect(formatDurationLong(3600)).toBe("1h");
    expect(formatDurationLong(94 * 60 + 30)).toBe("1h 34m");
    expect(formatDurationLong(2 * 3600 + 5 * 60 + 7)).toBe("2h 5m");
  });

  it("rounds to whole seconds and never goes negative", () => {
    expect(formatDurationLong(90.4)).toBe("1:30");
    expect(formatDurationLong(90.6)).toBe("1:31");
    expect(formatDurationLong(-5)).toBe("0:00");
  });
});
