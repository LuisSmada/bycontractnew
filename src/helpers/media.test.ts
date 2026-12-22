import { describe, expect, it } from "vitest";
import { getMediaUrl } from "./media";

const BASE = "https://api.example.com/api/v1";

describe("getMediaUrl", () => {
  it("utilise l'url renvoyée par le back", () => {
    expect(
      getMediaUrl({ s3Key: "a/b.png", url: "https://cdn/x.png" }, BASE),
    ).toBe("https://cdn/x.png");
  });

  it("reconstruit l'adresse depuis s3Key, sans doubler /api/v1", () => {
    expect(getMediaUrl({ s3Key: "a b/c.png" }, BASE)).toBe(
      "https://api.example.com/api/v1/media/view?key=a%20b%2Fc.png",
    );
  });

  it("accepte l'ancien champ key", () => {
    expect(getMediaUrl({ s3Key: undefined as never, key: "k.png" }, BASE)).toBe(
      `${BASE}/media/view?key=k.png`,
    );
  });
});
