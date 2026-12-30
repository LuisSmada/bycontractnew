"use client";

import { SyntheticEvent, useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useUpdateFacturationInformationsMutation } from "@/src/store/api/subscriptionsApiSlice";
import { IFacturationInformations } from "@/src/types/apiResponseType";
import { operationError, operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { emailSchema, validatePostalCode } from "@/src/helpers/validation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const COUNTRIES = [
  { code: "FR", label: "France" },
  { code: "BE", label: "Belgique" },
  { code: "CH", label: "Suisse" },
  { code: "LU", label: "Luxembourg" },
  { code: "CA", label: "Canada" },
  //   { code: "DE", label: "Allemagne" },
  { code: "ES", label: "Espagne" },
  //   { code: "IT", label: "Italie" },
  { code: "GB", label: "Royaume-Uni" },
  { code: "US", label: "États-Unis" },
];

interface IFacturationDetailsForm {
  initialData: IFacturationInformations;
  // Fourni par le parcours d'abonnement: appelé une fois l'adresse enregistrée
  onSaved?: () => void;
  submitLabel?: string;
}

export const FacturationDetailsForm = ({
  initialData,
  onSaved,
  submitLabel = "Enregistrer les modifications",
}: IFacturationDetailsForm) => {
  const [updateFacturationInformations, { isLoading: isUpdating }] =
    useUpdateFacturationInformationsMutation();

  const [formData, setFormData] = useState<IFacturationInformations>({
    name: initialData.name ?? "",
    email: initialData.email ?? "",
    line1: initialData.line1 ?? "",
    line2: initialData.line2 ?? "",
    city: initialData.city ?? "",
    postalCode: initialData.postalCode ?? "",
    country: initialData.country || "FR",
  });

  const handleChange = (
    field: keyof IFacturationInformations,
    value: string,
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const isDirty =
    formData.name !== (initialData.name ?? "") ||
    formData.email !== (initialData.email ?? "") ||
    formData.line1 !== (initialData.line1 ?? "") ||
    (formData.line2 ?? "") !== (initialData.line2 ?? "") ||
    formData.city !== (initialData.city ?? "") ||
    formData.postalCode !== (initialData.postalCode ?? "") ||
    formData.country !== (initialData.country || "FR");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Stripe peut avoir enregistré un pays absent de la liste: on l'affiche tel quel
  const countryOptions = COUNTRIES.some((c) => c.code === formData.country)
    ? COUNTRIES
    : [...COUNTRIES, { code: formData.country, label: formData.country }];

  const handleSubmit = async (e: SyntheticEvent) => {
    e.preventDefault();

    const trimmed = {
      ...formData,
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      line1: formData.line1.trim(),
      city: formData.city.trim(),
      postalCode: formData.postalCode.trim(),
      line2: formData.line2?.trim() || undefined,
    };

    const newErrors: Record<string, string> = {};
    if (trimmed.name.length < 2) {
      newErrors.name =
        "Le nom ou la raison sociale est requis (2 caractères minimum).";
    }
    const emailResult = emailSchema.safeParse(trimmed.email);
    if (!emailResult.success) {
      newErrors.email = emailResult.error.issues[0].message;
    }
    if (trimmed.line1.length < 3) {
      newErrors.line1 = "L'adresse est requise.";
    }
    if (trimmed.city.length < 2) {
      newErrors.city = "La ville est requise.";
    }
    const postalCodeError = validatePostalCode(
      trimmed.postalCode,
      trimmed.country,
    );
    if (postalCodeError) {
      newErrors.postalCode = postalCodeError;
    }

    setFieldErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      operationError("Veuillez corriger les champs en erreur.");
      return;
    }

    try {
      await updateFacturationInformations(trimmed).unwrap();
      operationSuccess("Informations de facturation mises à jour.");
      onSaved?.();
    } catch (error) {
      responseErrorApi(error);
    }
  };

  const errorClass = (field: string) =>
    fieldErrors[field] ? "border-red-500" : "border-ui-separator";
  const renderError = (field: string) =>
    fieldErrors[field] ? (
      <p className="text-xs text-red-500">{fieldErrors[field]}</p>
    ) : null;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="p-6 bg-white space-y-5">
        {/* Nom / Raison sociale & Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="billing-name"
              className="text-xs font-semibold text-ui-text/80"
            >
              Nom complet ou Raison sociale
            </Label>
            <Input
              id="billing-name"
              maxLength={100}
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              placeholder="Ex: Groupe BEYOND SAS"
              className={`rounded-xl text-sm ${errorClass("name")}`}
            />
            {renderError("name")}
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="billing-email"
              className="text-xs font-semibold text-ui-text/80"
            >
              Email de facturation
            </Label>
            <Input
              id="billing-email"
              type="email"
              maxLength={254}
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              placeholder="comptabilite@entreprise.fr"
              className={`rounded-xl text-sm ${errorClass("email")}`}
            />
            {renderError("email")}
          </div>
        </div>

        {/* Adresse Ligne 1 & Ligne 2 */}
        <div className="space-y-1.5">
          <Label
            htmlFor="billing-line1"
            className="text-xs font-semibold text-ui-text/80"
          >
            Adresse
          </Label>
          <Input
            id="billing-line1"
            maxLength={200}
            value={formData.line1}
            onChange={(e) => handleChange("line1", e.target.value)}
            placeholder="10 Rue de la Paix"
            className={`rounded-xl text-sm ${errorClass("line1")}`}
          />
          {renderError("line1")}
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="billing-line2"
            className="text-xs font-semibold text-ui-text/80"
          >
            Complément d&apos;adresse{" "}
            <span className="text-ui-textSubtle/80 font-normal">
              (optionnel)
            </span>
          </Label>
          <Input
            id="billing-line2"
            maxLength={200}
            value={formData.line2 ?? ""}
            onChange={(e) => handleChange("line2", e.target.value)}
            placeholder="Bâtiment B, 3ème étage"
            className="rounded-xl border-ui-separator text-sm"
          />
        </div>

        {/* Code postal, Ville & Pays */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="billing-postalCode"
              className="text-xs font-semibold text-ui-text/80"
            >
              Code postal
            </Label>
            <Input
              id="billing-postalCode"
              maxLength={12}
              value={formData.postalCode}
              onChange={(e) => handleChange("postalCode", e.target.value)}
              placeholder="75002"
              className={`rounded-xl text-sm ${errorClass("postalCode")}`}
            />
            {renderError("postalCode")}
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="billing-city"
              className="text-xs font-semibold text-ui-text/80"
            >
              Ville
            </Label>
            <Input
              id="billing-city"
              maxLength={100}
              value={formData.city}
              onChange={(e) => handleChange("city", e.target.value)}
              placeholder="Paris"
              className={`rounded-xl text-sm ${errorClass("city")}`}
            />
            {renderError("city")}
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="billing-country"
              className="text-xs font-semibold text-ui-text/80"
            >
              Pays
            </Label>
            <Select
              items={countryOptions.map((c) => ({
                value: c.code,
                label: c.label,
              }))}
              value={formData.country}
              onValueChange={(value) => handleChange("country", value ?? "")}
              required
            >
              <SelectTrigger
                id="billing-country"
                className="w-full rounded-xl border-ui-separator bg-white text-sm text-ui-text"
              >
                <SelectValue placeholder="Sélectionner un pays" />
              </SelectTrigger>
              <SelectContent>
                {countryOptions.map((c) => (
                  <SelectItem key={c.code} value={c.code}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="p-4 border-t border-ui-separator/60 bg-ui-bg flex items-center justify-end">
        <Button
          type="submit"
          disabled={(!isDirty && !onSaved) || isUpdating}
          className="primary-button text-xs font-bold flex items-center gap-2 disabled:opacity-50"
        >
          {isUpdating ? (
            <>
              <Spinner className="size-3.5" />
              Enregistrement...
            </>
          ) : (
            <>
              <Save className="w-3.5 h-3.5" />
              {submitLabel}
            </>
          )}
        </Button>
      </div>
    </form>
  );
};
