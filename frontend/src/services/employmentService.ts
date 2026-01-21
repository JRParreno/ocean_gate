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

export interface SeafarerDocument {
  id: string;
  type: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  uploadedAt: string;
  verifiedAt?: string;
  verifiedBy?: string;
}

export interface CurrentEmployer {
  id: string;
  companyName: string;
  agencyCode: string;
  email: string;
}

export interface EmploymentConfirmation {
  id: string;
  seafarerId: string;
  agencyId: string;
  confirmedAt?: string;
  confirmedBy?: string;
  status: 'UNEMPLOYED' | 'EMPLOYED' | 'PENDING_CONFIRMATION';
  notes?: string;
  createdAt: string;
  updatedAt: string;
  agency?: {
    id: string;
    companyName: string;
    agencyCode: string;
    email: string;
  };
}

export interface Seafarer {
  id: string;
  email: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  birthday?: string;
  address?: string;
  uniqueId: string;
  seamanBookNumber?: string;
  seamanBookIssueDate?: string;
  seamanBookExpiryDate?: string;
  seamanBookIssuingAuthority?: string;
  educationalBackground?: string;
  rank?: 'CADETS' | 'MESSMAN' | 'GALLEY' | 'MOTORMAN';
  role: string;
  emailVerified: boolean;
  employmentStatus: 'UNEMPLOYED' | 'EMPLOYED' | 'PENDING_CONFIRMATION';
  currentEmployerId?: string;
  currentEmployer?: CurrentEmployer;
  documents: SeafarerDocument[];
  employmentConfirmations: EmploymentConfirmation[];
  createdAt: string;
  updatedAt: string;
}

export interface SeafarerSearchResponse {
  seafarer: Seafarer;
}

export interface SeafarersListResponse {
  seafarers: Seafarer[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SeafarersStatsResponse {
  stats: {
    total: number;
    employment: {
      employed: number;
      unemployed: number;
      pending: number;
    };
    rank: {
      cadets: number;
      messman: number;
      galley: number;
      motorman: number;
    };
    verification: {
      emailVerified: number;
      emailUnverified: number;
    };
    documents: {
      withDocuments: number;
      withoutDocuments: number;
    };
  };
}

export interface GetSeafarersParams {
  page?: number;
  limit?: number;
  search?: string;
  employmentStatus?: 'UNEMPLOYED' | 'EMPLOYED' | 'PENDING_CONFIRMATION';
  rank?: 'CADETS' | 'MESSMAN' | 'GALLEY' | 'MOTORMAN';
}

export const employmentService = {
  async searchSeafarerByUniqueId(uniqueId: string): Promise<SeafarerSearchResponse> {
    const response = await api.get<SeafarerSearchResponse>(`/employment/seafarer/${uniqueId}`);
    return response.data;
  },

  async uploadDocumentForSeafarer(uniqueId: string, file: File, documentType: string): Promise<{ message: string; document: SeafarerDocument }> {
    const formData = new FormData();
    formData.append('document', file);
    formData.append('documentType', documentType);

    const response = await api.post<{ message: string; document: SeafarerDocument }>(
      `/employment/seafarer/${uniqueId}/upload-document`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  async updateSeafarerRank(uniqueId: string, rank: 'CADETS' | 'MESSMAN' | 'GALLEY'): Promise<{ message: string; seafarer: Seafarer }> {
    const response = await api.put<{ message: string; seafarer: Seafarer }>(
      `/employment/seafarer/${uniqueId}/rank`,
      { rank }
    );
    return response.data;
  },

  async getAgencySeafarers(params: GetSeafarersParams = {}): Promise<SeafarersListResponse> {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page.toString());
    if (params.limit) queryParams.append('limit', params.limit.toString());
    if (params.search) queryParams.append('search', params.search);
    if (params.employmentStatus) queryParams.append('employmentStatus', params.employmentStatus);
    if (params.rank) queryParams.append('rank', params.rank);

    const response = await api.get<SeafarersListResponse>(`/employment/seafarers?${queryParams.toString()}`);
    return response.data;
  },

  async getAgencySeafarersStats(): Promise<SeafarersStatsResponse> {
    const response = await api.get<SeafarersStatsResponse>('/employment/seafarers/stats');
    return response.data;
  },

  async hireSeafarerFromVisaApplication(visaApplicationId: string): Promise<{ message: string; confirmation: EmploymentConfirmation; seafarer: any }> {
    const response = await api.post<{ message: string; confirmation: EmploymentConfirmation; seafarer: any }>(
      `/employment/visa-application/${visaApplicationId}/hire`
    );
    return response.data;
  },

  async getMyEmploymentHistory(): Promise<{ employmentHistory: EmploymentConfirmation[] }> {
    const response = await api.get<{ employmentHistory: EmploymentConfirmation[] }>('/employment/my-history');
    return response.data;
  },
};

export default employmentService;

