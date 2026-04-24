import type { WordProgress } from './srs';

/* ── Interfaces ── */

export interface DailyLog {
  date: string;
  newWordsLearned: number;
  wordsReviewed: number;
  correctCount: number;
  totalTime: number;
}

export interface Settings {
  dailyNewWords: number;
  reviewOrder: string;
}

export interface DailyReviewPlan {
  date: string;
  wordIds: string[];
}

export interface StatsData {
  totalDays: number;
  streakDays: number;
  dailyLogs: DailyLog[];
}

/* ── Storage keys ── */

const KEYS = {
  progress: 'word_progress',
  settings: 'settings',
  stats: 'stats',
  mnemonics: 'custom_mnemonics',
  index: 'current_index',
  dailyReviewPlan: 'daily_review_plan',
} as const;

/* ── Word Progress ── */

export function loadProgress(): Map<string, WordProgress> {
  try {
    const raw = localStorage.getItem(KEYS.progress);
    if (!raw) return new Map();
    const obj: Record<string, WordProgress> = JSON.parse(raw);
    return new Map(Object.entries(obj));
  } catch {
    return new Map();
  }
}

export function saveProgress(progress: WordProgress): void {
  const all = loadProgress();
  all.set(progress.wordId, progress);
  const obj: Record<string, WordProgress> = {};
  for (const [k, v] of all) obj[k] = v;
  localStorage.setItem(KEYS.progress, JSON.stringify(obj));
}

export function saveAllProgress(map: Map<string, WordProgress>): void {
  const obj: Record<string, WordProgress> = {};
  for (const [k, v] of map) obj[k] = v;
  localStorage.setItem(KEYS.progress, JSON.stringify(obj));
}

/* ── Learning Index ── */

export function getLearningIndex(): number {
  try {
    const raw = localStorage.getItem(KEYS.index);
    if (raw === null) return 0;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function setLearningIndex(index: number): void {
  localStorage.setItem(KEYS.index, String(index));
}

export function resetLearningIndex(): void {
  localStorage.removeItem(KEYS.index);
}

/* ── Mnemonics ── */

export function loadMnemonics(): Map<string, string> {
  try {
    const raw = localStorage.getItem(KEYS.mnemonics);
    if (!raw) return new Map();
    return new Map(Object.entries(JSON.parse(raw)));
  } catch {
    return new Map();
  }
}

export function saveMnemonic(wordId: string, text: string): void {
  const all = loadMnemonics();
  all.set(wordId, text);
  const obj: Record<string, string> = {};
  for (const [k, v] of all) obj[k] = v;
  localStorage.setItem(KEYS.mnemonics, JSON.stringify(obj));
}

/* ── Settings ── */

export function getSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (!raw) return { dailyNewWords: 12, reviewOrder: 'level' };
    return JSON.parse(raw);
  } catch {
    return { dailyNewWords: 12, reviewOrder: 'level' };
  }
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

/* ── Stats & Streak ── */

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function yesterdayISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadStats(): StatsData {
  try {
    const raw = localStorage.getItem(KEYS.stats);
    if (!raw) return { totalDays: 0, streakDays: 0, dailyLogs: [] };
    return JSON.parse(raw);
  } catch {
    return { totalDays: 0, streakDays: 0, dailyLogs: [] };
  }
}

function saveStats(data: StatsData): void {
  localStorage.setItem(KEYS.stats, JSON.stringify(data));
}

export function getStreak(): number {
  const data = loadStats();
  const today = todayISO();
  const yesterday = yesterdayISO();

  if (data.dailyLogs.length === 0) return 0;
  const lastDate = data.dailyLogs.reduce((max, l) => (l.date > max ? l.date : max), '');
  if (lastDate === today) return data.streakDays;
  if (lastDate === yesterday) return data.streakDays;
  return 0;
}

export function markStudied(): void {
  const data = loadStats();
  const today = todayISO();
  const yesterday = yesterdayISO();

  const hasTodayLog = data.dailyLogs.some((l) => l.date === today);
  if (hasTodayLog) return;

  const lastDate = data.dailyLogs.reduce((max, l) => (l.date > max ? l.date : max), '');

  if (lastDate === yesterday) {
    data.streakDays += 1;
  } else {
    data.streakDays = 1;
  }

  data.totalDays += 1;
  data.dailyLogs.push({ date: today, newWordsLearned: 0, wordsReviewed: 0, correctCount: 0, totalTime: 0 });
  data.dailyLogs.sort((a, b) => a.date.localeCompare(b.date));
  saveStats(data);
}

export function getHistory(days: number = 30): DailyLog[] {
  const data = loadStats();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
  return data.dailyLogs.filter((l) => l.date >= cutoffStr);
}

export function addDailyLog(log: DailyLog): void {
  const data = loadStats();
  const idx = data.dailyLogs.findIndex((l) => l.date === log.date);
  if (idx >= 0) {
    data.dailyLogs[idx] = log;
  } else {
    data.dailyLogs.push(log);
  }
  data.dailyLogs.sort((a, b) => a.date.localeCompare(b.date));
  saveStats(data);
}

/* ── Legacy migration ── */

/* ── Daily review plan (for stable progress bars) ── */

export function loadDailyReviewPlan(): DailyReviewPlan | null {
  try {
    const raw = localStorage.getItem(KEYS.dailyReviewPlan);
    if (!raw) return null;
    const plan = JSON.parse(raw) as DailyReviewPlan;
    if (!plan || typeof plan.date !== 'string' || !Array.isArray(plan.wordIds)) return null;
    return plan;
  } catch {
    return null;
  }
}

export function saveDailyReviewPlan(plan: DailyReviewPlan): void {
  localStorage.setItem(KEYS.dailyReviewPlan, JSON.stringify(plan));
}

const DAILY_REVIEW_LIMIT = 20;

function normalizeDateSortKey(iso: string | undefined): string {
  if (!iso) return '0000-00-00';
  return iso;
}

function generateDailyReviewPlan(progressMap: Map<string, WordProgress>, today: string): DailyReviewPlan {
  const candidates = Array.from(progressMap.values()).filter((p) => p.reviewCount > 0 && p.masteryLevel < 7);

  candidates.sort((a, b) => {
    const aReviewedToday = a.lastReviewDate === today ? 1 : 0;
    const bReviewedToday = b.lastReviewDate === today ? 1 : 0;
    if (aReviewedToday !== bReviewedToday) return aReviewedToday - bReviewedToday;

    if (a.masteryLevel !== b.masteryLevel) return a.masteryLevel - b.masteryLevel;

    const aLast = normalizeDateSortKey(a.lastReviewDate);
    const bLast = normalizeDateSortKey(b.lastReviewDate);
    if (aLast !== bLast) return aLast.localeCompare(bLast);

    return a.wordId.localeCompare(b.wordId);
  });

  const wordIds = candidates.slice(0, DAILY_REVIEW_LIMIT).map((p) => p.wordId);
  return { date: today, wordIds };
}

export function refreshDailyReviewPlan(progressMap: Map<string, WordProgress>): DailyReviewPlan {
  const today = todayISO();
  const plan = generateDailyReviewPlan(progressMap, today);
  saveDailyReviewPlan(plan);
  return plan;
}

export function getOrCreateDailyReviewPlan(progressMap: Map<string, WordProgress>): DailyReviewPlan {
  const today = todayISO();
  const existing = loadDailyReviewPlan();
  if (existing && existing.date === today) return existing;

  const plan = generateDailyReviewPlan(progressMap, today);
  saveDailyReviewPlan(plan);
  return plan;
}

export function migrateLegacyData(): void {
  const oldProgress = localStorage.getItem('taidy_progress');
  const oldMnemonics = localStorage.getItem('taidy_mnemonics');
  const oldIndex = localStorage.getItem('taidy_learning_index');
  const oldStreak = localStorage.getItem('taidy_streak');
  const oldHistory = localStorage.getItem('taidy_history');

  if (oldProgress && !localStorage.getItem(KEYS.progress)) {
    try {
      const arr = JSON.parse(oldProgress);
      const obj: Record<string, WordProgress> = {};
      for (const item of arr) obj[item.wordId] = item;
      localStorage.setItem(KEYS.progress, JSON.stringify(obj));
    } catch { /* ignore */ }
  }

  if (oldMnemonics && !localStorage.getItem(KEYS.mnemonics)) {
    try {
      const entries = JSON.parse(oldMnemonics);
      const obj: Record<string, string> = {};
      for (const [k, v] of entries) obj[k] = v;
      localStorage.setItem(KEYS.mnemonics, JSON.stringify(obj));
    } catch { /* ignore */ }
  }

  if (oldIndex !== null && !localStorage.getItem(KEYS.index)) {
    localStorage.setItem(KEYS.index, oldIndex);
  }

  if (oldStreak && !localStorage.getItem(KEYS.stats)) {
    try {
      const streakData = JSON.parse(oldStreak);
      const logs = oldHistory ? JSON.parse(oldHistory) : [];
      localStorage.setItem(KEYS.stats, JSON.stringify({
        totalDays: streakData.count,
        streakDays: streakData.count,
        dailyLogs: logs,
      }));
    } catch { /* ignore */ }
  }

  [oldProgress, oldMnemonics, oldIndex, oldStreak, oldHistory].forEach((key, i) => {
    if (key) {
      const names = ['taidy_progress', 'taidy_mnemonics', 'taidy_learning_index', 'taidy_streak', 'taidy_history'];
      localStorage.removeItem(names[i]);
    }
  });
}
