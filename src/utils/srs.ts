export interface ReviewRecord {
  date: string;
  result: 'forgot' | 'vague' | 'remembered';
  previousLevel: number;
  newLevel: number;
}

export interface WordProgress {
  wordId: string;
  masteryLevel: number;
  nextReviewDate: string;
  lastReviewDate: string;
  reviewCount: number;
  correctCount: number;
  history: ReviewRecord[];
}

const INTERVAL_DAYS: Record<number, number> = {
  0: 1,
  1: 2,
  2: 4,
  3: 7,
  4: 15,
  5: 30,
  6: 60,
};

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDaysISO(isoDate: string, days: number): string {
  const d = new Date(isoDate);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function todayBefore(isoDate: string): boolean {
  return isoDate < todayISO();
}

export function createWordProgress(wordId: string): WordProgress {
  return {
    wordId,
    masteryLevel: 0,
    nextReviewDate: todayISO(),
    lastReviewDate: '',
    reviewCount: 0,
    correctCount: 0,
    history: [],
  };
}

export function reviewWord(
  progress: WordProgress,
  result: 'forgot' | 'vague' | 'remembered',
): WordProgress {
  const today = todayISO();
  const previousLevel = progress.masteryLevel;
  const newLevel =
    result === 'forgot'
      ? 0
      : result === 'vague'
        ? previousLevel
        : Math.min(7, previousLevel + 1);

  const interval = result === 'remembered' ? (INTERVAL_DAYS[previousLevel] ?? 30) : 1;
  const nextReview = addDaysISO(today, interval);

  const record: ReviewRecord = {
    date: today,
    result,
    previousLevel,
    newLevel,
  };

  return {
    ...progress,
    masteryLevel: newLevel,
    nextReviewDate: nextReview,
    lastReviewDate: today,
    reviewCount: progress.reviewCount + 1,
    correctCount: progress.correctCount + (result === 'remembered' ? 1 : 0),
    history: [...progress.history, record],
  };
}

export function isGraduated(progress: WordProgress): boolean {
  return progress.masteryLevel >= 7;
}

export function isDueToday(progress: WordProgress): boolean {
  if (isGraduated(progress)) return false;
  return !todayBefore(progress.nextReviewDate);
}

export function getDueWords(progressMap: Map<string, WordProgress>): WordProgress[] {
  const due: WordProgress[] = [];
  for (const progress of progressMap.values()) {
    if (isDueToday(progress)) {
      due.push(progress);
    }
  }
  return due;
}

export function getNewWords(
  progressMap: Map<string, WordProgress>,
  wordIds: string[],
  dailyNewLimit: number,
  reviewedToday: Set<string>,
): string[] {
  const notStarted = wordIds.filter((id) => {
    const p = progressMap.get(id);
    return !p || (p.masteryLevel === 0 && p.reviewCount === 0);
  });
  const remaining = dailyNewLimit - reviewedToday.size;
  if (remaining <= 0 || notStarted.length === 0) return [];
  return notStarted.slice(0, remaining);
}

export function getReviewQueue(
  progressMap: Map<string, WordProgress>,
  wordIds: string[],
  dailyNewLimit: number,
  reviewedToday: Set<string>,
): string[] {
  const due = getDueWords(progressMap);
  const reviewing = due
    .filter((p) => p.reviewCount > 0)
    .map((p) => p.wordId);
  const newWords = getNewWords(progressMap, wordIds, dailyNewLimit, reviewedToday);
  return [...reviewing, ...newWords];
}
