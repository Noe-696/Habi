
'use server';
/**
 * @fileOverview A conversational AI coach for habit building.
 * 
 * Sistema inteligente de sugerencias basado en análisis de texto
 */

import { ChatInput, ChatOutput } from '@/lib/types';

// Base de conocimiento de hábitos por categorías y palabras clave
const habitKnowledgeBase = {
  salud: {
    keywords: ['ejercicio', 'gimnasio', 'correr', 'caminar', 'deporte', 'agua', 'hidrat', 'dormir', 'sueño', 'descanso', 'alimenta', 'comer', 'dieta', 'peso', 'adelgazar', 'saludable', 'yoga', 'estirar', 'flexibilidad'],
    habits: [
      {
        name: '8 vasos de agua diarios',
        category: 'Salud',
        description: 'Mantente hidratado bebiendo 2 litros de agua al día (8 vasos). Lleva un registro para asegurar tu hidratación.',
        duration: 21
      },
      {
        name: '30 minutos de ejercicio',
        category: 'Salud',
        description: 'Realiza 30 minutos de actividad física moderada al menos 5 veces por semana. Puede ser caminar, correr, nadar o cualquier deporte.',
        duration: 30
      },
      {
        name: 'Dormir 8 horas',
        category: 'Salud',
        description: 'Establece un horario regular de sueño y asegúrate de dormir al menos 8 horas cada noche para recuperar energías.',
        duration: 21
      },
      {
        name: '10 minutos de estiramiento',
        category: 'Salud',
        description: 'Dedica 10 minutos diarios a estiramientos para mejorar tu flexibilidad y prevenir lesiones.',
        duration: 14
      },
      {
        name: '5 porciones de frutas/verduras',
        category: 'Salud',
        description: 'Consume al menos 5 porciones de frutas y verduras al día para una nutrición balanceada.',
        duration: 30
      }
    ]
  },
  estudio: {
    keywords: ['leer', 'libro', 'lectura', 'estudiar', 'aprender', 'curso', 'idioma', 'inglés', 'programar', 'código', 'matemáticas', 'universidad', 'examen', 'clase', 'educación'],
    habits: [
      {
        name: 'Leer 30 minutos diarios',
        category: 'Estudio',
        description: 'Dedica 30 minutos cada día a leer libros que te interesen o te ayuden a crecer profesionalmente.',
        duration: 30
      },
      {
        name: 'Estudiar 1 hora diaria',
        category: 'Estudio',
        description: 'Establece una sesión de estudio diaria de 1 hora para avanzar en tus metas académicas.',
        duration: 30
      },
      {
        name: 'Practicar idioma 20 minutos',
        category: 'Estudio',
        description: 'Dedica 20 minutos diarios a practicar un nuevo idioma con apps, videos o conversación.',
        duration: 60
      },
      {
        name: 'Resolver problemas de programación',
        category: 'Estudio',
        description: 'Practica programación resolviendo al menos 1 problema o ejercicio diario.',
        duration: 21
      }
    ]
  },
  productividad: {
    keywords: ['trabajo', 'productiv', 'organiza', 'planifica', 'agenda', 'tarea', 'proyecto', 'objetivo', 'meta', 'tiempo', 'eficien', 'concentra', 'foco'],
    habits: [
      {
        name: 'Planificar el día cada mañana',
        category: 'Productividad',
        description: 'Dedica 10 minutos cada mañana a planificar tus tareas del día y establecer prioridades.',
        duration: 21
      },
      {
        name: 'Técnica Pomodoro (25 min enfocado)',
        category: 'Productividad',
        description: 'Trabaja en bloques de 25 minutos con descansos de 5 minutos para maximizar tu concentración.',
        duration: 14
      },
      {
        name: 'Revisar objetivos semanales',
        category: 'Productividad',
        description: 'Cada domingo, revisa tus objetivos de la semana y planifica la siguiente.',
        duration: 30
      },
      {
        name: 'Inbox Zero diario',
        category: 'Productividad',
        description: 'Procesa tu correo electrónico hasta dejarlo en cero cada día para mantener el control.',
        duration: 21
      }
    ]
  },
  finanzas: {
    keywords: ['dinero', 'ahorr', 'gast', 'presupuesto', 'financ', 'invers', 'econom', 'compra', 'deuda', 'banco'],
    habits: [
      {
        name: 'Registrar gastos diarios',
        category: 'Finanzas',
        description: 'Anota todos tus gastos del día en una app o libreta para tener control de tu dinero.',
        duration: 30
      },
      {
        name: 'Ahorrar 10% del ingreso',
        category: 'Finanzas',
        description: 'Separa automáticamente el 10% de tus ingresos para ahorro antes de gastar.',
        duration: 90
      },
      {
        name: 'Revisar presupuesto semanal',
        category: 'Finanzas',
        description: 'Cada semana revisa tus gastos vs tu presupuesto y ajusta si es necesario.',
        duration: 30
      },
      {
        name: 'No compras impulsivas',
        category: 'Finanzas',
        description: 'Espera 24 horas antes de hacer compras no planificadas mayores a $50.',
        duration: 21
      }
    ]
  },
  creatividad: {
    keywords: ['dibujar', 'pintar', 'arte', 'música', 'tocar', 'instrumento', 'escribir', 'blog', 'foto', 'diseñ', 'crear', 'creativ'],
    habits: [
      {
        name: 'Dibujar 15 minutos diarios',
        category: 'Creatividad',
        description: 'Practica dibujo durante 15 minutos cada día para desarrollar tu habilidad artística.',
        duration: 30
      },
      {
        name: 'Escribir 500 palabras',
        category: 'Creatividad',
        description: 'Escribe al menos 500 palabras diarias, ya sea en un diario, blog o proyecto creativo.',
        duration: 30
      },
      {
        name: 'Practicar instrumento 30 min',
        category: 'Creatividad',
        description: 'Dedica 30 minutos diarios a practicar un instrumento musical.',
        duration: 60
      },
      {
        name: 'Tomar 10 fotos creativas',
        category: 'Creatividad',
        description: 'Practica fotografía tomando 10 fotos creativas cada día con diferentes ángulos y composiciones.',
        duration: 21
      }
    ]
  },
  social: {
    keywords: ['amig', 'famili', 'social', 'relacion', 'gente', 'conversa', 'llamar', 'mensaje', 'visita'],
    habits: [
      {
        name: 'Llamar a un ser querido',
        category: 'Social',
        description: 'Haz una llamada telefónica a un familiar o amigo cada día para mantener tus relaciones.',
        duration: 21
      },
      {
        name: 'Cena familiar sin pantallas',
        category: 'Social',
        description: 'Al menos 4 veces por semana, cena en familia sin teléfonos ni TV.',
        duration: 30
      },
      {
        name: 'Escribir mensaje de agradecimiento',
        category: 'Social',
        description: 'Envía un mensaje de agradecimiento genuino a alguien diferente cada día.',
        duration: 14
      }
    ]
  },
  mindfulness: {
    keywords: ['medita', 'mindfulness', 'respira', 'calma', 'paz', 'estrés', 'ansiedad', 'relaja', 'mental'],
    habits: [
      {
        name: 'Meditar 10 minutos',
        category: 'Salud',
        description: 'Practica meditación o mindfulness durante 10 minutos cada día para reducir el estrés.',
        duration: 21
      },
      {
        name: 'Respiración consciente 5 min',
        category: 'Salud',
        description: 'Dedica 5 minutos a ejercicios de respiración consciente para centrarte.',
        duration: 14
      },
      {
        name: 'Journaling 10 minutos',
        category: 'Salud',
        description: 'Escribe tus pensamientos y emociones durante 10 minutos cada día.',
        duration: 21
      }
    ]
  }
};

function analyzeUserIntent(message: string): { categories: string[], duration?: number, specificGoal?: string } {
  const lowerMessage = message.toLowerCase();
  const matchedCategories: string[] = [];
  
  // Detectar categorías basadas en palabras clave
  for (const [category, data] of Object.entries(habitKnowledgeBase)) {
    if (data.keywords.some(keyword => lowerMessage.includes(keyword))) {
      matchedCategories.push(category);
    }
  }
  
  // Detectar duración específica
  let duration: number | undefined;
  const durationPatterns = [
    { pattern: /(\d+)\s*(día|dias|day|days)/i, multiplier: 1 },
    { pattern: /(\d+)\s*(semana|semanas|week|weeks)/i, multiplier: 7 },
    { pattern: /(\d+)\s*(mes|meses|month|months)/i, multiplier: 30 },
  ];
  
  for (const { pattern, multiplier } of durationPatterns) {
    const match = lowerMessage.match(pattern);
    if (match) {
      duration = parseInt(match[1]) * multiplier;
      break;
    }
  }
  
  return { categories: matchedCategories, duration };
}

function generatePersonalizedResponse(message: string, categories: string[], suggestions: any[]): string {
  if (categories.length === 0) {
    return `¡Hola! Estoy aquí para ayudarte a crear hábitos saludables. 

¿En qué área te gustaría trabajar? Por ejemplo:
• 💪 Salud y ejercicio
• 📚 Estudio y aprendizaje  
• 💼 Productividad y organización
• 💰 Finanzas personales
• 🎨 Creatividad
• 👥 Relaciones sociales

Cuéntame tu meta y te sugeriré hábitos específicos para alcanzarla.`;
  }
  
  const categoryNames = categories.map(c => {
    const names: any = {
      salud: 'salud',
      estudio: 'estudio',
      productividad: 'productividad',
      finanzas: 'finanzas',
      creatividad: 'creatividad',
      social: 'vida social',
      mindfulness: 'bienestar mental'
    };
    return names[c] || c;
  });
  
  return `¡Excelente! Veo que quieres trabajar en ${categoryNames.join(' y ')}. 

He preparado ${suggestions.length} hábitos personalizados para ti. Puedes agregarlos directamente haciendo clic en "Agregar reto". 

Recuerda: la clave del éxito está en la constancia, no en la perfección. ¡Empieza hoy! 🚀`;
}

export async function chat(input: ChatInput): Promise<ChatOutput> {
  const lastUserMessage = input.history
    .filter(msg => msg.role === 'user')
    .pop()?.content || '';
  
  // Analizar intención del usuario
  const { categories, duration } = analyzeUserIntent(lastUserMessage);
  
  // Seleccionar sugerencias relevantes
  let suggestions: any[] = [];
  
  if (categories.length > 0) {
    // Obtener hábitos de las categorías detectadas
    for (const category of categories) {
      const categoryHabits = habitKnowledgeBase[category as keyof typeof habitKnowledgeBase]?.habits || [];
      suggestions.push(...categoryHabits.slice(0, 2)); // Máximo 2 por categoría
    }
    
    // Limitar a 4 sugerencias totales
    suggestions = suggestions.slice(0, 4);
    
    // Aplicar duración personalizada si fue especificada
    if (duration) {
      suggestions = suggestions.map(s => ({ ...s, duration }));
    }
  } else {
    // Sugerencias generales populares
    suggestions = [
      habitKnowledgeBase.salud.habits[0],
      habitKnowledgeBase.estudio.habits[0],
      habitKnowledgeBase.productividad.habits[0],
      habitKnowledgeBase.mindfulness.habits[0]
    ];
  }
  
  const answer = generatePersonalizedResponse(lastUserMessage, categories, suggestions);
  
  return {
    answer,
    suggestions
  };
}
