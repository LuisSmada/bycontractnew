// Jours de rappel autorisés avant une échéance (0 = le jour J)
export const ALLOWED_REMINDER_OFFSETS = [90, 60, 30, 14, 7, 3, 1, 0];

export const formatReminderOffset = (offset: number): string =>
  offset === 0 ? "Jour J" : `J-${offset}`;

// Ajoute ou retire un jour; la liste reste triée du plus lointain au plus proche
export const toggleReminderOffset = (
  offsets: number[],
  offset: number,
): number[] =>
  (offsets.includes(offset)
    ? offsets.filter((o) => o !== offset)
    : [...offsets, offset]
  ).sort((a, b) => b - a);
