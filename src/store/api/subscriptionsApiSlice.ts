import {
  ESubscriptionStatus,
  ICreateSubscriptionRequest,
  ICreateSubscriptionResponse,
  ISubscriptionPlan,
  IFacturationInformations,
  ISetDefaultPaymentMethodRequest,
  ISetupIntentResponse,
  ISubscriptionInvoiceResponse,
  ISubscriptionStatusResponse,
} from "@/src/types/apiResponseType";
import { apiSlice } from "./apiSlice";
import { createSelector } from "@reduxjs/toolkit";
import { EUserRole } from "@/src/model/entities";
import { useGetCurrentUserQuery } from "./authApiSlice";
import { getApiErrorCode } from "@/src/utils/responseErrorApi";
import { PAYMENT_FAILED_CODE } from "@/src/helpers/paymentMethodErrors";

export const subscriptionsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSubscriptionStatus: builder.query<ISubscriptionStatusResponse, void>({
      query: () => "/subscriptions/status",
      providesTags: ["Subscription", "User"],
    }),

    // Le clientSecret est à usage unique: aucun cache ni invalidation
    createSetupIntent: builder.mutation<ISetupIntentResponse, void>({
      query: () => ({
        url: "/subscriptions/setup-intent",
        method: "POST",
      }),
    }),

    // La réponse est le statut à jour (même corps que GET /subscriptions/status):
    // on le range dans le cache sans rappeler le back. Un 400 PAYMENT_FAILED
    // enregistre quand même la carte: on relit le statut pour l'afficher.
    setDefaultPaymentMethod: builder.mutation<
      ISubscriptionStatusResponse,
      ISetDefaultPaymentMethodRequest
    >({
      query: (body) => ({
        url: "/subscriptions/payment-method",
        method: "PUT",
        body,
      }),
      invalidatesTags: (result, error) =>
        result || getApiErrorCode(error) === PAYMENT_FAILED_CODE
          ? ["Subscription", "User"]
          : [],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            subscriptionsApiSlice.util.updateQueryData(
              "getSubscriptionStatus",
              undefined,
              () => data,
            ),
          );
        } catch {
          // Erreur gérée par l'appelant
        }
      },
    }),

    getSubscriptionPlans: builder.query<ISubscriptionPlan[], void>({
      query: () => "/subscriptions/plans",
      keepUnusedDataFor: 3600,
    }),

    // Le statut renvoyé est rangé dans le cache; un 3D Secure éventuel est confirmé
    // ensuite par le front, puis le statut est relu.
    createSubscription: builder.mutation<
      ICreateSubscriptionResponse,
      ICreateSubscriptionRequest
    >({
      query: (body) => ({ url: "/subscriptions", method: "POST", body }),
      invalidatesTags: (result, error) =>
        result || getApiErrorCode(error) === PAYMENT_FAILED_CODE
          ? ["Subscription", "User"]
          : [],
      // L'écran suit sans attendre la relecture du statut
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const { paymentClientSecret, ...status } = data;
          if (!paymentClientSecret) {
            dispatch(
              subscriptionsApiSlice.util.updateQueryData(
                "getSubscriptionStatus",
                undefined,
                () => status,
              ),
            );
          }
        } catch {
          // Erreur gérée par l'appelant
        }
      },
    }),

    getInvoices: builder.query<ISubscriptionInvoiceResponse[], void>({
      query: () => "/subscriptions/me/invoices",
      providesTags: ["Subscription", "User"],
    }),

    cancelSubscription: builder.mutation<void, void>({
      query: () => ({
        url: "/subscriptions/cancel",
        method: "POST",
      }),
      invalidatesTags: ["User", "Subscription"], // Remplace par ton tag de profil utilisateur
    }),
    reactivateSubscription: builder.mutation<void, void>({
      query: () => ({
        url: "/subscriptions/reactivate",
        method: "POST",
      }),
      invalidatesTags: ["User", "Subscription"],
    }),
    getFacturationInformations: builder.query<IFacturationInformations, void>({
      query: () => "/subscriptions/details",
      providesTags: ["Subscription"],
    }),
    updateFacturationInformations: builder.mutation<
      IFacturationInformations,
      IFacturationInformations
    >({
      query: (body) => ({
        url: "/subscriptions/details",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Subscription"],
    }),
  }),

  overrideExisting: true,
});

export const {
  useGetInvoicesQuery,
  useGetSubscriptionStatusQuery,
  useCreateSetupIntentMutation,
  useSetDefaultPaymentMethodMutation,
  useCancelSubscriptionMutation,
  useReactivateSubscriptionMutation,
  useGetSubscriptionPlansQuery,
  useCreateSubscriptionMutation,
  useGetFacturationInformationsQuery,
  useUpdateFacturationInformationsMutation,
} = subscriptionsApiSlice;

const selectSubscriptionStatusResult =
  subscriptionsApiSlice.endpoints.getSubscriptionStatus.select();

export const subscriptionStatusDataSelector = createSelector(
  selectSubscriptionStatusResult,
  (subscriptionStatusData) => subscriptionStatusData.data,
);

const WRITABLE_STATUSES: string[] = [
  ESubscriptionStatus.ACTIVE,
  ESubscriptionStatus.TRIALING,
  ESubscriptionStatus.CANCEL_AT_THE_END,
];

// Lecture seule dès que l'abonnement n'est pas actif (inactif, impayé, annulé,
// expiré, statut inconnu...) ou que le back le demande (`readOnly`, ex: essai terminé).
export const isSubscriptionReadOnly = (
  status: ESubscriptionStatus,
  readOnly?: boolean,
): boolean =>
  readOnly === true || !WRITABLE_STATUSES.includes(status?.toLowerCase());

// Tant que le statut est inconnu on n'empêche rien: le backend reste l'autorité.
export const useSubscriptionAccess = (): { isReadOnly: boolean } => {
  const { data } = useGetSubscriptionStatusQuery();
  const { data: user } = useGetCurrentUserQuery();

  if (user?.role === EUserRole.SUPER_ADMIN || !data) {
    return { isReadOnly: false };
  }
  return {
    isReadOnly: isSubscriptionReadOnly(data.status, data.readOnly),
  };
};
