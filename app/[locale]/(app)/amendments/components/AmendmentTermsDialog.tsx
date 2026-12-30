"use client";

import { FC, useState } from "react";
import { AlertCircle, FilePen, Save } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { DatePicker } from "@/components/custom/DatePicker";
import { SimpleSelect } from "@/components/custom/SimpleSelect";
import {
  useCreateAmendmentMutation,
  useUpdateAmendmentMutation,
} from "@/src/store/api/amendmentsApiSlice";
import { useGuardedRouter } from "@/src/navigation/NavigationGuard";
import { useGetContractByIdQuery } from "@/src/store/api/contractsSlice";
import { getCurrencyInfo } from "@/src/helpers/currency";
import { IAmendmentResponse } from "@/src/types/amendmentTypes";
import {
  amendmentToForm,
  buildAmendmentTermsRequest,
  EMPTY_AMENDMENT_FORM,
  MAX_AMENDMENT_SUMMARY_LENGTH,
} from "@/src/helpers/amendments";
import { operationError, operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { IAmendmentTermsForm } from "@/src/model/entities";

interface IAmendmentTermsDialog {
  isOpen: boolean;
  onClose: () => void;
  contractId: string;
  contractName: string;
  // Renseigné: modification d'un brouillon existant (sinon création)
  amendment?: IAmendmentResponse;
  // Échéance à laquelle répond l'avenant (création uniquement)
  deadlineId?: string;
}

const FIELD_CLASS =
  "w-full text-xs font-medium border rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-white focus:border-ui-brand outline-none text-ui-text/80";

const fieldBorder = (hasError: boolean) =>
  hasError ? "border-red-500" : "border-ui-separator";

// Valeur interne de l'option « Inchangée » (la liste déroulante gère mal "")
const UNCHANGED = "__none__";

// Monté seulement quand le dialogue est ouvert: le formulaire repart de zéro
const DialogBody: FC<Omit<IAmendmentTermsDialog, "isOpen">> = ({
  onClose,
  contractId,
  contractName,
  amendment,
  deadlineId,
}) => {
  const router = useGuardedRouter();
  const [createAmendment, { isLoading: isCreating }] =
    useCreateAmendmentMutation();
  const [updateAmendment, { isLoading: isUpdating }] =
    useUpdateAmendmentMutation();
  const isLoading = isCreating || isUpdating;
  const isEdit = !!amendment;
  // Un avenant ne change pas la devise: le montant reste dans celle du contrat
  const { data: contract } = useGetContractByIdQuery(contractId);
  const currencyInfo = getCurrencyInfo(contract?.currency);

  const [form, setForm] = useState<IAmendmentTermsForm>(
    amendment ? amendmentToForm(amendment) : EMPTY_AMENDMENT_FORM,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setField = <K extends keyof IAmendmentTermsForm>(
    key: K,
    value: IAmendmentTermsForm[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      delete next._form;
      return next;
    });
  };

  const handleSubmit = async () => {
    const { request, errors: validationErrors } =
      buildAmendmentTermsRequest(form);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      operationError("Veuillez corriger les champs en erreur.");
      return;
    }

    try {
      if (amendment) {
        await updateAmendment({ id: amendment.id, request }).unwrap();
        operationSuccess("Conditions mises à jour. Le texte a été régénéré.");
        onClose();
      } else {
        const created = await createAmendment({
          contractId,
          request: deadlineId ? { ...request, deadlineId } : request,
        }).unwrap();
        onClose();
        router.push(`/fr/amendments/${created.id}`);
      }
    } catch (e) {
      responseErrorApi(e);
    }
  };

  const renderError = (key: string) =>
    errors[key] ? (
      <p className="text-[10px] text-red-500 font-medium">{errors[key]}</p>
    ) : null;

  return (
    <div className="space-y-4">
      <p className="text-xs text-ui-textSubtle">
        {isEdit
          ? "Les conditions envoyées remplacent celles déjà proposées. Un champ vide reste inchangé."
          : `Indiquez ce qui change dans le contrat « ${contractName} ». Un champ vide reste inchangé.`}
      </p>

      <div className="space-y-1.5">
        <label
          htmlFor="amendment-summary"
          className="text-[11px] font-semibold text-ui-text/80"
        >
          Résumé de l&apos;avenant
        </label>
        <textarea
          id="amendment-summary"
          rows={2}
          maxLength={MAX_AMENDMENT_SUMMARY_LENGTH}
          value={form.summary}
          onChange={(e) => setField("summary", e.target.value)}
          placeholder="Ex : prolongation d'un an"
          disabled={isLoading}
          className={`${FIELD_CLASS} ${fieldBorder(!!errors.summary)}`}
        />
        {renderError("summary")}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor="amendment-effective"
            className="text-[11px] font-semibold text-ui-text/80"
          >
            Date d&apos;effet
          </label>
          <DatePicker
            id="amendment-effective"
            value={form.effectiveDate}
            onChange={(value) => setField("effectiveDate", value)}
            disabled={isLoading}
            className={errors.effectiveDate ? "border-red-500" : undefined}
          />
          {renderError("effectiveDate")}
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="amendment-expiration"
            className="text-[11px] font-semibold text-ui-text/80"
          >
            Nouvelle date de fin
          </label>
          <DatePicker
            id="amendment-expiration"
            value={form.expirationDate}
            onChange={(value) => setField("expirationDate", value)}
            disabled={isLoading}
            className={errors.expirationDate ? "border-red-500" : undefined}
          />
          {renderError("expirationDate")}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor="amendment-value"
            className="text-[11px] font-semibold text-ui-text/80"
          >
            Nouveau montant ({currencyInfo.code}, {currencyInfo.tax.short})
          </label>
          <Input
            id="amendment-value"
            inputMode="decimal"
            value={form.value}
            onChange={(e) => setField("value", e.target.value)}
            placeholder="Inchangé"
            disabled={isLoading}
            className={`text-xs ${fieldBorder(!!errors.value)}`}
          />
          {renderError("value")}
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="amendment-notice"
            className="text-[11px] font-semibold text-ui-text/80"
          >
            Nouveau préavis (jours)
          </label>
          <Input
            id="amendment-notice"
            inputMode="numeric"
            value={form.noticePeriodDays}
            onChange={(e) => setField("noticePeriodDays", e.target.value)}
            placeholder="Inchangé"
            disabled={isLoading}
            className={`text-xs ${fieldBorder(!!errors.noticePeriodDays)}`}
          />
          {renderError("noticePeriodDays")}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor="amendment-autorenew"
            className="text-[11px] font-semibold text-ui-text/80"
          >
            Reconduction tacite
          </label>
          <SimpleSelect
            id="amendment-autorenew"
            value={form.autoRenew || UNCHANGED}
            onChange={(value) =>
              setField(
                "autoRenew",
                (value === UNCHANGED ? "" : value) as "" | "true" | "false",
              )
            }
            options={[
              { value: UNCHANGED, label: "Inchangée" },
              { value: "true", label: "Oui" },
              { value: "false", label: "Non" },
            ]}
            disabled={isLoading}
            className={errors.autoRenew ? "border-red-500" : undefined}
          />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="amendment-renewal"
            className="text-[11px] font-semibold text-ui-text/80"
          >
            Période de reconduction (mois)
          </label>
          <Input
            id="amendment-renewal"
            inputMode="numeric"
            value={form.renewalPeriodMonths}
            onChange={(e) => setField("renewalPeriodMonths", e.target.value)}
            placeholder="Inchangée"
            disabled={isLoading}
            className={`text-xs ${fieldBorder(!!errors.renewalPeriodMonths)}`}
          />
          {renderError("renewalPeriodMonths")}
        </div>
      </div>

      {isEdit && (
        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
          Enregistrer de nouvelles conditions régénère le texte de
          l&apos;avenant : vos modifications manuelles du texte seront perdues.
          Pour retirer une modification déjà proposée, supprimez l&apos;avenant
          et recréez-le.
        </p>
      )}

      {errors._form && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
          {errors._form}
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          disabled={isLoading}
          className="text-xs font-semibold"
        >
          Annuler
        </Button>
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={isLoading}
          className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold px-6 flex items-center gap-2"
        >
          {isLoading ? (
            <Spinner className="size-4" />
          ) : isEdit ? (
            <Save className="w-3.5 h-3.5" />
          ) : (
            <FilePen className="w-3.5 h-3.5" />
          )}
          {isEdit ? "Mettre à jour les conditions" : "Générer l'avenant"}
        </Button>
      </div>
    </div>
  );
};

export const AmendmentTermsDialog: FC<IAmendmentTermsDialog> = ({
  isOpen,
  onClose,
  ...rest
}) => (
  <Dialog
    open={isOpen}
    onOpenChange={(open) => {
      if (!open) {
        onClose();
      }
    }}
  >
    <DialogContent className="sm:max-w-lg bg-white rounded-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="text-lg font-bold text-ui-text">
          {rest.amendment ? "Conditions de l'avenant" : "Nouvel avenant"}
        </DialogTitle>
        <DialogDescription className="text-xs text-ui-textSubtle">
          Modification des conditions d&apos;un contrat signé.
        </DialogDescription>
      </DialogHeader>

      {isOpen && <DialogBody onClose={onClose} {...rest} />}
    </DialogContent>
  </Dialog>
);
