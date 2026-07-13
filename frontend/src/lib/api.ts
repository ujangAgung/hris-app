import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { authStore } from "@/store/authStore";

const AUTH_API_URL = import.meta.env.VITE_AUTH_API_URL ?? "http://localhost:8000/api";
const HRM_API_URL = import.meta.env.VITE_HRM_API_URL ?? "http://localhost:8080/api";
const PURCHASING_API_URL = import.meta.env.VITE_PURCHASING_API_URL ?? "http://localhost:8081/api";

/**
 * Instance axios polos, khusus untuk endpoint yang TIDAK boleh
 * ikut logika auto-refresh (login & refresh itu sendiri) — supaya
 * tidak terjadi infinite loop kalau refresh token-nya juga invalid.
 */
const bareAuthApi = axios.create({ baseURL: AUTH_API_URL });

let isRefreshing = false;
let pendingQueue: {
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}[] = [];

function processQueue(error: unknown, token: string | null = null) {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error || !token) reject(error);
    else resolve(token);
  });
  pendingQueue = [];
}

async function refreshAccessToken(): Promise<string> {
  const { refreshToken } = authStore.getState();

  if (!refreshToken) {
    throw new Error("Tidak ada refresh token tersimpan");
  }

  const response = await bareAuthApi.post("/auth/refresh", {
    refresh_token: refreshToken,
  });

  const { access_token, refresh_token } = response.data;
  authStore.getState().setAccessToken(access_token, refresh_token);

  return access_token;
}

/**
 * Buat instance axios yang otomatis:
 * - nempelin Bearer access token di tiap request
 * - kalau dapat 401, coba refresh token dulu, retry request yang gagal,
 *   dan antri request lain yang gagal di waktu bersamaan supaya nggak
 *   memicu banyak refresh call sekaligus.
 */
function createApiClient(baseURL: string): AxiosInstance {
  const client = axios.create({ baseURL });

  client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const { accessToken } = authStore.getState();
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as InternalAxiosRequestConfig & {
        _retry?: boolean;
      };

      const isAuthEndpoint =
        originalRequest?.url?.includes("/auth/login") ||
        originalRequest?.url?.includes("/auth/refresh");

      if (error.response?.status !== 401 || isAuthEndpoint || originalRequest._retry) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      if (isRefreshing) {
        // Request lain sedang nunggu refresh selesai, ikut antri saja.
        return new Promise((resolve, reject) => {
          pendingQueue.push({
            resolve: (token: string) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              resolve(client(originalRequest));
            },
            reject,
          });
        });
      }

      isRefreshing = true;

      try {
        const newToken = await refreshAccessToken();
        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return client(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        authStore.getState().logout();
        window.location.href = "/login";
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
  );

  return client;
}

export const authApi = createApiClient(AUTH_API_URL);
export const hrmApi = createApiClient(HRM_API_URL);
export const purchasingApi = createApiClient(PURCHASING_API_URL);
