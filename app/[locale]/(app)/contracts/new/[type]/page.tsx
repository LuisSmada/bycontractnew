"use client";

import { useEffect } from "react";
import { ContractEditorWrapper } from "@/components/custom/ContractEditor";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";

export default function NewContractPage() {
  const router = useRouter();
  const { isReadOnly } = useSubscriptionAccess();
  const { type } = useParams<{
    type: "template" | "contract";
  }>();

  const searchParams = useSearchParams();

  const templateId = searchParams.get("templateId");

  const isForCreateTemplate = type === "template";

  // Accès direct par URL: la création est interdite en lecture seule.
  useEffect(() => {
    if (isReadOnly) {
      router.replace(isForCreateTemplate ? "/fr/templates" : "/fr/contracts");
    }
  }, [isReadOnly, isForCreateTemplate, router]);

  if (isReadOnly) {
    return null;
  }

  return (
    <div className="flex-1">
      <ContractEditorWrapper
        document={null}
        idTemplate={templateId}
        isForCreateTemplate={isForCreateTemplate}
      />
    </div>
  );
}
