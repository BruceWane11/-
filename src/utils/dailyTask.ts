import type { Word } from '../types';
import type { WordProgress } from './srs';
import { getSettings } from './storage';

export interface DailyTask {
  date: string;
  newWords: Word[];
  reviewWords: Word[];
}

const DEFAULT_DAILY_NEW = 12;

export function generateDailyTask(
  wordBank: Word[],
  progressMap: Map<string, WordProgress>,
  dailyNewLimit: number = getSettings().dailyNewWords || DEFAULT_DAILY_NEW,
): DailyTask {
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const wordMap = new Map(wordBank.map((w) => [w.id, w]));

  const progresses = Array.from(progressMap.values())
    .filter((p) => p.reviewCount > 0 && p.masteryLevel < 7)
    .sort((a, b) => {
      const aReviewedToday = a.lastReviewDate === todayStr ? 1 : 0;
      const bReviewedToday = b.lastReviewDate === todayStr ? 1 : 0;
      if (aReviewedToday !== bReviewedToday) return aReviewedToday - bReviewedToday;
      if (a.masteryLevel !== b.masteryLevel) return a.masteryLevel - b.masteryLevel;
      return a.wordId.localeCompare(b.wordId);
    })
    .slice(0, 20);

  const reviewWords: Word[] = [];
  for (const p of progresses) {
    const word = wordMap.get(p.wordId);
    if (word) reviewWords.push(word);
  }

  // Pick new words: find words not yet started in the progress map
  const progressIds = new Set(progressMap.keys());
  const newWords = wordBank
    .filter((w) => !progressIds.has(w.id))
    .slice(0, dailyNewLimit);

  return {
    date: todayStr,
    newWords,
    reviewWords,
  };
}
