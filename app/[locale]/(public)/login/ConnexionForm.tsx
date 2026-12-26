"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FetchBaseQueryError } from "@reduxjs/toolkit/query/react";
import { PasswordInput } from "@/components/custom/PasswordInput";
import { useLoginMutation } from "@/src/store/api/authApiSlice";
import { operationError, operationSuccess } from "@/src/utils/operationsToasts";
import { getRateLimitMessage } from "@/src/utils/responseErrorApi";
import { emailSchema } from "@/src/helpers/validation";
import { getSafeRedirectPath } from "@/src/helpers/redirect";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useForm } from "react-hook-form";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import Link from "next/link";

const loginSchema = z.object({
  userLogin: emailSchema,
  userPassword: z.string().min(1, "Le mot de passe est requis."),
});

// Génération automatique du type TypeScript basé sur le schéma
type LoginFormValues = z.infer<typeof loginSchema>;

export const ConnexionForm = () => {
  const router = useRouter();
  const [login, { isLoading }] = useLoginMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      userLogin: "",
      userPassword: "",
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      await login({
        email: data.userLogin.trim().toLowerCase(),
        password: data.userPassword,
      }).unwrap();

      operationSuccess("Connexion réussie.");
      // Retour à la page demandée avant la connexion (ex: lien d'un email de rappel)
      const returnTo = getSafeRedirectPath(
        new URLSearchParams(window.location.search).get("next"),
      );
      router.push(returnTo ?? "/fr/dashboard");
    } catch (err: unknown) {
      const error = err as FetchBaseQueryError;
      const rateLimitMessage = getRateLimitMessage(err);
      if (rateLimitMessage) {
        operationError(rateLimitMessage);
      } else if (error?.status === 401 || error?.status === 403) {
        operationError("Email ou mot de passe incorrect. Veuillez réessayer.");
      } else {
        operationError(
          "Une erreur est survenue lors de la connexion au serveur.",
        );
      }
    }
  };

  // 4. SOUMISSION INVALIDE (Erreurs Zod capturées)
  const onInvalid = () => {
    operationError("Veuillez vérifier les champs du formulaire.");
  };

  const getErrorClass = (hasError: boolean) =>
    hasError ? "border-red-500" : "";

  return (
    <div className="flex w-full h-full flex-col px-8 py-12 md:px-16 md:py-10 justify-start md:justify-center relative overflow-y-auto custom-scrollbar">
      <div className="mb-10">
        <Image
          src={"/svg/BYC.svg"}
          alt="Logo Miniaturized"
          className="w-24"
          width={96}
          height={96}
        />
      </div>

      {/* handleSubmit prend deux fonctions : succès et échec */}
      <form
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        noValidate
        className="flex flex-col w-full max-w-sm"
      >
        <h1 className="text-2xl font-bold text-ui-text mb-2">
          Bienvenue sur la plateforme BYCONTRACT
        </h1>
        <p className="text-sm text-ui-textSubtle font-medium mb-8">
          Connectez-vous pour continuer
        </p>

        {/* CHAMP EMAIL */}
        <div className="flex flex-col mb-4">
          <Label className="text-sm font-medium text-ui-text mb-1">
            Adresse email
          </Label>
          <Input
            type="email"
            autoComplete="email"
            maxLength={254}
            className={cn(
              "input-form focus-visible:ring-transparent",
              getErrorClass(!!errors.userLogin),
            )}
            disabled={isLoading}
            {...register("userLogin")}
          />
          {errors.userLogin && (
            <span className="text-xs text-red-500 mt-1">
              {errors.userLogin.message}
            </span>
          )}
        </div>

        {/* CHAMP MOT DE PASSE */}
        <div className="flex flex-col mb-8">
          <Label className="text-sm font-medium text-ui-text mb-1">
            Mot de passe
          </Label>
          <PasswordInput
            type="password"
            autoComplete="current-password"
            className={cn(
              "input-form focus-visible:ring-transparent",
              getErrorClass(!!errors.userPassword),
            )}
            disabled={isLoading}
            {...register("userPassword")}
          />
          {errors.userPassword && (
            <span className="text-xs text-red-500 mt-1">
              {errors.userPassword.message}
            </span>
          )}
          <div className="w-full flex justify-end mt-2">
            <Link
              href="/fr/forgot-password"
              className="text-xs font-bold text-ui-brand hover:underline transition-all"
            >
              Mot de passe oublié ?
            </Link>
          </div>
        </div>

        {/* BOUTON SOUMISSION */}
        <Button
          type="submit"
          className="w-full justify-center primary-button"
          disabled={isLoading}
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <Spinner className="size-4 text-white" />
              Connexion en cours
            </span>
          ) : (
            "Connexion"
          )}
        </Button>
      </form>

      <div className="mt-10">
        <p className="text-center text-sm text-ui-textSubtle mb-8">
          {"Vous n'avez pas de compte ? "}{" "}
          <Link
            href="/fr/register"
            className="text-ui-brand font-bold hover:underline"
          >
            {"Créer un compte"}
          </Link>
        </p>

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
