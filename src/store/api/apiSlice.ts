import {
  BaseQueryFn,
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query";
import { createApi } from "@reduxjs/toolkit/query/react";
import { isSubscriptionRequiredError } from "@/src/utils/responseErrorApi";
import { reportApiFailure } from "@/src/lib/monitoring";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: process.env.NEXT_PUBLIC_API_URL,
  credentials: "include", //To send the cookie httpOnly
});

// Un 402 signifie "abonnement requis" (lecture seule): on relit l'état de
// l'abonnement pour que bandeau et boutons d'écriture se mettent à jour.
const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);

  // 429: on conserve Retry-After (secondes) pour l'afficher à l'utilisateur
  if (result.error?.status === 429) {
    const retryAfter = Number(
      result.meta?.response?.headers.get("Retry-After"),
    );
    return {
      error: {
        ...result.error,
        retryAfter: Number.isFinite(retryAfter) ? retryAfter : undefined,
      } as FetchBaseQueryError,
      meta: result.meta,
    };
  }

  const failedStatus = result.error?.status;
  if (typeof failedStatus === "number" && failedStatus >= 500) {
    reportApiFailure(
      failedStatus,
      typeof args === "string" ? "GET" : (args.method ?? "GET"),
      typeof args === "string" ? args : args.url,
    );
  }

  if (isSubscriptionRequiredError(result.error?.status, result.error?.data)) {
    api.dispatch({
      type: "api/invalidateTags",
      payload: ["Subscription"],
    });
  }

  return result;
};

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery,
  refetchOnFocus: true, // Recharge les données quand l'utilisateur revient sur la page
  refetchOnReconnect: true, // Recharge si l'utilisateur perd et retrouve internet

  // Les "tags" permettent d'invalider le cache automatiquement (ex: recharger la liste après un ajout)
  tagTypes: [
    "User",
    "Template",
    "Company",
    "Contract",
    "SignatureRequest",
    "Deadline",
    "Letter",
    "Amendment",
    "CalendarFeed",
    "ParticularStakeholder",
    "Subscription",
  ],

  endpoints: () => ({}),
});
