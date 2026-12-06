// Jours de rappel autorisés avant une échéance (0 = le jour J)
export const ALLOWED_REMINDER_OFFSETS = [90, 60, 30, 14, 7, 3, 1, 0];

// Valeur par défaut du backend: six rappels par échéance
export const DEFAULT_REMINDER_OFFSETS = [60, 30, 14, 7, 1, 0];

// Réactiver les e-mails exige au moins un jour de rappel (sinon 400, rien n'est
// modifié): on renvoie les jours conservés, ou ceux par défaut si la liste est vide.
// Désactiver ne demande aucun jour.
export const buildEmailToggleRequest = (
  enabled: boolean,
  currentOffsets: number[],
): { emailNotifications: boolean; reminderOffsetsDays?: number[] } =>
  enabled
    ? {
        emailNotifications: true,
        reminderOffsetsDays:
          currentOffsets.length > 0
            ? [...new Set(currentOffsets)].sort((a, b) => b - a)
            : DEFAULT_REMINDER_OFFSETS,
      }
    : { emailNotifications: false };

export const isDefaultReminderOffsets = (offsets: number[]): boolean =>
  offsets.length === DEFAULT_REMINDER_OFFSETS.length &&
  DEFAULT_REMINDER_OFFSETS.every((offset) => offsets.includes(offset));

// Volume d'emails que l'utilisateur recevra par échéance
export const describeReminderVolume = (count: number): string =>
  `Vous recevrez jusqu'à ${count} email${count > 1 ? "s" : ""} par échéance, plus un email si un préavis est dépassé.`;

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
