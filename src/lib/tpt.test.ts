import { describe, expect, it, vi } from "vitest";

// tpt.ts uses Next.js caching, which only works inside Next.
vi.mock("next/cache", () => ({ cacheLife: () => {} }));
const { findCoverImage, getCoverImage } = await import("./tpt");

describe("findCoverImage", () => {
  it("finds the og:image on TPT's image server", () => {
    const html = '<meta property="og:image" content="https://ecdn.teacherspayteachers.com/thumbitem/cover.jpg">';
    expect(findCoverImage(html)).toBe("https://ecdn.teacherspayteachers.com/thumbitem/cover.jpg");
  });

  it("accepts the content attribute first", () => {
    const html = '<meta content="https://ecdn.teacherspayteachers.com/thumbitem/a.png" property="og:image" />';
    expect(findCoverImage(html)).toBe("https://ecdn.teacherspayteachers.com/thumbitem/a.png");
  });

  it("refuses images from other sites or without https", () => {
    expect(findCoverImage('<meta property="og:image" content="https://evil.example.com/a.jpg">')).toBeNull();
    expect(findCoverImage('<meta property="og:image" content="http://ecdn.teacherspayteachers.com/a.jpg">')).toBeNull();
  });

  it("returns null when there's no image", () => {
    expect(findCoverImage("<html><head></head></html>")).toBeNull();
  });
});

describe("getCoverImage", () => {
  it("never fetches pages outside TPT", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    expect(await getCoverImage("https://example.com/product")).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
