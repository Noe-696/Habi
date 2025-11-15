'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth-hybrid';
import { Award, BarChart, Bell, Shield, Target, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalHabits: number;
  activeChallenges: number;
}

export default function AdminPage() {
  const { user, userData, loading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    activeUsers: 0,
    totalHabits: 0,
    activeChallenges: 0
  });

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    } else if (!loading && userData && userData.role !== 'admin') {
      router.push('/home');
    }
  }, [user, userData, loading, router]);

  // Cargar estadísticas desde la API
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/admin/stats');
        if (response.ok) {
          const data = await response.json();
          setStats(data.stats);
        }
      } catch (error) {
        console.error('Error loading admin stats:', error);
      }
    };

    if (userData?.role === 'admin') {
      fetchStats();
    }
  }, [userData]);

  if (loading) {
    return <div className="flex h-screen items-center justify-center">Cargando...</div>;
  }

  if (!userData || userData.role !== 'admin') {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Shield className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Panel de Administración</h1>
          <p className="text-muted-foreground">Gestión completa de HealthyHabits</p>
        </div>
      </div>

      <Alert className="border-primary/50 bg-primary/10">
        <Shield className="h-4 w-4" />
        <AlertDescription>
          Bienvenido, <strong>{userData.displayName}</strong>. Tienes acceso completo como administrador.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Gestión de Usuarios */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Gestión de Usuarios
            </CardTitle>
            <CardDescription>
              Ver, editar y moderar usuarios de la plataforma
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" variant="outline" onClick={() => router.push('/admin/usuarios')}>
              Administrar Usuarios
            </Button>
          </CardContent>
        </Card>

        {/* Gestión de Categorías */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart className="h-5 w-5 text-primary" />
              Categorías de Hábitos
            </CardTitle>
            <CardDescription>
              Crear y gestionar categorías disponibles
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" variant="outline" onClick={() => router.push('/admin/categorias')}>
              Gestionar Categorías
            </Button>
          </CardContent>
        </Card>

        {/* Gestión de Insignias */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-primary" />
              Insignias y Logros
            </CardTitle>
            <CardDescription>
              Definir insignias y criterios de obtención
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" variant="outline" onClick={() => router.push('/admin/insignias')}>
              Gestionar Insignias
            </Button>
          </CardContent>
        </Card>

        {/* Metas Comunitarias */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              Metas Comunitarias
            </CardTitle>
            <CardDescription>
              Establecer retos y metas para la comunidad
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" variant="outline" onClick={() => router.push('/admin/metas')}>
              Crear Metas
            </Button>
          </CardContent>
        </Card>

        {/* Notificaciones Masivas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              Notificaciones
            </CardTitle>
            <CardDescription>
              Enviar mensajes a todos los usuarios
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" variant="outline" onClick={() => router.push('/admin/notificaciones')}>
              Enviar Notificación
            </Button>
          </CardContent>
        </Card>

        {/* Estadísticas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart className="h-5 w-5 text-primary" />
              Estadísticas
            </CardTitle>
            <CardDescription>
              Ver métricas y reportes del sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" variant="outline" onClick={() => router.push('/admin/reportes')}>
              Ver Reportes
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Estadísticas Rápidas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Usuarios</CardDescription>
            <CardTitle className="text-3xl">{stats.totalUsers.toLocaleString()}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Usuarios Activos</CardDescription>
            <CardTitle className="text-3xl">{stats.activeUsers.toLocaleString()}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Hábitos Creados</CardDescription>
            <CardTitle className="text-3xl">{stats.totalHabits.toLocaleString()}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Retos Activos</CardDescription>
            <CardTitle className="text-3xl">{stats.activeChallenges}</CardTitle>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
