"use client";

import { FC } from "react";
import { Switch } from "@/components/ui/switch";
import {
  useGetUserDetailsQuery,
  useUpdateUserMutation,
} from "@/src/store/api/usersApiSlice";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";

interface IEmailNotificationsToggle {
  userId: string;
}

export const EmailNotificationsToggle: FC<IEmailNotificationsToggle> = ({
  userId,
}) => {
  const { data: user, isLoading } = useGetUserDetailsQuery(userId);
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const { isReadOnly } = useSubscriptionAccess();

  const handleChange = async (checked: boolean) => {
    try {
      await updateUser({
        id: userId,
        request: { emailNotifications: checked },
      }).unwrap();
      operationSuccess(
        checked
          ? "Les rappels par email sont activés."
          : "Les rappels par email sont désactivés.",
      );
    } catch (e) {
      responseErrorApi(e);
    }
  };

  return (
    <div className="mt-10 pt-6 border-t border-ui-separator/60 flex items-center justify-between gap-4">
      <div>
        <h3 className="text-sm font-bold text-ui-text">Rappels par email</h3>
        <p className="text-xs text-ui-textSubtle mt-1">
          Recevez un email avant les échéances de vos contrats (préavis,
          reconduction, expiration).
        </p>
      </div>
      <Switch
        checked={user?.emailNotifications ?? false}
        onCheckedChange={handleChange}
        disabled={isLoading || isUpdating || !user || isReadOnly}
        aria-label="Recevoir les rappels d'échéance par email"
        className="shrink-0 cursor-pointer data-checked:bg-ui-brand"
      />
    </div>
  );
};
