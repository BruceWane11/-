import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import wordBank from '../data/cet4.json';
import type { Word } from '../types';
import { createWordProgress, reviewWord } from '../utils/srs';
import { addDailyLog, getOrCreateDailyReviewPlan, loadProgress, markStudied, refreshDailyReviewPlan, saveProgress } from '../utils/storage';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import MascotTaddy from '../components/MascotTaddy';
import { cn } from '../utils/cn';

function speak(text: string) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = 0.9;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

function hashString(input: string) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function shuffleDeterministic<T>(items: T[], seed: string) {
  const arr = [...items];
  let x = hashString(seed) || 1;
  const next = () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 0xffffffff;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function getTranslationDistractors(wordId: string, count: number): string[] {
  const pool = wordBank.filter((w) => w.id !== wordId);
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((w) => w.translation);
}

type ReviewState = {
  completed: boolean;
  words: Word[];
  startIdx: number;
  stats: { total: number; correct: number };
};

function buildInitialState(): ReviewState {
  const progressMap = loadProgress();
  const today = todayISO();
  let plan = getOrCreateDailyReviewPlan(progressMap);

  const wordMap = new Map(wordBank.map((w) => [w.id, w]));
  let words = plan.wordIds.map((id) => wordMap.get(id)).filter(Boolean) as Word[];

  if (plan.date !== today || words.length === 0) {
    return { completed: true, words, startIdx: 0, stats: { total: 0, correct: 0 } };
  }

  const allDoneToday = plan.wordIds.every((id) => progressMap.get(id)?.lastReviewDate === today);
  if (allDoneToday) {
    plan = refreshDailyReviewPlan(progressMap);
    words = plan.wordIds.map((id) => wordMap.get(id)).filter(Boolean) as Word[];
    if (words.length === 0) return { completed: true, words, startIdx: 0, stats: { total: 0, correct: 0 } };
    return { completed: false, words, startIdx: 0, stats: { total: 0, correct: 0 } };
  }

  let done = 0;
  let correct = 0;
  for (const id of plan.wordIds) {
    const p = progressMap.get(id);
    if (!p) continue;
    if (p.lastReviewDate === today) {
      done += 1;
      const last = p.history?.[p.history.length - 1];
      if (last?.date === today && last.result === 'remembered') correct += 1;
    }
  }

  const startIdx = Math.min(
    words.length,
    words.findIndex((w) => progressMap.get(w.id)?.lastReviewDate !== today),
  );
  const normalizedStartIdx = startIdx === -1 ? words.length : startIdx;

  return {
    completed: normalizedStartIdx >= words.length,
    words,
    startIdx: normalizedStartIdx,
    stats: { total: done, correct },
  };
}

export default function Review() {
  const navigate = useNavigate();
  const [initial] = useState(buildInitialState);

  const [words] = useState<Word[]>(initial.words);
  const [currentIdx, setCurrentIdx] = useState(initial.startIdx);
  const [phase, setPhase] = useState<'card' | 'answer'>('card');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [assessment, setAssessment] = useState<'forgot' | 'vague' | 'remembered' | null>(null);
  const [completed, setCompleted] = useState(initial.completed);
  const [stats, setStats] = useState(initial.stats);
  const [startTime] = useState(() => Date.now());

  const currentWord = words[currentIdx];

  const options = useMemo(() => {
    if (!currentWord) return [];
    const correct = currentWord.translation;
    const distractors = getTranslationDistractors(currentWord.id, 3);
    return shuffleDeterministic([correct, ...distractors], `${todayISO()}:${currentWord.id}:options`);
  }, [currentWord]);

  const handleShowAnswer = useCallback(() => {
    if (!currentWord) return;
    setShowAnswer(true);
    setSelectedChoice(currentWord.translation);
    setIsCorrect(false);
    setPhase('answer');
  }, [currentWord]);

  const handleChoice = (choice: string) => {
    if (!currentWord || selectedChoice) return;
    const correct = choice === currentWord.translation;
    setSelectedChoice(choice);
    setIsCorrect(correct);
    setPhase('answer');
  };

  const advanceWord = useCallback(() => {
    setAssessment(null);
    setSelectedChoice(null);
    setIsCorrect(null);
    setShowAnswer(false);
    setPhase('card');

    if (currentIdx + 1 >= words.length) {
      const elapsed = Math.round((Date.now() - startTime) / 1000);
      setCompleted(true);
      addDailyLog({
        date: todayISO(),
        newWordsLearned: 0,
        wordsReviewed: stats.total,
        correctCount: stats.correct,
        totalTime: elapsed,
      });
    } else {
      setCurrentIdx((i) => i + 1);
    }
  }, [currentIdx, startTime, stats, words.length]);

  const handleAssess = (result: 'forgot' | 'vague' | 'remembered') => {
    if (!currentWord || assessment) return;
    setAssessment(result);

    const progressMap = loadProgress();
    let progress = progressMap.get(currentWord.id);
    if (!progress) progress = createWordProgress(currentWord.id);
    saveProgress(reviewWord(progress, result));
    markStudied();

    setStats((s) => ({
      total: s.total + 1,
      correct: s.correct + (isCorrect === true ? 1 : 0),
    }));
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;

      if (phase === 'card' && !showAnswer) {
        const num = parseInt(e.key);
        if (num >= 1 && num <= options.length) {
          const btn = document.querySelector(`[data-option="${num}"]`) as HTMLButtonElement;
          if (btn && !btn.disabled) btn.click();
        }
      }

      if (e.key === 'Enter') {
        const nextBtn = document.querySelector('[data-next]') as HTMLButtonElement;
        if (nextBtn && !nextBtn.disabled) nextBtn.click();
      }

      if (e.key === ' ' && phase === 'card' && !showAnswer) {
        e.preventDefault();
        handleShowAnswer();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleShowAnswer, options.length, phase, showAnswer]);

  if (completed) {
    const accuracy = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Card className="w-full max-w-md p-7 text-center animate-scale-in">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-dark-amber/15 text-dark-amber ring-1 ring-dark-amber/25">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold tracking-tight text-dark-text">复习完成</h2>

          <Card className="p-5 w-full space-y-3 mt-4 text-left" elevated={false}>
            <div className="flex justify-between text-sm"><span className="text-dark-muted">复习词数</span><span className="text-dark-text font-medium">{stats.total}</span></div>
            <div className="flex justify-between text-sm"><span className="text-dark-muted">答对次数</span><span className="text-green-400 font-medium">{stats.correct}</span></div>
            <div className="flex justify-between text-sm"><span className="text-dark-muted">正确率</span><span className="text-dark-amber font-medium">{accuracy}%</span></div>
          </Card>

          <Button onClick={() => navigate('/')} className="mt-5 w-full" variant="primary" size="lg">
            返回首页
          </Button>
        </Card>
      </div>
    );
  }

  if (!currentWord) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-dark-muted">加载中...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <MascotTaddy
        variant="review"
        seed={`${todayISO()}:${currentWord.id}:${phase}:${assessment ?? 'none'}`}
        compact
        title={`泰迪小猪在复习：${currentWord.word}`}
      />

      <div className="flex items-center gap-2 pt-1">
        <div className="flex-1 bg-dark-surface rounded-full h-1.5 overflow-hidden shadow-[0_0_0_1px_rgba(0,0,0,0.06)_inset]">
          <div
            className="progress-gradient h-full rounded-full transition-all"
            style={{ width: `${words.length > 0 ? ((currentIdx + 1) / words.length) * 100 : 0}%` }}
          />
        </div>
        <span className="text-xs text-dark-muted w-12 text-right">{Math.min(currentIdx + 1, words.length)}/{words.length}</span>
      </div>

      <div className="flex flex-col items-center gap-5 pt-4">
        <Card className="w-full max-w-2xl p-6 lg:p-8 text-center animate-fade-in">
          <div className="flex items-center justify-center gap-3 mb-2">
            <h2 className="font-serif text-3xl lg:text-4xl font-bold text-dark-text tracking-wide">{currentWord.word}</h2>
            <button onClick={() => speak(currentWord.word)} className="p-2 rounded-full bg-dark-surface hover:bg-dark-hover text-dark-amber transition-colors">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
              </svg>
            </button>
          </div>
          <p className="text-dark-secondary text-sm">{currentWord.phonetic}</p>

          {phase === 'answer' && (
            <div className="mt-6 animate-fade-in space-y-4 text-left">
              <div
                className={cn(
                  'p-4 rounded-xl text-sm border',
                  isCorrect
                    ? 'bg-green-500/10 text-green-400 border-green-500/30'
                    : 'bg-red-500/10 text-red-400 border-red-500/30',
                )}
              >
                <p className="font-medium mb-1">
                  {isCorrect ? '回答正确' : showAnswer ? '这是正确答案' : '回答错误'}
                </p>
                <p className="text-dark-text text-base font-medium mt-2">{currentWord.translation}</p>
                {currentWord.definition && (
                  <p className="text-dark-muted text-xs mt-1">{currentWord.definition}</p>
                )}
              </div>

              {!assessment ? (
                <div>
                  <p className="text-center text-sm text-dark-muted mb-3">你记住了吗？</p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      data-next
                      onClick={() => handleAssess('forgot')}
                      className="py-3 rounded-xl text-sm font-medium bg-dark-card border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      忘了
                    </button>
                    <button
                      data-next
                      onClick={() => handleAssess('vague')}
                      className="py-3 rounded-xl text-sm font-medium bg-dark-card border border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10 transition-colors"
                    >
                      模糊
                    </button>
                    <button
                      data-next
                      onClick={() => handleAssess('remembered')}
                      className="py-3 rounded-xl text-sm font-medium bg-dark-card border border-green-500/30 text-green-400 hover:bg-green-500/10 transition-colors"
                    >
                      记住了
                    </button>
                  </div>
                </div>
              ) : (
                <Button data-next onClick={advanceWord} variant="primary" size="lg" className="w-full">
                  {currentIdx + 1 >= words.length ? '查看结果' : '下一个词'}
                </Button>
              )}
            </div>
          )}
        </Card>
      </div>

      {phase === 'card' && (
        <div className="animate-fade-in">
          <p className="text-center text-xs text-dark-muted mb-3">选择正确的中文释义</p>
          <div className="grid grid-cols-2 gap-2">
            {options.map((opt, i) => (
              <button
                key={`${currentWord.id}:${opt}`}
                data-option={i + 1}
                onClick={() => handleChoice(opt)}
                className={cn(
                  'p-4 border rounded-xl text-sm transition-all text-left',
                  'border-dark-border hover:border-dark-amber/50 text-dark-text',
                  'hover:bg-dark-surface active:scale-[0.98]',
                )}
                disabled={!!selectedChoice}
              >
                <span className="text-xs text-dark-muted mr-2">{i + 1}.</span>
                {opt}
              </button>
            ))}
          </div>

          <div className="mt-4 text-center">
            <button
              onClick={handleShowAnswer}
              className="text-xs text-dark-muted hover:text-dark-secondary transition-colors underline underline-offset-2"
            >
              不认识，显示答案
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
