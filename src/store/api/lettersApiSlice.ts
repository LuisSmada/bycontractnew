import { useEffect, useRef } from "react";
import { apiSlice } from "./apiSlice";
import { useAppDispatch } from "../reduxHooks";
import {
  ELetterStatus,
  ICreateLetterRequest,
  ILetterResponse,
  IMarkLetterSentRequest,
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
      invalidatesTags: ["Letter", "Deadline"],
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
      invalidatesTags: ["Letter", "Deadline"],
    }),
    deleteLetter: builder.mutation<void, string>({
      query: (id) => ({ url: `/letters/${id}`, method: "DELETE" }),
      invalidatesTags: ["Letter", "Deadline"],
    }),
    // Confirme l'envoi de la lettre (signée, ou brouillon posté par courrier).
    // Les échéances et le contrat changent: on les relit.
    markLetterSent: builder.mutation<
      ILetterResponse,
      { id: string; request: IMarkLetterSentRequest }
    >({
      query: ({ id, request }) => ({
        url: `/letters/${id}/sent`,
        method: "POST",
        body: request,
      }),
      invalidatesTags: ["Letter", "Deadline", "Contract"],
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
      invalidatesTags: ["Letter", "Deadline"],
    }),
    cancelLetterSignature: builder.mutation<ILetterResponse, string>({
      query: (id) => ({
        url: `/letters/${id}/signature-requests/cancel`,
        method: "POST",
      }),
      invalidatesTags: ["Letter", "Deadline"],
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
  useMarkLetterSentMutation,
  useCancelLetterSignatureMutation,
} = lettersApiSlice;

// Le statut évolue côté serveur quand le signataire signe (pas de push): on
// relit la lettre toutes les 20 secondes tant qu'elle attend une signature.
// Quand elle en sort, l'état de l'échéance liée change aussi: on la relit.
export const useLetterWithPolling = (id: string) => {
  const dispatch = useAppDispatch();
  const { data: cached } =
    lettersApiSlice.endpoints.getLetterById.useQueryState(id);
  const isAwaiting = cached?.status === ELetterStatus.AWAITING_SIGNATURE;

  const query = useGetLetterByIdQuery(id, {
    pollingInterval: isAwaiting ? LETTER_POLLING_INTERVAL_MS : 0,
  });

  const status = query.data?.status;
  const previousStatusRef = useRef(status);

  useEffect(() => {
    if (
      previousStatusRef.current === ELetterStatus.AWAITING_SIGNATURE &&
      status !== ELetterStatus.AWAITING_SIGNATURE
    ) {
      dispatch(apiSlice.util.invalidateTags(["Deadline"]));
    }
    previousStatusRef.current = status;
  }, [status, dispatch]);

  return query;
};
