import { apiSlice } from "./apiSlice";
import {
  ELetterStatus,
  ICreateLetterRequest,
  ILetterResponse,
  ISendLetterSignatureRequest,
  IUpdateLetterRequest,
} from "@/src/types/deadlineLetterTypes";

const LETTER_POLLING_INTERVAL_MS = 20_000;

export const lettersApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    createLetter: builder.mutation<
      ILetterResponse,
      { contractId: string; request: ICreateLetterRequest }
    >({
      query: ({ contractId, request }) => ({
        url: `/contracts/${contractId}/letters`,
        method: "POST",
        body: request,
      }),
      invalidatesTags: ["Letter"],
    }),
    getContractLetters: builder.query<ILetterResponse[], string>({
      query: (contractId) => `/contracts/${contractId}/letters`,
      providesTags: ["Letter"],
    }),
    getLetterById: builder.query<ILetterResponse, string>({
      query: (id) => `/letters/${id}`,
      providesTags: ["Letter"],
    }),
    updateLetter: builder.mutation<
      ILetterResponse,
      { id: string; request: Partial<IUpdateLetterRequest> }
    >({
      query: ({ id, request }) => ({
        url: `/letters/${id}`,
        method: "PATCH",
        body: request,
      }),
      invalidatesTags: ["Letter"],
    }),
    deleteLetter: builder.mutation<void, string>({
      query: (id) => ({ url: `/letters/${id}`, method: "DELETE" }),
      invalidatesTags: ["Letter"],
    }),
    // Sans corps, seul l'utilisateur signe (par email DocuSeal)
    sendLetterForSignature: builder.mutation<
      ILetterResponse,
      { id: string; body?: ISendLetterSignatureRequest }
    >({
      query: ({ id, body }) => ({
        url: `/letters/${id}/signature-requests`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Letter"],
    }),
    cancelLetterSignature: builder.mutation<ILetterResponse, string>({
      query: (id) => ({
        url: `/letters/${id}/signature-requests/cancel`,
        method: "POST",
      }),
      invalidatesTags: ["Letter"],
    }),
  }),
  overrideExisting: true,
});

export const {
  useCreateLetterMutation,
  useGetContractLettersQuery,
  useGetLetterByIdQuery,
  useUpdateLetterMutation,
  useDeleteLetterMutation,
  useSendLetterForSignatureMutation,
  useCancelLetterSignatureMutation,
} = lettersApiSlice;

// Le statut évolue côté serveur quand le signataire signe (pas de push): on
// relit la lettre toutes les 20 secondes tant qu'elle attend une signature.
export const useLetterWithPolling = (id: string) => {
  const { data: cached } =
    lettersApiSlice.endpoints.getLetterById.useQueryState(id);
  const isAwaiting = cached?.status === ELetterStatus.AWAITING_SIGNATURE;

  return useGetLetterByIdQuery(id, {
    pollingInterval: isAwaiting ? LETTER_POLLING_INTERVAL_MS : 0,
  });
};
