'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useAdminAPI } from '@/hooks/use-admin-api';
import { useAuth } from '@/hooks/use-auth-hybrid';
import { useToast } from '@/hooks/use-toast';
import { Award, Edit, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

interface BadgeType {
  id: string;
  name: string;
  description: string;
  iconName: string;
  criteria: string;
  pointsValue: number;
  usersEarned: number;
}

export default function AdminInsigniasPage() {
  const { userData, loading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const adminAPI = useAdminAPI();
  
  const [badges, setBadges] = useState<BadgeType[]>([]);
  const [isLoadingBadges, setIsLoadingBadges] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBadge, setEditingBadge] = useState<BadgeType | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    iconName: '',
    criteria: '',
    pointsValue: 10
  });

  // Cargar insignias al montar el componente
  useEffect(() => {
    const fetchBadges = async () => {
      setIsLoadingBadges(true);
      const { data, error } = await adminAPI.getBadges();
      if (error) {
        toast({ title: "Error", description: error, variant: "destructive" });
      } else if (data?.badges) {
        setBadges(data.badges);
      }
      setIsLoadingBadges(false);
    };

    if (userData?.role === 'admin') {
      fetchBadges();
    }
  }, [userData]);

  if (loading) return <div className="flex h-screen items-center justify-center">Cargando...</div>;
  if (userData?.role !== 'admin') {
    router.push('/home');
    return null;
  }

  const handleOpenDialog = (badge?: BadgeType) => {
    if (badge) {
      setEditingBadge(badge);
      setFormData({
        name: badge.name,
        description: badge.description,
        iconName: badge.iconName,
        criteria: badge.criteria,
        pointsValue: badge.pointsValue
      });
    } else {
      setEditingBadge(null);
      setFormData({ name: '', description: '', iconName: '', criteria: '', pointsValue: 10 });
    }
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (editingBadge) {
      const { data, error } = await adminAPI.updateBadge(editingBadge.id, formData);
      if (error) {
        toast({ title: "Error", description: error, variant: "destructive" });
      } else {
        setBadges(badges.map(badge => 
          badge.id === editingBadge.id 
            ? { ...badge, ...formData }
            : badge
        ));
        toast({ title: "Insignia actualizada", description: "Los cambios se han guardado correctamente." });
      }
    } else {
      const { data, error } = await adminAPI.createBadge(formData);
      if (error) {
        toast({ title: "Error", description: error, variant: "destructive" });
      } else if (data?.badge) {
        setBadges([...badges, data.badge]);
        toast({ title: "Insignia creada", description: "La nueva insignia se ha creado exitosamente." });
      }
    }
    setDialogOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar esta insignia? Los usuarios que la tienen la perderán.')) {
      const { error } = await adminAPI.deleteBadge(id);
      if (error) {
        toast({ title: "Error", description: error, variant: "destructive" });
      } else {
        setBadges(badges.filter(badge => badge.id !== id));
        toast({ title: "Insignia eliminada", description: "La insignia se ha eliminado correctamente." });
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Gestión de Insignias</h1>
          <p className="text-muted-foreground">Define y administra los logros disponibles</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()}>
              <Plus className="mr-2 h-4 w-4" />
              Nueva Insignia
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingBadge ? 'Editar Insignia' : 'Nueva Insignia'}</DialogTitle>
              <DialogDescription>
                {editingBadge ? 'Modifica los datos de la insignia' : 'Define un nuevo logro para los usuarios'}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Nombre de la Insignia</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ej: Racha de 7 Días, Maestro del Agua"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Descripción</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe cómo se obtiene esta insignia"
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="iconName">Icono (Lucide)</Label>
                  <Input
                    id="iconName"
                    value={formData.iconName}
                    onChange={(e) => setFormData({ ...formData, iconName: e.target.value })}
                    placeholder="Ej: Star, Flame, Trophy"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="pointsValue">Puntos XP</Label>
                  <Input
                    id="pointsValue"
                    type="number"
                    value={formData.pointsValue}
                    onChange={(e) => setFormData({ ...formData, pointsValue: parseInt(e.target.value) })}
                    min="0"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="criteria">Criterio (código)</Label>
                <Input
                  id="criteria"
                  value={formData.criteria}
                  onChange={(e) => setFormData({ ...formData, criteria: e.target.value })}
                  placeholder="Ej: streak_7_days, habit_30_days"
                />
                <p className="text-xs text-muted-foreground">
                  Código único para identificar el criterio de obtención
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave}>Guardar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Insignias</CardDescription>
            <CardTitle className="text-3xl">{badges.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Más Popular</CardDescription>
            <CardTitle className="text-3xl">
              {Math.max(...badges.map(b => b.usersEarned))}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">usuarios han obtenido</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>XP Total Disponible</CardDescription>
            <CardTitle className="text-3xl">
              {badges.reduce((sum, b) => sum + b.pointsValue, 0)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Insignias Disponibles</CardTitle>
          <CardDescription>Logros que los usuarios pueden desbloquear</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead>Criterio</TableHead>
                <TableHead>XP</TableHead>
                <TableHead>Obtenida por</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {badges.map((badge) => (
                <TableRow key={badge.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-primary" />
                      {badge.name}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-xs truncate">{badge.description}</TableCell>
                  <TableCell>
                    <code className="text-xs bg-muted px-2 py-1 rounded">{badge.criteria}</code>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{badge.pointsValue} XP</Badge>
                  </TableCell>
                  <TableCell>{badge.usersEarned} usuarios</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenDialog(badge)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(badge.id)}
                      >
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

      <Card>
        <CardHeader>
          <CardTitle>Criterios Comunes</CardTitle>
          <CardDescription>Referencia rápida de criterios de insignias</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 text-sm">
            <p>• <code className="bg-muted px-2 py-1 rounded">streak_X_days</code> - Racha de X días consecutivos</p>
            <p>• <code className="bg-muted px-2 py-1 rounded">habit_X_days</code> - Completar un hábito X días</p>
            <p>• <code className="bg-muted px-2 py-1 rounded">category_X_habits</code> - Completar X hábitos de una categoría</p>
            <p>• <code className="bg-muted px-2 py-1 rounded">first_habit_completed</code> - Primer hábito completado</p>
            <p>• <code className="bg-muted px-2 py-1 rounded">level_X</code> - Alcanzar nivel X</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
