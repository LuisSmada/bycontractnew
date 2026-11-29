"use client";

import { useRouter } from "next/navigation";
import { Activity } from "lucide-react";
import {
  formatRelativeTime,
  IActivityItem,
} from "@/src/helpers/recentActivity";

interface IDashboardRecentActivity {
  activities: IActivityItem[];
}

export const DashboardRecentActivity = ({
  activities,
}: IDashboardRecentActivity) => {
  const router = useRouter();

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
      <h2 className="text-md font-bold font-display text-slate-950 flex items-center gap-2">
        <Activity className="w-4 h-4 text-slate-400" />
        Activité récente
      </h2>

      {activities.length === 0 ? (
        <p className="text-xs text-slate-400 py-4 text-center">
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
                className="w-full flex items-start gap-2 text-left p-2 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                <p className="text-slate-600 min-w-0">
                  <span className="font-semibold text-slate-800">
                    {activity.contractName}
                  </span>{" "}
                  {activity.label}
                  <span className="block text-[10px] text-slate-400 mt-0.5">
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
