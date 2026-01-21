import axios from 'axios';
import { getApiUrl } from '../utils/apiConfig';

const API_URL = getApiUrl();

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface Document {
  id: string;
  type: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  verificationStatus: string;
  uploadedAt: string;
}

export const documentService = {
  async uploadDocument(file: File, documentType: string): Promise<{ message: string; documents: Document[] }> {
    const formData = new FormData();
    formData.append('documents', file);
    formData.append('documentTypes', documentType);

    const response = await api.post('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  async getMyDocuments(): Promise<{ documents: Document[] }> {
    const response = await api.get('/documents/my-documents');
    return response.data;
  },
};

export default documentService;

