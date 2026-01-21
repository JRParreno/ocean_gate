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

export type AppointmentStatus = "AVAILABLE" | "BOOKED" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

export interface AppointmentSlot {
  id: string;
  embassyId: string;
  visaApplicationId?: string;
  scheduledDate: string;
  scheduledTime: string;
  duration: number;
  status: AppointmentStatus;
  notes?: string;
  embassy?: {
    id: string;
    name: string;
    country: string;
    address?: string;
  };
  visaApplication?: {
    id: string;
    referenceNumber?: string;
    country: string;
    visaType: string;
    status: string;
    seafarer?: {
      id: string;
      name?: string;
      uniqueId: string;
      email?: string;
    };
    agency?: {
      id: string;
      companyName: string;
      agencyCode: string;
    };
  };
  createdAt: string;
  updatedAt: string;
}

export interface CreateAppointmentSlotRequest {
  scheduledDate: string;
  scheduledTime: string;
  duration?: number;
  notes?: string;
}

export interface BookAppointmentRequest {
  appointmentSlotId: string;
  visaApplicationId: string;
}

export const appointmentService = {
  async getAvailableAppointments(params: {
    embassyId: string;
    startDate?: string;
    endDate?: string;
    includeAvailability?: boolean;
  }): Promise<{ 
    appointments: AppointmentSlot[];
    availabilityByDate?: Record<string, { total: number; booked: number; available: number; isFull: boolean }>;
    maxPerDay?: number;
  }> {
    const response = await api.get("/appointments/available", { 
      params: { 
        ...params, 
        includeAvailability: params.includeAvailability ? 'true' : undefined 
      } 
    });
    return response.data;
  },

  async bookAppointment(data: BookAppointmentRequest & { scheduledDate?: string; scheduledTime?: string; embassyId?: string }): Promise<{ message: string; appointment: AppointmentSlot }> {
    const response = await api.post("/appointments/book", data);
    return response.data;
  },

  async cancelAppointment(id: string): Promise<{ message: string; appointment: AppointmentSlot }> {
    const response = await api.put(`/appointments/${id}/cancel`);
    return response.data;
  },

  async getAppointmentById(id: string): Promise<{ appointment: AppointmentSlot }> {
    const response = await api.get(`/appointments/${id}`);
    return response.data;
  },

  async createAppointmentSlot(data: CreateAppointmentSlotRequest): Promise<{ message: string; appointment: AppointmentSlot }> {
    const response = await api.post("/embassy/appointments", data);
    return response.data;
  },

  async updateAppointmentStatus(id: string, status: AppointmentStatus, notes?: string): Promise<{ message: string; appointment: AppointmentSlot }> {
    const response = await api.put(`/embassy/appointments/${id}/status`, { status, notes });
    return response.data;
  },

  async getEmbassyAppointments(params?: { date?: string; status?: string }): Promise<{ appointments: AppointmentSlot[] }> {
    const response = await api.get("/embassy/appointments", { params });
    return response.data;
  },
};

export default appointmentService;

