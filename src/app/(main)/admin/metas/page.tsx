'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useAdminAPI } from '@/hooks/use-admin-api';
import { useAuth } from '@/hooks/use-auth-hybrid';
import { useToast } from '@/hooks/use-toast';
import { Calendar, Edit, Plus, Target, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

interface CommunityChallenge {
  id: string;
  name: string;
  description: string;
  goalDescription: string;
  commonGoal: string;
  durationDays: number;
  startDate: string;
  endDate: string;
  maxParticipants?: number;
  status: string;
  isActive: boolean;
  participants: number;
}

export default function AdminMetasPage() {
  const { userData, loading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const adminAPI = useAdminAPI();
  
  const [challenges, setChallenges] = useState<CommunityChallenge[]>([]);
  const [isLoadingChallenges, setIsLoadingChallenges] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<CommunityChallenge | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    goalDescription: '',
    commonGoal: '',
    durationDays: 30,
    startDate: '',
    endDate: '',
    maxParticipants: 0
  });

  // Cargar metas al montar el componente
  useEffect(() => {
    const fetchChallenges = async () => {
      setIsLoadingChallenges(true);
      const { data, error } = await adminAPI.getChallenges();
      if (error) {
        toast({ title: "Error", description: error, variant: "destructive" });
      } else if (data?.challenges) {
        setChallenges(data.challenges);
      }
      setIsLoadingChallenges(false);
    };

    if (userData?.role === 'admin') {
      fetchChallenges();
    }
  }, [userData]);

  if (loading) return <div className="flex h-screen items-center justify-center">Cargando...</div>;
  if (userData?.role !== 'admin') {
    router.push('/home');
    return null;
  }

  const handleOpenDialog = (challenge?: CommunityChallenge) => {
    if (challenge) {
      setEditingChallenge(challenge);
      setFormData({
        name: challenge.name,
        description: challenge.description,
        goalDescription: challenge.goalDescription,
        commonGoal: challenge.commonGoal,
        durationDays: challenge.durationDays,
        startDate: challenge.startDate,
        endDate: challenge.endDate,
        maxParticipants: challenge.maxParticipants || 0
      });
    } else {
      setEditingChallenge(null);
      const today = new Date().toISOString().split('T')[0];
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      const endDate = nextMonth.toISOString().split('T')[0];
      
      setFormData({ 
        name: '', 
        description: '', 
        goalDescription: '',
        commonGoal: '',
        durationDays: 30, 
        startDate: today,
        endDate: endDate,
        maxParticipants: 0
      });
    }
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (editingChallenge) {
      const { data, error } = await adminAPI.updateChallenge(editingChallenge.id, formData);
      if (error) {
        toast({ title: "Error", description: error, variant: "destructive" });
      } else {
        setChallenges(challenges.map(challenge => 
          challenge.id === editingChallenge.id 
            ? { ...challenge, ...formData }
            : challenge
        ));
        toast({ title: "Meta actualizada", description: "Los cambios se han guardado correctamente." });
      }
    } else {
      const { data, error } = await adminAPI.createChallenge(formData);
      if (error) {
        toast({ title: "Error", description: error, variant: "destructive" });
      } else if (data?.challenge) {
        setChallenges([...challenges, data.challenge]);
        toast({ title: "Meta creada", description: "La nueva meta comunitaria se ha creado exitosamente." });
      }
    }
    setDialogOpen(false);
  };

  const handleToggleActive = async (id: string) => {
    const challenge = challenges.find(c => c.id === id);
    if (!challenge) return;

    const { error } = await adminAPI.updateChallenge(id, { isActive: !challenge.isActive });
    if (error) {
      toast({ title: "Error", description: error, variant: "destructive" });
    } else {
      setChallenges(challenges.map(challenge => 
        challenge.id === id ? { ...challenge, isActive: !challenge.isActive } : challenge
      ));
      toast({ title: "Estado actualizado", description: "La meta ha sido actualizada." });
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar esta meta? Los participantes perderán el progreso.')) {
      const { error } = await adminAPI.deleteChallenge(id);
      if (error) {
        toast({ title: "Error", description: error, variant: "destructive" });
      } else {
        setChallenges(challenges.filter(challenge => challenge.id !== id));
        toast({ title: "Meta eliminada", description: "La meta comunitaria se ha eliminado correctamente." });
      }
    }
  };

  const activeChallenges = challenges.filter(c => c.isActive);
  const totalParticipants = challenges.reduce((sum, c) => sum + c.participants, 0);
  const completedChallenges = challenges.filter(c => c.status === 'completed');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Metas Comunitarias</h1>
          <p className="text-muted-foreground">Crea y gestiona retos para toda la comunidad</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()}>
              <Plus className="mr-2 h-4 w-4" />
              Nueva Meta Comunitaria
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingChallenge ? 'Editar Meta Comunitaria' : 'Nueva Meta Comunitaria'}</DialogTitle>
              <DialogDescription>
                {editingChallenge ? 'Modifica los datos de la meta' : 'Define un nuevo reto para la comunidad'}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Nombre de la Meta</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ej: Mes de Salud Colectiva"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Descripción</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe el reto que la comunidad debe completar"
                  rows={2}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="goalDescription">Descripción del Objetivo</Label>
                <Input
                  id="goalDescription"
                  value={formData.goalDescription}
                  onChange={(e) => setFormData({ ...formData, goalDescription: e.target.value })}
                  placeholder="Ej: Kilómetros recorridos en total por la comunidad"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="commonGoal">Meta Común</Label>
                <Input
                  id="commonGoal"
                  value={formData.commonGoal}
                  onChange={(e) => setFormData({ ...formData, commonGoal: e.target.value })}
                  placeholder="Ej: Alcanzar 1000 km entre todos los participantes"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="durationDays">Duración (días)</Label>
                  <Input
                    id="durationDays"
                    type="number"
                    value={formData.durationDays}
                    onChange={(e) => setFormData({ ...formData, durationDays: parseInt(e.target.value) })}
                    min="1"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="maxParticipants">Máx. Participantes</Label>
                  <Input
                    id="maxParticipants"
                    type="number"
                    value={formData.maxParticipants}
                    onChange={(e) => setFormData({ ...formData, maxParticipants: parseInt(e.target.value) || 0 })}
                    min="0"
                    placeholder="0 = ilimitado"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="startDate">Fecha de Inicio</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="endDate">Fecha de Fin</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave}>Guardar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Metas Activas</CardDescription>
            <CardTitle className="text-3xl">{activeChallenges.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Participantes</CardDescription>
            <CardTitle className="text-3xl">{totalParticipants}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Metas Completadas</CardDescription>
            <CardTitle className="text-3xl text-green-600">{completedChallenges.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Metas</CardDescription>
            <CardTitle className="text-3xl">{challenges.length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Metas Activas */}
      <Card>
        <CardHeader>
          <CardTitle>Metas en Progreso</CardTitle>
          <CardDescription>Retos comunitarios actualmente en curso</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {activeChallenges.map((challenge) => {
            const progress = challenge.participants > 0 ? Math.min((challenge.participants / (challenge.maxParticipants || 100)) * 100, 100) : 0;
            const isCompleted = challenge.status === 'completed';
            
            return (
              <div key={challenge.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Target className="h-5 w-5 text-primary" />
                      <h3 className="font-bold text-lg">{challenge.name}</h3>
                      {isCompleted && <Badge variant="default">✓ Completado</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">{challenge.description}</p>
                    <p className="text-xs text-muted-foreground">🎯 {challenge.goalDescription}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => handleOpenDialog(challenge)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleToggleActive(challenge.id)}>
                      Finalizar
                    </Button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">
                      {challenge.participants} participante{challenge.participants !== 1 ? 's' : ''}
                      {challenge.maxParticipants ? ` / ${challenge.maxParticipants} máx` : ''}
                    </span>
                    <span className="text-muted-foreground">{progress.toFixed(0)}% participación</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>

                <div className="flex items-center justify-between text-sm pt-2 border-t">
                  <div className="flex gap-4">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      {new Date(challenge.startDate).toLocaleDateString('es-ES')} - {new Date(challenge.endDate).toLocaleDateString('es-ES')}
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Target className="h-4 w-4" />
                      {challenge.durationDays} días
                    </div>
                  </div>
                  <Badge variant="outline" className="bg-primary/10">
                    {challenge.status === 'active' ? '🟢 Activo' : '⚪ Finalizado'}
                  </Badge>
                </div>
              </div>
            );
          })}
          
          {activeChallenges.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No hay metas activas en este momento. ¡Crea una nueva!
            </div>
          )}
        </CardContent>
      </Card>

      {/* Historial de Metas */}
      <Card>
        <CardHeader>
          <CardTitle>Historial de Metas</CardTitle>
          <CardDescription>Todas las metas comunitarias creadas</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Progreso</TableHead>
                <TableHead>Participantes</TableHead>
                <TableHead>Período</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {challenges.map((challenge) => (
                <TableRow key={challenge.id}>
                  <TableCell className="font-medium">{challenge.name}</TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="text-xs text-muted-foreground">
                        {challenge.participants} participantes
                      </div>
                      <Progress 
                        value={challenge.participants > 0 ? Math.min((challenge.participants / (challenge.maxParticipants || 100)) * 100, 100) : 0} 
                        className="h-1.5 w-24" 
                      />
                    </div>
                  </TableCell>
                  <TableCell>{challenge.participants}</TableCell>
                  <TableCell>
                    <div className="text-xs">
                      <div>{new Date(challenge.startDate).toLocaleDateString('es-ES')}</div>
                      <div className="text-muted-foreground">{new Date(challenge.endDate).toLocaleDateString('es-ES')}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={challenge.isActive ? "default" : "secondary"}>
                      {challenge.isActive ? 'Activa' : 'Finalizada'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={() => handleOpenDialog(challenge)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(challenge.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
