import { describe, expect, it } from "vitest";
import {
  formatReminderOffset,
  toggleReminderOffset,
} from "./notificationPreferences";

describe("notificationPreferences", () => {
  it("libelle le jour J et les jours avant l'échéance", () => {
    expect(formatReminderOffset(0)).toBe("Jour J");
    expect(formatReminderOffset(30)).toBe("J-30");
  });

  it("ajoute et retire un jour en gardant l'ordre décroissant", () => {
    expect(toggleReminderOffset([30, 7], 14)).toEqual([30, 14, 7]);
    expect(toggleReminderOffset([30, 14, 7], 14)).toEqual([30, 7]);
    expect(toggleReminderOffset([7], 0)).toEqual([7, 0]);
  });
});
