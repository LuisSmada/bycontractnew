"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { IUser } from "@/src/model/entities";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { zodResolver } from "@hookform/resolvers/zod";
import { FC, useState } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { ChangePasswordDialog } from "./ChangePasswordDialog";
import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { PersonalDataSection } from "./PersonalDataSection";
import { NotificationPreferencesSection } from "./NotificationPreferencesSection";
import { useUpdateUserMutation } from "@/src/store/api/usersApiSlice";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";
import { IUpdateUserRequest } from "@/src/types/apiResponseType";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { emailSchema, nameSchema } from "@/src/helpers/validation";

interface IProfileSection {
  currentUser: IUser;
}

const profileSchema = z.object({
  firstName: nameSchema("prénom"),
  lastName: nameSchema("nom"),
  email: emailSchema,
});

type TProfileFormValues = z.infer<typeof profileSchema>;

export const ProfileSection: FC<IProfileSection> = ({ currentUser }) => {
  const [updateUser, { isLoading: isUpdatingUser }] = useUpdateUserMutation();
  const { isReadOnly } = useSubscriptionAccess();

  const [isEditing, setIsEditing] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);

  const {
    register: registerProfile,
    handleSubmit: handleSubmitProfile,
    reset: resetProfile,
    formState: {
      errors: profileErrors,
      isDirty: isProfileDirty,
      isSubmitting: isUpdatingProfile,
    },
  } = useForm<TProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: currentUser.firstName,
      lastName: currentUser.lastName,
      email: currentUser.email,
    },
  });

  // --- SOUMISSION : PROFIL ---
  const onSubmitProfile = async (data: TProfileFormValues) => {
    try {
      const payload: Partial<IUpdateUserRequest> = {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
      };
      await updateUser({ id: currentUser.id, request: payload }).unwrap();

      operationSuccess("Vos informations ont été mises à jour avec succès.");

      // 2. On met à jour les defaultValues pour réinitialiser le "isDirty"
      resetProfile(data);
      setIsEditing(false);
    } catch (error) {
      responseErrorApi(error);
    }
  };

  // On annule les modifications en rechargeant les valeurs par défaut
  const handleCancelEdit = () => {
    resetProfile();
    setIsEditing(false);
  };

  const getErrorClass = (hasError: boolean) =>
    hasError ? "border-red-500 focus-visible:ring-red-500" : "";

  return (
    <div className="bg-white rounded-2xl border border-ui-separator shadow-sm p-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* --- EN-TÊTE --- */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-lg font-bold text-ui-text">
            Informations personnelles
          </h2>
          <p className="text-sm text-ui-textSubtle mt-1">
            Gérez vos informations de contact et de sécurité.
          </p>
        </div>
        <Button
          variant="outline"
          className="text-xs font-semibold bg-transparent"
          onClick={() => setIsPasswordModalOpen(true)}
        >
          Changer le mot de passe
        </Button>
      </div>

      {/* --- AVATAR (Visuel non géré par RHF pour le moment) --- */}
      <div className="flex items-center gap-6 mb-8">
        <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-ui-separator">
          <Avatar className="w-20 h-20 flex items-center justify-center">
            <AvatarFallback className="bg-ui-brand/10 text-ui-brandHover text-xl font-bold">
              {`${currentUser.firstName.charAt(0).toUpperCase()}${currentUser.lastName.charAt(0).toUpperCase()}`}
            </AvatarFallback>
          </Avatar>
        </div>
        <div>
          <Button className="px-4 py-2 bg-ui-text text-white text-xs font-semibold rounded-lg hover:bg-ui-text/90 transition-colors">
            Uploader un avatar
          </Button>
          <p className="text-[10px] text-ui-textSubtle/80 mt-2">
            JPG, GIF ou PNG. Max 1Mo.
          </p>
        </div>
      </div>

      {/* --- FORMULAIRE PROFIL --- */}
      <form onSubmit={handleSubmitProfile(onSubmitProfile)} noValidate>
        {/* Contrôleur d'édition */}
        <div className="flex justify-end mb-4">
          {!isEditing ? (
            <Button
              type="button"
              variant="secondary"
              className="text-xs font-semibold"
              onClick={() => setIsEditing(true)}
              disabled={isReadOnly}
              title={
                isReadOnly
                  ? "Modification indisponible : abonnement inactif."
                  : undefined
              }
            >
              Éditer le profil
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              className="text-xs font-semibold text-ui-textSubtle hover:text-ui-text/90"
              onClick={handleCancelEdit}
              disabled={isUpdatingProfile}
            >
              Annuler
            </Button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <Label className="text-xs font-semibold text-ui-text/80">
                Prénom
              </Label>
              {profileErrors.firstName && (
                <span className="text-[10px] text-red-500">
                  {profileErrors.firstName.message}
                </span>
              )}
            </div>
            <Input
              type="text"
              disabled={!isEditing || isUpdatingProfile}
              className={cn(
                "input-form transition-all",
                getErrorClass(!!profileErrors.firstName),
                !isEditing && "bg-ui-bg cursor-not-allowed",
              )}
              {...registerProfile("firstName")}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <Label className="text-xs font-semibold text-ui-text/80">
                Nom
              </Label>
              {profileErrors.lastName && (
                <span className="text-[10px] text-red-500">
                  {profileErrors.lastName.message}
                </span>
              )}
            </div>
            <Input
              type="text"
              disabled={!isEditing || isUpdatingProfile}
              className={cn(
                "input-form transition-all",
                getErrorClass(!!profileErrors.lastName),
                !isEditing && "bg-ui-bg cursor-not-allowed",
              )}
              {...registerProfile("lastName")}
            />
          </div>

          <div className="space-y-1.5 col-span-2">
            <Label className="text-xs font-semibold text-ui-text/80">
              Adresse Email
            </Label>
            <Input
              type="email"
              autoComplete="email"
              maxLength={254}
              disabled={!isEditing || isUpdatingProfile}
              className={cn(
                "input-form transition-all",
                getErrorClass(!!profileErrors.email),
                !isEditing && "bg-ui-bg cursor-not-allowed",
              )}
              {...registerProfile("email")}
            />
            {profileErrors.email && (
              <span className="text-[10px] text-red-500">
                {profileErrors.email.message}
              </span>
            )}
          </div>
        </div>

        {/* BOUTON SAUVEGARDE PROFIL */}
        {isEditing && (
          <div className="mt-6 flex justify-end pt-6 border-t border-ui-separator/60">
            <Button
              type="submit"
              className="primary-button min-w-50"
              disabled={!isProfileDirty || isUpdatingProfile || isUpdatingUser}
            >
              {isUpdatingProfile || isUpdatingUser ? (
                <span className="flex items-center gap-2">
                  <Spinner className="size-4 text-white" /> Enregistrement...
                </span>
              ) : (
                "Enregistrer les modifications"
              )}
            </Button>
          </div>
        )}
      </form>

      <NotificationPreferencesSection userId={currentUser.id} />

      <PersonalDataSection />

      {/* ---------------------------------------------------- */}
      {/* ZONE DE DANGER : SUPPRESSION DU COMPTE               */}
      {/* ---------------------------------------------------- */}
      <div className="mt-10 pt-6 border-t border-ui-separator/60 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-rose-700">
            Supprimer mon compte
          </h3>
          <p className="text-xs text-ui-textSubtle mt-1">
            Supprime définitivement votre compte et toutes vos données
            (contrats, parties, modèles, fichiers).
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setIsDeleteAccountOpen(true)}
          className="text-xs font-semibold text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 shrink-0"
        >
          Supprimer mon compte
        </Button>
      </div>

      <DeleteAccountDialog
        isOpen={isDeleteAccountOpen}
        onClose={() => setIsDeleteAccountOpen(false)}
        userId={currentUser.id}
      />

      {/* ---------------------------------------------------- */}
      {/* MODALE CHANGEMENT DE MOT DE PASSE                    */}
      {/* ---------------------------------------------------- */}
      <ChangePasswordDialog
        isPasswordModalOpen={isPasswordModalOpen}
        setIsPasswordModalOpen={setIsPasswordModalOpen}
      />
    </div>
  );
};
