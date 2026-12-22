import apiClient from "./client";
export interface RegisterData {
  name: string;
  email: string;
  password: string;
  role: "user" | "chef" | "employer";
  employer?: {
    orgName: string;
    orgType: string;
    city?: string;
    country?: string;
    website?: string;
    description?: string;
  };
  country?: string | null;
  marketingSourceId: string;
  marketingOtherDetails?: string | null;
}
export interface LoginData {
  email: string;
  password: string;
}
export interface AuthUser {
  id: string;
  country?: string | null;
  name: string;
  email: string;
  role: "user" | "chef" | "admin" | "employer";
  bio: string | null;
  profile_image: string | null;
  created_at: string;
}
export interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: AuthUser;
}
export const registerUser = async (
  data: RegisterData,
): Promise<AuthResponse> =>
  (await apiClient.post<AuthResponse>("/auth/register", data)).data;
export const loginUser = async (
  data: LoginData,
): Promise<AuthResponse> =>
  (await apiClient.post<AuthResponse>("/auth/login", data)).data;
export const getCurrentUser = async (): Promise<AuthResponse> =>
  (await apiClient.get<AuthResponse>("/auth/me")).data;
export const getChefArea = async (): Promise<AuthResponse> =>
  (await apiClient.get<AuthResponse>("/auth/chef-area")).data;
export const getAdminArea = async (): Promise<AuthResponse> =>
  (await apiClient.get<AuthResponse>("/auth/admin-area")).data;

export interface SimpleAuthResponse {
  success: boolean;
  message: string;
  code?: string;
}

export const requestPasswordReset = async (
  email: string,
): Promise<SimpleAuthResponse> =>
  (
    await apiClient.post<SimpleAuthResponse>("/auth/forgot-password", {
      email,
    })
  ).data;

export const submitPasswordReset = async (
  token: string,
  password: string,
): Promise<SimpleAuthResponse> =>
  (
    await apiClient.post<SimpleAuthResponse>("/auth/reset-password", {
      token,
      password,
    })
  ).data;

export const confirmEmailAddress = async (
  token: string,
): Promise<SimpleAuthResponse> =>
  (
    await apiClient.post<SimpleAuthResponse>("/auth/verify-email", {
      token,
    })
  ).data;

/** Resend the confirmation link for an address that cannot sign in yet. */
export const resendVerificationEmail = async (
  email: string,
): Promise<SimpleAuthResponse> =>
  (
    await apiClient.post<SimpleAuthResponse>("/auth/resend-verification-email", {
      email,
    })
  ).data;
