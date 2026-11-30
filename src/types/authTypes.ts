import { UrlWithStringQuery } from "url";

export interface IAuthCredentials {
  email: string;
  password: string;
}

export interface IAuthResponse {
  message: string;
}

export interface IRegisterInitiateRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  // Obligatoire: le back répond 400 sans acceptation des CGU
  acceptTerms: true;
}

// GET /users/me/consent
export interface IConsentResponse {
  termsVersion: string | null;
  termsAcceptedAt: string | null;
  currentTermsVersion: string;
  upToDate: boolean;
}

export interface IRegisterVerifyRequest {
  email: string;
  otp: string;
}

export interface IResendOtpRequest {
  email: string;
}

export interface IForgotPasswordRequest {
  email: string;
}

export interface IResetPasswordRequest {
  token: string;
  newPassword: string;
}
