'use client';

import { useAuth } from '@/hooks/use-auth-hybrid';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { BarChart3, TrendingUp, TrendingDown, Users, Target, Award, Calendar, Download, Activity } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  totalHabits: number;
  totalHabitEntries: number;
  totalChallenges: number;
  activeChallenges: number;
  totalBadges: number;
  totalBadgesEarned: number;
  avgHabitsPerUser: number;
  avgCompletionRate: number;
  topCategories: Array<{
    category: string;
    count: number;
    percentage: number;
  }>;
  userGrowth: Array<{
    period: string;
    count: number;
  }>;
  habitCompletionTrend: Array<{
    date: string;
    completionRate: number;
  }>;
}

export default function AdminReportesPage() {
  const { userData, loading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [periodo, setPeriodo] = useState('30dias');

  useEffect(() => {
    if (!loading && (!userData || userData.role !== 'admin')) {
      router.push('/home');
    }
  }, [loading, userData, router]);

  useEffect(() => {
    async function fetchStats() {
      try {
        setLoadingStats(true);
        const days = periodo === '7dias' ? 7 : periodo === '30dias' ? 30 : 90;
        const response = await fetch(`/api/admin/reports?days=${days}`);
        
        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Error al cargar estadísticas');
        }
        
        const data = await response.json();
        setStats(data);
      } catch (error: any) {
        console.error('Error fetching admin stats:', error);
        toast({
          title: "Error",
          description: error.message || "No se pudieron cargar las estadísticas",
          variant: "destructive"
        });
      } finally {
        setLoadingStats(false);
      }
    }

    if (userData?.role === 'admin') {
      fetchStats();
    }
  }, [userData, periodo, toast]);

  if (loading || loadingStats) {
    return <div className="flex h-screen items-center justify-center">Cargando estadísticas...</div>;
  }

  if (!userData || userData.role !== 'admin') {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Reportes del Sistema</h1>
          <p className="text-muted-foreground">Análisis completo de métricas y estadísticas</p>
        </div>
        <div className="flex gap-2">
          <Select value={periodo} onValueChange={setPeriodo}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7dias">Últimos 7 días</SelectItem>
              <SelectItem value="30dias">Últimos 30 días</SelectItem>
              <SelectItem value="90dias">Últimos 90 días</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Resumen General */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Total Usuarios
            </CardDescription>
            <CardTitle className="text-3xl">{stats?.totalUsers || 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm">
              <Badge variant="secondary" className="bg-green-100 text-green-700">
                {stats?.activeUsers || 0} activos
              </Badge>
              <Badge variant="secondary" className="bg-gray-100">
                {stats?.inactiveUsers || 0} inactivos
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Total Hábitos
            </CardDescription>
            <CardTitle className="text-3xl">{stats?.totalHabits || 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {stats?.avgHabitsPerUser?.toFixed(1) || 0} promedio por usuario
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              Tasa de Cumplimiento
            </CardDescription>
            <CardTitle className="text-3xl">{stats?.avgCompletionRate?.toFixed(0) || 0}%</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-1 text-sm">
              <TrendingUp className="h-4 w-4 text-green-500" />
              <span className="text-green-500">
                {stats?.totalHabitEntries || 0} entradas registradas
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Award className="h-4 w-4" />
              Insignias Otorgadas
            </CardDescription>
            <CardTitle className="text-3xl">{stats?.totalBadgesEarned || 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              De {stats?.totalBadges || 0} insignias disponibles
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Retos Comunitarios */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Retos Comunitarios
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Total Retos</p>
              <p className="text-2xl font-bold">{stats?.totalChallenges || 0}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Retos Activos</p>
              <p className="text-2xl font-bold text-green-600">{stats?.activeChallenges || 0}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Retos Completados</p>
              <p className="text-2xl font-bold">
                {(stats?.totalChallenges || 0) - (stats?.activeChallenges || 0)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Categorías Más Populares */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Categorías Más Populares
          </CardTitle>
          <CardDescription>Distribución de hábitos por categoría</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats?.topCategories && stats.topCategories.length > 0 ? (
              stats.topCategories.map((cat, index) => (
                <div key={index}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{cat.category}</span>
                      <Badge variant="outline">{cat.count} hábitos</Badge>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {cat.percentage.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No hay datos disponibles
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Crecimiento de Usuarios */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Crecimiento de Usuarios
            </CardTitle>
            <CardDescription>Nuevos registros por semana</CardDescription>
          </CardHeader>
          <CardContent>
            {stats?.userGrowth && stats.userGrowth.length > 0 ? (
              <div className="space-y-3">
                {stats.userGrowth.map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm">{item.period}</span>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{item.count} usuarios</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No hay datos de crecimiento
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Tendencia de Cumplimiento
            </CardTitle>
            <CardDescription>Tasa de completitud por día</CardDescription>
          </CardHeader>
          <CardContent>
            {stats?.habitCompletionTrend && stats.habitCompletionTrend.length > 0 ? (
              <div className="space-y-3">
                {stats.habitCompletionTrend.slice(0, 7).map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm">{item.date}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500"
                          style={{ width: `${item.completionRate}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium w-12 text-right">
                        {item.completionRate.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No hay datos de tendencia
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Métricas Adicionales */}
      <Card>
        <CardHeader>
          <CardTitle>Métricas de Engagement</CardTitle>
          <CardDescription>Análisis de participación de usuarios</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2 p-4 border rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Usuarios Activos</span>
                <TrendingUp className="h-4 w-4 text-green-500" />
              </div>
              <p className="text-2xl font-bold">
                {stats?.activeUsers && stats?.totalUsers
                  ? ((stats.activeUsers / stats.totalUsers) * 100).toFixed(1)
                  : 0}%
              </p>
              <p className="text-xs text-muted-foreground">
                {stats?.activeUsers || 0} de {stats?.totalUsers || 0} usuarios
              </p>
            </div>

            <div className="space-y-2 p-4 border rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Entradas por Usuario</span>
                <Activity className="h-4 w-4 text-blue-500" />
              </div>
              <p className="text-2xl font-bold">
                {stats?.totalUsers && stats?.totalHabitEntries
                  ? (stats.totalHabitEntries / stats.totalUsers).toFixed(1)
                  : 0}
              </p>
              <p className="text-xs text-muted-foreground">
                Promedio de registros
              </p>
            </div>

            <div className="space-y-2 p-4 border rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Insignias por Usuario</span>
                <Award className="h-4 w-4 text-yellow-500" />
              </div>
              <p className="text-2xl font-bold">
                {stats?.totalUsers && stats?.totalBadgesEarned
                  ? (stats.totalBadgesEarned / stats.totalUsers).toFixed(1)
                  : 0}
              </p>
              <p className="text-xs text-muted-foreground">
                Promedio ganadas
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
