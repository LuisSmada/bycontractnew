"use client";

import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

import { operationError, operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { useResetPasswordMutation } from "@/src/store/api/authApiSlice";
import { newPasswordSchema } from "@/src/helpers/validation";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { PasswordInput } from "@/components/custom/PasswordInput";

const resetPasswordSchema = z
  .object({
    newPassword: newPasswordSchema,
    confirmPassword: z.string().min(1, "Veuillez confirmer le mot de passe."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas.",
    path: ["confirmPassword"],
  });

type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const ResetPasswordPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data: ResetPasswordValues) => {
    if (!token) {
      operationError("Lien de réinitialisation invalide ou expiré.");
      return;
    }

    try {
      await resetPassword({ token, newPassword: data.newPassword }).unwrap();
      operationSuccess("Votre mot de passe a été modifié avec succès.");
      router.push("/fr/login");
    } catch (err) {
      const status = (err as { status?: number })?.status;
      if (status === 400 || status === 404 || status === 410) {
        operationError(
          "Le lien est invalide ou a expiré. Veuillez refaire une demande.",
        );
        return;
      }
      responseErrorApi(err);
    }
  };

  const getErrorClass = (hasError: boolean) =>
    hasError ? "border-red-500 focus-visible:ring-red-500" : "";

  if (!token) {
    return (
      <div className="flex w-full h-full flex-col px-8 py-12 md:px-16 md:py-10 justify-start md:justify-center relative overflow-y-auto">
        <div className="flex flex-col w-full max-w-sm">
          <h1 className="text-2xl font-bold text-ui-text mb-2">
            Lien invalide
          </h1>
          <p className="text-sm text-ui-textSubtle font-medium mb-8">
            Ce lien de réinitialisation est incomplet ou a expiré. Refaites une
            demande pour recevoir un nouveau lien.
          </p>
          <Link
            href="/fr/forgot-password"
            className="primary-button w-full justify-center text-center py-2"
          >
            Demander un nouveau lien
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full h-full flex-col px-8 py-12 md:px-16 md:py-10 justify-start md:justify-center relative overflow-y-auto custom-scrollbar ">
      <div className="mb-10">
        <Image
          src={"/svg/BYC.svg"}
          alt="Logo Miniaturized"
          className="w-24"
          width={96}
          height={96}
        />
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col w-full max-w-sm"
      >
        <h1 className="text-2xl font-bold text-ui-text mb-2">
          Nouveau mot de passe
        </h1>
        <p className="text-sm text-ui-textSubtle font-medium mb-8">
          Veuillez choisir un nouveau mot de passe sécurisé pour votre compte.
        </p>

        <div className="flex flex-col mb-4">
          <Label className="text-sm font-medium text-ui-text mb-1">
            Nouveau mot de passe
          </Label>
          <PasswordInput
            autoComplete="new-password"
            maxLength={128}
            className={cn(
              "input-form focus-visible:ring-transparent",
              getErrorClass(!!errors.newPassword),
            )}
            disabled={isLoading}
            {...register("newPassword")}
          />
          {errors.newPassword ? (
            <span className="text-xs text-red-500 mt-1">
              {errors.newPassword.message}
            </span>
          ) : (
            <span className="text-xs text-ui-textSubtle mt-1">
              8 caractères minimum, avec au moins une lettre et un chiffre.
            </span>
          )}
        </div>

        <div className="flex flex-col mb-8">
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

        <Button
          type="submit"
          className="w-full justify-center primary-button"
          disabled={isLoading}
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <Spinner className="size-4 text-white" />
              Modification en cours...
            </span>
          ) : (
            "Enregistrer le nouveau mot de passe"
          )}
        </Button>
      </form>
    </div>
  );
};
