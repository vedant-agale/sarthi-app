'use client';

import { VoiceAssistantModal } from '@/components/VoiceAssistantModal';
import { CommandPalette } from '@/components/CommandPalette';
import { FocusSprintModal } from '@/components/FocusSprintModal';
import { GrindMatrix } from '@/components/GrindMatrix';
import { DailyIntelCard } from '@/components/DailyIntelCard';
import { UniversalInput } from '@/components/UniversalInput';
import { InstantDropModal, ClipItem } from '@/components/InstantDropModal';
import { BikeVaultCard } from '@/components/BikeVaultCard';
import { MoneyRadarCard } from '@/components/MoneyRadarCard';
import { NightDebriefModal } from '@/components/NightDebriefModal';
import { DeskHudModal } from '@/components/DeskHudModal';
import { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { 
  Check, 
  Flame, 
  Plus, 
  Minus,
  Heart, 
  Code2, 
  GitBranch, 
  RefreshCw, 
  Sparkles, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Calendar, 
  Clock, 
  RotateCcw, 
  SlidersHorizontal, 
  Lock, 
  ShoppingBag, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownLeft,
  WifiOff,
  Bell,
  Play,
  Clipboard,
  Receipt,
  Bot,
  Shield,
  Moon,
  Monitor
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface Task {
  id: string;
  title: string;
  category: string;
  target_date: string;
  due_time?: string | null;
  is_completed: boolean;
  completed_at?: string | null;
  carry_forward_count: number;
}

interface ShoppingItem {
  id: string;
  title: string;
  is_bought: boolean;
}

interface KhaataRecord {
  id: string;
  person_name: string;
  amount: number;
  type: 'lena' | 'dena' | 'kharcha';
  due_date?: string | null;
  note?: string | null;
  is_settled: boolean;
}

interface OfflineAction {
  id: string;
  type: 'insert' | 'update' | 'delete';
  table: 'tasks' | 'shopping_items' | 'khaata_records';
  payload?: any;
  matchId?: string;
}

interface BannerNotification {
  title: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

const CLIP_PREFIX = '__CLIP__:';
const KHARCHA_TAG = '[KHARCHA]';
const BIKE_TAG = '[BIKE_SAVING]';

const CREATOR_STAGES = [
  { key: 'IDEA', label: '💡 Idea', color: 'bg-purple-500/15 text-purple-300 border-purple-500/30' },
  { key: 'SHOOT', label: '🎥 Shoot / Code', color: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
  { key: 'EDIT', label: '✂️ Editing', color: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  { key: 'READY', label: '🚀 Ready', color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
];

const DEFAULT_ROUTINES = [
  { title: 'Naam Jap (108 Jap)', category: 'naam_jap' },
  { title: 'LeetCode Daily Challenge', category: 'leetcode' },
  { title: 'GitHub Daily Push / Commit', category: 'github' },
  { title: 'Mail Checking (Inbox Zero)', category: 'mail' },
  { title: 'Job Apply & Follow-ups', category: 'job_apply' },
  { title: 'Productive Deep Work', category: 'productive' },
];

const DEFAULT_CATEGORIES = ['naam_jap', 'leetcode', 'github', 'mail', 'job_apply', 'productive'];

const MANUAL_CATEGORIES = [
  { id: 'Personal', label: 'Personal' },
  { id: 'Workout', label: 'Gym / Workout' },
  { id: 'Study', label: 'Study' },
  { id: 'Project', label: 'Editing / Work' },
  { id: 'Urgent', label: 'Urgent' },
];

export default function Home() {
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isClipOpen, setIsClipOpen] = useState(false);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState(false);
  const [isNightDebriefOpen, setIsNightDebriefOpen] = useState(false);
  const [isDeskHudOpen, setIsDeskHudOpen] = useState(false);
  const [focusTask, setFocusTask] = useState<Task | null>(null);
  const universalInputRef = useRef<HTMLInputElement>(null);

  const [streakShields, setStreakShields] = useState<number>(1);
  const [khaataViewMode, setKhaataViewMode] = useState<'month' | 'all'>('month');
  const [monthlyBudget, setMonthlyBudget] = useState<number>(5000);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedShields = localStorage.getItem('sarthi_streak_shields');
      if (savedShields !== null) {
        setStreakShields(parseInt(savedShields, 10));
      }
      const savedBudget = localStorage.getItem('sarthi_monthly_budget');
      if (savedBudget !== null) {
        const parsed = parseFloat(savedBudget);
        if (!isNaN(parsed) && parsed > 0) setMonthlyBudget(parsed);
      }
    }
  }, []);

  const updateStreakShields = (count: number) => {
    const finalCount = Math.max(0, Math.min(2, count));
    setStreakShields(finalCount);
    if (typeof window !== 'undefined') {
      localStorage.setItem('sarthi_streak_shields', String(finalCount));
    }
  };

  const handleUpdateMonthlyBudget = (newBudget: number) => {
    setMonthlyBudget(newBudget);
    if (typeof window !== 'undefined') {
      localStorage.setItem('sarthi_monthly_budget', String(newBudget));
    }
    triggerBanner('Budget Updated 💰', `Monthly limit ₹${newBudget.toLocaleString('en-IN')} set ho gaya.`, 'success');
  };

  useEffect(() => {
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalShortcuts);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts);
  }, []);

  const [currentModule, setCurrentModule] = useState<'routine' | 'bazaar' | 'khaata'>('routine');
  const [activeTab, setActiveTab] = useState<'today' | 'upcoming' | 'history'>('today');
  const [isOnline, setIsOnline] = useState(true);

  const getDeviceDate = () => new Date().toISOString().split('T')[0];
  const getDeviceTime = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [category, setCategory] = useState<string>('Personal');
  const [targetDate, setTargetDate] = useState(getDeviceDate());
  const [dueTime, setDueTime] = useState(getDeviceTime());
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>([]);
  const [newShoppingItem, setNewShoppingItem] = useState('');
  const [khaataRecords, setKhaataRecords] = useState<KhaataRecord[]>([]);
  const [khaataName, setKhaataName] = useState('');
  const [khaataAmount, setKhaataAmount] = useState('');
  const [khaataType, setKhaataType] = useState<'lena' | 'dena' | 'kharcha'>('kharcha');
  const [khaataDueDate, setKhaataDueDate] = useState(getDeviceDate());
  const [khaataNote, setKhaataNote] = useState('');

  const [editingKhaata, setEditingKhaata] = useState<KhaataRecord | null>(null);
  const [partialAmount, setPartialAmount] = useState<string>('');

  const [japCount, setJapCount] = useState(0);
  const [leetcodeUsername, setLeetcodeUsername] = useState('vedant-agale');
  const [githubUsername, setGithubUsername] = useState('vedant-agale');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifyingGithubId, setVerifyingGithubId] = useState<string | null>(null);
  const [banner, setBanner] = useState<BannerNotification | null>(null);
  const [notificationsAllowed, setNotificationsAllowed] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<number>(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const touchStartXRef = useRef<number>(0);
  const isSwipingRef = useRef<boolean>(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const triggerBanner = (title: string, message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setBanner({ title, message, type });
    setTimeout(() => setBanner(null), 4500);
  };

  const isProtectedTask = (task: Task) => {
    if (!DEFAULT_CATEGORIES.includes(task.category)) return false;
    const count = tasks.filter(t => t.category === task.category && t.target_date === task.target_date).length;
    return count <= 1;
  };

  const isCreatorTask = (task: Task) => {
    const cat = task.category.toLowerCase();
    return (
      cat.includes('editing') ||
      cat.includes('work') ||
      cat.includes('project') ||
      /^\[(IDEA|SHOOT|EDIT|READY)\]/i.test(task.title)
    );
  };

  const getTaskStageInfo = (title: string) => {
    const match = title.match(/^\[(IDEA|SHOOT|EDIT|READY)\]\s*(.*)/i);
    if (match) {
      const stageKey = match[1].toUpperCase();
      const cleanTitle = match[2] || title;
      const stageObj = CREATOR_STAGES.find(s => s.key === stageKey) || CREATOR_STAGES[0];
      return { stageObj, cleanTitle };
    }
    return { stageObj: CREATOR_STAGES[0], cleanTitle: title };
  };

  const cycleCreatorStage = async (task: Task, e: React.MouseEvent) => {
    e.stopPropagation();
    const { stageObj, cleanTitle } = getTaskStageInfo(task.title);
    const currentIndex = CREATOR_STAGES.findIndex(s => s.key === stageObj.key);
    const nextIndex = (currentIndex + 1) % CREATOR_STAGES.length;
    const nextStage = CREATOR_STAGES[nextIndex];

    const updatedTitle = `[${nextStage.key}] ${cleanTitle}`;
    const autoComplete = nextStage.key === 'READY';

    if (autoComplete) {
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.7 } });
      triggerBanner('Project Ready! 🚀', `"${cleanTitle}" completed/uploaded!`, 'success');
    } else {
      triggerBanner('Stage Updated 🎬', `${cleanTitle} ➔ ${nextStage.label}`, 'info');
    }

    const completedAtVal = autoComplete ? new Date().toISOString() : task.completed_at;

    const updatedTasks = tasks.map(t =>
      t.id === task.id
        ? { ...t, title: updatedTitle, is_completed: autoComplete ? true : t.is_completed, completed_at: completedAtVal }
        : t
    );
    saveTasksState(updatedTasks);

    const payload = {
      title: updatedTitle,
      is_completed: autoComplete ? true : task.is_completed,
      completed_at: completedAtVal,
    };

    if (navigator.onLine) {
      await supabase.from('tasks').update(payload).eq('id', task.id);
    } else {
      enqueueOfflineAction({ id: task.id, type: 'update', table: 'tasks', payload, matchId: task.id });
    }
  };

  const sendNotification = async (title: string, body: string) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.ready;
        reg.showNotification(title, {
          body,
          icon: '/icon.png',
          badge: '/icon.png',
        });
        return;
      } catch (err) {
        console.warn('SW notification fallback to native', err);
      }
    }

    try {
      new Notification(title, { body });
    } catch (e) {
      console.error('Notification error:', e);
    }
  };

  const handleNotificationClick = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      triggerBanner('Not Supported', 'Browser notifications support nahi karta.', 'error');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setNotificationsAllowed(true);
        triggerBanner('Active! 🔔', 'Notifications enable ho gayi hain.', 'success');
        await sendNotification('SARTHI Alert System Active! 🔔', 'Badhiya! Tasks aur 7 PM ke alerts enable ho gaye.');
      } else {
        triggerBanner('Permission Denied', 'Browser settings me jaakar allow karein.', 'error');
      }
    } catch {
      triggerBanner('Permission Error', 'Notification settings check karein.', 'error');
    }
  };

  const enqueueOfflineAction = (action: OfflineAction) => {
    if (typeof window === 'undefined') return;
    const existing = JSON.parse(localStorage.getItem('sarthi_offline_queue') || '[]');
    existing.push(action);
    localStorage.setItem('sarthi_offline_queue', JSON.stringify(existing));
  };

  const syncOfflineQueue = async () => {
    if (typeof window === 'undefined') return;
    const rawQueue = localStorage.getItem('sarthi_offline_queue');
    if (!rawQueue) return;

    const queue: OfflineAction[] = JSON.parse(rawQueue);
    if (queue.length === 0) return;

    triggerBanner('Syncing Data', `${queue.length} offline changes sync ho rahe hain...`, 'info');

    for (const act of queue) {
      try {
        if (act.type === 'insert') {
          await supabase.from(act.table).insert(act.payload);
        } else if (act.type === 'update' && act.matchId) {
          await supabase.from(act.table).update(act.payload).eq('id', act.matchId);
        } else if (act.type === 'delete' && act.matchId) {
          await supabase.from(act.table).delete().eq('id', act.matchId);
        }
      } catch (err) {
        console.error('Queue sync item error:', err);
      }
    }

    localStorage.removeItem('sarthi_offline_queue');
    triggerBanner('All Synced! 🌐', 'Cloud aur sabhi devices sync ho gaye.', 'success');
    fetchAllData();
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsOnline(navigator.onLine);
      if ('Notification' in window) {
        setNotificationsAllowed(Notification.permission === 'granted');
      }

      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(err => {
          console.warn('SW registration skipped:', err);
        });
      }

      const handleOnline = () => {
        setIsOnline(true);
        triggerBanner('Online Reconnected', 'Data sync shuru...', 'success');
        syncOfflineQueue();
      };

      const handleOffline = () => {
        setIsOnline(false);
        triggerBanner('Offline Mode Active', 'Aap offline hain. Local storage active.', 'info');
      };

      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);

      const cachedTasks = localStorage.getItem('sarthi_tasks_cache');
      if (cachedTasks) setTasks(JSON.parse(cachedTasks));

      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
  }, []);

  const saveTasksState = (newTasks: Task[]) => {
    setTasks(newTasks);
    if (typeof window !== 'undefined') {
      localStorage.setItem('sarthi_tasks_cache', JSON.stringify(newTasks));
    }
  };

  const processDailyLifecycle = async (allTasks: Task[]) => {
    const today = getDeviceDate();

    const todaysTasks = allTasks.filter(t => t.target_date === today);
    const seenCategories = new Set<string>();
    const duplicateIdsToDelete: string[] = [];

    todaysTasks.forEach(t => {
      if (DEFAULT_CATEGORIES.includes(t.category)) {
        if (seenCategories.has(t.category)) {
          duplicateIdsToDelete.push(t.id);
        } else {
          seenCategories.add(t.category);
        }
      }
    });

    if (duplicateIdsToDelete.length > 0) {
      await supabase.from('tasks').delete().in('id', duplicateIdsToDelete);
      allTasks = allTasks.filter(t => !duplicateIdsToDelete.includes(t.id));
      saveTasksState(allTasks);
    }

    const overdueTasks = allTasks.filter(
      t => !t.is_completed && t.target_date < today && !DEFAULT_CATEGORIES.includes(t.category)
    );

    if (overdueTasks.length > 0) {
      for (const t of overdueTasks) {
        await supabase
          .from('tasks')
          .update({ target_date: today, carry_forward_count: (t.carry_forward_count || 0) + 1 })
          .eq('id', t.id);
      }
    }

    const currentTodayCategories = new Set(
      allTasks.filter(t => t.target_date === today).map(t => t.category)
    );

    const missingDefaults = DEFAULT_ROUTINES.filter(
      def => !currentTodayCategories.has(def.category)
    );

    if (missingDefaults.length > 0) {
      const entries = missingDefaults.map(def => ({
        title: def.title,
        category: def.category,
        target_date: today,
        is_completed: false,
        carry_forward_count: 0
      }));
      const { data } = await supabase.from('tasks').insert(entries).select();
      if (data) {
        saveTasksState([...allTasks, ...data]);
      }
    }
  };

  const fetchAllData = async () => {
    try {
      const [tRes, sRes, kRes] = await Promise.all([
        supabase.from('tasks').select('*').order('created_at', { ascending: false }),
        supabase.from('shopping_items').select('*').order('created_at', { ascending: false }),
        supabase.from('khaata_records').select('*').order('created_at', { ascending: false })
      ]);

      if (tRes.data) {
        saveTasksState(tRes.data);
        await processDailyLifecycle(tRes.data);
      }
      if (sRes.data) setShoppingItems(sRes.data);
      if (kRes.data) setKhaataRecords(kRes.data);
    } catch {
      // Offline fallback
    }
  };

  useEffect(() => {
    fetchAllData();

    const channel = supabase
      .channel('sarthi-global-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => {
        supabase.from('tasks').select('*').order('created_at', { ascending: false }).then(({ data }) => {
          if (data) saveTasksState(data);
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shopping_items' }, () => {
        supabase.from('shopping_items').select('*').order('created_at', { ascending: false }).then(({ data }) => {
          if (data) setShoppingItems(data);
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'khaata_records' }, () => {
        supabase.from('khaata_records').select('*').order('created_at', { ascending: false }).then(({ data }) => {
          if (data) setKhaataRecords(data);
        });
      })
      .subscribe();

    let alertedAt7PM = false;
    const interval = setInterval(() => {
      const now = new Date();
      const currentHours = now.getHours();
      const currentMins = now.getMinutes();
      const timeString = `${String(currentHours).padStart(2, '0')}:${String(currentMins).padStart(2, '0')}`;
      const today = now.toISOString().split('T')[0];

      if (currentHours === 19 && currentMins === 0 && !alertedAt7PM) {
        const pendingCount = tasks.filter(t => t.target_date === today && !t.is_completed).length;
        if (pendingCount > 0) {
          sendNotification(
            'SARTHI: Shaam ke 7 Baj Gaye! ⚠️',
            `Dhyan de! Aaj ke ${pendingCount} zaroori tasks pending hain. Complete karo!`
          );
          triggerBanner('Evening Alert! ⚠️', `${pendingCount} tasks bache hain!`, 'error');
        }
        alertedAt7PM = true;
      }
      if (currentHours !== 19) alertedAt7PM = false;

      tasks.forEach(task => {
        if (!task.is_completed && task.target_date === today && task.due_time === timeString) {
          sendNotification('SARTHI Alert! ⏰', `Time ho gaya: "${task.title}" execute karo!`);
          triggerBanner('Reminder ⏰', task.title, 'info');
        }
      });
    }, 20000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, []);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawTitle = newTaskTitle.trim() ? newTaskTitle.trim() : category;
    const normCat = category.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const isCreator = normCat.includes('editing') || normCat.includes('work') || normCat.includes('project');
    const finalTitle = isCreator && !/^\[(IDEA|SHOOT|EDIT|READY)\]/i.test(rawTitle)
      ? `[IDEA] ${rawTitle}`
      : rawTitle;

    const newTaskEntry: Task = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'offline_' + Date.now(),
      title: finalTitle,
      category: normCat,
      target_date: targetDate,
      due_time: dueTime || null,
      is_completed: false,
      carry_forward_count: 0
    };

    saveTasksState([newTaskEntry, ...tasks]);
    setNewTaskTitle('');
    setDueTime(getDeviceTime());
    setTargetDate(getDeviceDate());
    triggerBanner(navigator.onLine ? 'Saved!' : 'Saved (Offline)', `"${rawTitle}" schedule ho gaya.`, 'success');

    if (navigator.onLine) {
      const { error } = await supabase.from('tasks').insert([newTaskEntry]);
      if (error) enqueueOfflineAction({ id: newTaskEntry.id, type: 'insert', table: 'tasks', payload: newTaskEntry });
    } else {
      enqueueOfflineAction({ id: newTaskEntry.id, type: 'insert', table: 'tasks', payload: newTaskEntry });
    }
  };

  const deleteTask = async (id: string) => {
    const taskToDelete = tasks.find(t => t.id === id);
    if (taskToDelete && isProtectedTask(taskToDelete)) {
      triggerBanner('Locked Routine 🔒', 'Ye mandatory task hai, delete nahi ho sakta!', 'error');
      setActiveDragId(null);
      setDragOffset(0);
      return;
    }

    saveTasksState(tasks.filter(t => t.id !== id));
    setDeletingId(null);
    setActiveDragId(null);
    setDragOffset(0);
    setEditingTask(null);

    if (navigator.onLine) {
      const { error } = await supabase.from('tasks').delete().eq('id', id);
      if (error) enqueueOfflineAction({ id, type: 'delete', table: 'tasks', matchId: id });
    } else {
      enqueueOfflineAction({ id, type: 'delete', table: 'tasks', matchId: id });
    }
  };

  const toggleGeneralTask = async (task: Task) => {
    if (isSwipingRef.current) return;
    if (task.category === 'leetcode' && !task.is_completed) {
      triggerBanner('LeetCode Lock', 'Pehle "Verify AC" button dabayein.', 'info');
      return;
    }
    if (task.category === 'github' && !task.is_completed) {
      triggerBanner('GitHub Lock', 'Pehle "Verify Push" button dabayein.', 'info');
      return;
    }
    if (task.category === 'naam_jap' && !task.is_completed) {
      triggerBanner('Naam Jap Lock', 'Pehle 108 dafa jap counter complete karein.', 'info');
      return;
    }

    const updatedStatus = !task.is_completed;
    if (updatedStatus) confetti({ particleCount: 60, spread: 60, origin: { y: 0.8 } });

    const updatedTasks = tasks.map(t => 
      t.id === task.id ? { ...t, is_completed: updatedStatus, completed_at: updatedStatus ? new Date().toISOString() : null } : t
    );
    saveTasksState(updatedTasks);

    const updatePayload = { is_completed: updatedStatus, completed_at: updatedStatus ? new Date().toISOString() : null };

    if (navigator.onLine) {
      const { error } = await supabase.from('tasks').update(updatePayload).eq('id', task.id);
      if (error) enqueueOfflineAction({ id: task.id, type: 'update', table: 'tasks', payload: updatePayload, matchId: task.id });
    } else {
      enqueueOfflineAction({ id: task.id, type: 'update', table: 'tasks', payload: updatePayload, matchId: task.id });
    }
  };

  const verifyLeetCode = async (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!navigator.onLine) {
      triggerBanner('Offline', 'LeetCode check karne ke liye internet chahiye!', 'error');
      return;
    }

    setVerifyingId(taskId);
    try {
      const res = await fetch(`/api/leetcode?username=${leetcodeUsername.trim()}`);
      const data = await res.json();

      if (data.verified) {
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.7 } });
        triggerBanner('Verified! (+50 XP) 🔥', data.message, 'success');
        
        const updated = tasks.map(t => t.id === taskId ? { ...t, is_completed: true, completed_at: new Date().toISOString() } : t);
        saveTasksState(updated);
        await supabase.from('tasks').update({ is_completed: true, completed_at: new Date().toISOString() }).eq('id', taskId);
      } else {
        triggerBanner('Not Verified', data.message || 'Aaj koi solve nahi mila.', 'error');
      }
    } catch {
      triggerBanner('Network Error', 'LeetCode se contact nahi ho saka.', 'error');
    } finally {
      setVerifyingId(null);
    }
  };

  const verifyGitHub = async (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!navigator.onLine) {
      triggerBanner('Offline', 'GitHub check karne ke liye internet chahiye!', 'error');
      return;
    }
    if (!githubUsername.trim()) {
      triggerBanner('Username Missing', 'GitHub username fill karo!', 'error');
      return;
    }

    setVerifyingGithubId(taskId);
    try {
      const res = await fetch(`/api/github?username=${githubUsername.trim()}`);
      const data = await res.json();

      if (data.verified) {
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.7 } });
        triggerBanner('Verified! (+50 XP) 🚀', data.message, 'success');
        
        const updated = tasks.map(t => t.id === taskId ? { ...t, is_completed: true, completed_at: new Date().toISOString() } : t);
        saveTasksState(updated);
        await supabase.from('tasks').update({ is_completed: true, completed_at: new Date().toISOString() }).eq('id', taskId);
      } else {
        triggerBanner('Not Verified', data.message, 'error');
      }
    } catch {
      triggerBanner('Network Error', 'GitHub se connect nahi ho paya.', 'error');
    } finally {
      setVerifyingGithubId(null);
    }
  };

  const handleJapIncrement = async () => {
    const nextCount = japCount + 1;
    setJapCount(nextCount);

    if (nextCount === 108) {
      confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } });
      triggerBanner('Har Har Mahadev! (+100 XP) 🙏', '108 Naam Jap pure hue!', 'success');
      const japTask = tasks.find(t => t.category === 'naam_jap' && !t.is_completed);
      if (japTask) {
        const updated = tasks.map(t => t.id === japTask.id ? { ...t, is_completed: true, completed_at: new Date().toISOString() } : t);
        saveTasksState(updated);

        if (navigator.onLine) {
          await supabase.from('tasks').update({ is_completed: true, completed_at: new Date().toISOString() }).eq('id', japTask.id);
        } else {
          enqueueOfflineAction({
            id: japTask.id,
            type: 'update',
            table: 'tasks',
            payload: { is_completed: true, completed_at: new Date().toISOString() },
            matchId: japTask.id
          });
        }
      }
    }
  };

  const clipItems: ClipItem[] = useMemo(() => {
    return shoppingItems
      .filter(i => i.title.startsWith(CLIP_PREFIX))
      .map(i => ({
        id: i.id,
        content: i.title.slice(CLIP_PREFIX.length),
      }));
  }, [shoppingItems]);

  const bazaarOnlyItems = useMemo(() => {
    return shoppingItems.filter(i => !i.title.startsWith(CLIP_PREFIX));
  }, [shoppingItems]);

  const handleAddClip = async (content: string) => {
    const newItem: ShoppingItem = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'clip_' + Date.now(),
      title: `${CLIP_PREFIX}${content}`,
      is_bought: false,
    };
    setShoppingItems([newItem, ...shoppingItems]);
    triggerBanner('Dropped to Cloud ⚡', 'Sabhi devices par instant sync ho gaya!', 'success');

    if (navigator.onLine) {
      await supabase.from('shopping_items').insert([newItem]);
    } else {
      enqueueOfflineAction({ id: newItem.id, type: 'insert', table: 'shopping_items', payload: newItem });
    }
  };

  const handleDeleteClip = async (id: string) => {
    setShoppingItems(shoppingItems.filter(i => i.id !== id));
    if (navigator.onLine) {
      await supabase.from('shopping_items').delete().eq('id', id);
    } else {
      enqueueOfflineAction({ id, type: 'delete', table: 'shopping_items', matchId: id });
    }
  };

  const addShoppingItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShoppingItem.trim()) return;

    const newItem: ShoppingItem = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'offline_s_' + Date.now(),
      title: newShoppingItem.trim(),
      is_bought: false
    };

    setShoppingItems([newItem, ...shoppingItems]);
    setNewShoppingItem('');
    triggerBanner('Added to List', 'Bazaar list me note ho gaya.', 'success');

    if (navigator.onLine) {
      const { error } = await supabase.from('shopping_items').insert([newItem]);
      if (error) enqueueOfflineAction({ id: newItem.id, type: 'insert', table: 'shopping_items', payload: newItem });
    } else {
      enqueueOfflineAction({ id: newItem.id, type: 'insert', table: 'shopping_items', payload: newItem });
    }
  };

  const toggleShoppingItem = async (item: ShoppingItem) => {
    const updated = shoppingItems.map(i => i.id === item.id ? { ...i, is_bought: !i.is_bought } : i);
    setShoppingItems(updated);

    if (navigator.onLine) {
      const { error } = await supabase.from('shopping_items').update({ is_bought: !item.is_bought }).eq('id', item.id);
      if (error) enqueueOfflineAction({ id: item.id, type: 'update', table: 'shopping_items', payload: { is_bought: !item.is_bought }, matchId: item.id });
    } else {
      enqueueOfflineAction({ id: item.id, type: 'update', table: 'shopping_items', payload: { is_bought: !item.is_bought }, matchId: item.id });
    }
  };

  const clearBoughtItems = async () => {
    const remaining = shoppingItems.filter(i => !i.is_bought || i.title.startsWith(CLIP_PREFIX));
    setShoppingItems(remaining);
    triggerBanner('Cleared', 'Khareede hue items saaf kar diye.', 'info');

    if (navigator.onLine) {
      await supabase.from('shopping_items').delete().eq('is_bought', true);
    }
  };

  const bikeSavingLogs = useMemo(() => {
    return khaataRecords
      .filter(r => r.note?.startsWith(BIKE_TAG))
      .map(r => ({
        id: r.id,
        title: r.person_name,
        amount: r.amount,
        date: r.due_date,
      }));
  }, [khaataRecords]);

  const handleAddBikeSaving = async (amount: number, sourceNote: string) => {
    const newRecord: KhaataRecord = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'bike_' + Date.now(),
      person_name: sourceNote || 'Bike Saving',
      amount,
      type: 'lena',
      due_date: todayStr,
      note: `${BIKE_TAG} ${sourceNote}`,
      is_settled: false,
    };

    setKhaataRecords([newRecord, ...khaataRecords]);
    triggerBanner('Bike Gullak Updated! 🏍️', `+₹${amount.toLocaleString('en-IN')} bike fund me jud gaya!`, 'success');

    if (navigator.onLine) {
      const { error } = await supabase.from('khaata_records').insert([newRecord]);
      if (error) enqueueOfflineAction({ id: newRecord.id, type: 'insert', table: 'khaata_records', payload: newRecord });
    } else {
      enqueueOfflineAction({ id: newRecord.id, type: 'insert', table: 'khaata_records', payload: newRecord });
    }
  };

  const addKhaataEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!khaataName.trim() || !khaataAmount.trim()) {
      triggerBanner('Missing Fields', 'Naam/Item aur Amount daalna zaroori hai!', 'error');
      return;
    }

    const isKharcha = khaataType === 'kharcha';
    const finalNote = isKharcha
      ? `${KHARCHA_TAG} ${khaataNote.trim() || 'Daily Spend'}`.trim()
      : khaataNote.trim() || null;

    const entryDate = khaataDueDate || todayStr;

    const newRecord: KhaataRecord = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'offline_k_' + Date.now(),
      person_name: khaataName.trim(),
      amount: parseFloat(khaataAmount),
      type: isKharcha ? 'dena' : khaataType,
      due_date: entryDate,
      note: finalNote,
      is_settled: false
    };

    setKhaataRecords([newRecord, ...khaataRecords]);
    setKhaataName('');
    setKhaataAmount('');
    setKhaataDueDate(getDeviceDate());
    setKhaataNote('');
    triggerBanner(
      isKharcha ? 'Kharcha Logged 💸' : 'Record Saved',
      isKharcha ? `₹${newRecord.amount.toLocaleString('en-IN')} kharcha note ho gaya.` : 'Hisaab diary me save ho gaya.',
      'success'
    );

    if (navigator.onLine) {
      const { error } = await supabase.from('khaata_records').insert([newRecord]);
      if (error) enqueueOfflineAction({ id: newRecord.id, type: 'insert', table: 'khaata_records', payload: newRecord });
    } else {
      enqueueOfflineAction({ id: newRecord.id, type: 'insert', table: 'khaata_records', payload: newRecord });
    }
  };

  const toggleKhaataSettled = async (record: KhaataRecord) => {
    const updated = khaataRecords.map(r => r.id === record.id ? { ...r, is_settled: !r.is_settled } : r);
    setKhaataRecords(updated);

    if (navigator.onLine) {
      const { error } = await supabase.from('khaata_records').update({ is_settled: !record.is_settled }).eq('id', record.id);
      if (error) enqueueOfflineAction({ id: record.id, type: 'update', table: 'khaata_records', payload: { is_settled: !record.is_settled }, matchId: record.id });
    } else {
      enqueueOfflineAction({ id: record.id, type: 'update', table: 'khaata_records', payload: { is_settled: !record.is_settled }, matchId: record.id });
    }
  };

  const deleteKhaataRecord = async (id: string) => {
    setKhaataRecords(khaataRecords.filter(r => r.id !== id));
    setEditingKhaata(null);
    triggerBanner('Removed', 'Record remove kar diya gaya.', 'info');

    if (navigator.onLine) {
      await supabase.from('khaata_records').delete().eq('id', id);
    } else {
      enqueueOfflineAction({ id, type: 'delete', table: 'khaata_records', matchId: id });
    }
  };

  const saveKhaataChanges = async (updatedRecord: KhaataRecord) => {
    const updated = khaataRecords.map(r => r.id === updatedRecord.id ? updatedRecord : r);
    setKhaataRecords(updated);
    setEditingKhaata(null);
    setPartialAmount('');
    triggerBanner('Updated!', 'Hisaab update ho gaya.', 'success');

    const payload = {
      person_name: updatedRecord.person_name,
      amount: updatedRecord.amount,
      type: updatedRecord.type,
      due_date: updatedRecord.due_date,
      note: updatedRecord.note,
      is_settled: updatedRecord.is_settled
    };

    if (navigator.onLine) {
      await supabase.from('khaata_records').update(payload).eq('id', updatedRecord.id);
    } else {
      enqueueOfflineAction({
        id: updatedRecord.id,
        type: 'update',
        table: 'khaata_records',
        payload,
        matchId: updatedRecord.id
      });
    }
  };

  const handlePartialAdjust = (mode: 'minus' | 'plus') => {
    if (!editingKhaata) return;
    const adjustVal = parseFloat(partialAmount);
    if (isNaN(adjustVal) || adjustVal <= 0) {
      triggerBanner('Invalid Amount', 'Sahi amount daalein!', 'error');
      return;
    }

    let currentAmt = Number(editingKhaata.amount) || 0;
    let newAmt = mode === 'minus' ? currentAmt - adjustVal : currentAmt + adjustVal;
    let isSettled = editingKhaata.is_settled;

    if (newAmt <= 0) {
      newAmt = 0;
      isSettled = true;
    }

    const noteAdd = mode === 'minus' ? `[Paid ₹${adjustVal}]` : `[Added ₹${adjustVal}]`;
    const updatedNote = editingKhaata.note 
      ? `${editingKhaata.note} ${noteAdd}`
      : noteAdd;

    const modified: KhaataRecord = {
      ...editingKhaata,
      amount: newAmt,
      is_settled: isSettled,
      note: updatedNote
    };

    setEditingKhaata(modified);
    setPartialAmount('');
    triggerBanner('Adjusted', `Naya balance: ₹${newAmt.toLocaleString('en-IN')}`, 'info');
  };

  const onTouchStartCard = (task: Task, e: React.TouchEvent) => {
    if (isProtectedTask(task)) return;
    touchStartXRef.current = e.touches[0].clientX;
    isSwipingRef.current = false;
    setActiveDragId(task.id);
    setDragOffset(0);
  };

  const onTouchMoveCard = (task: Task, e: React.TouchEvent) => {
    if (isProtectedTask(task) || activeDragId !== task.id) return;
    const currentX = e.touches[0].clientX;
    const diff = currentX - touchStartXRef.current;

    if (diff < -8) {
      isSwipingRef.current = true;
      const clamped = diff < -120 ? -120 + (diff + 120) * 0.25 : diff;
      setDragOffset(clamped);
    } else {
      setDragOffset(0);
    }
  };

  const onTouchEndCard = (task: Task) => {
    if (isProtectedTask(task) || activeDragId !== task.id) return;
    if (dragOffset < -85) {
      setDeletingId(task.id);
      setDragOffset(-320);
      setTimeout(() => deleteTask(task.id), 350);
    } else {
      setDragOffset(0);
      setTimeout(() => setActiveDragId(null), 200);
    }
    setTimeout(() => { isSwipingRef.current = false; }, 100);
  };

  const getCountdownString = (targetDateStr: string, dueTimeStr?: string | null) => {
    const target = new Date(`${targetDateStr}T${dueTimeStr || '00:00:00'}`);
    const diff = target.getTime() - currentTime.getTime();
    if (diff <= 0) return 'Due Now';
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    if (days > 0) return `${days}d ${hours}h left`;
    return `${hours}h left`;
  };

  const todayStr = useMemo(() => getDeviceDate(), []);

  const currentMonthKey = useMemo(() => todayStr.slice(0, 7), [todayStr]);
  const currentMonthName = useMemo(() => {
    return new Date().toLocaleString('en-IN', { month: 'short', year: 'numeric' });
  }, []);

  const ledgerOnlyRecords = useMemo(() => {
    return khaataRecords.filter(r => !r.note?.startsWith(BIKE_TAG));
  }, [khaataRecords]);

  // ALL-TIME Totals
  const allTimeLena = useMemo(() => {
    return ledgerOnlyRecords
      .filter(r => r.type === 'lena' && !r.is_settled && !r.note?.startsWith(KHARCHA_TAG))
      .reduce((acc, cur) => acc + Number(cur.amount), 0);
  }, [ledgerOnlyRecords]);

  const allTimeDena = useMemo(() => {
    return ledgerOnlyRecords
      .filter(r => r.type === 'dena' && !r.is_settled && !r.note?.startsWith(KHARCHA_TAG))
      .reduce((acc, cur) => acc + Number(cur.amount), 0);
  }, [ledgerOnlyRecords]);

  const allTimeKharcha = useMemo(() => {
    return ledgerOnlyRecords
      .filter(r => r.note?.startsWith(KHARCHA_TAG) && !r.is_settled)
      .reduce((acc, cur) => acc + Number(cur.amount), 0);
  }, [ledgerOnlyRecords]);

  const allTimeBikeSaved = useMemo(() => {
    return bikeSavingLogs.reduce((acc, cur) => acc + Number(cur.amount), 0);
  }, [bikeSavingLogs]);

  // THIS MONTH Totals
  const monthLena = useMemo(() => {
    return ledgerOnlyRecords
      .filter(r => r.type === 'lena' && !r.is_settled && !r.note?.startsWith(KHARCHA_TAG) && r.due_date?.startsWith(currentMonthKey))
      .reduce((acc, cur) => acc + Number(cur.amount), 0);
  }, [ledgerOnlyRecords, currentMonthKey]);

  const monthDena = useMemo(() => {
    return ledgerOnlyRecords
      .filter(r => r.type === 'dena' && !r.is_settled && !r.note?.startsWith(KHARCHA_TAG) && r.due_date?.startsWith(currentMonthKey))
      .reduce((acc, cur) => acc + Number(cur.amount), 0);
  }, [ledgerOnlyRecords, currentMonthKey]);

  const monthKharcha = useMemo(() => {
    return ledgerOnlyRecords
      .filter(r => r.note?.startsWith(KHARCHA_TAG) && !r.is_settled && r.due_date?.startsWith(currentMonthKey))
      .reduce((acc, cur) => acc + Number(cur.amount), 0);
  }, [ledgerOnlyRecords, currentMonthKey]);

  const monthBikeSaved = useMemo(() => {
    return bikeSavingLogs
      .filter(r => r.date?.startsWith(currentMonthKey))
      .reduce((acc, cur) => acc + Number(cur.amount), 0);
  }, [bikeSavingLogs, currentMonthKey]);

  // Displayed Khaata Totals (Synced with khaataViewMode)
  const displayedLena = khaataViewMode === 'month' ? monthLena : allTimeLena;
  const displayedDena = khaataViewMode === 'month' ? monthDena : allTimeDena;
  const displayedKharcha = khaataViewMode === 'month' ? monthKharcha : allTimeKharcha;

  // Filtered Khaata List (Synced with khaataViewMode + khaataType)
  const filteredKhaataList = useMemo(() => {
    return ledgerOnlyRecords.filter(r => {
      const isKharcha = r.note?.startsWith(KHARCHA_TAG);
      const matchesType = khaataType === 'kharcha'
        ? isKharcha && !r.is_settled
        : !isKharcha && r.type === khaataType && !r.is_settled;
      if (!matchesType) return false;

      if (khaataViewMode === 'month') {
        return r.due_date?.startsWith(currentMonthKey);
      }
      return true;
    });
  }, [ledgerOnlyRecords, khaataType, khaataViewMode, currentMonthKey]);

  // UI Deduplication Filter for Today's Focus List
  const sortedTodayTasks = useMemo(() => {
    const list = tasks.filter(t => t.target_date === todayStr);

    const seenDefault = new Set<string>();
    const dedupedList: Task[] = [];

    for (const t of list) {
      if (DEFAULT_CATEGORIES.includes(t.category)) {
        if (seenDefault.has(t.category)) continue;
        seenDefault.add(t.category);
      }
      dedupedList.push(t);
    }

    return dedupedList.sort((a, b) => {
      if (a.is_completed !== b.is_completed) {
        return a.is_completed ? 1 : -1;
      }
      return 0;
    });
  }, [tasks, todayStr]);

  const todayPendingTasks = useMemo(() => {
    return sortedTodayTasks.filter(t => !t.is_completed);
  }, [sortedTodayTasks]);

  const todayCompletedTasks = useMemo(() => {
    return sortedTodayTasks.filter(t => t.is_completed);
  }, [sortedTodayTasks]);

  const todayBikeDeposit = useMemo(() => {
    return bikeSavingLogs
      .filter(r => r.date === todayStr)
      .reduce((acc, cur) => acc + Number(cur.amount), 0);
  }, [bikeSavingLogs, todayStr]);

  const todayKharchaAmount = useMemo(() => {
    return ledgerOnlyRecords
      .filter(r => r.note?.startsWith(KHARCHA_TAG) && !r.is_settled && r.due_date === todayStr)
      .reduce((acc, cur) => acc + Number(cur.amount), 0);
  }, [ledgerOnlyRecords, todayStr]);

  // Kal Ka Auto-Planner
  const handleRolloverTasksToTomorrow = async () => {
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrowStr = tomorrowDate.toISOString().split('T')[0];

    const updated = tasks.map(t => {
      if (t.target_date === todayStr && !t.is_completed) {
        return {
          ...t,
          target_date: tomorrowStr,
          carry_forward_count: (t.carry_forward_count || 0) + 1,
        };
      }
      return t;
    });

    saveTasksState(updated);
    triggerBanner('Auto-Planned! 🌙', `${todayPendingTasks.length} tasks kal ke liye schedule ho gaye.`, 'success');

    for (const t of todayPendingTasks) {
      if (navigator.onLine) {
        await supabase
          .from('tasks')
          .update({
            target_date: tomorrowStr,
            carry_forward_count: (t.carry_forward_count || 0) + 1,
          })
          .eq('id', t.id);
      } else {
        enqueueOfflineAction({
          id: t.id,
          type: 'update',
          table: 'tasks',
          payload: { target_date: tomorrowStr, carry_forward_count: (t.carry_forward_count || 0) + 1 },
          matchId: t.id,
        });
      }
    }
  };

  const upcomingTasks = tasks.filter(t => t.target_date > todayStr);
  const historyTasks = tasks.filter(t => t.is_completed);

  return (
    <main className="min-h-screen bg-black text-white px-4 sm:px-6 py-6 sm:py-8 max-w-md md:max-w-2xl lg:max-w-5xl mx-auto font-sans antialiased overflow-x-hidden select-none pb-24">
      
      {banner && (
        <div className="fixed top-4 inset-x-0 mx-auto max-w-xs px-4 z-50 animate-in fade-in slide-in-from-top-3">
          <div className="bg-neutral-900/95 backdrop-blur-2xl border border-white/10 rounded-3xl p-3 shadow-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className={`p-2 rounded-2xl ${
                banner.type === 'success' ? 'bg-emerald-500/20 text-emerald-400' :
                banner.type === 'error' ? 'bg-rose-500/20 text-rose-400' :
                'bg-amber-500/20 text-amber-400'
              }`}>
                {banner.type === 'success' && <CheckCircle2 className="w-4 h-4" />}
                {banner.type === 'error' && <AlertCircle className="w-4 h-4" />}
                {banner.type === 'info' && <Sparkles className="w-4 h-4" />}
              </div>
              <div>
                <h4 className="text-xs font-semibold text-white tracking-wide">{banner.title}</h4>
                <p className="text-[10px] text-neutral-400 line-clamp-1">{banner.message}</p>
              </div>
            </div>
            <button onClick={() => setBanner(null)} className="p-1 text-neutral-500 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Top Cockpit Bar */}
      <div className="max-w-2xl mx-auto">
        <header className="flex justify-between items-center mb-5">
          <div>
            <span className="text-[10px] font-bold tracking-widest uppercase text-amber-500">Autonomous Assistant</span>
            <h1 className="text-2xl font-black tracking-tight text-white">SARTHI</h1>
          </div>

          <div className="flex items-center gap-1.5">
            {!isOnline && (
              <div className="flex items-center gap-1 bg-amber-500/15 border border-amber-500/30 text-amber-400 px-2.5 py-1 rounded-full text-[10px] font-bold">
                <WifiOff className="w-3 h-3" />
              </div>
            )}

            {/* Standby Desk HUD */}
            {isMounted && (
              <button
                onClick={() => setIsDeskHudOpen(true)}
                className="p-2 rounded-full bg-neutral-900 border border-white/10 text-neutral-400 hover:text-amber-400 hover:border-amber-500/30 active:scale-95 transition"
                title="Standby Desk HUD"
              >
                <Monitor className="w-4 h-4" />
              </button>
            )}

            {/* Night Debrief (After 8 PM) */}
            {isMounted && currentTime.getHours() >= 20 && (
              <button
                onClick={() => setIsNightDebriefOpen(true)}
                className="p-2 rounded-full bg-neutral-900 border border-white/10 text-indigo-400 hover:text-white active:scale-95 transition"
                title="Night Debrief"
              >
                <Moon className="w-4 h-4 fill-indigo-400/20" />
              </button>
            )}

            {/* Voice Assistant */}
            {isMounted && (
              <button
                onClick={() => setIsVoiceAssistantOpen(true)}
                className="p-2 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500 hover:text-black active:scale-95 transition shadow-sm"
                title="Talk to SARTHI"
              >
                <Bot className="w-4 h-4" />
              </button>
            )}

            {/* Instant Drop Clipboard */}
            {isMounted && (
              <button
                onClick={() => setIsClipOpen(true)}
                className="relative p-2 rounded-full bg-neutral-900 border border-white/10 text-neutral-300 hover:text-white active:scale-95 transition"
                title="Instant Drop Clipboard"
              >
                <Clipboard className="w-4 h-4 text-emerald-400" />
                {clipItems.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 text-black text-[8px] font-black flex items-center justify-center">
                    {clipItems.length}
                  </span>
                )}
              </button>
            )}

            {/* Notification Bell (Only if off) */}
            {!notificationsAllowed && (
              <button 
                onClick={handleNotificationClick}
                className="p-2 rounded-full bg-neutral-900 border border-amber-500/30 text-amber-400 animate-pulse active:scale-95 transition"
                title="Enable Alerts"
              >
                <Bell className="w-4 h-4" />
              </button>
            )}

            {/* Streak & Shield Unified Capsule */}
            <div 
              onClick={() => triggerBanner('Streak Status 🔥', `${sortedTodayTasks.filter(t => t.is_completed).length}/${sortedTodayTasks.length} tasks done. Active Shields: ${streakShields}`, 'info')}
              className="flex items-center gap-1.5 bg-neutral-900/90 border border-white/10 px-2.5 py-1.5 rounded-full text-xs font-mono cursor-pointer active:scale-95 transition"
            >
              <div className="flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
                <span className="font-bold text-white">{sortedTodayTasks.filter(t => t.is_completed).length}</span>
                <span className="text-neutral-500 text-[10px]">/{sortedTodayTasks.length}</span>
              </div>
              {streakShields > 0 && (
                <>
                  <span className="text-neutral-600 font-sans">•</span>
                  <div className="flex items-center gap-0.5 text-amber-400 text-[10px] font-bold">
                    <Shield className="w-3 h-3 fill-amber-400/20" />
                    <span>{streakShields}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Daily Intel + RPG XP Card */}
        <div className="mb-4">
          <DailyIntelCard
            tasks={tasks}
            khaataRecords={khaataRecords}
            todayStr={todayStr}
            naamJapCount={japCount}
          />
        </div>

        {/* Smart Universal Input Bar */}
        <div className="mb-5">
          <UniversalInput
            inputRef={universalInputRef}
            todayStr={todayStr}
            onAddTask={async (tData) => {
              const normCat = tData.category.toLowerCase().replace(/[^a-z0-9]/g, '_');
              const isCreator = normCat.includes('editing') || normCat.includes('work') || normCat.includes('project');
              const finalTitle = isCreator && !/^\[(IDEA|SHOOT|EDIT|READY)\]/i.test(tData.title)
                ? `[IDEA] ${tData.title}`
                : tData.title;

              const newTask: Task = {
                id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'offline_' + Date.now(),
                title: finalTitle,
                category: normCat,
                target_date: tData.target_date,
                due_time: tData.target_time || null,
                is_completed: false,
                carry_forward_count: 0
              };
              saveTasksState([newTask, ...tasks]);

              if (navigator.onLine) {
                await supabase.from('tasks').insert([newTask]);
              } else {
                enqueueOfflineAction({ id: newTask.id, type: 'insert', table: 'tasks', payload: newTask });
              }
            }}
            onAddKhaata={async (kData) => {
              if (kData.type === 'bike') {
                await handleAddBikeSaving(kData.amount, kData.person_name);
                return;
              }
              const isKharcha = kData.type === 'kharcha';
              const newKhaata: KhaataRecord = {
                id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'offline_k_' + Date.now(),
                person_name: kData.person_name,
                amount: kData.amount,
                type: isKharcha ? 'dena' : kData.type,
                note: isKharcha ? `${KHARCHA_TAG} ${kData.note}` : (kData.note || null),
                due_date: kData.due_date || todayStr,
                is_settled: false
              };
              setKhaataRecords([newKhaata, ...khaataRecords]);

              if (navigator.onLine) {
                await supabase.from('khaata_records').insert([newKhaata]);
              } else {
                enqueueOfflineAction({ id: newKhaata.id, type: 'insert', table: 'khaata_records', payload: newKhaata });
              }
            }}
            onSuccess={(msg) => triggerBanner('Quick Saved', msg, 'success')}
          />
        </div>

        {/* Module Switcher */}
        <div className="grid grid-cols-3 bg-neutral-900/90 p-1 rounded-2xl border border-white/10 text-xs font-semibold mb-6">
          <button
            onClick={() => setCurrentModule('routine')}
            className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
              currentModule === 'routine' ? 'bg-neutral-800 text-white shadow-sm' : 'text-neutral-400'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-amber-400" /> Routine
          </button>
          <button
            onClick={() => setCurrentModule('bazaar')}
            className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
              currentModule === 'bazaar' ? 'bg-neutral-800 text-white shadow-sm' : 'text-neutral-400'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" /> Bazaar
          </button>
          <button
            onClick={() => setCurrentModule('khaata')}
            className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
              currentModule === 'khaata' ? 'bg-neutral-800 text-white shadow-sm' : 'text-neutral-400'
            }`}
          >
            <Wallet className="w-3.5 h-3.5 text-blue-400" /> Khaata
          </button>
        </div>
      </div>

      {/* MODULE 1: ROUTINE */}
      {currentModule === 'routine' && (
        <div className="max-w-2xl lg:max-w-5xl mx-auto">
          <div className="max-w-2xl mx-auto grid grid-cols-3 bg-neutral-950 p-1 rounded-xl border border-white/5 text-[11px] font-semibold mb-5">
            <button
              onClick={() => setActiveTab('today')}
              className={`py-1.5 rounded-lg transition ${activeTab === 'today' ? 'bg-neutral-800 text-amber-400' : 'text-neutral-500'}`}
            >
              Today
            </button>
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`py-1.5 rounded-lg transition ${activeTab === 'upcoming' ? 'bg-neutral-800 text-indigo-400' : 'text-neutral-500'}`}
            >
              Upcoming ({upcomingTasks.length})
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`py-1.5 rounded-lg transition ${activeTab === 'history' ? 'bg-neutral-800 text-blue-400' : 'text-neutral-500'}`}
            >
              Records
            </button>
          </div>

          {activeTab === 'today' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column on Desktop: Daily Trackers + Add Task Form */}
              <div className="lg:col-span-5 space-y-5">
                <section className="grid grid-cols-3 gap-2">
                  <div className="bg-neutral-900 border border-white/10 rounded-2xl p-2.5 flex flex-col justify-between">
                    <span className="text-[10px] font-bold text-rose-400 flex items-center gap-1">
                      <Heart className="w-3 h-3 fill-rose-500/20" /> Naam Jap
                    </span>
                    <span className="text-xs font-mono font-bold text-amber-400 my-1">{japCount}/108</span>
                    <button 
                      onClick={handleJapIncrement}
                      className="w-full bg-white text-black text-[10px] font-bold py-1 rounded-lg active:scale-95 transition"
                    >
                      +1 Jap
                    </button>
                  </div>

                  <div className="bg-neutral-900 border border-white/10 rounded-2xl p-2.5 flex flex-col justify-between">
                    <span className="text-[10px] font-bold text-amber-400 flex items-center gap-1">
                      <Code2 className="w-3 h-3" /> LeetCode
                    </span>
                    <input
                      type="text"
                      value={leetcodeUsername}
                      onChange={(e) => setLeetcodeUsername(e.target.value)}
                      placeholder="Handle"
                      className="w-full bg-black/60 border border-white/10 rounded-lg px-1.5 py-1 text-[11px] text-neutral-200 focus:outline-none my-1"
                    />
                    <span className="text-[9px] text-neutral-500 text-center font-mono">IST Strict</span>
                  </div>

                  <div className="bg-neutral-900 border border-white/10 rounded-2xl p-2.5 flex flex-col justify-between">
                    <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                      <GitBranch className="w-3 h-3" /> GitHub
                    </span>
                    <input
                      type="text"
                      value={githubUsername}
                      onChange={(e) => setGithubUsername(e.target.value)}
                      placeholder="Username"
                      className="w-full bg-black/60 border border-white/10 rounded-lg px-1.5 py-1 text-[11px] text-neutral-200 focus:outline-none my-1"
                    />
                    <span className="text-[9px] text-neutral-500 text-center font-mono">Daily Push</span>
                  </div>
                </section>

                <form onSubmit={addTask} className="space-y-3 bg-neutral-900/70 border border-white/10 p-3.5 rounded-3xl shadow-lg">
                  <input
                    type="text"
                    placeholder={`Task likho ya sidha "${category}" add karo...`}
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-2xl px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />

                  <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                    {MANUAL_CATEGORIES.map(cat => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.label)}
                        className={`px-2.5 py-1 rounded-xl whitespace-nowrap transition-all text-[11px] font-semibold ${
                          category === cat.label 
                            ? 'bg-amber-500 text-black shadow-md' 
                            : 'bg-neutral-800 text-neutral-400 hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-1.5 bg-black/50 border border-white/10 rounded-xl px-2.5 py-2 text-neutral-300">
                      <Calendar className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                      <input 
                        type="date" 
                        value={targetDate} 
                        onChange={(e) => setTargetDate(e.target.value)}
                        className="bg-transparent text-neutral-200 focus:outline-none w-full text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 bg-black/50 border border-white/10 rounded-xl px-2.5 py-2 text-neutral-300">
                      <Clock className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                      <input 
                        type="time" 
                        value={dueTime} 
                        onChange={(e) => setDueTime(e.target.value)}
                        className="bg-transparent text-neutral-200 focus:outline-none w-full text-xs"
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="w-full bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs py-2.5 rounded-2xl flex items-center justify-center gap-1.5 transition active:scale-95"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" /> Routine Me Shamil Karo
                  </button>
                </form>
              </div>

              {/* Right Column on Desktop: Today's Focus List */}
              <div className="lg:col-span-7 space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Today's Focus</h3>
                  <span className="text-[10px] text-neutral-500 font-mono">Pending First</span>
                </div>

                {sortedTodayTasks.map((task) => {
                  const isItemDragging = activeDragId === task.id;
                  const isItemDeleting = deletingId === task.id;
                  const offset = isItemDragging ? dragOffset : 0;
                  const protectedItem = isProtectedTask(task);
                  const creatorMode = isCreatorTask(task);
                  const { stageObj, cleanTitle } = getTaskStageInfo(task.title);

                  return (
                    <div 
                      key={task.id}
                      className={`relative overflow-hidden rounded-2xl transition-all duration-300 ${
                        isItemDeleting ? 'max-h-0 opacity-0 mb-0 py-0 scale-95' : 'max-h-28 opacity-100 mb-2.5'
                      }`}
                    >
                      {!protectedItem && (
                        <div className="absolute inset-0 bg-rose-600 rounded-2xl flex items-center justify-end pr-5 text-white">
                          <Trash2 
                            className="w-5 h-5 transition-transform duration-100" 
                            style={{ transform: `scale(${Math.min(1.25, Math.max(0.7, Math.abs(offset) / 70))})` }} 
                          />
                        </div>
                      )}

                      <div 
                        onTouchStart={(e) => onTouchStartCard(task, e)}
                        onTouchMove={(e) => onTouchMoveCard(task, e)}
                        onTouchEnd={() => onTouchEndCard(task)}
                        onClick={() => toggleGeneralTask(task)}
                        style={{
                          transform: `translateX(${offset}px)`,
                          transition: isItemDragging ? 'none' : 'transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)'
                        }}
                        className={`relative z-10 p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition-colors duration-200 ${
                          task.is_completed ? 'bg-neutral-900/40 border-white/5 opacity-50' : 'bg-neutral-900 border-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 flex-1 mr-2 min-w-0">
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                            task.is_completed ? 'bg-emerald-500 border-emerald-500 text-black' : 'border-neutral-600'
                          }`}>
                            {task.is_completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>

                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className={`text-xs font-semibold truncate ${task.is_completed ? 'line-through text-neutral-500' : 'text-neutral-100'}`}>
                                {cleanTitle}
                              </span>
                              {protectedItem && <Lock className="w-2.5 h-2.5 text-neutral-600 shrink-0" />}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                              <span className="text-[9px] text-neutral-500 uppercase tracking-wider font-semibold">
                                {task.category}
                              </span>
                              {task.due_time && (
                                <span className="text-[9px] text-amber-400 font-mono">• {task.due_time}</span>
                              )}
                              {task.carry_forward_count > 0 && (
                                <span className="text-[8px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-1.5 rounded-full flex items-center gap-0.5">
                                  <RotateCcw className="w-2 h-2" /> +{task.carry_forward_count}d
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {creatorMode && !task.is_completed && (
                            <button
                              onClick={(e) => cycleCreatorStage(task, e)}
                              className={`text-[10px] font-bold px-2 py-1 rounded-xl border transition active:scale-95 ${stageObj.color}`}
                              title="Tap to advance Creator Stage"
                            >
                              {stageObj.label}
                            </button>
                          )}

                          {!task.is_completed && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setFocusTask(task);
                              }}
                              className="p-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 active:scale-95 transition"
                              title="Focus Sprint (Timer)"
                            >
                              <Play className="w-3.5 h-3.5 fill-amber-400" />
                            </button>
                          )}

                          {task.category === 'leetcode' && !task.is_completed && (
                            <button
                              onClick={(e) => verifyLeetCode(task.id, e)}
                              disabled={verifyingId === task.id}
                              className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-semibold px-2 py-1 rounded-xl flex items-center gap-1 active:scale-95"
                            >
                              <RefreshCw className={`w-3 h-3 ${verifyingId === task.id ? 'animate-spin' : ''}`} />
                              Verify AC
                            </button>
                          )}

                          {task.category === 'github' && !task.is_completed && (
                            <button
                              onClick={(e) => verifyGitHub(task.id, e)}
                              disabled={verifyingGithubId === task.id}
                              className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-semibold px-2 py-1 rounded-xl flex items-center gap-1 active:scale-95"
                            >
                              <RefreshCw className={`w-3 h-3 ${verifyingGithubId === task.id ? 'animate-spin' : ''}`} />
                              Verify Push
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'upcoming' && (
            <section className="max-w-2xl mx-auto space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 px-1">Scheduled Milestones</h3>
              {upcomingTasks.map(task => (
                <div 
                  key={task.id}
                  onClick={() => setEditingTask(task)}
                  className="p-3.5 bg-neutral-900 border border-white/10 rounded-2xl flex items-center justify-between cursor-pointer"
                >
                  <div className="min-w-0 flex-1 mr-2">
                    <h4 className="text-xs font-bold text-white truncate">{task.title}</h4>
                    <p className="text-[10px] text-neutral-400 mt-0.5 font-mono">{task.target_date} {task.due_time ? `@ ${task.due_time}` : ''}</p>
                  </div>
                  <span className="text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-1 rounded-xl">
                    {getCountdownString(task.target_date, task.due_time)}
                  </span>
                </div>
              ))}
            </section>
          )}

          {activeTab === 'history' && (
            <section className="max-w-2xl mx-auto space-y-3">
              <GrindMatrix tasks={tasks} todayStr={todayStr} currentStreak={9} />

              <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 px-1 pt-1">Completed History</h3>
              {historyTasks.length === 0 ? (
                <div className="text-center py-8 bg-neutral-900/30 border border-white/5 rounded-2xl">
                  <p className="text-xs text-neutral-500">Abhi tak koi task complete nahi hua.</p>
                </div>
              ) : (
                historyTasks.map(task => (
                  <div key={task.id} className="p-3 bg-neutral-900/40 border border-white/5 rounded-2xl flex items-center justify-between">
                    <h4 className="text-xs text-neutral-300 line-through truncate">{task.title}</h4>
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full font-mono">{task.category}</span>
                  </div>
                ))
              )}
            </section>
          )}
        </div>
      )}

      {/* MODULE 2: BAZAAR */}
      {currentModule === 'bazaar' && (
        <section className="max-w-2xl mx-auto space-y-4">
          <div className="flex items-center justify-between px-1">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-emerald-400" /> Bazaar Pocket Vault
              </h2>
              <p className="text-[10px] text-neutral-400">Ghar se note karo, dukaan par tick karo</p>
            </div>
            {bazaarOnlyItems.some(i => i.is_bought) && (
              <button
                onClick={clearBoughtItems}
                className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 active:scale-95 transition"
              >
                Clear Bought
              </button>
            )}
          </div>

          <form onSubmit={addShoppingItem} className="flex gap-2">
            <input
              type="text"
              placeholder="Item ka naam (e.g. Doodh, PVC pipe)..."
              value={newShoppingItem}
              onChange={(e) => setNewShoppingItem(e.target.value)}
              className="flex-1 bg-neutral-900 border border-white/10 rounded-2xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="bg-emerald-500 hover:bg-emerald-400 text-black px-4 rounded-2xl font-bold text-xs flex items-center justify-center active:scale-95 transition"
            >
              <Plus className="w-4 h-4 stroke-[3]" /> Add
            </button>
          </form>

          <div className="space-y-2">
            {bazaarOnlyItems.length === 0 ? (
              <div className="text-center py-10 bg-neutral-900/30 border border-white/5 rounded-3xl">
                <p className="text-xs text-neutral-500">Shopping list khali hai. Jo khareedna hai yaha add karo!</p>
              </div>
            ) : (
              bazaarOnlyItems.map(item => (
                <div
                  key={item.id}
                  onClick={() => toggleShoppingItem(item)}
                  className={`p-3 rounded-2xl border transition-all flex items-center justify-between cursor-pointer ${
                    item.is_bought ? 'bg-neutral-900/30 border-white/5 opacity-50' : 'bg-neutral-900/80 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                      item.is_bought ? 'bg-emerald-500 border-emerald-500 text-black' : 'border-neutral-600'
                    }`}>
                      {item.is_bought && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                    <span className={`text-xs font-semibold ${item.is_bought ? 'line-through text-neutral-500' : 'text-neutral-100'}`}>
                      {item.title}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* MODULE 3: KHAATA (Desktop Split Cockpit + Monthly Sync) */}
      {currentModule === 'khaata' && (
        <section className="max-w-2xl lg:max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column on Desktop: Bike Gullak + Financial Radar & Budget Meter */}
          <div className="lg:col-span-5 space-y-4">
            <BikeVaultCard
              logs={bikeSavingLogs}
              onAddSaving={handleAddBikeSaving}
              onDeleteSaving={deleteKhaataRecord}
            />

            <MoneyRadarCard
              viewMode={khaataViewMode}
              onViewModeChange={setKhaataViewMode}
              currentMonthName={currentMonthName}
              monthBikeSaved={monthBikeSaved}
              monthKharcha={monthKharcha}
              monthLena={monthLena}
              monthDena={monthDena}
              allTimeBikeSaved={allTimeBikeSaved}
              allTimeKharcha={allTimeKharcha}
              allTimeLena={allTimeLena}
              allTimeDena={allTimeDena}
              monthlyBudget={monthlyBudget}
              onUpdateMonthlyBudget={handleUpdateMonthlyBudget}
            />
          </div>

          {/* Right Column on Desktop: Summary Cards + Entry Form + Filtered Records */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <div 
                onClick={() => setKhaataType('lena')}
                className={`bg-neutral-900/80 border rounded-2xl p-3 cursor-pointer transition active:scale-95 ${
                  khaataType === 'lena' ? 'border-emerald-500 shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500/50' : 'border-emerald-500/20'
                }`}
              >
                <div className="flex items-center justify-between text-emerald-400 text-[10px] font-bold mb-1">
                  <span className="flex items-center gap-1"><ArrowDownLeft className="w-3.5 h-3.5" /> Lena Hai</span>
                </div>
                <span className="text-sm font-mono font-bold text-white">₹{displayedLena.toLocaleString('en-IN')}</span>
              </div>

              <div 
                onClick={() => setKhaataType('dena')}
                className={`bg-neutral-900/80 border rounded-2xl p-3 cursor-pointer transition active:scale-95 ${
                  khaataType === 'dena' ? 'border-rose-500 shadow-lg shadow-rose-500/10 ring-1 ring-rose-500/50' : 'border-rose-500/20'
                }`}
              >
                <div className="flex items-center justify-between text-rose-400 text-[10px] font-bold mb-1">
                  <span className="flex items-center gap-1"><ArrowUpRight className="w-3.5 h-3.5" /> Dena Hai</span>
                </div>
                <span className="text-sm font-mono font-bold text-white">₹{displayedDena.toLocaleString('en-IN')}</span>
              </div>

              <div 
                onClick={() => setKhaataType('kharcha')}
                className={`bg-neutral-900/80 border rounded-2xl p-3 cursor-pointer transition active:scale-95 ${
                  khaataType === 'kharcha' ? 'border-amber-500 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/50' : 'border-amber-500/20'
                }`}
              >
                <div className="flex items-center justify-between text-amber-400 text-[10px] font-bold mb-1">
                  <span className="flex items-center gap-1"><Receipt className="w-3.5 h-3.5" /> Kharcha</span>
                  <span className="text-[8px] font-mono text-neutral-400 uppercase">
                    {khaataViewMode === 'month' ? currentMonthName.split(' ')[0] : 'All'}
                  </span>
                </div>
                <span className="text-sm font-mono font-bold text-amber-400">₹{displayedKharcha.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <form onSubmit={addKhaataEntry} className="space-y-2.5 bg-neutral-900/60 border border-white/10 p-3.5 rounded-3xl">
              <div className="text-[11px] font-bold text-neutral-400 px-1 flex items-center justify-between">
                <span>Adding new entry for:</span>
                <span className={`px-2 py-0.5 rounded-md font-mono ${
                  khaataType === 'lena' ? 'bg-emerald-500/20 text-emerald-400' :
                  khaataType === 'dena' ? 'bg-rose-500/20 text-rose-400' :
                  'bg-amber-500/20 text-amber-400'
                }`}>
                  {khaataType === 'lena' ? 'Lena Hai (+)' : khaataType === 'dena' ? 'Dena Hai (-)' : 'Roz Ka Kharcha (💸)'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  placeholder={khaataType === 'kharcha' ? 'Item (e.g. Petrol, Chai)...' : 'Kiska naam hai?...'}
                  value={khaataName}
                  onChange={(e) => setKhaataName(e.target.value)}
                  className="bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none"
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Rupaye ₹ (e.g. 350)"
                  value={khaataAmount}
                  onChange={(e) => setKhaataAmount(e.target.value)}
                  className="bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1.5 bg-black/50 border border-white/10 rounded-xl px-2.5 py-2 text-neutral-300">
                  <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <input
                    type="date"
                    value={khaataDueDate}
                    onChange={(e) => setKhaataDueDate(e.target.value)}
                    className="bg-transparent text-neutral-200 focus:outline-none w-full text-[11px] font-mono"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Note / Category (Optional)..."
                  value={khaataNote}
                  onChange={(e) => setKhaataNote(e.target.value)}
                  className="bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className={`w-full font-bold text-xs py-2.5 rounded-xl transition active:scale-95 ${
                  khaataType === 'lena'
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
                    : khaataType === 'dena'
                    ? 'bg-rose-500 hover:bg-rose-400 text-white'
                    : 'bg-amber-500 hover:bg-amber-400 text-black'
                }`}
              >
                {khaataType === 'lena' ? 'Lena Hai Me Save Karo ✓' : khaataType === 'dena' ? 'Dena Hai Me Save Karo ✓' : 'Kharcha Note Karo 💸'}
              </button>
            </form>

            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  {khaataType === 'lena' ? 'Lena Hai' : khaataType === 'dena' ? 'Dena Hai' : 'Kharcha'} ({khaataViewMode === 'month' ? currentMonthName : 'All Time'})
                </h3>
                <span className="text-[10px] text-neutral-400 font-mono">
                  {filteredKhaataList.length} {filteredKhaataList.length === 1 ? 'record' : 'records'}
                </span>
              </div>

              {filteredKhaataList.length === 0 ? (
                <div className="text-center py-10 bg-neutral-900/30 border border-white/5 rounded-3xl">
                  <p className="text-xs text-neutral-500">
                    {khaataViewMode === 'month'
                      ? `${currentMonthName} me is category ka koi entry nahi hai!`
                      : 'Is category me koi active record nahi hai!'}
                  </p>
                </div>
              ) : (
                filteredKhaataList.map(record => {
                  const isKharcha = record.note?.startsWith(KHARCHA_TAG);
                  const cleanNote = isKharcha ? record.note?.replace(KHARCHA_TAG, '').trim() : record.note;
                  const isOverdue = !isKharcha && record.due_date && record.due_date < todayStr && !record.is_settled;

                  return (
                    <div
                      key={record.id}
                      onClick={() => {
                        setEditingKhaata(record);
                        setPartialAmount('');
                      }}
                      className={`p-3.5 rounded-2xl border transition flex items-center justify-between cursor-pointer active:scale-[0.99] select-none ${
                        record.is_settled
                          ? 'bg-neutral-900/30 border-white/5 opacity-50'
                          : isOverdue 
                          ? 'bg-rose-950/20 border-rose-500/40 hover:border-rose-500/60' 
                          : 'bg-neutral-900/80 border-white/10 hover:border-white/20'
                      }`}
                    >
                      <div className="flex-1 mr-2 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white truncate">
                            {record.person_name}
                          </span>
                          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md shrink-0 ${
                            isKharcha
                              ? 'bg-amber-500/20 text-amber-400'
                              : record.type === 'lena'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-rose-500/20 text-rose-400'
                          }`}>
                            {isKharcha ? '💸 Kharcha' : record.type === 'lena' ? 'Lena Hai' : 'Dena Hai'}
                          </span>
                          {isOverdue && (
                            <span className="text-[9px] bg-rose-600 text-white px-1.5 py-0.5 rounded-md font-bold shrink-0">
                              OVERDUE!
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-neutral-400 font-mono">
                          <span className="text-white font-bold">₹{Number(record.amount).toLocaleString('en-IN')}</span>
                          {record.due_date && <span>• {isKharcha ? 'Date:' : 'Due:'} {record.due_date}</span>}
                          {cleanNote && <span className="truncate max-w-[140px]">• "{cleanNote}"</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {!isKharcha && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleKhaataSettled(record);
                            }}
                            className={`text-[11px] font-bold px-3 py-1.5 rounded-xl transition active:scale-95 ${
                              record.is_settled 
                                ? 'bg-neutral-800 text-neutral-400' 
                                : 'bg-white text-black hover:bg-neutral-200'
                            }`}
                          >
                            {record.is_settled ? 'Archived ✓' : 'Nipta Diya'}
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteKhaataRecord(record.id);
                          }}
                          className="p-1.5 text-neutral-500 hover:text-rose-400 transition rounded-xl"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      )}

      {/* Edit Khaata Modal */}
      {editingKhaata && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4 animate-in fade-in">
          <div className="bg-neutral-900 border border-white/15 w-full max-w-sm rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Wallet className="w-4 h-4 text-amber-500" /> Hisaab / Amount Edit
              </h3>
              <button onClick={() => setEditingKhaata(null)} className="text-neutral-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-neutral-950/80 border border-amber-500/20 p-3 rounded-2xl space-y-2">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-neutral-400 font-semibold">Partial Payment / Hisaab Adjust</span>
                <span className="text-amber-400 font-mono font-bold">Remaining: ₹{Number(editingKhaata.amount).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Kitne diye / jama kiye? (e.g. 500)"
                  value={partialAmount}
                  onChange={(e) => setPartialAmount(e.target.value)}
                  className="flex-1 bg-black/60 border border-white/10 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => handlePartialAdjust('minus')}
                  className="bg-emerald-500 hover:bg-emerald-400 text-black px-2.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-0.5 active:scale-95"
                >
                  <Minus className="w-3.5 h-3.5" /> Minus
                </button>
                <button
                  type="button"
                  onClick={() => handlePartialAdjust('plus')}
                  className="bg-rose-500 hover:bg-rose-400 text-white px-2.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-0.5 active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-neutral-400 block mb-1">Name / Item</label>
                  <input 
                    type="text" 
                    value={editingKhaata.person_name} 
                    onChange={(e) => setEditingKhaata({ ...editingKhaata, person_name: e.target.value })}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-2.5 py-2 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-neutral-400 block mb-1">Current Amount (₹)</label>
                  <input 
                    type="number" 
                    step="any"
                    value={editingKhaata.amount} 
                    onChange={(e) => setEditingKhaata({ ...editingKhaata, amount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-2.5 py-2 text-white focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-neutral-400 block mb-1">Type</label>
                  <select
                    value={editingKhaata.type}
                    onChange={(e) => setEditingKhaata({ ...editingKhaata, type: e.target.value as 'lena' | 'dena' | 'kharcha' })}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-2 py-2 text-white focus:outline-none text-xs"
                  >
                    <option value="lena">Lena Hai (+)</option>
                    <option value="dena">Dena Hai (-)</option>
                    <option value="kharcha">Kharcha (💸)</option>
                  </select>
                </div>
                <div>
                  <label className="text-neutral-400 block mb-1">Date</label>
                  <input 
                    type="date" 
                    value={editingKhaata.due_date || ''} 
                    onChange={(e) => setEditingKhaata({ ...editingKhaata, due_date: e.target.value || null })}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-2 py-2 text-white text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">Hisaab Note</label>
                <input 
                  type="text" 
                  value={editingKhaata.note || ''} 
                  onChange={(e) => setEditingKhaata({ ...editingKhaata, note: e.target.value })}
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-2.5 py-2 text-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button 
                type="button"
                onClick={() => deleteKhaataRecord(editingKhaata.id)}
                className="flex-1 bg-rose-500/15 border border-rose-500/30 text-rose-400 font-bold py-2.5 rounded-xl transition text-xs flex items-center justify-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
              <button 
                type="button"
                onClick={() => saveKhaataChanges(editingKhaata)}
                className="flex-1 bg-amber-500 hover:bg-amber-400 text-black font-bold py-2.5 rounded-xl transition text-xs"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-neutral-900 border border-white/15 w-full max-w-sm rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-amber-500" /> Edit Milestone
              </h3>
              <button onClick={() => setEditingTask(null)} className="text-neutral-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-neutral-400 block mb-1">Task Title</label>
                <input 
                  type="text" 
                  value={editingTask.title} 
                  onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-neutral-400 block mb-1">Target Date</label>
                  <input 
                    type="date" 
                    value={editingTask.target_date} 
                    onChange={(e) => setEditingTask({ ...editingTask, target_date: e.target.value })}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-2.5 py-2 text-white text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-neutral-400 block mb-1">Due Time</label>
                  <input 
                    type="time" 
                    value={editingTask.due_time || ''} 
                    onChange={(e) => setEditingTask({ ...editingTask, due_time: e.target.value })}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-2.5 py-2 text-white text-xs focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              {!isProtectedTask(editingTask) && (
                <button 
                  onClick={() => deleteTask(editingTask.id)}
                  className="flex-1 bg-rose-500/15 border border-rose-500/30 text-rose-400 font-bold py-2.5 rounded-xl transition text-xs"
                >
                  Delete
                </button>
              )}
              <button 
                onClick={async () => {
                  const updated = tasks.map(t => t.id === editingTask.id ? editingTask : t);
                  saveTasksState(updated);
                  setEditingTask(null);
                  triggerBanner('Updated', 'Milestone save ho gaya.', 'success');

                  if (navigator.onLine) {
                    await supabase.from('tasks').update({
                      title: editingTask.title,
                      target_date: editingTask.target_date,
                      due_time: editingTask.due_time
                    }).eq('id', editingTask.id);
                  } else {
                    enqueueOfflineAction({
                      id: editingTask.id,
                      type: 'update',
                      table: 'tasks',
                      payload: {
                        title: editingTask.title,
                        target_date: editingTask.target_date,
                        due_time: editingTask.due_time
                      },
                      matchId: editingTask.id
                    });
                  }
                }}
                className="flex-1 bg-amber-500 text-black font-bold py-2.5 rounded-xl transition text-xs"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SARTHI Voice Assistant Modal */}
      <VoiceAssistantModal
        isOpen={isVoiceAssistantOpen}
        onClose={() => setIsVoiceAssistantOpen(false)}
        tasks={tasks}
        khaataRecords={khaataRecords}
        todayStr={todayStr}
        japCount={japCount}
        onSwitchModule={setCurrentModule}
        onIncrementJap={handleJapIncrement}
        onAddTask={async (tData) => {
          const normCat = tData.category.toLowerCase().replace(/[^a-z0-9]/g, '_');
          const isCreator = normCat.includes('editing') || normCat.includes('work') || normCat.includes('project');
          const finalTitle = isCreator && !/^\[(IDEA|SHOOT|EDIT|READY)\]/i.test(tData.title)
            ? `[IDEA] ${tData.title}`
            : tData.title;

          const newTask: Task = {
            id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'offline_' + Date.now(),
            title: finalTitle,
            category: normCat,
            target_date: tData.target_date,
            due_time: tData.target_time || null,
            is_completed: false,
            carry_forward_count: 0
          };
          saveTasksState([newTask, ...tasks]);
          if (navigator.onLine) await supabase.from('tasks').insert([newTask]);
          else enqueueOfflineAction({ id: newTask.id, type: 'insert', table: 'tasks', payload: newTask });
        }}
        onAddKharcha={async (amount, item) => {
          const newRecord: KhaataRecord = {
            id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'offline_k_' + Date.now(),
            person_name: item,
            amount,
            type: 'dena',
            due_date: todayStr,
            note: `${KHARCHA_TAG} ${item}`,
            is_settled: false,
          };
          setKhaataRecords([newRecord, ...khaataRecords]);
          if (navigator.onLine) await supabase.from('khaata_records').insert([newRecord]);
          else enqueueOfflineAction({ id: newRecord.id, type: 'insert', table: 'khaata_records', payload: newRecord });
        }}
      />

      {/* Night Debrief & Kal Ka Auto-Planner Modal */}
      <NightDebriefModal
        isOpen={isNightDebriefOpen}
        onClose={() => setIsNightDebriefOpen(false)}
        pendingTasks={todayPendingTasks}
        completedCount={todayCompletedTasks.length}
        totalCount={sortedTodayTasks.length}
        todayBikeSaved={todayBikeDeposit}
        todayKharcha={todayKharchaAmount}
        streakCount={9}
        streakShields={streakShields}
        onRolloverTasksToTomorrow={handleRolloverTasksToTomorrow}
        onUseStreakShield={() => {
          updateStreakShields(streakShields - 1);
          triggerBanner('Shield Consumed 🛡️', 'Aaj ka streak secure kar diya gaya hai!', 'success');
        }}
      />

      {/* Standby Desk HUD */}
      <DeskHudModal
        isOpen={isDeskHudOpen}
        onClose={() => setIsDeskHudOpen(false)}
        tasks={tasks}
        todayStr={todayStr}
        japCount={japCount}
        streakCount={9}
        streakShields={streakShields}
        totalBikeSaved={allTimeBikeSaved}
        onToggleTask={toggleGeneralTask}
        onIncrementJap={handleJapIncrement}
      />

      <InstantDropModal
        isOpen={isClipOpen}
        onClose={() => setIsClipOpen(false)}
        clips={clipItems}
        onAddClip={handleAddClip}
        onDeleteClip={handleDeleteClip}
      />

      <CommandPalette
        isOpen={isCommandOpen}
        onClose={() => setIsCommandOpen(false)}
        onSwitchModule={setCurrentModule}
        onFocusInput={() => universalInputRef.current?.focus()}
        onTriggerJap={handleJapIncrement}
        onOpenFocusSprint={() => setFocusTask(sortedTodayTasks.find(t => !t.is_completed) || sortedTodayTasks[0] || null)}
      />

      <FocusSprintModal
        isOpen={!!focusTask}
        taskTitle={focusTask?.title}
        onClose={() => setFocusTask(null)}
        onCompleteTask={() => {
          if (focusTask) toggleGeneralTask(focusTask);
        }}
      />

    </main>
  );
}