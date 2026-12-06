import { useEffect, useRef } from "react";
import { apiSlice } from "./apiSlice";
import { useAppDispatch } from "../reduxHooks";
import {
  IAmendmentResponse,
  ICreateAmendmentRequest,
  IContractVersion,
  IUpdateAmendmentRequest,
  IUploadSignedAmendmentRequest,
} from "@/src/types/amendmentTypes";
import { ISendSignatureRequestBody } from "@/src/types/apiResponseType";

const AMENDMENT_POLLING_INTERVAL_MS = 20_000;

export const AMENDMENT_AWAITING_SIGNATURE = "AWAITING_SIGNATURE";
export const AMENDMENT_DRAFT = "DRAFT";

export const AMENDMENT_SIGNED = "SIGNED";
export const AMENDMENT_APPLIED = "APPLIED";

// Un seul avenant non appliqué par contrat: un avenant signé mais pas encore
// en vigueur bloque aussi la création d'un nouveau (409).
export const isAmendmentOpen = (amendment: IAmendmentResponse): boolean =>
  amendment.status === AMENDMENT_DRAFT ||
  amendment.status === AMENDMENT_AWAITING_SIGNATURE ||
  amendment.status === AMENDMENT_SIGNED;

export const amendmentsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    createAmendment: builder.mutation<
      IAmendmentResponse,
      { contractId: string; request: ICreateAmendmentRequest }
    >({
      query: ({ contractId, request }) => ({
        url: `/contracts/${contractId}/amendments`,
        method: "POST",
        body: request,
      }),
      invalidatesTags: ["Amendment", "Deadline"],
    }),
    // Du plus récent au plus ancien
    getContractAmendments: builder.query<IAmendmentResponse[], string>({
      query: (contractId) => `/contracts/${contractId}/amendments`,
      providesTags: ["Amendment"],
    }),
    // Chronologique: version 0 = contrat initial
    getContractVersions: builder.query<IContractVersion[], string>({
      query: (contractId) => `/contracts/${contractId}/versions`,
      providesTags: ["Amendment"],
    }),
    getAmendmentById: builder.query<IAmendmentResponse, string>({
      query: (id) => `/amendments/${id}`,
      providesTags: ["Amendment"],
    }),
    updateAmendment: builder.mutation<
      IAmendmentResponse,
      { id: string; request: IUpdateAmendmentRequest }
    >({
      query: ({ id, request }) => ({
        url: `/amendments/${id}`,
        method: "PATCH",
        body: request,
      }),
      invalidatesTags: ["Amendment", "Deadline"],
    }),
    deleteAmendment: builder.mutation<void, string>({
      query: (id) => ({ url: `/amendments/${id}`, method: "DELETE" }),
      invalidatesTags: ["Amendment", "Deadline"],
    }),
    // Sans corps, le cocontractant du contrat signe
    sendAmendmentForSignature: builder.mutation<
      IAmendmentResponse,
      { id: string; body?: ISendSignatureRequestBody }
    >({
      query: ({ id, body }) => ({
        url: `/amendments/${id}/signature-requests`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Amendment", "Deadline"],
    }),
    cancelAmendmentSignature: builder.mutation<IAmendmentResponse, string>({
      query: (id) => ({
        url: `/amendments/${id}/signature-requests/cancel`,
        method: "POST",
      }),
      invalidatesTags: ["Amendment", "Deadline"],
    }),
    // Un avenant signé s'applique au contrat: les conditions et les échéances changent
    uploadSignedAmendment: builder.mutation<
      IAmendmentResponse,
      IUploadSignedAmendmentRequest
    >({
      query: ({ id, file, signedAt }) => {
        const formData = new FormData();
        formData.append("file", file);
        if (signedAt) {
          formData.append("signedAt", signedAt);
        }

        return {
          url: `/amendments/${id}/signature`,
          method: "POST",
          body: formData,
        };
      },
      invalidatesTags: ["Amendment", "Contract", "Deadline"],
    }),
  }),
  overrideExisting: true,
});

export const {
  useCreateAmendmentMutation,
  useGetContractAmendmentsQuery,
  useGetContractVersionsQuery,
  useGetAmendmentByIdQuery,
  useUpdateAmendmentMutation,
  useDeleteAmendmentMutation,
  useSendAmendmentForSignatureMutation,
  useCancelAmendmentSignatureMutation,
  useUploadSignedAmendmentMutation,
} = amendmentsApiSlice;

// Le statut évolue côté serveur quand le signataire signe (pas de push): on
// relit l'avenant toutes les 20 secondes tant qu'il attend une signature. Quand
// il en sort, le contrat a pu être modifié: on relit contrat et échéances.
export const useAmendmentWithPolling = (id: string) => {
  const dispatch = useAppDispatch();
  const { data: cached } =
    amendmentsApiSlice.endpoints.getAmendmentById.useQueryState(id);
  const isAwaiting = cached?.status === AMENDMENT_AWAITING_SIGNATURE;

  const query = useGetAmendmentByIdQuery(id, {
    pollingInterval: isAwaiting ? AMENDMENT_POLLING_INTERVAL_MS : 0,
  });

  const status = query.data?.status;
  const previousStatusRef = useRef(status);

  useEffect(() => {
    if (
      previousStatusRef.current === AMENDMENT_AWAITING_SIGNATURE &&
      status !== AMENDMENT_AWAITING_SIGNATURE
    ) {
      dispatch(apiSlice.util.invalidateTags(["Contract", "Deadline"]));
    }
    previousStatusRef.current = status;
  }, [status, dispatch]);

  return query;
};
