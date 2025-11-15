# 🎨 Sistema de Diseño - HealthyHabits

## 📋 Tabla de Contenidos
1. [Stack Tecnológico](#stack-tecnológico)
2. [Sistema de Colores](#sistema-de-colores)
3. [Tipografía](#tipografía)
4. [Componentes UI](#componentes-ui)
5. [Animaciones y Efectos](#animaciones-y-efectos)
6. [Configuración Tailwind](#configuración-tailwind)

---

## 🛠️ Stack Tecnológico

### Framework Principal
- **Next.js 15.3.3** - App Router con Turbopack
- **React 18.3.1** - UI Library
- **TypeScript 5** - Type Safety

### Styling
- **Tailwind CSS 3.4.1** - Utility-first CSS
- **tailwindcss-animate** - Animaciones predefinidas
- **class-variance-authority** - Variantes de componentes
- **tailwind-merge** - Merge de clases Tailwind

### UI Components
- **Radix UI** - Componentes accesibles headless:
  - Accordion, Alert Dialog, Avatar
  - Checkbox, Collapsible, Dialog
  - Dropdown Menu, Label, Menubar
  - Popover, Progress, Radio Group
  - Scroll Area, Select, Separator
  - Slider, Slot, Switch
  - Tabs, Toast, Tooltip

### Iconos y Visualización
- **Lucide React 0.475.0** - Librería de iconos moderna
- **Recharts 2.15.1** - Gráficos y estadísticas

### Formularios
- **React Hook Form 7.54.2** - Manejo de formularios
- **Zod 3.24.2** - Validación de esquemas
- **@hookform/resolvers 4.1.3** - Integración Zod + RHF

---

## 🎨 Sistema de Colores

### Variables CSS (HSL)

#### Tema Claro (Light)
```css
--background: 0 0% 100%;          /* Blanco */
--foreground: 224 71% 4%;         /* Negro azulado */
--primary: 217 91% 60%;           /* Azul vibrante */
--primary-foreground: 0 0% 98%;   /* Blanco humo */
--secondary: 210 40% 96.1%;       /* Gris azulado claro */
--accent: 217 91% 60%;            /* Azul vibrante */
--destructive: 0 84.2% 60.2%;    /* Rojo */
--border: 214 32% 91.4%;         /* Gris claro */
--muted: 210 40% 96.1%;          /* Gris suave */
--radius: 0.5rem;                /* Border radius */
```

#### Tema Oscuro (Dark)
```css
--background: 222.2 84% 4.9%;     /* Negro azulado */
--foreground: 210 40% 98%;        /* Blanco */
--primary: 217.2 91.2% 59.8%;    /* Azul brillante */
--card: 222.2 84% 4.9%;          /* Negro azulado */
--border: 217.2 32.6% 17.5%;     /* Gris oscuro */
```

#### Tema Azul (Blue)
```css
--background: 210 40% 98%;        /* Azul muy claro */
--primary: 217 91% 60%;           /* Azul vibrante */
--accent: 210 40% 96.1%;          /* Azul pastel */
```

#### Tema Rosa (Pink)
```css
--background: 345 100% 98%;       /* Rosa muy claro */
--primary: 340 82% 60%;           /* Rosa vibrante */
--accent: 345 60% 96.1%;          /* Rosa pastel */
```

### Aplicación de Temas
```html
<!-- Light (default) -->
<html data-theme="light">

<!-- Dark -->
<html data-theme="dark">

<!-- Blue -->
<html data-theme="blue">

<!-- Pink -->
<html data-theme="pink">
```

---

## 📝 Tipografía

### Fuentes
```typescript
fontFamily: {
  body: ['PT Sans', 'sans-serif'],
  headline: ['PT Sans', 'sans-serif'],
  code: ['monospace'],
}
```

### Uso en Componentes
```tsx
<h1 className="font-headline text-3xl font-bold">Título</h1>
<p className="font-body text-base">Contenido</p>
<code className="font-code">console.log()</code>
```

---

## 🧩 Componentes UI

### Estructura Base
Todos los componentes están en: `src/components/ui/`

#### Componentes Disponibles:
- `accordion.tsx` - Acordeones colapsables
- `alert-dialog.tsx` - Diálogos de confirmación
- `alert.tsx` - Alertas informativas
- `avatar.tsx` - Avatares de usuario
- `badge.tsx` - Etiquetas/insignias
- `button.tsx` - Botones con variantes
- `calendar.tsx` - Selector de fechas
- `card.tsx` - Tarjetas de contenido
- `carousel.tsx` - Carrusel de imágenes
- `chart.tsx` - Gráficos con Recharts
- `checkbox.tsx` - Casillas de verificación
- `dialog.tsx` - Modales/diálogos
- `dropdown-menu.tsx` - Menús desplegables
- `form.tsx` - Formularios con validación
- `input.tsx` - Campos de texto
- `label.tsx` - Etiquetas de formulario
- `progress.tsx` - Barras de progreso
- `select.tsx` - Selectores dropdown
- `slider.tsx` - Controles deslizantes
- `switch.tsx` - Interruptores toggle
- `table.tsx` - Tablas de datos
- `tabs.tsx` - Pestañas de navegación
- `textarea.tsx` - Áreas de texto multilinea
- `toast.tsx` - Notificaciones toast
- `tooltip.tsx` - Tooltips informativos

### Ejemplo de Uso
```tsx
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

<Card className="w-full">
  <CardHeader>
    <CardTitle>Título</CardTitle>
  </CardHeader>
  <CardContent>
    <Button variant="default">Click me</Button>
  </CardContent>
</Card>
```

---

## ✨ Animaciones y Efectos

### 1. Card con Efectos Glassmorphism

#### CSS
```css
.card {
  position: relative;
  overflow: hidden;
  transition: transform 300ms ease-out, box-shadow 300ms ease-out;
  background: radial-gradient(
    ellipse at top left, 
    hsl(var(--primary) / 0.1), 
    transparent 60%
  ),
  radial-gradient(
    ellipse at bottom right, 
    hsl(var(--accent) / 0.1), 
    transparent 60%
  );
}

.card:hover {
  transform: scale(1.02);
  box-shadow: 
    0 10px 30px -10px hsl(var(--primary) / 0.3),
    0 5px 15px -10px hsl(var(--accent) / 0.2);
}
```

#### Uso
```tsx
<div className="card rounded-lg border p-6">
  {/* Contenido */}
</div>
```

### 2. Orbes Flotantes Animados

```css
.card::before {
  content: '';
  position: absolute;
  width: 150px;
  height: 150px;
  background-color: hsl(var(--primary));
  border-radius: 9999px;
  filter: blur(40px);
  opacity: 0.2;
  animation: float-orb 15s infinite alternate;
  top: -20%;
  left: -20%;
}

@keyframes float-orb {
  0% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(20px, -30px) scale(1.1); }
  66% { transform: translate(-30px, 20px) scale(0.9); }
  100% { transform: translate(0, 0) scale(1); }
}
```

### 3. Efecto Shimmer

```css
.shimmer::before {
  content: '';
  position: absolute;
  top: 0;
  left: -150%;
  width: 70%;
  height: 100%;
  background: linear-gradient(
    110deg, 
    transparent 20%, 
    hsl(var(--primary) / 0.2), 
    transparent 80%
  );
  transform: skewX(-25deg);
  transition: left 500ms ease-in-out;
}

.card:hover .shimmer::before {
  left: 150%;
}
```

#### Uso
```tsx
<div className="card shimmer">
  <div className="relative z-10">
    {/* Contenido sobre el shimmer */}
  </div>
</div>
```

### 4. Partículas Flotantes

```css
.particles::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: radial-gradient(
    circle at var(--x) var(--y), 
    var(--particle-color) var(--particle-size), 
    transparent 0
  );
  opacity: 0;
  transition: opacity 0.3s ease-in-out;
}

.particles:hover::before {
  opacity: 1;
  animation: float-particle 1s forwards;
}

@keyframes float-particle {
  0% { opacity: 0; transform: scale(0.1); }
  50% { opacity: 1; }
  100% { opacity: 0; transform: scale(1.5); }
}
```

### 5. Animaciones Radix UI

```css
@keyframes accordion-down {
  from { height: 0; }
  to { height: var(--radix-accordion-content-height); }
}

@keyframes accordion-up {
  from { height: var(--radix-accordion-content-height); }
  to { height: 0; }
}
```

---

## ⚙️ Configuración Tailwind

### tailwind.config.ts
```typescript
export default {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        body: ['PT Sans', 'sans-serif'],
        headline: ['PT Sans', 'sans-serif'],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        // ... más colores
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
```

### postcss.config.mjs
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

---

## 🎯 Patrones de Uso Común

### 1. Card Interactiva con Efectos
```tsx
<Card className="card shimmer particles hover:shadow-lg transition-all">
  <CardHeader>
    <CardTitle className="flex items-center gap-2">
      <Icon className="h-5 w-5 text-primary" />
      Título
    </CardTitle>
  </CardHeader>
  <CardContent>
    <p className="text-muted-foreground">Contenido</p>
  </CardContent>
</Card>
```

### 2. Botón con Variantes
```tsx
<Button variant="default">Default</Button>
<Button variant="destructive">Delete</Button>
<Button variant="outline">Outline</Button>
<Button variant="ghost">Ghost</Button>
<Button size="sm">Small</Button>
<Button size="lg">Large</Button>
```

### 3. Form con Validación
```tsx
<Form {...form}>
  <form onSubmit={form.handleSubmit(onSubmit)}>
    <FormField
      control={form.control}
      name="username"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Username</FormLabel>
          <FormControl>
            <Input placeholder="john.doe" {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
    <Button type="submit">Submit</Button>
  </form>
</Form>
```

### 4. Toast Notification
```tsx
import { useToast } from '@/hooks/use-toast';

const { toast } = useToast();

toast({
  title: "Success",
  description: "Your changes have been saved.",
  variant: "default", // o "destructive"
});
```

### 5. Dialog Modal
```tsx
<Dialog>
  <DialogTrigger asChild>
    <Button>Open</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Title</DialogTitle>
      <DialogDescription>Description</DialogDescription>
    </DialogHeader>
    {/* Content */}
    <DialogFooter>
      <Button>Save</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

---

## 📦 Instalación en Nuevo Proyecto

### 1. Instalar Dependencias
```bash
npm install tailwindcss postcss autoprefixer
npm install tailwindcss-animate class-variance-authority clsx tailwind-merge
npm install lucide-react
npm install @radix-ui/react-dialog @radix-ui/react-dropdown-menu # etc.
```

### 2. Configurar Tailwind
```bash
npx tailwindcss init -p
```

### 3. Copiar Archivos
- `tailwind.config.ts`
- `src/app/globals.css`
- `src/components/ui/*` (todos los componentes)
- `src/lib/utils.ts`

### 4. Importar en layout.tsx
```tsx
import './globals.css'
```

---

## 🎨 Personalización

### Cambiar Colores Principales
Edita en `globals.css`:
```css
:root {
  --primary: 217 91% 60%;  /* Cambia el azul */
  --accent: 340 82% 60%;   /* Cambia el acento */
}
```

### Cambiar Border Radius
```css
:root {
  --radius: 0.5rem;  /* 0rem = cuadrado, 1rem = redondeado */
}
```

### Cambiar Fuentes
En `tailwind.config.ts`:
```typescript
fontFamily: {
  body: ['Inter', 'sans-serif'],
  headline: ['Poppins', 'sans-serif'],
}
```

---

## 📚 Recursos Adicionales

- [Tailwind CSS](https://tailwindcss.com/)
- [Radix UI](https://www.radix-ui.com/)
- [Lucide Icons](https://lucide.dev/)
- [shadcn/ui](https://ui.shadcn.com/) (inspiración para componentes)

---

**¡Copia este sistema de diseño completo para mantener consistencia visual en todos tus proyectos!** 🚀
