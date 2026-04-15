
import axios, { type AxiosRequestConfig, type Method } from "axios";
import { config as appConfig } from "../config";
import { supabase } from "../supabase";

export const serverAxiosClient = (token?: string | null) => {
  return axios.create({
    baseURL: appConfig.server.url,
    headers: {
      "Content-Type": "application/json",
      Authorization: !token ? undefined : `Bearer ${token}`,
    },
  });
};

const request = async <T>(
  method: Method,
  path: string,
  config?: AxiosRequestConfig<any> | undefined,
  token?: string | null,
): Promise<ApiResponse<T>> => {
  try {
    let resolvedToken = token;
    if (resolvedToken === undefined) {
      const { data } = await supabase.auth.getSession();
      resolvedToken = data.session?.access_token;
    }

    const { status, data: serverResponse } = await serverAxiosClient(
      resolvedToken,
    ).request<ServerResponse<T>>({
      withCredentials: true,
      ...config,
      method,
      url: path,
    });

    const resolvedStatus = serverResponse.statusCode ?? status;

    if (serverResponse.success) {
      return {
        status: resolvedStatus,
        success: serverResponse.success,
        data: serverResponse.data,
        message: serverResponse.message,
        error: null,
      };
    } else {
      return {
        status: resolvedStatus,
        success: false,
        data: null,
        message: serverResponse.message,
        error: serverResponse.error,
      };
    }
  } catch (caughtError: unknown) {
    const axiosLikeError = caughtError as {
      message?: string;
      response?: {
        status?: number;
        data?: Partial<ServerResponse<never>>;
      };
    };

    const responseData = axiosLikeError.response?.data;

    return {
      status:
        responseData?.statusCode ??
        (axiosLikeError.response?.status ?? 500),
      success: false,
      message:
        responseData?.message ||
        axiosLikeError.message ||
        "Unknown error",
      error: responseData?.error ?? null,
      data: null,
    };
  }
};

export const server = {
  get: <T>(
    path: string,
    token?: string | null,
    config?: AxiosRequestConfig<any>,
  ) => request<T>("get", path, config, token),
  post: <T>(
    path: string,
    data: File | {},
    token?: string | null,
    config?: AxiosRequestConfig<any>,
  ) => request<T>("post", path, { data, ...config }, token),
  put: <T>(
    path: string,
    data: {},
    token?: string | null,
    config?: AxiosRequestConfig<any>,
  ) => request<T>("put", path, { data, ...config }, token),
  patch: <T>(
    path: string,
    data: {},
    token?: string | null,
    config?: AxiosRequestConfig<any>,
  ) => request<T>("patch", path, { data, ...config }, token),
  delete: (
    path: string,
    token?: string | null,
    config?: AxiosRequestConfig<any>,
  ) => request("delete", path, config, token),
};

// ============================ Types ============================

type ApiResponseSuccess<T> = {
  status: number;
  success: true;
  data: T;
  message?: string;
  error: null;
};

type ApiResponseError = {
  status: number;
  success: false;
  data: null;
  message: string;
  error: string | null;
};

export type ApiResponse<T = any> = ApiResponseSuccess<T> | ApiResponseError;

type ServerResponseSuccess<T> = {
  success: true;
  data: T;
  message: string;
  error: null;
  statusCode: number;
};

type ServerResponseError = {
  success: false;
  data: null;
  message: string;
  error: string | null;
  statusCode: number;
};

export type ServerResponse<T = any> =
  | ServerResponseSuccess<T>
  | ServerResponseError;
