import { describe, expect, it } from "vitest";
import {
  buildEmailToggleRequest,
  describeReminderVolume,
  formatReminderOffset,
  isDefaultReminderOffsets,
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

  it("reconnaît les jours par défaut, quel que soit l'ordre", () => {
    expect(isDefaultReminderOffsets([0, 1, 7, 14, 30, 60])).toBe(true);
    expect(isDefaultReminderOffsets([60, 30])).toBe(false);
  });

  it("annonce le volume d'emails par échéance", () => {
    expect(describeReminderVolume(6)).toContain("6 emails");
    expect(describeReminderVolume(1)).toContain("1 email ");
  });

  it("réactive les e-mails avec au moins un jour de rappel", () => {
    expect(buildEmailToggleRequest(true, [])).toEqual({
      emailNotifications: true,
      reminderOffsetsDays: [60, 30, 14, 7, 1, 0],
    });
    expect(buildEmailToggleRequest(true, [7, 30])).toEqual({
      emailNotifications: true,
      reminderOffsetsDays: [30, 7],
    });
  });

  it("désactive les e-mails sans envoyer de jours", () => {
    expect(buildEmailToggleRequest(false, [30, 7])).toEqual({
      emailNotifications: false,
    });
  });
});
