
'use client';

import { chat } from '@/ai/flows/chat-flow';
import { useAuth } from '@/hooks/use-auth-hybrid';
import { useToast } from "@/hooks/use-toast";
import { db } from '@/lib/firebase';
import type { ChatMessage, ChatOutput, FirestoreHabit, Habit, HabitEntry } from '@/lib/types';
import { format, isSameDay, parseISO, startOfDay } from 'date-fns';
import { doc, setDoc, updateDoc } from "firebase/firestore";
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { AddHabitDialog } from '@/components/AddHabitDialog';
import { AIChatPanel } from '@/components/AIChatPanel';
import { HabitProgress } from '@/components/HabitProgress';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getIconForHabit } from '@/lib/utils';
import { Loader2, PlusCircle, TrendingUp } from 'lucide-react';


export default function HomePage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const { toast } = useToast();
  const { user, userDoc, userData, loading: authLoading, signOut } = useAuth();
  const router = useRouter();
  const [newlyAddedHabitId, setNewlyAddedHabitId] = useState<string | null>(null);

  
  const userRef = useMemo(() => user ? doc(db, "users", user.uid) : null, [user]);

  const loadUserData = useCallback(async () => {
    if (!user) return;

    try {
      // Intentar cargar desde PostgreSQL primero
      const response = await fetch('/api/habits', {
        method: 'GET',
        headers: {
          'x-user-id': user.uid
        }
      });

      if (response.ok) {
        const pgHabits = await response.json();
        if (pgHabits && Array.isArray(pgHabits) && pgHabits.length > 0) {
          const loadedHabits = pgHabits.map((habit: FirestoreHabit) => ({
            ...habit,
            entries: habit.entries || [],
            icon: getIconForHabit(habit.id),
          }));
          setHabits(loadedHabits);
          setIsDataLoaded(true);
          return;
        }
      }
    } catch (error) {
      console.error("Error loading from PostgreSQL:", error);
    }

    // Fallback a Firestore si PostgreSQL falla o no tiene datos
    const data = userData || userDoc?.data();
    
    if (data) {
        try {
            const loadedHabits = (data.habits || []).map((habit: FirestoreHabit) => ({
                ...habit,
                entries: habit.entries || [],
                icon: getIconForHabit(habit.id),
            }));
            setHabits(loadedHabits);
        } catch (error) {
            console.error("Error processing user data:", error);
        }
    }
    setIsDataLoaded(true);
}, [user, userData, userDoc]);
  
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && (userData || userDoc) && !isDataLoaded) {
      loadUserData();
    } else if (!userData && !userDoc && !authLoading && user) {
      setIsDataLoaded(true); // Handle case for new users with no doc yet
    }
  }, [user, userDoc, userData, authLoading, router, isDataLoaded, loadUserData]);


  const saveData = useCallback(async (updatedHabits: Habit[], xpGained = 0) => {
    if (!user) return;
    
    try {
      const dataToSave: { habits: FirestoreHabit[] } = {
        habits: updatedHabits.map(({ icon, ...rest }) => rest),
      };

      // Obtener XP actual de userData o userDoc
      const currentXp = userData?.xp || userDoc?.data()?.xp || 0;

      // Guardar en PostgreSQL a través de la API
      try {
        const response = await fetch('/api/user/habits', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-user-id': user.uid
          },
          body: JSON.stringify({ habits: dataToSave.habits })
        });

        if (!response.ok) {
          console.error('Error saving to PostgreSQL:', await response.text());
        }
      } catch (pgError) {
        console.error('PostgreSQL save failed, falling back to Firestore:', pgError);
      }

      // Fallback a Firestore si es necesario
      if (userRef && userDoc) {
        if (xpGained > 0) {
          await updateDoc(userRef, {
              ...dataToSave,
              xp: currentXp + xpGained
          });
        } else {
          await setDoc(userRef, dataToSave, { merge: true });
        }
      }
      
      // Actualizar el estado local
      setHabits(updatedHabits);
      
    } catch (error) {
      console.error("Error saving data:", error);
      toast({
        variant: "destructive",
        title: "Error de guardado",
        description: "No se pudo guardar tu progreso.",
      });
    }
  }, [user, userRef, userDoc, userData, toast]);


  const handleUpdateEntry = async (habitId: string, entryDate: string, newValues: Partial<HabitEntry>) => {
    if (!user) return;

    let xpChange = 0;
    const updatedHabits = habits.map(h => {
        if (h.id === habitId) {
            const oldEntry = h.entries.find(e => e.date === entryDate);
            const oldCompleted = oldEntry?.completed;

            const updatedEntries = h.entries.map(e => e.date === entryDate ? { ...e, ...newValues } : e);
            const newCompleted = updatedEntries.find(e => e.date === entryDate)?.completed;

            // Grant XP only if it's a main entry being completed for the first time
            if (newCompleted && !oldCompleted && !oldEntry?.isExtra) {
                xpChange = 1;
            }
            return { ...h, entries: updatedEntries };
        }
        return h;
    });

    // Guardar en PostgreSQL
    try {
      const entry = habits.find(h => h.id === habitId)?.entries.find(e => e.date === entryDate);
      if (entry) {
        const response = await fetch(`/api/habits/${habitId}/entries`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-id': user.uid
          },
          body: JSON.stringify({
            date: entryDate,
            completed: newValues.completed ?? entry.completed,
            journal: newValues.journal ?? entry.journal,
            isExtra: entry.isExtra || false
          })
        });

        if (!response.ok) {
          console.error('Error updating entry in PostgreSQL');
        }
      }
    } catch (error) {
      console.error('Error saving entry to PostgreSQL:', error);
    }

    setHabits(updatedHabits);
    saveData(updatedHabits, xpChange);
  };
  
  const handleAddNewEntry = async (habitId: string) => {
    if (!user) return;

    const todayStr = format(startOfDay(new Date()), 'yyyy-MM-dd');
  
    const updatedHabits = habits.map(h => {
      if (h.id === habitId) {
        let newEntries = [...h.entries];
        const mainEntries = newEntries.filter(e => !e.isExtra);
        const lastMainEntry = mainEntries.length > 0 ? mainEntries.sort((a, b) => b.date.localeCompare(a.date))[0] : null;

        let newEntry: HabitEntry;
        if (!lastMainEntry || !isSameDay(parseISO(lastMainEntry.date), parseISO(todayStr))) {
          // It's a new day, add a main entry
          newEntry = { date: todayStr, completed: false, journal: '', isExtra: false };
          toast({ title: `¡Nuevo día, nuevo reto!`, description: 'Has registrado tu avance para hoy.' });
        } else {
          // It's the same day, add an extra entry
          newEntry = { date: todayStr, completed: false, journal: '', isExtra: true };
          toast({ title: '¡Imparable!', description: 'Has añadido una entrada extra para hoy.' });
        }

        // Guardar en PostgreSQL
        fetch(`/api/habits/${habitId}/entries`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-id': user.uid
          },
          body: JSON.stringify(newEntry)
        }).catch(error => {
          console.error('Error saving entry to PostgreSQL:', error);
        });

        newEntries.push(newEntry);
        return { ...h, entries: newEntries };
      }
      return h;
    });
  
    setHabits(updatedHabits);
    saveData(updatedHabits);
  };

  const handleAddHabit = async (name: string, category: string, description: string, duration: number) => {
    if (!user) return;

    try {
      // Crear hábito en PostgreSQL
      const response = await fetch('/api/habits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.uid
        },
        body: JSON.stringify({
          name,
          category,
          description,
          duration,
          iconName: 'TrendingUp'
        })
      });

      if (!response.ok) {
        throw new Error('Error al crear hábito en PostgreSQL');
      }

      const createdHabit = await response.json();

      // Crear objeto de hábito para el estado local
      const newHabit: Habit = {
        id: createdHabit.id,
        name,
        category,
        description,
        duration,
        icon: TrendingUp,
        entries: [],
      };

      const updatedHabits = [...habits, newHabit];
      setHabits(updatedHabits);
      
      // También guardar en Firestore como backup
      saveData(updatedHabits);
      
      setNewlyAddedHabitId(newHabit.id);
      toast({
        title: "Reto añadido",
        description: `¡Empezaste el reto "${name}"!`,
      });
    } catch (error) {
      console.error('Error adding habit:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo agregar el reto. Intenta de nuevo.",
      });
    }
  };

  const handleDeleteHabit = (habitId: string) => {
    const updatedHabits = habits.filter(habit => habit.id !== habitId);
    setHabits(updatedHabits);
    saveData(updatedHabits);
    toast({
      title: "Reto eliminado",
      description: "El reto ha sido eliminado de tu lista.",
    });
  };
  
  const handleChatSubmit = async (message: string): Promise<ChatOutput> => {
    const newHistory: ChatMessage[] = [...chatHistory, { role: 'user', content: message }];
    setChatHistory(newHistory);
    
    try {
      const result = await chat({
        history: newHistory,
      });

      const assistantMessage: ChatMessage = { role: 'assistant', content: result.answer, suggestions: result.suggestions };
      const finalHistory = [...newHistory, assistantMessage];
      setChatHistory(finalHistory);
      
      return result;
    } catch (error) {
      console.error("Error getting AI response:", error);
      const errMessage: ChatMessage = { role: 'assistant', content: "Lo siento, tuve un problema. Inténtalo de nuevo." };
      setChatHistory([...newHistory, errMessage]);
      toast({
        variant: "destructive",
        title: "Error de IA",
        description: "No se pudo obtener respuesta del coach.",
      });
      throw error; // Re-throw to be caught by the caller if needed
    }
  };


  if (authLoading || !isDataLoaded) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>;
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-8">
        <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-headline">Mis Retos</CardTitle>
            <AddHabitDialog onAddHabit={handleAddHabit}>
                <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Añadir Reto
                </Button>
            </AddHabitDialog>
            </CardHeader>
            <CardContent>
            <div className="space-y-4">
                {habits.length > 0 ? habits.map(habit => (
                <HabitProgress 
                    key={habit.id} 
                    habit={habit} 
                    onAddNewEntry={handleAddNewEntry}
                    onUpdateEntry={handleUpdateEntry}
                    onDelete={handleDeleteHabit}
                    isNewlyAdded={habit.id === newlyAddedHabitId}
                />
                )) : (
                <div className="text-center py-12 text-muted-foreground">
                    <p>Aún no tienes retos.</p>
                    <p>¡Añade uno y empieza a ganar XP!</p>
                </div>
                )}
            </div>
            </CardContent>
        </Card>
      </div>
      <div className="lg:col-span-1">
        <AIChatPanel 
            chatHistory={chatHistory}
            onSubmit={handleChatSubmit}
            onAddHabit={handleAddHabit}
        />
      </div>
    </div>
  );
}
