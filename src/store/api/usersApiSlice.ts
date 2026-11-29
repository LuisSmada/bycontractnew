import { IUser } from "@/src/model/entities";
import { apiSlice } from "./apiSlice";
import {
  IChangePasswordRequest,
  IUpdateUserRequest,
} from "@/src/types/apiResponseType";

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
  useUpdateUserMutation,
  useChangePasswordMutation,
  useDeleteUserMutation,
} = userApiSlice;
