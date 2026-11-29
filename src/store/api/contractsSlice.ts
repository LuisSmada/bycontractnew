import { useEffect, useRef } from "react";
import { createSelector } from "@reduxjs/toolkit";
import { skipToken } from "@reduxjs/toolkit/query";
import { apiSlice } from "./apiSlice";
import { useAppDispatch } from "../reduxHooks";
import {
  ESignatureRequestStatus,
  IListContractResponse,
  ICreateContractRequest,
  IFindContractResponse,
  ISendSignatureRequestBody,
  ISignatureRequestResponse,
  IUpdateContractRequest,
  IUploadSignedContractRequest,
} from "@/src/types/apiResponseType";

export const contractsSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAllContracts: builder.query<IListContractResponse[], void>({
      query: () => "/contracts",
      providesTags: ["Contract"],
    }),
    getContractById: builder.query<IFindContractResponse, string>({
      query: (id) => `/contracts/${id}`,
      providesTags: ["Contract"],
    }),
    createContract: builder.mutation<
      IListContractResponse,
      ICreateContractRequest
    >({
      query: (request) => ({
        url: "/contracts",
        method: "POST",
        body: request,
      }),
      invalidatesTags: ["Contract"],
    }),
    // Repasser un contrat en DRAFT/IN_REVIEW annule la demande de signature côté back
    updateContract: builder.mutation<
      IFindContractResponse,
      { id: string; request: Partial<IUpdateContractRequest> }
    >({
      query: ({ id, request }) => ({
        url: `/contracts/${id}`,
        method: "PATCH",
        body: request,
      }),
      invalidatesTags: ["Contract", "SignatureRequest"],
    }),
    deleteContract: builder.mutation<void, string>({
      query: (id) => ({
        url: `/contracts/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Contract", "SignatureRequest"],
    }),
    terminateContract: builder.mutation<IFindContractResponse, string>({
      query: (id) => ({
        url: `/contracts/${id}/terminate`,
        method: "POST",
      }),
      invalidatesTags: ["Contract"],
    }),
    sendForSignature: builder.mutation<
      ISignatureRequestResponse,
      { id: string; body?: ISendSignatureRequestBody }
    >({
      // Sans corps, le cocontractant du contrat signe (le header JSON n'est
      // envoyé que si un corps est présent).
      query: ({ id, body }) => ({
        url: `/contracts/${id}/signature-requests`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Contract", "SignatureRequest"],
    }),
    // 204 (jamais de demande) => data = null
    getCurrentSignatureRequest: builder.query<
      ISignatureRequestResponse | null,
      string
    >({
      query: (id) => `/contracts/${id}/signature-requests/current`,
      providesTags: ["SignatureRequest"],
    }),
    uploadSignedContract: builder.mutation<
      IFindContractResponse,
      IUploadSignedContractRequest
    >({
      query: ({ id, file, signedAt }) => {
        const formData = new FormData();
        formData.append("file", file);
        if (signedAt) {
          formData.append("signedAt", signedAt);
        }

        return {
          url: `/contracts/${id}/signature`,
          method: "POST",
          body: formData,
        };
      },
      invalidatesTags: ["Contract"],
    }),
    getSignedContractUrl: builder.query<Record<string, string>, string>({
      query: (id) => `/contracts/${id}/signature-url`,
      providesTags: ["Contract"],
    }),
  }),

  overrideExisting: true,
});

export const {
  useCreateContractMutation,
  useGetAllContractsQuery,
  useGetContractByIdQuery,
  useUpdateContractMutation,
  useDeleteContractMutation,
  useTerminateContractMutation,
  useSendForSignatureMutation,
  useGetCurrentSignatureRequestQuery,
  useLazyGetCurrentSignatureRequestQuery,
  useUploadSignedContractMutation,
  useGetSignedContractUrlQuery,
  useLazyGetSignedContractUrlQuery,
} = contractsSlice;

const SIGNATURE_POLLING_INTERVAL_MS = 20_000;

// Le serveur fait évoluer le contrat tout seul quand le client signe (pas de
// push): on interroge la demande pendant qu'elle est PENDING (le focus de la
// fenêtre déclenche aussi un rafraîchissement) et, dès qu'elle change d'état,
// on relit les contrats.
export const useCurrentSignatureRequest = (contractId: string | null) => {
  const dispatch = useAppDispatch();
  const arg = contractId ?? skipToken;

  const { data: cached } =
    contractsSlice.endpoints.getCurrentSignatureRequest.useQueryState(arg);
  const isPending = cached?.status === ESignatureRequestStatus.PENDING;

  const query = useGetCurrentSignatureRequestQuery(arg, {
    pollingInterval: isPending ? SIGNATURE_POLLING_INTERVAL_MS : 0,
  });

  const status = query.data?.status;
  const previousStatusRef = useRef(status);

  useEffect(() => {
    if (
      previousStatusRef.current === ESignatureRequestStatus.PENDING &&
      status !== ESignatureRequestStatus.PENDING
    ) {
      dispatch(apiSlice.util.invalidateTags(["Contract"]));
    }
    previousStatusRef.current = status;
  }, [status, dispatch]);

  return query;
};

// 1. On récupère le résultat brut de la requête depuis le cache.
// Note : S'il y a des paramètres à ta query, il faut les passer dans le select().
// Comme getAllContracts prend "void", on ne met rien
const selectContractsResult = contractsSlice.endpoints.getAllContracts.select();

// 2. On crée un sélecteur mémoïsé qui extrait juste le tableau de contrats
export const selectAllContracts = createSelector(
  selectContractsResult,
  (contractsResult) => contractsResult?.data ?? [],
);

// 3. TON SÉLECTEUR MÉTIER : Calcule le nombre de contrats actifs/en attente pour un tiers donné
// export const selectContractsCountByStakeholder = createSelector(
//   [
//     selectAllContracts,
//     (state: TRootState, idStakeholder: string, docStatus: EContractStatus) =>
//       idStakeholder,
//     (state: TRootState, idStakeholder: string, docStatus: EContractStatus) =>
//       docStatus,
//   ],
//   (contracts, idStakeholder, docStatus) => {
//     // 👇 Adapte "contract.stakeholderId" et "contract.status" avec tes vrais noms de variables
//     return contracts.filter(
//       (contract) =>
//         contract.company.id === idStakeholder && contract.status === docStatus,
//     ).length;
//   },
// );
