import { api } from '@/lib/api';
import { storage } from '@/lib/storage';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: any;
}

export const authService = {
  login: async (credentials: LoginRequest) => {
    const response = await api.post<any>('/auth/login', credentials);
    // Destructure from the 'data' field of the response
    const { access_token, refresh_token, user } = response.data.data;
    
    await Promise.all([
      storage.setToken(access_token),
      storage.setRefreshToken(refresh_token),
      storage.setUser(user),
    ]);
    
    return response.data.data;
  },

  logout: async () => {
    await storage.clear();
  },

  getCurrentUser: async () => {
    return storage.getUser();
  },

  refreshToken: async () => {
    const refreshToken = await storage.getRefreshToken();
    if (!refreshToken) throw new Error('No refresh token available');
    
    const response = await api.post<{ access_token: string }>('/auth/refresh', {
      refresh_token: refreshToken,
    });
    
    await storage.setToken(response.data.access_token);
    return response.data.access_token;
  },
};
