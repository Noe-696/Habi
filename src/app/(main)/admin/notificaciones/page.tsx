'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useAdminAPI } from '@/hooks/use-admin-api';
import { useAuth } from '@/hooks/use-auth-hybrid';
import { useToast } from '@/hooks/use-toast';
import { AlertCircle, Bell, CheckCircle, Clock, Filter, Send, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'announcement';
  targetAudience: 'all' | 'active' | 'inactive' | 'admins';
  sentAt: string;
  sentBy: string;
  recipientCount: number;
  status: 'draft' | 'sent' | 'scheduled';
}

export default function AdminNotificacionesPage() {
  const { userData, loading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const adminAPI = useAdminAPI();
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(true);

  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'info' as 'info' | 'success' | 'warning' | 'announcement',
    targetAudience: 'all' as 'all' | 'active' | 'inactive' | 'admins'
  });

  const [filterType, setFilterType] = useState<'all' | 'info' | 'success' | 'warning' | 'announcement'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'sent' | 'draft' | 'scheduled'>('all');

  // Cargar notificaciones al montar el componente
  useEffect(() => {
    const fetchNotifications = async () => {
      setIsLoadingNotifications(true);
      const { data, error } = await adminAPI.getNotifications({ type: filterType, status: filterStatus });
      if (error) {
        toast({ title: "Error", description: error, variant: "destructive" });
      } else if (data?.notifications) {
        setNotifications(data.notifications);
      }
      setIsLoadingNotifications(false);
    };

    if (userData?.role === 'admin') {
      fetchNotifications();
    }
  }, [userData, filterType, filterStatus]);

  if (loading) return <div className="flex h-screen items-center justify-center">Cargando...</div>;
  if (userData?.role !== 'admin') {
    router.push('/home');
    return null;
  }

  const handleSendNotification = async () => {
    if (!formData.title || !formData.message) {
      toast({ 
        title: "Error", 
        description: "Debes completar el título y el mensaje.",
        variant: "destructive"
      });
      return;
    }

    const notificationData = {
      ...formData,
      createdBy: userData?.displayName || 'Admin'
    };

    const { data, error } = await adminAPI.sendNotification(notificationData);
    
    if (error) {
      toast({ 
        title: "Error", 
        description: error,
        variant: "destructive"
      });
    } else if (data?.notification) {
      setNotifications([data.notification, ...notifications]);
      setFormData({
        title: '',
        message: '',
        type: 'info',
        targetAudience: 'all'
      });
      toast({ 
        title: "Notificación enviada", 
        description: `Se ha enviado a ${data.recipientCount || 0} usuarios exitosamente.`,
      });
    }
  };

  const filteredNotifications = notifications.filter(notif => {
    const matchesType = filterType === 'all' || notif.type === filterType;
    const matchesStatus = filterStatus === 'all' || notif.status === filterStatus;
    return matchesType && matchesStatus;
  });

  const stats = {
    total: notifications.length,
    sent: notifications.filter(n => n.status === 'sent').length,
    totalRecipients: notifications.reduce((sum, n) => sum + n.recipientCount, 0)
  };

  const getTypeColor = (type: string) => {
    switch(type) {
      case 'success': return 'bg-green-100 text-green-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800';
      case 'announcement': return 'bg-purple-100 text-purple-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  const getTypeIcon = (type: string) => {
    switch(type) {
      case 'success': return <CheckCircle className="h-4 w-4" />;
      case 'warning': return <AlertCircle className="h-4 w-4" />;
      case 'announcement': return <Bell className="h-4 w-4" />;
      default: return <Bell className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Notificaciones Masivas</h1>
        <p className="text-muted-foreground">Envía mensajes a todos los usuarios de la plataforma</p>
      </div>

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Enviadas</CardDescription>
            <CardTitle className="text-3xl">{stats.sent}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Destinatarios Totales</CardDescription>
            <CardTitle className="text-3xl">{stats.totalRecipients.toLocaleString()}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Esta Semana</CardDescription>
            <CardTitle className="text-3xl">3</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Formulario de Nueva Notificación */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="h-5 w-5 text-primary" />
            Enviar Nueva Notificación
          </CardTitle>
          <CardDescription>Crea y envía un mensaje a los usuarios de la plataforma</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert className="border-primary/50 bg-primary/10">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Las notificaciones se enviarán inmediatamente a todos los usuarios del grupo seleccionado. 
              Asegúrate de revisar el mensaje antes de enviar.
            </AlertDescription>
          </Alert>

          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Título de la Notificación</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Ej: Nueva actualización disponible"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="message">Mensaje</Label>
              <Textarea
                id="message"
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="Escribe el contenido de la notificación..."
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                {formData.message.length} / 500 caracteres
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="type">Tipo de Notificación</Label>
                <Select 
                  value={formData.type} 
                  onValueChange={(value: any) => setFormData({ ...formData, type: value })}
                >
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="info">Información</SelectItem>
                    <SelectItem value="success">Éxito</SelectItem>
                    <SelectItem value="warning">Advertencia</SelectItem>
                    <SelectItem value="announcement">Anuncio</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="audience">Destinatarios</Label>
                <Select 
                  value={formData.targetAudience} 
                  onValueChange={(value: any) => setFormData({ ...formData, targetAudience: value })}
                >
                  <SelectTrigger id="audience">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los usuarios (1,234)</SelectItem>
                    <SelectItem value="active">Usuarios activos (856)</SelectItem>
                    <SelectItem value="inactive">Usuarios inactivos (378)</SelectItem>
                    <SelectItem value="admins">Solo administradores (12)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button 
                className="flex-1" 
                onClick={handleSendNotification}
              >
                <Send className="mr-2 h-4 w-4" />
                Enviar Notificación
              </Button>
              <Button 
                variant="outline"
                onClick={() => setFormData({ title: '', message: '', type: 'info', targetAudience: 'all' })}
              >
                Limpiar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label>Tipo</Label>
              <Select value={filterType} onValueChange={(value: any) => setFilterType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los tipos</SelectItem>
                  <SelectItem value="info">Información</SelectItem>
                  <SelectItem value="success">Éxito</SelectItem>
                  <SelectItem value="warning">Advertencia</SelectItem>
                  <SelectItem value="announcement">Anuncio</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Estado</Label>
              <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los estados</SelectItem>
                  <SelectItem value="sent">Enviadas</SelectItem>
                  <SelectItem value="draft">Borradores</SelectItem>
                  <SelectItem value="scheduled">Programadas</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Historial de Notificaciones */}
      <Card>
        <CardHeader>
          <CardTitle>Historial de Notificaciones ({filteredNotifications.length})</CardTitle>
          <CardDescription>Notificaciones enviadas recientemente</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Título</TableHead>
                <TableHead>Mensaje</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Destinatarios</TableHead>
                <TableHead>Enviada por</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredNotifications.map((notification) => (
                <TableRow key={notification.id}>
                  <TableCell className="font-medium">{notification.title}</TableCell>
                  <TableCell className="max-w-md truncate text-muted-foreground">
                    {notification.message}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={getTypeColor(notification.type)}>
                      {getTypeIcon(notification.type)}
                      <span className="ml-1 capitalize">{notification.type}</span>
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      {notification.recipientCount}
                    </div>
                  </TableCell>
                  <TableCell>{notification.sentBy}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {new Date(notification.sentAt).toLocaleDateString('es-ES')}
                      <br />
                      {new Date(notification.sentAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={notification.status === 'sent' ? 'default' : 'secondary'}>
                      {notification.status === 'sent' ? 'Enviada' : notification.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredNotifications.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No hay notificaciones que coincidan con los filtros seleccionados.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Plantillas Rápidas */}
      <Card>
        <CardHeader>
          <CardTitle>Plantillas Rápidas</CardTitle>
          <CardDescription>Mensajes predefinidos para usar rápidamente</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2">
            <Button 
              variant="outline" 
              className="justify-start text-left h-auto py-3"
              onClick={() => setFormData({
                title: 'Nueva meta comunitaria',
                message: '¡Se ha creado una nueva meta comunitaria! Únete y completa el reto junto a toda la comunidad.',
                type: 'announcement',
                targetAudience: 'all'
              })}
            >
              <div>
                <p className="font-medium">Nueva meta comunitaria</p>
                <p className="text-xs text-muted-foreground">Anunciar un nuevo reto</p>
              </div>
            </Button>
            
            <Button 
              variant="outline" 
              className="justify-start text-left h-auto py-3"
              onClick={() => setFormData({
                title: 'Actualización del sistema',
                message: 'Hemos realizado mejoras en la plataforma. Descubre las nuevas funcionalidades disponibles.',
                type: 'info',
                targetAudience: 'all'
              })}
            >
              <div>
                <p className="font-medium">Actualización del sistema</p>
                <p className="text-xs text-muted-foreground">Informar sobre mejoras</p>
              </div>
            </Button>
            
            <Button 
              variant="outline" 
              className="justify-start text-left h-auto py-3"
              onClick={() => setFormData({
                title: '¡Te extrañamos!',
                message: 'Hace tiempo que no registras tus hábitos. ¡Vuelve y continúa tu progreso!',
                type: 'warning',
                targetAudience: 'inactive'
              })}
            >
              <div>
                <p className="font-medium">Recordatorio usuarios inactivos</p>
                <p className="text-xs text-muted-foreground">Reactivar usuarios</p>
              </div>
            </Button>
            
            <Button 
              variant="outline" 
              className="justify-start text-left h-auto py-3"
              onClick={() => setFormData({
                title: '¡Felicitaciones!',
                message: '¡Has alcanzado un nuevo nivel! Sigue así y desbloquea más recompensas.',
                type: 'success',
                targetAudience: 'active'
              })}
            >
              <div>
                <p className="font-medium">Celebrar logro</p>
                <p className="text-xs text-muted-foreground">Motivar a usuarios activos</p>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
