'use client';

import { useAuth } from '@/hooks/use-auth-hybrid';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { User, Bell, Palette, Shield, Calendar, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function ConfiguracionPage() {
  const { user, userData, loading, setTheme } = useAuth();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState(userData?.displayName || '');
  const [notifications, setNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);

  if (loading) {
    return <div className="flex h-screen items-center justify-center">Cargando...</div>;
  }

  const handleSaveProfile = () => {
    toast({
      title: "Perfil actualizado",
      description: "Tus cambios se han guardado correctamente.",
    });
  };

  const handleThemeChange = (newTheme: 'light' | 'blue' | 'pink') => {
    setTheme(newTheme);
    toast({
      title: "Tema actualizado",
      description: `Tema cambiado a ${newTheme === 'light' ? 'Claro' : newTheme === 'blue' ? 'Azul' : 'Rosa'}`,
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold">Configuración</h1>
        <p className="text-muted-foreground">Administra tu cuenta y preferencias</p>
      </div>

      {/* Perfil de Usuario */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Perfil de Usuario
          </CardTitle>
          <CardDescription>Información básica de tu cuenta</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="displayName">Nombre de Usuario</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Tu nombre"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Correo Electrónico</Label>
              <Input
                id="email"
                type="email"
                value={userData?.email || ''}
                disabled
                className="bg-muted"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="birthDate">Fecha de Nacimiento</Label>
              <Input
                id="birthDate"
                type="date"
                placeholder="DD/MM/AAAA"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="city">Ciudad</Label>
              <Input
                id="city"
                placeholder="Tu ciudad"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="occupation">Ocupación</Label>
            <Input
              id="occupation"
              placeholder="Estudiante, Profesional, etc."
            />
          </div>

          <Button onClick={handleSaveProfile}>Guardar Cambios</Button>
        </CardContent>
      </Card>

      {/* Apariencia */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Apariencia
          </CardTitle>
          <CardDescription>Personaliza el tema de la aplicación</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Tema de Color</Label>
            <div className="grid grid-cols-3 gap-4">
              <button
                onClick={() => handleThemeChange('light')}
                className={`p-4 rounded-lg border-2 transition-all ${
                  userData?.theme === 'light' ? 'border-primary bg-primary/10' : 'border-muted hover:border-primary/50'
                }`}
              >
                <div className="h-20 rounded-md bg-white border mb-2"></div>
                <p className="text-sm font-medium">Claro</p>
              </button>
              <button
                onClick={() => handleThemeChange('blue')}
                className={`p-4 rounded-lg border-2 transition-all ${
                  userData?.theme === 'blue' ? 'border-primary bg-primary/10' : 'border-muted hover:border-primary/50'
                }`}
              >
                <div className="h-20 rounded-md bg-blue-100 border mb-2"></div>
                <p className="text-sm font-medium">Azul</p>
              </button>
              <button
                onClick={() => handleThemeChange('pink')}
                className={`p-4 rounded-lg border-2 transition-all ${
                  userData?.theme === 'pink' ? 'border-primary bg-primary/10' : 'border-muted hover:border-primary/50'
                }`}
              >
                <div className="h-20 rounded-md bg-pink-100 border mb-2"></div>
                <p className="text-sm font-medium">Rosa</p>
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notificaciones */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notificaciones
          </CardTitle>
          <CardDescription>Configura cómo quieres recibir actualizaciones</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="notifications">Notificaciones Push</Label>
              <p className="text-sm text-muted-foreground">Recibe recordatorios de tus hábitos</p>
            </div>
            <Switch
              id="notifications"
              checked={notifications}
              onCheckedChange={setNotifications}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="email-notifications">Notificaciones por Email</Label>
              <p className="text-sm text-muted-foreground">Recibe resúmenes semanales</p>
            </div>
            <Switch
              id="email-notifications"
              checked={emailNotifications}
              onCheckedChange={setEmailNotifications}
            />
          </div>
          <Separator />
          <div className="space-y-2">
            <Label htmlFor="reminder-time">Hora de Recordatorios</Label>
            <Select defaultValue="20:00">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="08:00">08:00 AM</SelectItem>
                <SelectItem value="12:00">12:00 PM</SelectItem>
                <SelectItem value="18:00">06:00 PM</SelectItem>
                <SelectItem value="20:00">08:00 PM</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Privacidad y Seguridad */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Privacidad y Seguridad
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button variant="outline" className="w-full justify-start">
            Cambiar Contraseña
          </Button>
          <Button variant="outline" className="w-full justify-start">
            Ver Términos y Condiciones
          </Button>
          <Button variant="outline" className="w-full justify-start">
            Política de Privacidad
          </Button>
          <Separator />
          <Button variant="destructive" className="w-full justify-start">
            <Trash2 className="mr-2 h-4 w-4" />
            Eliminar Cuenta
          </Button>
        </CardContent>
      </Card>

      {/* Información de la Cuenta */}
      <Card>
        <CardHeader>
          <CardTitle>Información de la Cuenta</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>UID: {user?.uid}</p>
          <p>Nivel Actual: {userData?.role === 'admin' ? 'Administrador' : 'Usuario'}</p>
          <p>XP Total: {userData?.xp || 0} puntos</p>
          <p>Miembro desde: {new Date().toLocaleDateString('es-ES')}</p>
        </CardContent>
      </Card>
    </div>
  );
}
