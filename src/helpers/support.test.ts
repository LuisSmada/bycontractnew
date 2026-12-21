import { describe, expect, it } from "vitest";
import {
  buildSupportMailto,
  MAX_SUPPORT_MESSAGE_LENGTH,
  SUPPORT_EMAIL,
} from "./support";

const input = {
  category: "bug" as const,
  message: "Le PDF ne se télécharge pas",
  userName: "Jules Martin",
  userEmail: "jules@example.com",
  pagePath: "/fr/contracts",
};

describe("buildSupportMailto", () => {
  it("adresse le message au support avec un objet préfixé et le contexte du compte", () => {
    const url = buildSupportMailto(input);
    const [recipient, query] = url.replace("mailto:", "").split("?");
    const params = new URLSearchParams(query);

    expect(recipient).toBe(SUPPORT_EMAIL);
    expect(params.get("subject")).toBe("[BYCONTRACT] Un problème technique");
    expect(params.get("body")).toContain("Le PDF ne se télécharge pas");
    expect(params.get("body")).toContain("jules@example.com");
    expect(params.get("body")).toContain("/fr/contracts");
  });

  it("encode les caractères spéciaux et tronque un message trop long", () => {
    const url = buildSupportMailto({
      ...input,
      message: "a&b=c ?" + "x".repeat(MAX_SUPPORT_MESSAGE_LENGTH),
    });
    const body = new URLSearchParams(url.split("?")[1]).get("body") ?? "";

    expect(url.split("?")).toHaveLength(2);
    expect(body.startsWith("a&b=c ?")).toBe(true);
    expect(body.split("\r\n")[0]).toHaveLength(MAX_SUPPORT_MESSAGE_LENGTH);
  });
});
