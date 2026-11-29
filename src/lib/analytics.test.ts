import { describe, expect, it } from "vitest";
import { shouldTrack } from "./analytics";

describe("shouldTrack", () => {
  it("tracks production builds on the deployed host", () => {
    expect(shouldTrack("doroboty-ai-candidate-project-contribution.vercel.app", true)).toBe(true);
  });

  it("never tracks development builds", () => {
    expect(shouldTrack("doroboty-ai-candidate-project-contribution.vercel.app", false)).toBe(false);
  });

  it("never tracks local or test hosts, so browser journeys send nothing", () => {
    for (const host of ["127.0.0.1", "localhost", "[::1]", "app.localhost", "app.test"]) {
      expect(shouldTrack(host, true)).toBe(false);
    }
  });
});
