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

export type VisaStatus =
  | "DRAFT"
  | "PENDING_DOCUMENTS"
  | "DOCUMENTS_SUBMITTED"
  | "BIOMETRICS_PENDING"
  | "BIOMETRICS_COLLECTED"
  | "SUBMITTED_TO_EMBASSY"
  | "UNDER_REVIEW"
  | "COMPLIANCE"
  | "APPROVED"
  | "REJECTED"
  | "ISSUED"
  | "READY_FOR_PICKUP"
  | "PICKUP_IN_PROGRESS"
  | "PICKED_UP"
  | "AT_MANNING_AGENCY"
  | "COLLECTED"
  | "CANCELLED";

export type VisaType =
  | "TOURIST"
  | "BUSINESS"
  | "WORK"
  | "TRANSIT"
  | "CREW"
  | "OTHER";

export interface VisaApplication {
  id: string;
  seafarerId: string;
  agencyId: string;
  embassyId?: string;
  biometricsId?: string;
  appointmentSlotId?: string;
  country: string;
  visaType: VisaType;
  status: VisaStatus;
  referenceNumber?: string;
  applicationDate: string;
  travelDate?: string;
  expiryDate?: string;
  submittedAt?: string;
  approvedAt?: string;
  issuedAt?: string;
  pickedUpAt?: string;
  receivedAtAgency?: string;
  collectedAt?: string;
  requiresBiometrics: boolean;
  biometricsCollected: boolean;
  requiresAppointment: boolean;
  appointmentScheduled: boolean;
  purpose?: string;
  notes?: string;
  rejectionReason?: string;
  seafarer?: {
    id: string;
    name?: string;
    uniqueId: string;
    email: string;
  };
  agency?: {
    id: string;
    companyName: string;
    agencyCode: string;
  };
  embassy?: {
    id: string;
    name: string;
    country: string;
    email: string;
    address?: string;
    phone?: string;
  };
  biometrics?: {
    id: string;
    expiresAt: string;
    collectedAt: string;
    photoPath?: string;
    signaturePath?: string;
    fingerprintData?: string;
  };
  appointmentSlot?: {
    id: string;
    scheduledDate: string;
    scheduledTime: string;
    status: string;
  };
  documents?: Array<{
    id: string;
    type: string;
    fileName: string;
    filePath: string;
    uploadedAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface Embassy {
  id: string;
  name: string;
  country: string;
  email: string;
  address?: string;
  phone?: string;
  supportedCountries: string[];
  supportedVisaTypes: VisaType[];
}

export interface BiometricsStatus {
  status: "VALID" | "EXPIRED" | "EXPIRING_SOON" | "MISSING";
  needsCollection: boolean;
  expiresAt?: string;
  collectedAt?: string;
  daysUntilExpiration?: number;
}

export interface VisaExpirationStatus {
  status: "VALID" | "EXPIRED" | "EXPIRING_SOON" | "NO_EXPIRY";
  daysUntilExpiration?: number;
}

export interface CreateVisaApplicationRequest {
  seafarerId: string;
  country: string;
  visaType: VisaType;
  travelDate?: string;
  purpose?: string;
  embassyId?: string;
}

export const visaService = {
  async createVisaApplication(
    data: CreateVisaApplicationRequest
  ): Promise<{ message: string; application: VisaApplication }> {
    const response = await api.post("/visa/applications", data);
    return response.data;
  },

  async getVisaApplications(params?: {
    status?: VisaStatus;
    country?: string;
    page?: number;
    limit?: number;
  }): Promise<{ applications: VisaApplication[]; pagination: any }> {
    const response = await api.get("/visa/applications", { params });
    return response.data;
  },

  async getVisaApplicationById(
    id: string
  ): Promise<{ application: VisaApplication }> {
    const response = await api.get(`/visa/applications/${id}`);
    return response.data;
  },

  async updateVisaApplication(
    id: string,
    data: {
      travelDate?: string;
      purpose?: string;
      notes?: string;
      embassyId?: string;
    }
  ): Promise<{ message: string; application: VisaApplication }> {
    const response = await api.put(`/visa/applications/${id}`, data);
    return response.data;
  },

  async uploadVisaDocument(
    id: string,
    file: File,
    documentType: string
  ): Promise<{ message: string; document: any }> {
    const formData = new FormData();
    formData.append("document", file);
    formData.append("documentType", documentType);

    const response = await api.post(
      `/visa/applications/${id}/documents`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  async submitToEmbassy(
    id: string,
    embassyId?: string,
    country?: string
  ): Promise<{ message: string; application: VisaApplication }> {
    const response = await api.post(`/visa/applications/${id}/submit`, {
      embassyId,
      country,
    });
    return response.data;
  },

  async getVisaApplicationsBySeafarer(
    seafarerId: string
  ): Promise<{ applications: VisaApplication[] }> {
    const response = await api.get(`/visa/seafarer/${seafarerId}/applications`);
    return response.data;
  },

  async getMyVisaApplications(): Promise<{ applications: VisaApplication[] }> {
    const response = await api.get('/visa/my-applications');
    return response.data;
  },

  async checkOngoingVisaApplication(
    seafarerId: string
  ): Promise<{
    hasOngoingApplication: boolean;
    application: VisaApplication | null;
  }> {
    const response = await api.get(
      `/visa/seafarer/${seafarerId}/ongoing-application`
    );
    return response.data;
  },

  async getAvailableEmbassies(
    country: string,
    visaType: VisaType
  ): Promise<{ embassies: Embassy[] }> {
    const response = await api.get("/visa/embassies/available", {
      params: { country, visaType },
    });
    return response.data;
  },

  async checkBiometricsStatus(seafarerId: string): Promise<BiometricsStatus> {
    const response = await api.get(
      `/visa/seafarer/${seafarerId}/biometrics-status`
    );
    return response.data;
  },

  async checkVisaExpiration(
    seafarerId: string
  ): Promise<{
    visas: Array<
      VisaApplication & { expirationStatus: VisaExpirationStatus | null }
    >;
  }> {
    const response = await api.get(`/visa/seafarer/${seafarerId}/visa-status`);
    return response.data;
  },

  async getRequiredDocumentsStatus(applicationId: string): Promise<{
    documents: Array<{
      type: string;
      uploaded: boolean;
      verified: boolean;
      fileName?: string;
      uploadedAt?: string;
      verifiedAt?: string;
      documentId?: string;
    }>;
    isValid: boolean;
    missing: string[];
    unverified: string[];
  }> {
    const response = await api.get(
      `/visa/applications/${applicationId}/required-documents`
    );
    return response.data;
  },

  async getVisaApplicationTimeline(applicationId: string): Promise<{
    timeline: Array<{
      status: string;
      label: string;
      completed: boolean;
      timestamp: string | null;
    }>;
    currentStatus: string;
    processingStatus: {
      isProcessing: boolean;
      daysElapsed: number;
      daysRemaining: number;
      shouldAdvance: boolean;
      status: "PENDING" | "PROCESSING" | "COMPLETED" | "N/A";
    };
    documentStatus: {
      isValid: boolean;
      missing: string[];
      unverified: string[];
      documents: Array<{
        type: string;
        uploaded: boolean;
        verified: boolean;
      }>;
    };
    nextSteps: string[];
  }> {
    const response = await api.get(
      `/visa/applications/${applicationId}/timeline`
    );
    return response.data;
  },

  async updatePickupStatus(
    id: string,
    status: "PICKUP_IN_PROGRESS" | "PICKED_UP" | "AT_MANNING_AGENCY"
  ): Promise<{ message: string; application: VisaApplication }> {
    const response = await api.put(`/visa/applications/${id}/pickup-status`, {
      status,
    });
    return response.data;
  },
};

export default visaService;
