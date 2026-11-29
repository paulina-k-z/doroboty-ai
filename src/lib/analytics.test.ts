import { describe, expect, it } from "vitest";
import { isPrivateRoute, shouldTrack } from "./analytics";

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

describe("isPrivateRoute", () => {
  it("marks workspace, person picker and application form as private", () => {
    for (const path of ["/app", "/app/profil", "/auth/sign-in", "/aplikuj/ai-product-manager"]) {
      expect(isPrivateRoute(path)).toBe(true);
    }
  });

  it("keeps public pages capturable", () => {
    for (const path of ["/", "/oferty", "/oferty/ai-product-manager", "/firmy/x", "/application"]) {
      expect(isPrivateRoute(path)).toBe(false);
    }
  });
});
