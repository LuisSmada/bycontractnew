"use client";

import { Skeleton } from "@/components/ui/skeleton";

export const SkeletonStakeHolder = () => {
  return (
    <Skeleton className="bg-white rounded-2xl border border-ui-separator/60 shadow-sm p-6 hover:shadow-md transition-shadow cursor-pointer">
      <div className="flex items-center gap-4 mb-4">
        <Skeleton
          className={`w-12 h-12 rounded-xl  flex items-center justify-center font-bold text-lg`}
        />
        <div>
          <Skeleton className="h-4 w-80 font-bold text-ui-text" />
          <Skeleton className="mt-2 h-2 w-60 font-bold text-ui-text" />
        </div>
      </div>
      <div className="space-y-2 mb-4">
        <div className="flex items-center justify-between text-xs">
          <Skeleton className="mt-2 h-2 w-60 font-bold text-ui-text" />
        </div>
        <div className="flex items-center justify-between text-xs">
          <Skeleton className="mt-2 h-2 w-60 font-bold text-ui-text" />
        </div>
        <div className="flex items-center justify-between text-xs">
          <Skeleton className="mt-2 h-2 w-60 font-bold text-ui-text" />
        </div>
      </div>
      <Skeleton className="w-full py-2 bg-ui-bg text-ui-textSubtle text-xs font-semibold rounded-lg hover:bg-ui-separator/60 transition-colors" />
    </Skeleton>
  );
};
