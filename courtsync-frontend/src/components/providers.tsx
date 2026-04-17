'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import { Toaster } from 'sonner';
import { useEffect } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import api from '@/lib/api';

function AuthInitializer({ children }: { children: React.ReactNode }) {
  const { setUser, setLoading, token, logout } = useAuthStore();

  useEffect(() => {
    const initAuth = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get('/auth/me');
        if (data.success) {
          setUser(data.data.user);
        }
      } catch {
        logout();
      } finally {
        setLoading(false);
      }
    };
    initAuth();
  }, [token, setUser, setLoading, logout]);

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthInitializer>
        {children}
      </AuthInitializer>
      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#111118',
            border: '1px solid rgba(99, 102, 241, 0.2)',
            color: '#f8fafc'
          }
        }}
      />
    </QueryClientProvider>
  );
}
