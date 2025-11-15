'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/hooks/use-auth-hybrid';
import { useToast } from '@/hooks/use-toast';
import { Ban, Calendar, CheckCircle, Edit, Loader2, Mail, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

interface User {
  id: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: 'user' | 'admin';
  isActive: boolean;
  createdAt: string;
  xp: number;
  level: number;
  habitsCount: number;
  currentStreak: number;
}

export default function AdminUsuariosPage() {
  const { userData, loading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  
  const [users, setUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'user' | 'admin'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // Cargar usuarios desde la API
  const fetchUsers = async () => {
    try {
      setIsLoadingUsers(true);
      const params = new URLSearchParams();
      if (filterRole !== 'all') params.append('role', filterRole);
      if (filterStatus !== 'all') params.append('isActive', filterStatus === 'active' ? 'true' : 'false');
      if (searchTerm) params.append('search', searchTerm);

      const response = await fetch(`/api/admin/users?${params.toString()}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Error desconocido' }));
        throw new Error(errorData.error || 'Error al cargar usuarios');
      }
      
      const data = await response.json();
      setUsers(data.users || []);
    } catch (error: any) {
      console.error('Error fetching users:', error);
      toast({ 
        title: "Error", 
        description: error?.message || "No se pudieron cargar los usuarios",
        variant: "destructive"
      });
      setUsers([]);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (userData?.role === 'admin') {
      fetchUsers();
    }
  }, [userData, filterRole, filterStatus]);

  // Buscar con debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (userData?.role === 'admin') {
        fetchUsers();
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  if (loading) return <div className="flex h-screen items-center justify-center">Cargando...</div>;
  if (userData?.role !== 'admin') {
    router.push('/home');
    return null;
  }

  const handleToggleStatus = async (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (!user) return;

    try {
      const response = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, isActive: !user.isActive })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Error desconocido' }));
        throw new Error(errorData.error || 'Error al actualizar usuario');
      }

      setUsers(users.map(u => 
        u.id === userId ? { ...u, isActive: !u.isActive } : u
      ));

      toast({ 
        title: !user.isActive ? "Usuario activado" : "Usuario desactivado",
        description: `${user.displayName} ha sido ${!user.isActive ? 'activado' : 'desactivado'} correctamente.`
      });
    } catch (error: any) {
      console.error('Error toggling user status:', error);
      toast({ 
        title: "Error", 
        description: error?.message || "No se pudo actualizar el usuario",
        variant: "destructive"
      });
    }
  };

  const handleChangeRole = async (userId: string, newRole: 'user' | 'admin') => {
    const user = users.find(u => u.id === userId);
    if (!user) return;
    
    // Prevenir cambiar el propio rol
    if (user.email === userData?.email) {
      toast({ 
        title: "Acción no permitida", 
        description: "No puedes cambiar tu propio rol",
        variant: "destructive"
      });
      return;
    }

    try {
      const response = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role: newRole })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Error desconocido' }));
        throw new Error(errorData.error || 'Error al actualizar rol');
      }

      setUsers(users.map(u => 
        u.id === userId ? { ...u, role: newRole } : u
      ));

      toast({ 
        title: "Rol actualizado",
        description: `El rol ha sido cambiado a ${newRole === 'admin' ? 'administrador' : 'usuario'}.`
      });
    } catch (error: any) {
      console.error('Error changing user role:', error);
      toast({ 
        title: "Error", 
        description: error?.message || "No se pudo actualizar el rol",
        variant: "destructive"
      });
    }
  };

  const handleOpenUserDetails = (user: User) => {
    setEditingUser(user);
    setDialogOpen(true);
  };

  const stats = {
    total: users.length,
    active: users.filter(u => u.isActive).length,
    inactive: users.filter(u => !u.isActive).length,
    admins: users.filter(u => u.role === 'admin').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Gestión de Usuarios</h1>
          <p className="text-muted-foreground">Administra y modera los usuarios de la plataforma</p>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Usuarios</CardDescription>
            <CardTitle className="text-3xl">{stats.total}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Usuarios Activos</CardDescription>
            <CardTitle className="text-3xl text-green-600">{stats.active}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Usuarios Inactivos</CardDescription>
            <CardTitle className="text-3xl text-red-600">{stats.inactive}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Administradores</CardDescription>
            <CardTitle className="text-3xl text-primary">{stats.admins}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle>Filtros de Búsqueda</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre o email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            <Select value={filterRole} onValueChange={(value: any) => setFilterRole(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Filtrar por rol" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los roles</SelectItem>
                <SelectItem value="user">Usuarios</SelectItem>
                <SelectItem value="admin">Administradores</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Filtrar por estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="active">Activos</SelectItem>
                <SelectItem value="inactive">Inactivos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de Usuarios */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Usuarios ({isLoadingUsers ? '...' : users.length})</CardTitle>
          <CardDescription>Gestiona permisos, estado y roles de usuarios</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuario</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Nivel/XP</TableHead>
                <TableHead>Hábitos</TableHead>
                <TableHead>Racha</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingUsers ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                    <p className="text-sm text-muted-foreground mt-2">Cargando usuarios...</p>
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No se encontraron usuarios
                  </TableCell>
                </TableRow>
              ) : (
                users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={user.photoURL || undefined} />
                        <AvatarFallback>{user.displayName?.[0]?.toUpperCase() || 'U'}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{user.displayName || 'Usuario sin nombre'}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(user.createdAt).toLocaleDateString('es-ES')}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Select 
                      value={user.role} 
                      onValueChange={(value: 'user' | 'admin') => handleChangeRole(user.id, value)}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">Usuario</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.isActive ? "default" : "destructive"}>
                      {user.isActive ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">Nivel {user.level}</span>
                      <span className="text-xs text-muted-foreground">{user.xp} XP</span>
                    </div>
                  </TableCell>
                  <TableCell>{user.habitsCount}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-orange-50">
                      🔥 {user.currentStreak} días
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenUserDetails(user)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant={user.isActive ? "ghost" : "default"}
                        onClick={() => handleToggleStatus(user.id)}
                      >
                        {user.isActive ? (
                          <Ban className="h-4 w-4 text-destructive" />
                        ) : (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialog de Detalles de Usuario */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalles de Usuario</DialogTitle>
            <DialogDescription>Información completa del usuario seleccionado</DialogDescription>
          </DialogHeader>
          {editingUser && (
            <div className="grid gap-4 py-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={editingUser.photoURL || undefined} />
                  <AvatarFallback className="text-2xl">{editingUser.displayName?.[0]?.toUpperCase() || 'U'}</AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-xl font-bold">{editingUser.displayName || 'Usuario sin nombre'}</h3>
                  <p className="text-sm text-muted-foreground">{editingUser.email}</p>
                  <div className="flex gap-2 mt-2">
                    <Badge variant={editingUser.role === 'admin' ? 'default' : 'secondary'}>
                      {editingUser.role === 'admin' ? 'Administrador' : 'Usuario'}
                    </Badge>
                    <Badge variant={editingUser.isActive ? 'default' : 'destructive'}>
                      {editingUser.isActive ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <Label className="text-muted-foreground">Nivel</Label>
                  <p className="text-2xl font-bold">{editingUser.level}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Experiencia</Label>
                  <p className="text-2xl font-bold">{editingUser.xp} XP</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Hábitos Totales</Label>
                  <p className="text-2xl font-bold">{editingUser.habitsCount}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Racha Actual</Label>
                  <p className="text-2xl font-bold">🔥 {editingUser.currentStreak} días</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-muted-foreground">Fecha de Registro</Label>
                  <p className="text-lg font-medium">
                    {new Date(editingUser.createdAt).toLocaleDateString('es-ES', { 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => {
                    toast({ title: "Funcionalidad en desarrollo", description: "Próximamente podrás enviar emails a usuarios." });
                  }}
                >
                  <Mail className="mr-2 h-4 w-4" />
                  Enviar Email
                </Button>
                <Button 
                  variant={editingUser.isActive ? "destructive" : "default"}
                  className="flex-1"
                  onClick={() => {
                    handleToggleStatus(editingUser.id);
                    setDialogOpen(false);
                  }}
                >
                  {editingUser.isActive ? (
                    <>
                      <Ban className="mr-2 h-4 w-4" />
                      Desactivar Usuario
                    </>
                  ) : (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Activar Usuario
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
