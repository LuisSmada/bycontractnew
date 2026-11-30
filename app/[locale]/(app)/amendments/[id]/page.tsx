"use client";

import { useParams } from "next/navigation";
import { ErrorScreen } from "@/components/custom/ErrorScreen";
import { LoadingScreen } from "@/components/custom/LoadingScreen";
import { useAmendmentWithPolling } from "@/src/store/api/amendmentsApiSlice";
import { AmendmentEditorView } from "../components/AmendmentEditorView";

export default function AmendmentPage() {
  const { id } = useParams<{ id: string }>();
  const {
    data: amendment,
    isLoading,
    isError,
    refetch,
  } = useAmendmentWithPolling(id);

  if (isLoading) {
    return (
      <LoadingScreen className="min-h-0" message="Chargement de l'avenant..." />
    );
  }

  if (isError || !amendment) {
    return (
      <ErrorScreen
        showBackButton={true}
        onRetry={refetch}
        message="Avenant introuvable."
      />
    );
  }

  // Remonté au changement de statut (signature reçue, envoi annulé) ou de texte
  // (conditions modifiées: le texte est régénéré): l'éditeur repart du contenu à jour.
  return (
    <AmendmentEditorView
      key={`${amendment.id}:${amendment.status}:${amendment.bodyText}`}
      amendment={amendment}
    />
  );
}
