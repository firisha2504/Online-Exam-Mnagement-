/**
 * Authentication Service
 * Handle Cognito authentication operations
 */

import api from './api';
import type { User, ApiResponse } from '../types';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  idToken: string;
  refreshToken: string;
  expiresIn: number;
  user: User;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: 'STUDENT' | 'INSTRUCTOR';
}

export interface RegisterResponse {
  userId: string;
  email: string;
  message: string;
}

class AuthService {
  /**
   * Login user
   * Note: This will be implemented with Cognito SDK on the backend
   */
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    // For now, this is a placeholder
    // In Phase 6, we'll implement actual Cognito authentication
    
    const response = await api.post<ApiResponse<LoginResponse>>(
      '/auth/login',
      credentials
    );

    if (response.data.success && response.data.data) {
      const { accessToken, idToken, refreshToken, user } = response.data.data;
      
      // Store tokens
      this.setTokens(accessToken, idToken, refreshToken);
      
      // Store user
      this.setUser(user);
      
      return response.data.data;
    }

    throw new Error('Login failed');
  }

  /**
   * Register new user
   */
  async register(userData: RegisterRequest): Promise<RegisterResponse> {
    const response = await api.post<ApiResponse<RegisterResponse>>(
      '/auth/register',
      userData
    );

    if (response.data.success && response.data.data) {
      return response.data.data;
    }

    throw new Error('Registration failed');
  }

  /**
   * Logout user
   */
  logout(): void {
    this.clearAuth();
    window.location.href = '/login';
  }

  /**
   * Get current user
   */
  async getCurrentUser(): Promise<User> {
    const response = await api.get<ApiResponse<User>>('/me');

    if (response.data.success && response.data.data) {
      this.setUser(response.data.data);
      return response.data.data;
    }

    throw new Error('Failed to get current user');
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }

  /**
   * Get access token
   */
  getAccessToken(): string | null {
    return localStorage.getItem('accessToken');
  }

  /**
   * Get stored user
   */
  getUser(): User | null {
    const userStr = localStorage.getItem('user');
    if (!userStr) return null;

    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }

  /**
   * Store tokens
   */
  private setTokens(accessToken: string, idToken: string, refreshToken: string): void {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('idToken', idToken);
    localStorage.setItem('refreshToken', refreshToken);
  }

  /**
   * Store user
   */
  private setUser(user: User): void {
    localStorage.setItem('user', JSON.stringify(user));
  }

  /**
   * Clear authentication data
   */
  private clearAuth(): void {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('idToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  }

  /**
   * Refresh access token
   */
  async refreshToken(): Promise<string> {
    const refreshToken = localStorage.getItem('refreshToken');
    
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await api.post<ApiResponse<{ accessToken: string }>>(
      '/auth/refresh',
      { refreshToken }
    );

    if (response.data.success && response.data.data) {
      const { accessToken } = response.data.data;
      localStorage.setItem('accessToken', accessToken);
      return accessToken;
    }

    throw new Error('Token refresh failed');
  }
}

export const authService = new AuthService();
