import axios from "axios";
import { getApiUrl } from "../utils/apiConfig";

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

export interface BiometricsData {
  fingerprintData?: string;
  photoPath?: string;
  signaturePath?: string;
}

export interface BiometricsFiles {
  photo?: File;
  signature?: File;
  fingerprint?: File;
}

export interface Biometrics {
  id: string;
  seafarerId: string;
  fingerprintData?: string;
  photoPath?: string;
  signaturePath?: string;
  collectedAt: string;
  expiresAt: string;
  collectedBy?: string;
  isExpired: boolean;
  status: {
    status: "VALID" | "EXPIRED" | "EXPIRING_SOON" | "MISSING";
    daysUntilExpiration?: number;
  };
}

export const biometricsService = {
  async collectBiometrics(
    seafarerId: string,
    files?: BiometricsFiles
  ): Promise<{ message: string; biometrics: Biometrics }> {
    const formData = new FormData();
    formData.append('seafarerId', seafarerId);
    
    if (files?.photo) {
      formData.append('photo', files.photo);
    }
    if (files?.signature) {
      formData.append('signature', files.signature);
    }
    if (files?.fingerprint) {
      formData.append('fingerprint', files.fingerprint);
    }

    const response = await api.post("/biometrics/collect", formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  async getBiometricsBySeafarer(seafarerId: string): Promise<{ biometrics: Biometrics }> {
    const response = await api.get(`/biometrics/seafarer/${seafarerId}`);
    return response.data;
  },

  async checkBiometricsStatus(seafarerId: string): Promise<{
    status: "VALID" | "EXPIRED" | "EXPIRING_SOON" | "MISSING";
    needsCollection: boolean;
    expiresAt?: string;
    collectedAt?: string;
    daysUntilExpiration?: number;
  }> {
    const response = await api.get(`/biometrics/seafarer/${seafarerId}/status`);
    return response.data;
  },

  async updateBiometrics(
    seafarerId: string,
    files?: BiometricsFiles
  ): Promise<{ message: string; biometrics: Biometrics }> {
    const formData = new FormData();
    
    if (files?.photo) {
      formData.append('photo', files.photo);
    }
    if (files?.signature) {
      formData.append('signature', files.signature);
    }
    if (files?.fingerprint) {
      formData.append('fingerprint', files.fingerprint);
    }

    const response = await api.put(`/biometrics/seafarer/${seafarerId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};

export default biometricsService;

