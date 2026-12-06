"use client";

import { FC } from "react";
import { Switch } from "@/components/ui/switch";
import { Spinner } from "@/components/ui/spinner";
import {
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} from "@/src/store/api/usersApiSlice";
import {
  ALLOWED_REMINDER_OFFSETS,
  buildEmailToggleRequest,
  DEFAULT_REMINDER_OFFSETS,
  describeReminderVolume,
  formatReminderOffset,
  isDefaultReminderOffsets,
  toggleReminderOffset,
} from "@/src/helpers/notificationPreferences";
import { INotificationPreferences } from "@/src/types/apiResponseType";
import {
  operationSuccess,
  operationWarning,
} from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { EmailNotificationsToggle } from "./EmailNotificationsToggle";

interface INotificationPreferencesSection {
  userId: string;
}

export const NotificationPreferencesSection: FC<
  INotificationPreferencesSection
> = ({ userId }) => {
  const {
    data: preferences,
    isLoading,
    isError,
  } = useGetNotificationPreferencesQuery();
  const [updatePreferences, { isLoading: isUpdating }] =
    useUpdateNotificationPreferencesMutation();

  // Si les préférences détaillées ne sont pas disponibles, on garde l'interrupteur simple
  if (isError) {
    return <EmailNotificationsToggle userId={userId} />;
  }

  const save = async (
    patch: Partial<INotificationPreferences>,
    message: string,
  ) => {
    try {
      await updatePreferences(patch).unwrap();
      operationSuccess(message);
    } catch (e) {
      responseErrorApi(e);
    }
  };

  const handleToggleOffset = (offset: number) => {
    if (!preferences) {
      return;
    }
    const next = toggleReminderOffset(preferences.reminderOffsetsDays, offset);
    if (next.length === 0) {
      operationWarning(
        "Conservez au moins un jour de rappel, ou désactivez les rappels par email.",
      );
      return;
    }
    save({ reminderOffsetsDays: next }, "Jours de rappel mis à jour.");
  };

  // Les préférences restent modifiables en lecture seule (abonnement inactif)
  const isDisabled = isLoading || isUpdating || !preferences;

  return (
    <div className="mt-10 pt-6 border-t border-ui-separator/60 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-ui-text">
            Rappels d&apos;échéance
          </h3>
          <p className="text-xs text-ui-textSubtle mt-1">
            Recevez un email avant les préavis, reconductions et expirations de
            vos contrats.
          </p>
        </div>
        <Switch
          checked={preferences?.emailNotifications ?? false}
          onCheckedChange={(checked) =>
            save(
              buildEmailToggleRequest(
                checked,
                preferences?.reminderOffsetsDays ?? [],
              ),
              checked
                ? "Les rappels par email sont activés."
                : "Les rappels par email sont désactivés.",
            )
          }
          disabled={isDisabled}
          aria-label="Recevoir les rappels d'échéance par email"
          className="shrink-0 cursor-pointer data-checked:bg-ui-brand"
        />
      </div>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h4 className="text-xs font-bold text-ui-text">
            Résumé hebdomadaire
          </h4>
          <p className="text-xs text-ui-textSubtle mt-1">
            Chaque lundi : retards, échéances urgentes et échéances des 30
            prochains jours, avec les montants en jeu. Aucun email s&apos;il
            n&apos;y a rien à signaler.
          </p>
        </div>
        <Switch
          checked={preferences?.weeklyDigest ?? false}
          onCheckedChange={(checked) =>
            save(
              { weeklyDigest: checked },
              checked
                ? "Le résumé hebdomadaire est activé."
                : "Le résumé hebdomadaire est désactivé.",
            )
          }
          disabled={isDisabled || !preferences?.emailNotifications}
          aria-label="Recevoir le résumé hebdomadaire par email"
          className="shrink-0 cursor-pointer data-checked:bg-ui-brand"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <h4 className="text-xs font-bold text-ui-text">
            Jours de rappel avant l&apos;échéance
          </h4>
          {isUpdating && <Spinner className="size-3 text-ui-brand" />}
        </div>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Jours de rappel"
        >
          {ALLOWED_REMINDER_OFFSETS.map((offset) => {
            const isSelected =
              preferences?.reminderOffsetsDays.includes(offset) ?? false;
            return (
              <button
                key={offset}
                type="button"
                aria-pressed={isSelected}
                disabled={isDisabled || !preferences?.emailNotifications}
                onClick={() => handleToggleOffset(offset)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  isSelected
                    ? "bg-ui-brand border-ui-brand text-white"
                    : "bg-white border-ui-separator text-ui-textSubtle hover:bg-ui-bg"
                }`}
              >
                {formatReminderOffset(offset)}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-ui-textSubtle">
          « J-30 » envoie un rappel 30 jours avant l&apos;échéance ; « Jour J »
          (valeur 0) l&apos;envoie le jour même de l&apos;échéance.
        </p>
        {preferences?.emailNotifications && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ui-bg border border-ui-separator/60 px-3 py-2">
            <p className="text-[11px] text-ui-text/80">
              {describeReminderVolume(preferences.reminderOffsetsDays.length)}
            </p>
            {!isDefaultReminderOffsets(preferences.reminderOffsetsDays) && (
              <button
                type="button"
                disabled={isDisabled}
                onClick={() =>
                  save(
                    { reminderOffsetsDays: DEFAULT_REMINDER_OFFSETS },
                    "Jours de rappel remis par défaut.",
                  )
                }
                className="text-[11px] font-semibold text-ui-brand hover:underline cursor-pointer disabled:opacity-50"
              >
                Rétablir les jours par défaut
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
