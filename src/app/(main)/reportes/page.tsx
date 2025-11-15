'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/use-auth-hybrid';
import { Award, BarChart3, Calendar as CalendarIcon, Download, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ReportData {
  stats: {
    totalHabits: number;
    activeHabits: number;
    completionPercentage: number;
    badgesEarned: number;
  };
  categoryStats: Array<{
    category: string;
    color: string;
    habitsCount: number;
    completionPercentage: number;
  }>;
  bestHabit: {
    name: string;
    completedCount: number;
    totalCount: number;
    completionPercentage: number;
  } | null;
  worstHabit: {
    name: string;
    completedCount: number;
    totalCount: number;
    completionPercentage: number;
  } | null;
  recentAchievements: Array<{
    name: string;
    description: string;
    iconName: string;
    earnedAt: string;
  }>;
}

export default function ReportesPage() {
  const { userData, loading } = useAuth();
  const [periodo, setPeriodo] = useState('30dias');
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  useEffect(() => {
    async function fetchReport() {
      if (!userData?.uid) return;
      
      setLoadingReport(true);
      try {
        const days = periodo === '7dias' ? 7 : periodo === '30dias' ? 30 : 90;
        const response = await fetch(`/api/reports?days=${days}`, {
          headers: {
            'x-user-id': userData.uid
          }
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.error('API Error:', errorData);
          throw new Error(errorData.error || 'Error al cargar reporte');
        }
        
        const data = await response.json();
        setReportData(data);
      } catch (error: any) {
        console.error('Error fetching report:', error);
        console.error('Error details:', error.message);
      } finally {
        setLoadingReport(false);
      }
    }

    fetchReport();
  }, [userData, periodo]);

  if (loading || loadingReport) {
    return <div className="flex h-screen items-center justify-center">Cargando...</div>;
  }

  const periodoOptions = [
    { value: '7dias', label: 'Últimos 7 días' },
    { value: '30dias', label: 'Últimos 30 días' },
    { value: '90dias', label: 'Últimos 3 meses' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Reportes de Progreso</h1>
          <p className="text-muted-foreground">Analiza tu desempeño y tendencias</p>
        </div>
        <Button variant="outline">
          <Download className="mr-2 h-4 w-4" />
          Exportar PDF
        </Button>
      </div>

      {/* Selector de Período */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            Período del Reporte
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Select value={periodo} onValueChange={setPeriodo}>
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {periodoOptions.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {periodo === 'personalizado' && (
              <div className="text-sm text-muted-foreground">
                Selecciona un rango de fechas personalizado
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Resumen General */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Hábitos Activos</CardDescription>
            <CardTitle className="text-3xl">
              {reportData?.stats.activeHabits || 0}/{reportData?.stats.totalHabits || 0}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              En el período seleccionado
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Cumplimiento Promedio</CardDescription>
            <CardTitle className="text-3xl">
              {reportData?.stats.completionPercentage.toFixed(0) || 0}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              <p className="text-sm text-muted-foreground">Seguimiento del período</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Racha Actual</CardDescription>
            <CardTitle className="text-3xl">{userData?.currentStreak || 0} días</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Racha actual del usuario
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Cumplimiento por Categoría */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Cumplimiento por Categoría
          </CardTitle>
          <CardDescription>Porcentaje de hábitos cumplidos en cada área</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {reportData?.categoryStats && reportData.categoryStats.length > 0 ? (
              reportData.categoryStats.map(category => (
                <div key={category.category}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">{category.category}</span>
                    <span className="text-sm text-muted-foreground">
                      {category.completionPercentage.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${category.completionPercentage}%`,
                        backgroundColor: category.color
                      }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No hay datos de categorías en este período
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Hábitos Destacados */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Hábito Más Consistente</CardTitle>
          </CardHeader>
          <CardContent>
            {reportData?.bestHabit ? (
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-full bg-green-500/20 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-green-500" />
                </div>
                <div>
                  <p className="font-semibold">{reportData.bestHabit.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Completado {reportData.bestHabit.completedCount}/{reportData.bestHabit.totalCount} días
                  </p>
                  <p className="text-sm text-green-500 font-medium">
                    {reportData.bestHabit.completionPercentage.toFixed(0)}% de cumplimiento
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No hay datos disponibles</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Necesita Más Atención</CardTitle>
          </CardHeader>
          <CardContent>
            {reportData?.worstHabit ? (
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-full bg-orange-500/20 flex items-center justify-center">
                  <BarChart3 className="h-5 w-5 text-orange-500" />
                </div>
                <div>
                  <p className="font-semibold">{reportData.worstHabit.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Completado {reportData.worstHabit.completedCount}/{reportData.worstHabit.totalCount} días
                  </p>
                  <p className="text-sm text-orange-500 font-medium">
                    {reportData.worstHabit.completionPercentage.toFixed(0)}% de cumplimiento
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No hay datos disponibles</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Logros del Período */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5" />
            Logros del Período
          </CardTitle>
        </CardHeader>
        <CardContent>
          {reportData?.recentAchievements && reportData.recentAchievements.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {reportData.recentAchievements.map((achievement, index) => (
                <div key={index} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Award className="h-8 w-8 text-yellow-500" />
                  <div>
                    <p className="font-semibold text-sm">{achievement.name}</p>
                    <p className="text-xs text-muted-foreground">{achievement.description}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              No hay logros recientes en este período. ¡Sigue trabajando en tus hábitos!
            </p>
          )}
        </CardContent>
      </Card>

      {/* Recomendaciones */}
      <Card>
        <CardHeader>
          <CardTitle>Recomendaciones Personalizadas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {reportData && reportData.stats.completionPercentage > 80 && (
            <p className="text-sm">
              • <strong>¡Excelente trabajo!</strong> Tu tasa de cumplimiento está por encima del 80%
            </p>
          )}
          {reportData?.worstHabit && (
            <p className="text-sm">
              • <strong>Enfócate en {reportData.worstHabit.name}:</strong> Este hábito tiene oportunidad de mejora
            </p>
          )}
          {userData?.currentStreak && userData.currentStreak > 3 && (
            <p className="text-sm">
              • <strong>Mantén tu racha:</strong> Llevas {userData.currentStreak} días consecutivos, ¡sigue así!
            </p>
          )}
          {reportData && reportData.stats.activeHabits === 0 && (
            <p className="text-sm">
              • <strong>Empieza hoy:</strong> Agrega tu primer hábito y comienza tu transformación
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
