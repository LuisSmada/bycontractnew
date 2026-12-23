import { apiSlice } from "./apiSlice";
import {
  ISupportMessageRequest,
  ISupportMessageResponse,
} from "@/src/types/apiResponseType";

export const supportApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Accessible aussi en lecture seule (abonnement inactif): jamais de 402
    sendSupportMessage: builder.mutation<
      ISupportMessageResponse,
      ISupportMessageRequest
    >({
      query: (body) => ({
        url: "/support/messages",
        method: "POST",
        body,
      }),
    }),
  }),
  overrideExisting: true,
});

export const { useSendSupportMessageMutation } = supportApiSlice;
