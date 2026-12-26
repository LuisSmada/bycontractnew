"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useInitiateRegistrationMutation } from "@/src/store/api/authApiSlice";
import { operationError, operationSuccess } from "@/src/utils/operationsToasts";
import {
  getApiErrorMessage,
  getRateLimitMessage,
} from "@/src/utils/responseErrorApi";
import {
  emailSchema,
  nameSchema,
  newPasswordSchema,
} from "@/src/helpers/validation";
import {
  cooldownKey,
  useResendCooldown,
} from "@/src/helpers/useResendCooldown";
import { OtpVerificationStep } from "./OtpVerificationStep";
import { PasswordInput } from "@/components/custom/PasswordInput";

const registerSchema = z
  .object({
    firstName: nameSchema("prénom"),
    lastName: nameSchema("nom"),
    email: emailSchema,
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, "Veuillez confirmer le mot de passe."),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: "Vous devez accepter les conditions d'utilisation.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas.",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterForm = () => {
  const [step, setStep] = useState<"FORM" | "OTP">("FORM");
  const [pendingEmail, setPendingEmail] = useState("");

  const [initiateRegistration, { isLoading }] =
    useInitiateRegistrationMutation();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  // Même clé que l'étape OTP: revenir en arrière ne permet pas de renvoyer un code avant 30 s
  const watchedEmail = useWatch({ control, name: "email" });
  const { remaining: cooldown, start: startCooldown } = useResendCooldown(
    cooldownKey("register-otp", watchedEmail ?? ""),
  );

  const onSubmit = async (data: RegisterFormValues) => {
    if (cooldown > 0) {
      operationError(
        `Un code vient d'être envoyé à cette adresse. Patientez ${cooldown} s avant d'en demander un nouveau.`,
      );
      return;
    }

    const email = data.email.trim().toLowerCase();

    try {
      await initiateRegistration({
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email,
        password: data.password,
        acceptTerms: true,
      }).unwrap();

      startCooldown();
      setPendingEmail(email);
      setStep("OTP");
      operationSuccess("Code de vérification envoyé par email.");
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      const message =
        getRateLimitMessage(err) ||
        (status === 409
          ? "Un compte existe déjà avec cette adresse email."
          : getApiErrorMessage(err)) ||
        "Impossible de créer le compte pour le moment. Réessayez dans quelques instants.";
      operationError(message);
    }
  };

  const onInvalid = () => {
    operationError("Veuillez vérifier les champs du formulaire.");
  };

  const getErrorClass = (hasError: boolean) =>
    hasError ? "border-red-500 focus-visible:ring-red-500" : "";

  return (
    <div className="flex w-full h-full flex-col px-8 py-12 md:px-16 md:py-10 justify-start md:justify-center relative overflow-y-auto custom-scrollbar">
      <div className="mb-8">
        <Image
          src="/svg/BYC.svg"
          alt="Logo Miniaturized"
          className="w-24"
          width={96}
          height={96}
        />
      </div>

      {step === "OTP" ? (
        <OtpVerificationStep
          email={pendingEmail}
          onBack={() => setStep("FORM")}
        />
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit, onInvalid)}
          noValidate
          className="flex flex-col w-full max-w-sm"
        >
          <h1 className="text-2xl font-bold text-ui-text mb-2">
            Créer un compte
          </h1>
          <p className="text-sm text-ui-textSubtle font-medium mb-8">
            Rejoignez BYCONTRACT en quelques secondes
          </p>

          {/* PRÉNOM & NOM */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="flex flex-col">
              <Label className="text-sm font-medium text-ui-text mb-1">
                Prénom
              </Label>
              <Input
                type="text"
                autoComplete="given-name"
                maxLength={100}
                className={cn(
                  "input-form focus-visible:ring-transparent",
                  getErrorClass(!!errors.firstName),
                )}
                disabled={isLoading}
                {...register("firstName")}
              />
              {errors.firstName && (
                <span className="text-xs text-red-500 mt-1">
                  {errors.firstName.message}
                </span>
              )}
            </div>
            <div className="flex flex-col">
              <Label className="text-sm font-medium text-ui-text mb-1">
                Nom
              </Label>
              <Input
                type="text"
                autoComplete="family-name"
                maxLength={100}
                className={cn(
                  "input-form focus-visible:ring-transparent",
                  getErrorClass(!!errors.lastName),
                )}
                disabled={isLoading}
                {...register("lastName")}
              />
              {errors.lastName && (
                <span className="text-xs text-red-500 mt-1">
                  {errors.lastName.message}
                </span>
              )}
            </div>
          </div>

          {/* EMAIL */}
          <div className="flex flex-col mb-4">
            <Label className="text-sm font-medium text-ui-text mb-1">
              Adresse Email
            </Label>
            <Input
              type="email"
              autoComplete="email"
              maxLength={254}
              className={cn(
                "input-form focus-visible:ring-transparent",
                getErrorClass(!!errors.email),
              )}
              disabled={isLoading}
              {...register("email")}
            />
            {errors.email && (
              <span className="text-xs text-red-500 mt-1">
                {errors.email.message}
              </span>
            )}
          </div>

          {/* MOT DE PASSE */}
          <div className="flex flex-col mb-4">
            <Label className="text-sm font-medium text-ui-text mb-1">
              Mot de passe
            </Label>
            <PasswordInput
              autoComplete="new-password"
              maxLength={128}
              className={cn(
                "input-form focus-visible:ring-transparent",
                getErrorClass(!!errors.password),
              )}
              disabled={isLoading}
              {...register("password")}
            />
            {errors.password ? (
              <span className="text-xs text-red-500 mt-1">
                {errors.password.message}
              </span>
            ) : (
              <span className="text-xs text-ui-textSubtle mt-1">
                8 caractères minimum, avec au moins une lettre et un chiffre.
              </span>
            )}
          </div>

          {/* CONFIRMATION MOT DE PASSE */}
          <div className="flex flex-col mb-6">
            <Label className="text-sm font-medium text-ui-text mb-1">
              Confirmer le mot de passe
            </Label>
            <PasswordInput
              autoComplete="new-password"
              maxLength={128}
              className={cn(
                "input-form focus-visible:ring-transparent",
                getErrorClass(!!errors.confirmPassword),
              )}
              disabled={isLoading}
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <span className="text-xs text-red-500 mt-1">
                {errors.confirmPassword.message}
              </span>
            )}
          </div>

          {/* CGU CHECKBOX */}
          <div className="flex flex-col mb-8">
            <div className="flex items-center gap-2">
              <Controller
                name="acceptTerms"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={isLoading}
                    className={cn(
                      "data-checked:bg-ui-brand data-checked:border-0",
                      errors.acceptTerms && "border-red-500",
                    )}
                  />
                )}
              />
              <Controller
                name="acceptTerms"
                control={control}
                render={({ field }) => (
                  <label
                    className="text-sm font-medium text-ui-text cursor-pointer select-none"
                    onClick={() => {
                      if (!isLoading) field.onChange(!field.value);
                    }}
                  >
                    {"J'accepte les "}
                    <Link
                      href="/fr/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-ui-brand underline underline-offset-2"
                    >
                      conditions générales d&apos;utilisation
                    </Link>
                    {" et la "}
                    <Link
                      href="/fr/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-ui-brand underline underline-offset-2"
                    >
                      politique de confidentialité
                    </Link>
                  </label>
                )}
              />
            </div>
            {errors.acceptTerms && (
              <span className="text-xs text-red-500 mt-1">
                {errors.acceptTerms.message}
              </span>
            )}
          </div>

          {/* BOUTON SOUMISSION */}
          <Button
            type="submit"
            className="w-full justify-center primary-button mb-6"
            disabled={isLoading || cooldown > 0}
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Spinner className="size-4 text-white" />
                Envoi du code...
              </span>
            ) : cooldown > 0 ? (
              `Nouveau code possible dans ${cooldown} s`
            ) : (
              "Créer mon compte"
            )}
          </Button>

          {/* LIEN RETOUR CONNEXION */}
          <p className="text-center text-sm text-ui-textSubtle">
            Vous avez déjà un compte ?{" "}
            <Link
              href="/fr/login"
              className="text-ui-brand font-bold hover:underline"
            >
              Connectez-vous
            </Link>
          </p>
        </form>
      )}

      <div className="mt-10">
        <Button
          onClick={() => {}}
          disabled
          className="text-sm font-medium bg-white hover:bg-white border border-ui-border text-ui-textSubtle"
        >
          Français
        </Button>
      </div>
    </div>
  );
};
