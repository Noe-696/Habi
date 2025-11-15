'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useAdminAPI } from '@/hooks/use-admin-api';
import { useAuth } from '@/hooks/use-auth-hybrid';
import { useToast } from '@/hooks/use-toast';
import { Edit, FolderOpen, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

interface Category {
  id: string;
  name: string;
  description: string;
  iconName: string;
  color: string;
  isActive: boolean;
  habitsCount?: number;
}

export default function AdminCategoriasPage() {
  const { userData, loading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const adminAPI = useAdminAPI();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    iconName: '',
    color: '#388E3C',
    isActive: true
  });

  // Cargar categorías al montar el componente
  useEffect(() => {
    const fetchCategories = async () => {
      setIsLoadingCategories(true);
      const { data, error } = await adminAPI.getCategories();
      if (error) {
        toast({ title: "Error", description: error, variant: "destructive" });
      } else if (data?.categories) {
        setCategories(data.categories);
      }
      setIsLoadingCategories(false);
    };

    if (userData?.role === 'admin') {
      fetchCategories();
    }
  }, [userData]);

  if (loading) return <div className="flex h-screen items-center justify-center">Cargando...</div>;
  if (userData?.role !== 'admin') {
    router.push('/home');
    return null;
  }

  const handleOpenDialog = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        name: category.name,
        description: category.description,
        iconName: category.iconName,
        color: category.color,
        isActive: category.isActive
      });
    } else {
      setEditingCategory(null);
      setFormData({ name: '', description: '', iconName: '', color: '#388E3C', isActive: true });
    }
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (editingCategory) {
      // Actualizar categoría existente
      const { data, error } = await adminAPI.updateCategory(editingCategory.id, formData);
      if (error) {
        toast({ title: "Error", description: error, variant: "destructive" });
      } else {
        setCategories(categories.map(cat => 
          cat.id === editingCategory.id 
            ? { ...cat, ...formData }
            : cat
        ));
        toast({ title: "Categoría actualizada", description: "Los cambios se han guardado correctamente." });
      }
    } else {
      // Crear nueva categoría
      const { data, error } = await adminAPI.createCategory(formData);
      if (error) {
        toast({ title: "Error", description: error, variant: "destructive" });
      } else if (data?.category) {
        setCategories([...categories, data.category]);
        toast({ title: "Categoría creada", description: "La nueva categoría se ha creado exitosamente." });
      }
    }
    setDialogOpen(false);
  };

  const handleToggleActive = async (id: string) => {
    const category = categories.find(c => c.id === id);
    if (!category) return;

    const { error } = await adminAPI.updateCategory(id, { isActive: !category.isActive });
    if (error) {
      toast({ title: "Error", description: error, variant: "destructive" });
    } else {
      setCategories(categories.map(cat => 
        cat.id === id ? { ...cat, isActive: !cat.isActive } : cat
      ));
      toast({ title: "Estado actualizado", description: "La categoría ha sido actualizada." });
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar esta categoría? Los hábitos asociados quedarán sin categoría.')) {
      const { error } = await adminAPI.deleteCategory(id);
      if (error) {
        toast({ title: "Error", description: error, variant: "destructive" });
      } else {
        setCategories(categories.filter(cat => cat.id !== id));
        toast({ title: "Categoría eliminada", description: "La categoría se ha eliminado correctamente." });
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Gestión de Categorías</h1>
          <p className="text-muted-foreground">Administra las categorías de hábitos disponibles</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()}>
              <Plus className="mr-2 h-4 w-4" />
              Nueva Categoría
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingCategory ? 'Editar Categoría' : 'Nueva Categoría'}</DialogTitle>
              <DialogDescription>
                {editingCategory ? 'Modifica los datos de la categoría' : 'Completa los datos para crear una nueva categoría'}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Nombre de la Categoría</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ej: Salud, Productividad, etc."
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Descripción</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe el tipo de hábitos que incluye esta categoría"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="iconName">Icono (Lucide)</Label>
                  <Input
                    id="iconName"
                    value={formData.iconName}
                    onChange={(e) => setFormData({ ...formData, iconName: e.target.value })}
                    placeholder="Ej: Heart, BookOpen, etc."
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="color">Color</Label>
                  <Input
                    id="color"
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                />
                <Label htmlFor="isActive">Categoría activa</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave}>Guardar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Categorías Existentes</CardTitle>
          <CardDescription>
            {categories.filter(c => c.isActive).length} activas de {categories.length} totales
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead>Color</TableHead>
                <TableHead>Hábitos</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((category) => (
                <TableRow key={category.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <FolderOpen className="h-4 w-4" style={{ color: category.color }} />
                      {category.name}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-md truncate">{category.description}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 rounded" style={{ backgroundColor: category.color }} />
                      <span className="text-xs text-muted-foreground">{category.color}</span>
                    </div>
                  </TableCell>
                  <TableCell>{category.habitsCount || 0}</TableCell>
                  <TableCell>
                    <Badge variant={category.isActive ? "default" : "secondary"}>
                      {category.isActive ? 'Activa' : 'Inactiva'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggleActive(category.id)}
                      >
                        {category.isActive ? 'Desactivar' : 'Activar'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenDialog(category)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(category.id)}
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
    </div>
  );
}
