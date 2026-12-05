import { IUser } from "@/src/model/entities";
import { apiSlice } from "./apiSlice";
import {
  IChangePasswordRequest,
  INotificationPreferences,
  IUpdateUserRequest,
  IUserDetails,
} from "@/src/types/apiResponseType";
import { IConsentResponse } from "@/src/types/authTypes";

export const userApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    updateUser: builder.mutation<
      IUser,
      { id: string; request: Partial<IUpdateUserRequest> }
    >({
      query: ({ id, request }) => ({
        url: `/users/${id}`,
        method: "PATCH",
        body: request,
      }),
      invalidatesTags: ["User"],
    }),
    changePassword: builder.mutation<void, IChangePasswordRequest>({
      query: (request) => ({
        url: `/users/change-password`,
        method: "PATCH",
        body: request,
      }),
      invalidatesTags: ["User"],
    }),
    getUserDetails: builder.query<IUserDetails, string>({
      query: (id) => `/users/${id}`,
      providesTags: ["User"],
    }),
    getNotificationPreferences: builder.query<INotificationPreferences, void>({
      query: () => "/users/me/notification-preferences",
      providesTags: ["User"],
    }),
    // Champs partiels: ceux qui sont absents ne changent pas
    updateNotificationPreferences: builder.mutation<
      INotificationPreferences,
      Partial<INotificationPreferences>
    >({
      query: (request) => ({
        url: "/users/me/notification-preferences",
        method: "PATCH",
        body: request,
      }),
      invalidatesTags: ["User"],
    }),
    getConsent: builder.query<IConsentResponse, void>({
      query: () => "/users/me/consent",
      providesTags: ["User"],
    }),
    // Enregistre l'acceptation de la version courante des CGU (sans corps)
    acceptConsent: builder.mutation<void, void>({
      query: () => ({ url: "/users/me/consent", method: "POST" }),
      invalidatesTags: ["User"],
    }),
    // Suppression définitive du compte et de toutes ses données (réponse 200 vide).
    // Pas d'invalidation: l'appelant réinitialise tout le cache et déconnecte.
    deleteUser: builder.mutation<void, string>({
      query: (id) => ({
        url: `/users/${id}`,
        method: "DELETE",
      }),
    }),
  }),
  overrideExisting: true,
});

export const {
  useGetUserDetailsQuery,
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
  useGetConsentQuery,
  useAcceptConsentMutation,
  useUpdateUserMutation,
  useChangePasswordMutation,
  useDeleteUserMutation,
} = userApiSlice;
