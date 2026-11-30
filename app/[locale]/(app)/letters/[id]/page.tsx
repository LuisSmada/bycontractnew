"use client";

import { useParams } from "next/navigation";
import { ErrorScreen } from "@/components/custom/ErrorScreen";
import { LoadingScreen } from "@/components/custom/LoadingScreen";
import { useLetterWithPolling } from "@/src/store/api/lettersApiSlice";
import { LetterEditorView } from "../components/LetterEditorView";

export default function LetterPage() {
  const { id } = useParams<{ id: string }>();
  const {
    data: letter,
    isLoading,
    isError,
    refetch,
  } = useLetterWithPolling(id);

  if (isLoading) {
    return (
      <LoadingScreen className="min-h-0" message="Chargement de la lettre..." />
    );
  }

  if (isError || !letter) {
    return (
      <ErrorScreen
        showBackButton={true}
        onRetry={refetch}
        message="Lettre introuvable."
      />
    );
  }

  // Remonté au changement de statut (signature reçue, envoi annulé): l'éditeur
  // repart alors du contenu à jour.
  return (
    <LetterEditorView key={`${letter.id}:${letter.status}`} letter={letter} />
  );
}
