"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

import { CheckCircle2, ArrowLeft, RotateCcw } from "lucide-react";
import { operationError, operationSuccess } from "@/src/utils/operationsToasts";
import {
  getRateLimitMessage,
  responseErrorApi,
} from "@/src/utils/responseErrorApi";
import { useForgotPasswordMutation } from "@/src/store/api/authApiSlice";
import { emailSchema } from "@/src/helpers/validation";
import {
  cooldownKey,
  useResendCooldown,
} from "@/src/helpers/useResendCooldown";
import { useRouter } from "next/navigation";

const forgotPasswordSchema = z.object({
  email: emailSchema,
});

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const ForgotPasswordPage = () => {
  const router = useRouter();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [sentEmail, setSentEmail] = useState("");
  const [requestReset, { isLoading }] = useForgotPasswordMutation();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  // Un seul envoi toutes les 30 s par adresse, même après rechargement de la page
  const typedEmail = useWatch({ control, name: "email" });
  const { remaining: cooldown, start: startCooldown } = useResendCooldown(
    cooldownKey(
      "forgot-password",
      isSubmitted ? sentEmail : (typedEmail ?? ""),
    ),
  );

  const sendLink = async (email: string) => {
    if (cooldown > 0) {
      operationError(
        `Un email vient d'être envoyé. Patientez ${cooldown} s avant d'en demander un nouveau.`,
      );
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    try {
      await requestReset({ email: normalizedEmail }).unwrap();
      setSentEmail(normalizedEmail);
      startCooldown();
      setIsSubmitted(true);
      operationSuccess("Email de réinitialisation envoyé.");
    } catch (err) {
      const rateLimitMessage = getRateLimitMessage(err);
      if (rateLimitMessage) {
        operationError(rateLimitMessage);
        return;
      }
      responseErrorApi(err);
    }
  };

  const onSubmit = (data: ForgotPasswordValues) => sendLink(data.email);

  const getErrorClass = (hasError: boolean) =>
    hasError ? "border-red-500 focus-visible:ring-red-500" : "";

  return (
    <div className="flex w-full h-full flex-col px-8 py-12 md:px-16 md:py-20 justify-start md:justify-center relative overflow-y-auto">
      <div className="mb-10">
        <Image
          src={"/svg/BYC.svg"}
          alt="Logo Miniaturized"
          className="w-24"
          width={96}
          height={96}
        />
      </div>

      <div className="flex flex-col w-full max-w-sm">
        {isSubmitted ? (
          // ÉTAT DE SUCCÈS
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-500 text-center space-y-6 bg-ui-bg p-8 rounded-2xl border border-ui-separator/60">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-ui-text mb-2">
                Consultez vos emails
              </h2>
              <p className="text-sm text-ui-textSubtle">
                {
                  "Nous avons envoyé un lien de réinitialisation à l'adresse indiquée. Cliquez sur le lien pour créer un nouveau mot de passe."
                }
              </p>
            </div>
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => router.push("/fr/login")}
            >
              Retour à la connexion
            </Button>

            <div className="pt-4 border-t border-ui-separator text-xs text-ui-textSubtle flex items-center justify-center gap-1.5">
              <span>{"Vous n'avez rien reçu ?"}</span>
              {cooldown > 0 ? (
                <span className="font-semibold tabular-nums">
                  Renvoyer dans {cooldown}s
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => sendLink(sentEmail)}
                  disabled={isLoading}
                  className="font-semibold text-ui-brand hover:text-ui-brandHover inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <Spinner className="size-3" />
                  ) : (
                    <RotateCcw className="w-3 h-3" />
                  )}
                  Renvoyer le lien
                </button>
              )}
            </div>
          </div>
        ) : (
          // FORMULAIRE DE DEMANDE
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="animate-in fade-in duration-300"
          >
            <h1 className="text-2xl font-bold text-ui-text mb-2">
              Mot de passe oublié ?
            </h1>
            <p className="text-sm text-ui-textSubtle font-medium mb-8">
              {
                "Saisissez l'adresse email associée à votre compte pour recevoir un lien de réinitialisation."
              }
            </p>

            <div className="flex flex-col mb-8">
              <Label className="text-sm font-medium text-ui-text mb-1">
                Adresse Email
              </Label>
              <Input
                type="email"
                autoComplete="email"
                maxLength={254}
                placeholder="contact@exemple.com"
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

            <Button
              type="submit"
              className="w-full justify-center primary-button mb-6"
              disabled={isLoading || cooldown > 0}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <Spinner className="size-4 text-white" />
                  Envoi en cours...
                </span>
              ) : cooldown > 0 ? (
                `Nouvel envoi possible dans ${cooldown} s`
              ) : (
                "Envoyer le lien"
              )}
            </Button>

            <Link
              href="/fr/login"
              className="flex items-center justify-center gap-2 text-sm text-ui-textSubtle hover:text-ui-brand transition-colors font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour à la connexion
            </Link>
          </form>
        )}
      </div>
    </div>
  );
};
