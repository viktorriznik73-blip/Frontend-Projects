import { useState, useEffect } from 'react'
import './App.css'

const initialHabitForm = {
  title: '',
  category: '',
  target_value: 1,
}

interface Habit {
  id: number,
  title: string,
  category: string,
  target_value: number,
  created_at: string,
  completed_value: number,
}
interface CreateHabitInput {
  title: string,
  category?: string,
  target_value?: number,
}
interface Toggle {
habitId: number, 
date: string,
completed_value: number,
completed: boolean
}
interface Stats {
  days: number,
  totalHabits: number,

  totalCompleted: number,
  completionRate: number,
  currentStreak: number
} 
interface ApiError {
  error: string,
}
export default function App() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [formState, setFormState] = useState<CreateHabitInput>(initialHabitForm)
  const [error, setError] = useState<ApiError | null>(null)
  const [loadingFlag, setLoadingFlag] = useState<boolean>(false)
  const [selectedDate, setSelectedDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  })
  const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const API_URL = RAW_API_URL.replace(/\/+$/, '');
  async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, init);
  if (!response.ok) {
    throw new Error(`Server mistake: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

async function fetchHabitsAndStats(date: string, signal?: AbortSignal) {
  const encodedDate = encodeURIComponent(date);
  return Promise.all([
    apiRequest<Habit[]>(`/api/habits?date=${encodedDate}`, { signal }),
    apiRequest<Stats>('/api/stats?days=7', { signal }),
  ]);
}
  useEffect(() => {
    const controller = new AbortController();
      async function AsyLoadingFunction() {
    try {
        setLoadingFlag(true)
        setError(null)
  const [nextHabits, nextStats] = await fetchHabitsAndStats(selectedDate, controller.signal);
setHabits(nextHabits);
setStats(nextStats);
    } catch (error: any) {
        if (error.name === 'AbortError') {
      console.log('Request was cancelled');
    } else {
      setError({ error: error.message || 'Error loading data!' })
    }
  
    } finally {
        setLoadingFlag(false)
    }
      }

      AsyLoadingFunction()
    return () => {
     controller.abort()
    }
  }, [selectedDate])
   const handleCreateHabit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
   if (!formState || !formState.title.trim()) {
    setError({ error: 'Title is required!' })
    return
  }
setLoadingFlag(true)
  setError(null)
   const trimmedCategory = formState.category?.trim()
   const rawValue = formState.target_value; 
   const num = Number(rawValue);
   const parsedTarget = Number.isFinite(num) && num > 0 ? num : 1;
const payload: CreateHabitInput = {
  title: formState.title.trim(),
  target_value: Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : 1,
  ...(trimmedCategory ? { category: trimmedCategory } : {}),
}

  await apiRequest('/api/habits', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});
const [nextHabits, nextStats] = await fetchHabitsAndStats(selectedDate);
setHabits(nextHabits);
setStats(nextStats);
setFormState(initialHabitForm);
    } catch (error: any) {
      setError({ error: error.message || 'Error loading data!' })
    } finally {
       setLoadingFlag(false)
    }
  }
  const handleToggleHabit = async (habit: Habit) => {
   try {
   setError(null)
  setLoadingFlag(true)
    const completed = habit.completed_value >= habit.target_value
    const toggleData: Toggle  = {
        habitId: habit.id,
        date: selectedDate,
        completed_value: completed ? 0 : habit.target_value,
        completed: !completed,
      }
     await apiRequest(`/api/habits/${habit.id}/toggle`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(toggleData),
});
const [nextHabits, nextStats] = await fetchHabitsAndStats(selectedDate);
setHabits(nextHabits);
setStats(nextStats);
setFormState(initialHabitForm)
} catch (error: any) {
 setError({ error: error.message || 'Error loading data!' })
   } finally {
    setLoadingFlag(false)
  }
   } 
  const handleDeleteHabit = async (habit: Habit) => {
   try {
 setError(null)
  setLoadingFlag(true)
  await apiRequest(`/api/habits/${habit.id}`, { method: 'DELETE' });
const [nextHabits, nextStats] = await fetchHabitsAndStats(selectedDate);
setHabits(nextHabits);
setStats(nextStats);
   } catch (error: any) {
 setError({ error: error.message || 'Error loading data!' })
   } finally {
    setLoadingFlag(false)
   }
  }
  return (
   <div>
   <header>
    <h1 className='Tracker'>Habit Tracker</h1>
   </header>
   <form onSubmit={handleCreateHabit} className='createHabit'>
      <input type="text" className='title' placeholder='Title' value={formState.title} onChange={(e) => setFormState((prev) => ({...prev, title: e.target.value}))}/>
   <input type="text" className='category' placeholder='Category' value={formState.category} onChange={(e) => setFormState((prev) => ({...prev, category: e.target.value}))}/>
<input type="number" className='target' min={1} step={1} placeholder='Target' value={formState.target_value} onChange={(e) => setFormState((prev) => ({...prev, target_value: e.target.valueAsNumber}))}/>
 <input className='date' type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}/>
      <input type="submit" className='submit' />
    </form>
   {habits.map((habit) => ( 
            <div key={habit.id} className='parent-container'>
            <div className='habit-span-buttons'>
              <span className='components-habit'>Name: {habit.title}</span>
              <span className='components-habit'>Category: {habit.category}</span>
             <span className='components-habit'>ID: {habit.id}</span>
             <span className='components-habit'>completed: {habit.completed_value}</span>
             <span className='components-habit'>target: {habit.target_value}</span>
             <span className='components-habit'>Created at: {habit.created_at}</span>

              <button className='toggle-button' disabled={loadingFlag} onClick={() => handleToggleHabit(habit)}>Toggle Habit</button> 
                <button className='delete-button' disabled={loadingFlag} onClick={() => handleDeleteHabit(habit)}>Delete Habit</button>
                </div>
            </div>
      ))}
      <div className='habit-stats'>
     {loadingFlag ? <p className='habits'>Loading...</p> : <span className='components-stats'>completionRate: {stats?.completionRate}%</span> }
     {loadingFlag ? <p className='habits'>Loading...</p> : <span className='components-stats'>streak: {stats?.currentStreak}</span> }
     {loadingFlag ? <p className='habits'>Loading...</p> : <span className='components-stats'>days: {stats?.days}</span> }
     {loadingFlag ? <p className='habits'>Loading...</p> : <span className='components-stats'>completed: {stats?.totalCompleted}</span> }
     {loadingFlag ? <p className='habits'>Loading...</p> : <span className='components-stats'>habits: {stats?.totalHabits}</span> }
      </div>
      <p className='error'>{error?.error}</p>
   </div>
  )
}

