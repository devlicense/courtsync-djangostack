'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth-store';
import api from '@/lib/api';
import type { LoginForm, SignupForm } from '@/types';
import { toast } from 'sonner';

export function useLogin() {
  const { login } = useAuthStore();

  return useMutation({
    mutationFn: async (data: LoginForm) => {
      const res = await api.post('/auth/login', data);
      return res.data;
    },
    onSuccess: (data) => {
      login(data.data.user, data.data.accessToken);
      toast.success('Welcome back!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Login failed');
    }
  });
}

export function useSignup() {
  const { login } = useAuthStore();

  return useMutation({
    mutationFn: async (data: SignupForm) => {
      const res = await api.post('/auth/register', {
        name: data.name,
        email: data.email,
        password: data.password,
        role: data.role
      });
      return res.data;
    },
    onSuccess: (data) => {
      login(data.data.user, data.data.token);
      toast.success('Account created!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Signup failed');
    }
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (email: string) => {
      const res = await api.post('/auth/forgot-password', { email });
      return res.data;
    },
    onSuccess: () => {
      toast.success('If email exists, reset link has been sent. Check Mock Emails.');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to send reset email');
    }
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async ({ token, password }: { token: string; password: string }) => {
      const res = await api.post(`/auth/reset-password/${token}`, { password });
      return res.data;
    },
    onSuccess: () => {
      toast.success('Password reset! You can now sign in.');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Reset failed');
    }
  });
}

export function useCurrentUser() {
  const { token } = useAuthStore();

  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const res = await api.get('/auth/me');
      return res.data.data.user;
    },
    enabled: !!token
  });
}
