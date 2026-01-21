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

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SeafarerRegistrationData {
  email: string;
  password: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  birthday?: string;
  address?: string;
  rank?: 'CADETS' | 'MESSMAN' | 'GALLEY' | 'MOTORMAN';
}

export interface AgencyRegistrationData {
  email: string;
  password: string;
  agencyCode: string;
  companyName: string;
  dmwCertificate?: File;
  secCertificate?: File;
}

export interface EmbassyRegistrationData {
  email: string;
  password: string;
  name: string;
  country: string;
  address?: string;
  phone?: string;
  supportedCountries?: string[];
  supportedVisaTypes?: string[];
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    email: string;
    role: string;
    name?: string;
    uniqueId?: string;
    agencyCode?: string;
    companyName?: string;
    employmentStatus?: string;
    isSuperAdmin?: boolean;
  };
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/login", credentials);
    if (response.data.token) {
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
    }
    return response.data;
  },

  async registerSeafarer(
    data: SeafarerRegistrationData
  ): Promise<{ message: string; userId: string; uniqueId: string }> {
    const response = await api.post("/auth/register/seafarer", data);
    return response.data;
  },

  async registerAgency(
    data: AgencyRegistrationData
  ): Promise<{ message: string; agencyId: string }> {
    const formData = new FormData();
    formData.append("email", data.email);
    formData.append("password", data.password);
    formData.append("agencyCode", data.agencyCode);
    formData.append("companyName", data.companyName);

    if (data.dmwCertificate) {
      formData.append("dmwCertificate", data.dmwCertificate);
    }
    if (data.secCertificate) {
      formData.append("secCertificate", data.secCertificate);
    }

    const response = await api.post("/auth/register/agency", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  async registerEmbassy(
    data: EmbassyRegistrationData
  ): Promise<{ message: string; embassy: { id: string; email: string; name: string; country: string } }> {
    const response = await api.post("/embassy/register", data);
    return response.data;
  },

  async verifyEmail(token: string): Promise<{ message: string }> {
    const response = await api.get("/auth/verify-email", { params: { token } });
    return response.data;
  },

  logout(): void {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  },

  getToken(): string | null {
    return localStorage.getItem("token");
  },

  getUser(): any | null {
    const userStr = localStorage.getItem("user");
    return userStr ? JSON.parse(userStr) : null;
  },

  isAuthenticated(): boolean {
    return !!this.getToken();
  },

  async getProfile(): Promise<any> {
    const response = await api.get('/auth/profile');
    return response.data;
  },

  async updateProfile(data: {
    firstName?: string;
    lastName?: string;
    birthday?: string;
    address?: string;
    seamanBookNumber?: string;
    seamanBookIssueDate?: string;
    seamanBookExpiryDate?: string;
    seamanBookIssuingAuthority?: string;
    educationalBackground?: string;
    rank?: 'CADETS' | 'MESSMAN' | 'GALLEY' | 'MOTORMAN';
  }): Promise<{ message: string; user: any }> {
    const response = await api.put('/auth/profile', data);
    return response.data;
  },
};

export default authService;
