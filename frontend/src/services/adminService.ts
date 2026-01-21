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

// Types
export interface DashboardStats {
  stats: {
    totalSeafarers: number;
    totalAgencies: number;
    totalAdmins: number;
    pendingValidations: number;
    verifiedSeafarers: number;
    verifiedAgencies: number;
  };
  recentRegistrations: any[];
}

export interface PaginatedResponse {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Specific paginated responses
export interface UsersPaginatedResponse extends PaginatedResponse {
  users: User[];
}

export interface AgenciesPaginatedResponse extends PaginatedResponse {
  agencies: Agency[];
}

export interface EmbassiesPaginatedResponse extends PaginatedResponse {
  embassies: Embassy[];
}

export interface DocumentsPaginatedResponse extends PaginatedResponse {
  documents: Document[];
}

export interface AdminsPaginatedResponse extends PaginatedResponse {
  admins: Admin[];
}

export interface EmploymentPaginatedResponse extends PaginatedResponse {
  confirmations: EmploymentConfirmation[];
}

export interface ReportsPaginatedResponse extends PaginatedResponse {
  reports: Report[];
}

export interface AuditLogsPaginatedResponse extends PaginatedResponse {
  logs: AuditLog[];
}

export interface User {
  id: string;
  email: string;
  name?: string;
  uniqueId: string;
  emailVerified: boolean;
  employmentStatus: string;
  createdAt: string;
  birthday?: string;
  address?: string;
  currentEmployer?: {
    id: string;
    companyName: string;
    agencyCode: string;
    email: string;
  };
  documents?: Document[];
  employmentConfirmations?: EmploymentConfirmation[];
}

export interface DetailedUser extends User {
  documents: Document[];
  employmentConfirmations: EmploymentConfirmation[];
  currentEmployer?: {
    id: string;
    companyName: string;
    agencyCode: string;
    email: string;
  };
}

export interface Agency {
  id: string;
  email: string;
  companyName: string;
  agencyCode: string;
  emailVerified: boolean;
  createdAt: string;
  _count?: {
    employedSeafarers: number;
    documents: number;
    employmentConfirmations: number;
  };
  documents?: Document[];
  employedSeafarers?: User[];
  employmentConfirmations?: EmploymentConfirmation[];
}

export interface DetailedAgency extends Agency {
  documents: Document[];
  employedSeafarers: User[];
  employmentConfirmations: EmploymentConfirmation[];
  _count: {
    employedSeafarers: number;
    documents: number;
    employmentConfirmations: number;
  };
}

export interface Embassy {
  id: string;
  email: string;
  name: string;
  country: string;
  address?: string;
  phone?: string;
  emailVerified: boolean;
  supportedCountries: string[];
  supportedVisaTypes: string[];
  createdAt: string;
  _count?: {
    visaApplications: number;
    appointmentSlots: number;
  };
  visaApplications?: any[];
  appointmentSlots?: any[];
}

export interface DetailedEmbassy extends Embassy {
  visaApplications: any[];
  appointmentSlots: any[];
  _count: {
    visaApplications: number;
    appointmentSlots: number;
  };
}

export interface Document {
  id: string;
  userId?: string;
  agencyId?: string;
  type: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  verificationStatus: string;
  uploadedAt: string;
  verifiedAt?: string;
  user?: {
    id: string;
    email: string;
    name?: string;
    uniqueId: string;
  };
  agency?: {
    id: string;
    email: string;
    companyName: string;
    agencyCode: string;
  };
}

export interface Admin {
  id: string;
  email: string;
  name?: string;
  role: string;
  isSuperAdmin: boolean;
  createdAt: string;
  _count?: {
    auditLogs: number;
    reports: number;
  };
}

export interface EmploymentConfirmation {
  id: string;
  seafarerId: string;
  agencyId: string;
  status: string;
  notes?: string;
  createdAt: string;
  seafarer?: {
    id: string;
    email: string;
    name?: string;
    uniqueId: string;
    employmentStatus: string;
  };
  agency?: {
    id: string;
    email: string;
    companyName: string;
    agencyCode: string;
  };
}

export interface Report {
  id: string;
  reportType: string;
  filters?: string;
  generatedBy: string;
  data?: string;
  createdAt: string;
  admin?: {
    email: string;
    name?: string;
  };
}

export interface AuditLog {
  id: string;
  actionType: string;
  details?: string;
  createdAt: string;
  user?: {
    email: string;
    name?: string;
    uniqueId: string;
  };
  agency?: {
    email: string;
    companyName: string;
    agencyCode: string;
  };
  admin?: {
    email: string;
    name?: string;
  };
}

export const adminService = {
  // Dashboard
  async getDashboardStats(): Promise<DashboardStats> {
    const response = await api.get<DashboardStats>("/admin/dashboard/stats");
    return response.data;
  },

  // User Management
  async getUsers(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<UsersPaginatedResponse> {
    const response = await api.get<UsersPaginatedResponse>("/admin/users", {
      params,
    });
    return response.data;
  },

  async getUserById(id: string): Promise<{ user: DetailedUser }> {
    const response = await api.get<{ user: DetailedUser }>(`/admin/users/${id}`);
    return response.data;
  },

  async updateUser(
    id: string,
    data: Partial<User>
  ): Promise<{ message: string; user: User }> {
    const response = await api.put<{ message: string; user: User }>(
      `/admin/users/${id}`,
      data
    );
    return response.data;
  },

  async deleteUser(id: string): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(
      `/admin/users/${id}`
    );
    return response.data;
  },

  async verifyUserEmail(id: string): Promise<{ message: string; user: User }> {
    const response = await api.post<{ message: string; user: User }>(
      `/admin/users/${id}/verify-email`
    );
    return response.data;
  },

  // Agency Management
  async getAgencies(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<AgenciesPaginatedResponse> {
    const response = await api.get<AgenciesPaginatedResponse>(
      "/admin/agencies",
      { params }
    );
    return response.data;
  },

  async getAgencyById(id: string): Promise<{ agency: DetailedAgency }> {
    const response = await api.get<{ agency: DetailedAgency }>(`/admin/agencies/${id}`);
    return response.data;
  },

  async updateAgency(
    id: string,
    data: Partial<Agency>
  ): Promise<{ message: string; agency: Agency }> {
    const response = await api.put<{ message: string; agency: Agency }>(
      `/admin/agencies/${id}`,
      data
    );
    return response.data;
  },

  async deleteAgency(id: string): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(
      `/admin/agencies/${id}`
    );
    return response.data;
  },

  async verifyAgencyEmail(
    id: string
  ): Promise<{ message: string; agency: Agency }> {
    const response = await api.post<{ message: string; agency: Agency }>(
      `/admin/agencies/${id}/verify-email`
    );
    return response.data;
  },

  // Embassy Management
  async getEmbassies(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<EmbassiesPaginatedResponse> {
    const response = await api.get<EmbassiesPaginatedResponse>(
      "/admin/embassies",
      { params }
    );
    return response.data;
  },

  async getEmbassyById(id: string): Promise<{ embassy: DetailedEmbassy }> {
    const response = await api.get<{ embassy: DetailedEmbassy }>(`/admin/embassies/${id}`);
    return response.data;
  },

  async updateEmbassy(
    id: string,
    data: Partial<Embassy>
  ): Promise<{ message: string; embassy: Embassy }> {
    const response = await api.put<{ message: string; embassy: Embassy }>(
      `/admin/embassies/${id}`,
      data
    );
    return response.data;
  },

  async deleteEmbassy(id: string): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(
      `/admin/embassies/${id}`
    );
    return response.data;
  },

  async verifyEmbassyEmail(id: string): Promise<{ message: string; embassy: Embassy }> {
    const response = await api.post<{ message: string; embassy: Embassy }>(
      `/admin/embassies/${id}/verify-email`
    );
    return response.data;
  },

  // Document Management
  async getDocuments(params?: {
    page?: number;
    limit?: number;
    search?: string;
    type?: string;
    verificationStatus?: string;
    userId?: string;
    agencyId?: string;
  }): Promise<DocumentsPaginatedResponse> {
    const response = await api.get<DocumentsPaginatedResponse>(
      "/admin/documents",
      { params }
    );
    return response.data;
  },

  async getDocumentById(id: string): Promise<{ document: Document }> {
    const response = await api.get<{ document: Document }>(
      `/admin/documents/${id}`
    );
    return response.data;
  },

  async verifyDocument(
    id: string,
    status: "VERIFIED" | "REJECTED",
    notes?: string
  ): Promise<{ message: string; document: Document }> {
    const response = await api.put<{ message: string; document: Document }>(
      `/admin/documents/${id}/verify`,
      { status, notes }
    );
    return response.data;
  },

  async deleteDocument(id: string): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(
      `/admin/documents/${id}`
    );
    return response.data;
  },

  // Admin Management
  async getAdmins(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<AdminsPaginatedResponse> {
    const response = await api.get<AdminsPaginatedResponse>("/admin/admins", {
      params,
    });
    return response.data;
  },

  async getAdminById(id: string): Promise<{ admin: Admin }> {
    const response = await api.get<{ admin: Admin }>(`/admin/admins/${id}`);
    return response.data;
  },

  async createAdmin(data: {
    email: string;
    password: string;
    name?: string;
    isSuperAdmin?: boolean;
  }): Promise<{ message: string; admin: Admin }> {
    const response = await api.post<{ message: string; admin: Admin }>(
      "/admin/admins",
      data
    );
    return response.data;
  },

  async updateAdmin(
    id: string,
    data: Partial<Admin>
  ): Promise<{ message: string; admin: Admin }> {
    const response = await api.put<{ message: string; admin: Admin }>(
      `/admin/admins/${id}`,
      data
    );
    return response.data;
  },

  async deleteAdmin(id: string): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(
      `/admin/admins/${id}`
    );
    return response.data;
  },

  // Employment Management
  async getEmploymentConfirmations(params?: {
    page?: number;
    limit?: number;
    status?: string;
    seafarerId?: string;
    agencyId?: string;
  }): Promise<EmploymentPaginatedResponse> {
    const response = await api.get<EmploymentPaginatedResponse>(
      "/admin/employment",
      { params }
    );
    return response.data;
  },

  async updateEmploymentStatus(
    id: string,
    status: string,
    notes?: string
  ): Promise<{ message: string; confirmation: EmploymentConfirmation }> {
    const response = await api.put<{
      message: string;
      confirmation: EmploymentConfirmation;
    }>(`/admin/employment/${id}/status`, { status, notes });
    return response.data;
  },

  // Reports
  async generateReport(
    reportType: string,
    filters?: any
  ): Promise<{ message: string; report: Report }> {
    const response = await api.post<{ message: string; report: Report }>(
      "/admin/reports/generate",
      { reportType, filters }
    );
    return response.data;
  },

  async getReports(params?: {
    page?: number;
    limit?: number;
    reportType?: string;
  }): Promise<ReportsPaginatedResponse> {
    const response = await api.get<ReportsPaginatedResponse>("/admin/reports", {
      params,
    });
    return response.data;
  },

  async getReportById(id: string): Promise<{ report: Report }> {
    const response = await api.get<{ report: Report }>(`/admin/reports/${id}`);
    return response.data;
  },

  // Audit Logs
  async getAuditLogs(params?: {
    page?: number;
    limit?: number;
    actionType?: string;
  }): Promise<AuditLogsPaginatedResponse> {
    const response = await api.get<AuditLogsPaginatedResponse>(
      "/admin/audit-logs",
      { params }
    );
    return response.data;
  },

  // Visa Application Management
  async getVisaApplications(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    country?: string;
    includeDeleted?: boolean;
  }): Promise<{
    applications: any[];
    pagination: PaginatedResponse['pagination'];
  }> {
    const response = await api.get('/admin/visa-applications', { params });
    return response.data;
  },

  async getVisaApplicationById(id: string): Promise<{ application: any }> {
    const response = await api.get(`/admin/visa-applications/${id}`);
    return response.data;
  },

  async deleteVisaApplication(id: string): Promise<{ message: string; application: any }> {
    const response = await api.delete(`/admin/visa-applications/${id}`);
    return response.data;
  },

  async restoreVisaApplication(id: string): Promise<{ message: string; application: any }> {
    const response = await api.post(`/admin/visa-applications/${id}/restore`);
    return response.data;
  },

  async permanentlyDeleteVisaApplication(id: string): Promise<{ message: string }> {
    const response = await api.delete(`/admin/visa-applications/${id}/permanent`);
    return response.data;
  },
};

export default adminService;
