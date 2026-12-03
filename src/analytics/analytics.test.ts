import { describe, expect, it } from "vitest";
import { dataAgeBucket, sanitizeQuery } from "./events";
import { analyticsEnabled, track } from "./track";

const NOW = Date.parse("2026-11-14T12:00:00+02:00");

describe("analytics helpers", () => {
  it("buckets how old the tournament data was", () => {
    expect(dataAgeBucket("2026-11-14T08:00:00+02:00", NOW)).toBe("lt24h");
    expect(dataAgeBucket("2026-11-12T12:00:00+02:00", NOW)).toBe("1-3d");
    expect(dataAgeBucket("2026-11-09T12:00:00+02:00", NOW)).toBe("3-7d");
    expect(dataAgeBucket("2026-11-01T12:00:00+02:00", NOW)).toBe("gt7d");
    expect(dataAgeBucket(undefined, NOW)).toBeNull();
  });

  it("trims and lower-cases search queries before they could leave the device", () => {
    expect(sanitizeQuery("  FNCS   Cash  Cup ")).toBe("fncs cash cup");
    expect(sanitizeQuery("x".repeat(80))).toHaveLength(40);
  });

  it("is off without a collector URL, and tracking is then a silent no-op", () => {
    expect(analyticsEnabled()).toBe(false);
    expect(() => track("read_more", {})).not.toThrow();
  });
});
