import { useState, useCallback } from 'react';

export function useAdminAPI() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apiCall = useCallback(async (
    endpoint: string,
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
    body?: any
  ) => {
    setLoading(true);
    setError(null);

    try {
      const options: RequestInit = {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
      };

      if (body && method !== 'GET') {
        options.body = JSON.stringify(body);
      }

      const response = await fetch(endpoint, options);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Error desconocido' }));
        throw new Error(errorData.error || 'Error en la solicitud');
      }

      const data = await response.json();
      setLoading(false);
      return { data, error: null };
    } catch (err: any) {
      const errorMessage = err.message || 'Error en la solicitud';
      setError(errorMessage);
      setLoading(false);
      return { data: null, error: errorMessage };
    }
  }, []);

  // Usuarios
  const getUsers = useCallback((filters?: { role?: string; isActive?: string; search?: string }) => {
    const params = new URLSearchParams(filters as any);
    return apiCall(`/api/admin/users?${params.toString()}`);
  }, [apiCall]);

  const updateUser = useCallback((userId: string, updates: { role?: string; isActive?: boolean }) => {
    return apiCall('/api/admin/users', 'PATCH', { userId, ...updates });
  }, [apiCall]);

  // Categorías
  const getCategories = useCallback(() => {
    return apiCall('/api/admin/categories');
  }, [apiCall]);

  const createCategory = useCallback((category: any) => {
    return apiCall('/api/admin/categories', 'POST', category);
  }, [apiCall]);

  const updateCategory = useCallback((id: string, updates: any) => {
    return apiCall('/api/admin/categories', 'PATCH', { id, ...updates });
  }, [apiCall]);

  const deleteCategory = useCallback((id: string) => {
    return apiCall(`/api/admin/categories?id=${id}`, 'DELETE');
  }, [apiCall]);

  // Insignias
  const getBadges = useCallback(() => {
    return apiCall('/api/admin/badges');
  }, [apiCall]);

  const createBadge = useCallback((badge: any) => {
    return apiCall('/api/admin/badges', 'POST', badge);
  }, [apiCall]);

  const updateBadge = useCallback((id: string, updates: any) => {
    return apiCall('/api/admin/badges', 'PATCH', { id, ...updates });
  }, [apiCall]);

  const deleteBadge = useCallback((id: string) => {
    return apiCall(`/api/admin/badges?id=${id}`, 'DELETE');
  }, [apiCall]);

  // Metas Comunitarias
  const getChallenges = useCallback(() => {
    return apiCall('/api/admin/challenges');
  }, [apiCall]);

  const createChallenge = useCallback((challenge: any) => {
    return apiCall('/api/admin/challenges', 'POST', challenge);
  }, [apiCall]);

  const updateChallenge = useCallback((id: string, updates: any) => {
    return apiCall('/api/admin/challenges', 'PATCH', { id, ...updates });
  }, [apiCall]);

  const deleteChallenge = useCallback((id: string) => {
    return apiCall(`/api/admin/challenges?id=${id}`, 'DELETE');
  }, [apiCall]);

  // Notificaciones
  const getNotifications = useCallback((filters?: { type?: string; status?: string }) => {
    const params = new URLSearchParams(filters as any);
    return apiCall(`/api/admin/notifications?${params.toString()}`);
  }, [apiCall]);

  const sendNotification = useCallback((notification: any) => {
    return apiCall('/api/admin/notifications', 'POST', notification);
  }, [apiCall]);

  // Estadísticas
  const getStats = useCallback(() => {
    return apiCall('/api/admin/stats');
  }, [apiCall]);

  return {
    loading,
    error,
    // Usuarios
    getUsers,
    updateUser,
    // Categorías
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    // Insignias
    getBadges,
    createBadge,
    updateBadge,
    deleteBadge,
    // Metas
    getChallenges,
    createChallenge,
    updateChallenge,
    deleteChallenge,
    // Notificaciones
    getNotifications,
    sendNotification,
    // Estadísticas
    getStats,
  };
}
