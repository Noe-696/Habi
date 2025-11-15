'use client';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth-hybrid';
import { Award, Medal, TrendingUp, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';

interface RankingUser {
  uid: string;
  displayName: string;
  xp: number;
  rank: number;
  level: string;
  badges: number;
  activeHabits: number;
}

export default function RankingPage() {
  const { userData, loading } = useAuth();
  const [rankings, setRankings] = useState<RankingUser[]>([]);
  const [userPosition, setUserPosition] = useState<number | null>(null);

  const getLevelName = (level: number): string => {
    if (level >= 20) return 'Leyenda';
    if (level >= 15) return 'Maestro';
    if (level >= 10) return 'Experto';
    if (level >= 5) return 'Avanzado';
    if (level >= 3) return 'Intermedio';
    return 'Principiante';
  };

  useEffect(() => {
    async function fetchRanking() {
      try {
        const response = await fetch(`/api/ranking?limit=50&userId=${userData?.uid || ''}`);
        if (!response.ok) throw new Error('Error al cargar ranking');
        
        const data = await response.json();
        
        // Transformar datos de la API al formato esperado
        const transformedRankings: RankingUser[] = data.ranking.map((user: any) => ({
          uid: user.uid,
          displayName: user.displayName || user.email.split('@')[0],
          xp: user.xp,
          rank: user.rank,
          level: getLevelName(user.level),
          badges: user.badgesCount || 0,
          activeHabits: user.activeHabits || 0,
        }));

        setRankings(transformedRankings);
        
        if (data.userPosition) {
          setUserPosition(data.userPosition);
        }
      } catch (error) {
        console.error('Error fetching ranking:', error);
      }
    }

    if (userData?.uid) {
      fetchRanking();
    }
  }, [userData]);

  if (loading) {
    return <div className="flex h-screen items-center justify-center">Cargando...</div>;
  }

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Trophy className="h-6 w-6 text-yellow-500" />;
      case 2: return <Medal className="h-6 w-6 text-gray-400" />;
      case 3: return <Award className="h-6 w-6 text-orange-600" />;
      default: return <span className="text-muted-foreground">#{rank}</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Ranking Global</h1>
        <p className="text-muted-foreground">Compite con otros usuarios y alcanza la cima</p>
      </div>

      {userPosition && (
        <Card className="border-primary/50 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Tu Posición
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="text-4xl font-bold text-primary">#{userPosition}</div>
                <div>
                  <p className="font-semibold">{userData?.displayName}</p>
                  <p className="text-sm text-muted-foreground">{userData?.xp || 0} puntos</p>
                </div>
              </div>
              <Badge variant="outline" className="text-primary border-primary">
                {rankings[userPosition - 1]?.level || 'Principiante'}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Top Usuarios</CardTitle>
          <CardDescription>Los usuarios más consistentes de la comunidad</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {rankings.map((user, index) => (
              <div
                key={user.uid}
                className={`flex items-center justify-between p-4 rounded-lg transition-colors ${
                  user.uid === userData?.uid ? 'bg-primary/10 border border-primary/20' : 'hover:bg-muted/50'
                }`}
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-12 flex justify-center">
                    {getRankIcon(user.rank)}
                  </div>
                  
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="bg-primary/20 text-primary font-bold">
                      {user.displayName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1">
                    <p className="font-semibold">
                      {user.displayName}
                      {user.uid === userData?.uid && (
                        <span className="ml-2 text-xs text-primary">(Tú)</span>
                      )}
                    </p>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{user.xp} XP</span>
                      <span>•</span>
                      <span>{user.badges} insignias</span>
                      <span>•</span>
                      <span>{user.activeHabits} hábitos activos</span>
                    </div>
                  </div>
                  
                  <Badge variant="outline">{user.level}</Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cómo Subir en el Ranking</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">
            • Completa tus hábitos diariamente para ganar XP
          </p>
          <p className="text-sm text-muted-foreground">
            • Mantén rachas largas para obtener bonificaciones
          </p>
          <p className="text-sm text-muted-foreground">
            • Desbloquea insignias para destacar en la comunidad
          </p>
          <p className="text-sm text-muted-foreground">
            • Participa en retos comunitarios para ganar XP extra
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
