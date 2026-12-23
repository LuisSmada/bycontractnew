"use client";

import { useRouter } from "next/navigation";
import { Activity } from "lucide-react";
import { formatRelativeTime } from "@/src/helpers/recentActivity";
import { IActivityItem } from "@/src/model/entities";

interface IDashboardRecentActivity {
  activities: IActivityItem[];
}

export const DashboardRecentActivity = ({
  activities,
}: IDashboardRecentActivity) => {
  const router = useRouter();

  return (
    <div className="bg-white p-6 rounded-2xl border border-ui-separator/60 shadow-sm space-y-4">
      <h2 className="text-md font-bold font-display text-ui-text flex items-center gap-2">
        <Activity className="w-4 h-4 text-ui-textSubtle/80" />
        Activité récente
      </h2>

      {activities.length === 0 ? (
        <p className="text-xs text-ui-textSubtle/80 py-4 text-center">
          Aucune activité pour le moment.
        </p>
      ) : (
        <ul className="space-y-1 text-xs max-h-64 overflow-y-auto no-scrollbar">
          {activities.map((activity) => (
            <li key={activity.id}>
              <button
                type="button"
                onClick={() =>
                  router.push(`/fr/contracts/contract/${activity.contractId}`)
                }
                className="w-full flex items-start gap-2 text-left p-2 rounded-lg hover:bg-ui-bg transition-colors cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-ui-textSubtle/80 mt-1.5 shrink-0" />
                <p className="text-ui-textSubtle min-w-0">
                  <span className="font-semibold text-ui-text/90">
                    {activity.contractName}
                  </span>{" "}
                  {activity.label}
                  <span className="block text-[10px] text-ui-textSubtle/80 mt-0.5">
                    {formatRelativeTime(activity.date)}
                  </span>
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
