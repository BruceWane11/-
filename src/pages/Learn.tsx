import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import wordBank from '../data/cet4.json';
import type { Word } from '../types';
import { createWordProgress, reviewWord } from '../utils/srs';
import { generateDailyTask } from '../utils/dailyTask';
import { loadProgress, saveProgress, markStudied } from '../utils/storage';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { cn } from '../utils/cn';
import MascotTaddy from '../components/MascotTaddy';

function speak(text: string) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = 0.85;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

function getDistractors(wordId: string, count: number): string[] {
  const pool = wordBank.filter((w) => w.id !== wordId);
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((w) => w.translation);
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

export default function Learn() {
  const navigate = useNavigate();
  const [initial] = useState(() => {
    const progressMap = loadProgress();
    const task = generateDailyTask(wordBank, progressMap, 12);
    return {
      completed: task.newWords.length === 0,
      words: task.newWords,
    };
  });

  const [words] = useState<Word[]>(initial.words);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [phase, setPhase] = useState<'card' | 'answer'>('card');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [assessment, setAssessment] = useState<'forgot' | 'vague' | 'remembered' | null>(null);
  const [completed, setCompleted] = useState(initial.completed);
  const [stats, setStats] = useState({ total: 0, correct: 0 });

  const currentWord = words[currentIdx];
  const options = useMemo(() => {
    if (!currentWord) return [];
    const correct = currentWord.translation;
    const distractors = getDistractors(currentWord.id, 3);
    return shuffleDeterministic([correct, ...distractors], `${currentWord.id}:options`);
  }, [currentWord]);

  const handleShowAnswer = useCallback(() => {
    if (!currentWord) return;
    setShowAnswer(true);
    setSelectedChoice(currentWord.translation);
    setIsCorrect(false);
    setPhase('answer');
    setStats((s) => ({ ...s, total: s.total + 1 }));
  }, [currentWord]);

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

  const handleChoice = (choice: string) => {
    if (selectedChoice) return;
    const correct = choice === currentWord.translation;
    setSelectedChoice(choice);
    setIsCorrect(correct);
    setPhase('answer');
    if (correct) {
      setStats((s) => ({ ...s, total: s.total + 1, correct: s.correct + 1 }));
    } else {
      setStats((s) => ({ ...s, total: s.total + 1 }));
    }
  };

  const handleAssess = (result: 'forgot' | 'vague' | 'remembered') => {
    setAssessment(result);
    const progressMap = loadProgress();
    let progress = progressMap.get(currentWord.id);
    if (!progress) progress = createWordProgress(currentWord.id);
    saveProgress(reviewWord(progress, result));
    markStudied();
  };

  const advanceWord = useCallback(() => {
    if (currentIdx + 1 >= words.length) {
      setCompleted(true);
    } else {
      setCurrentIdx((i) => i + 1);
      setPhase('card');
      setSelectedChoice(null);
      setIsCorrect(null);
      setShowAnswer(false);
      setAssessment(null);
    }
  }, [currentIdx, words.length]);

  // Auto-speak on new word
  useEffect(() => {
    if (currentWord) speak(currentWord.word);
  }, [currentWord]);

  // ─── Complete screen ───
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
          <h2 className="text-lg font-semibold tracking-tight text-dark-text">今日新词已学完</h2>
          <p className="text-dark-muted text-sm mt-1">太棒了，明天继续加油。</p>

          <Card className="p-5 w-full space-y-3 mt-5 text-left" elevated={false}>
            <div className="flex justify-between text-sm">
              <span className="text-dark-muted">学习词数</span>
              <span className="text-dark-text font-medium">{stats.total}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-dark-muted">正确数</span>
              <span className="text-green-400 font-medium">{stats.correct}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-dark-muted">正确率</span>
              <span className="text-dark-amber font-medium">{accuracy}%</span>
            </div>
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

  // ─── Options for the card phase ───
  const correctTranslation = currentWord.translation;

  return (
    <div className="space-y-5">
      {currentWord && (
        <MascotTaddy
          variant="learn"
          seed={`${new Date().toISOString().slice(0, 10)}:${currentWord.id}:${phase}:${showAnswer ? 'shown' : 'hidden'}`}
          compact
          title={`泰迪小猪在学：${currentWord.word}`}
        />
      )}

      {/* Progress */}
      <div className="flex items-center gap-2 pt-1">
        <div className="flex-1 bg-dark-surface rounded-full h-1.5 overflow-hidden shadow-[0_0_0_1px_rgba(0,0,0,0.06)_inset]">
          <div
            className="progress-gradient h-full rounded-full transition-all duration-500"
            style={{ width: `${((currentIdx + (phase === 'answer' ? 1 : 0)) / words.length) * 100}%` }}
          />
        </div>
        <span className="text-xs text-dark-muted w-12 text-right tabular-nums">
          {currentIdx + 1}/{words.length}
        </span>
      </div>

      {/* Card area */}
      <div className="relative">
        {/* Word card */}
        <Card
          className={cn(
            'p-6 sm:p-8 transition-all duration-300',
            phase === 'answer' && isCorrect && 'border-green-500/40',
            phase === 'answer' && isCorrect === false && 'border-red-500/40',
          )}
        >
          {/* Word header */}
          <div className="text-center">
            <div className="flex items-center justify-center gap-3 mb-2">
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-dark-text tracking-wide">
                {currentWord.word}
              </h2>
              <button
                onClick={() => speak(currentWord.word)}
                className="p-2 rounded-full bg-dark-surface hover:bg-dark-hover text-dark-amber transition-colors shrink-0"
                aria-label="朗读发音"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
              </button>
            </div>
            <p className="text-dark-secondary text-sm">{currentWord.phonetic}</p>
          </div>

          {/* Example sentence */}
          {currentWord.example && (
            <div className="mt-6 bg-dark-surface rounded-xl p-4 border border-dark-border">
              <p className="text-dark-text text-sm leading-relaxed">
                "{currentWord.example}"
              </p>
              <p className="text-dark-muted text-xs mt-2">{currentWord.exampleTranslation}</p>
            </div>
          )}

          {/* Result area */}
          {phase === 'answer' && (
            <div className="mt-5 animate-fade-in space-y-4">
              {/* Correctness feedback */}
              <div
                className={cn(
                  'p-4 rounded-xl text-sm border',
                  isCorrect
                    ? 'bg-green-500/10 text-green-400 border-green-500/30'
                    : 'bg-red-500/10 text-red-400 border-red-500/30',
                )}
              >
                <p className="font-medium mb-1">
                  {isCorrect ? '✦ 回答正确！' : showAnswer ? '✧ 这是正确答案' : '✧ 回答错误'}
                </p>
                <p className="text-dark-text text-base font-medium mt-2">{correctTranslation}</p>
                {currentWord.definition && (
                  <p className="text-dark-muted text-xs mt-1">{currentWord.definition}</p>
                )}
              </div>

              {/* Self-assessment */}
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

      {/* Multiple choice (only during card phase) */}
      {phase === 'card' && (
        <div className="animate-fade-in">
          <p className="text-center text-xs text-dark-muted mb-3">选择正确的中文释义</p>
          <div className="grid grid-cols-2 gap-2">
            {options.map((opt, i) => (
              <button
                key={opt}
                data-option={i + 1}
                onClick={() => handleChoice(opt)}
                className={cn(
                  'p-4 border rounded-xl text-sm transition-all text-left',
                  'border-dark-border hover:border-dark-amber/50 text-dark-text',
                  'hover:bg-dark-surface active:scale-[0.98]',
                  selectedChoice === opt && isCorrect === true && 'border-green-500 bg-green-500/10 text-green-400',
                  selectedChoice === opt && isCorrect === false && 'border-red-500 bg-red-500/10 text-red-400',
                  selectedChoice && opt === correctTranslation && selectedChoice !== opt && 'border-green-500/30',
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
