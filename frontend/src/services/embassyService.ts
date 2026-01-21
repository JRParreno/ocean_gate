import axios from "axios";
import { getApiUrl } from "../utils/apiConfig";
import type { VisaApplication } from "./visaService";

const API_URL = getApiUrl();

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface EmbassyApplicationResponse {
  applications: VisaApplication[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const embassyService = {
  async getApplications(params?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<EmbassyApplicationResponse> {
    const response = await api.get<EmbassyApplicationResponse>(
      "/embassy/applications",
      { params }
    );
    return response.data;
  },

  async processApplication(
    id: string,
    data: {
      status: string;
      notes?: string;
      rejectionReason?: string;
    }
  ): Promise<{ message: string; application: VisaApplication }> {
    const response = await api.put<{
      message: string;
      application: VisaApplication;
    }>(`/embassy/applications/${id}/process`, data);
    return response.data;
  },

  async uploadBiometrics(
    visaApplicationId: string,
    seafarerId: string,
    files: {
      photo?: File;
      signature?: File;
      fingerprint?: File;
    }
  ): Promise<{ message: string; biometrics: any }> {
    const formData = new FormData();
    formData.append("seafarerId", seafarerId);
    if (files.photo) {
      formData.append("photo", files.photo);
    }
    if (files.signature) {
      formData.append("signature", files.signature);
    }
    if (files.fingerprint) {
      formData.append("fingerprint", files.fingerprint);
    }

    const response = await api.post<{ message: string; biometrics: any }>(
      `/biometrics/visa/${visaApplicationId}/upload`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },
};

export default embassyService;
