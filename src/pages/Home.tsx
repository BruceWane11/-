import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import wordBank from '../data/cet4.json';
import type { WordProgress } from '../utils/srs';
import { getOrCreateDailyReviewPlan, getStreak, loadProgress } from '../utils/storage';
import Card from '../components/ui/Card';
import MascotTaddy from '../components/MascotTaddy';
import { cn } from '../utils/cn';

interface TaskCounts {
  newTotal: number;
  newCompleted: number;
  reviewTotal: number;
  reviewCompleted: number;
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function computeCounts(progressMap: Map<string, WordProgress>): TaskCounts {
  const todayStr = todayISO();

  const plan = getOrCreateDailyReviewPlan(progressMap);
  const reviewIds = plan.date === todayStr ? plan.wordIds : [];
  const reviewTotal = reviewIds.length;
  const reviewCompleted = reviewIds.reduce((sum, id) => {
    const p = progressMap.get(id);
    if (p && p.lastReviewDate === todayStr) return sum + 1;
    return sum;
  }, 0);

  const newTotal = Math.min(12, wordBank.filter((w) => !progressMap.has(w.id)).length);

  let newCompleted = 0;
  for (const p of progressMap.values()) {
    if (p.lastReviewDate === todayStr && p.reviewCount === 1) {
      newCompleted++;
    }
  }

  return { newTotal: Math.max(0, newTotal), newCompleted, reviewTotal, reviewCompleted };
}

export default function Home() {
  const navigate = useNavigate();
  const [refreshKey, setRefreshKey] = useState(0);
  const [counts, setCounts] = useState<TaskCounts>(() => computeCounts(loadProgress()));

  useEffect(() => {
    const onFocus = () => setRefreshKey((k) => k + 1);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  useEffect(() => {
    setCounts(computeCounts(loadProgress()));
  }, [refreshKey]);

  const streak = getStreak();

  const allNewDone = counts.newTotal <= 0;
  const noReview = counts.reviewTotal <= 0;
  const allReviewDone = counts.reviewTotal > 0 && counts.reviewCompleted >= counts.reviewTotal;

  const newPct = counts.newTotal > 0 ? Math.min(100, (counts.newCompleted / counts.newTotal) * 100) : 0;
  const reviewPct = counts.reviewTotal > 0 ? Math.min(100, (counts.reviewCompleted / counts.reviewTotal) * 100) : 0;

  const dateLabel = new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' });

  return (
    <div className="space-y-6">
      <header className="pt-2">
        <p className="text-xs text-dark-muted">{dateLabel}</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-dark-text">今日任务</h1>
        <p className="text-sm text-dark-muted mt-1">新词 + 复习，少而精。</p>
      </header>

      <MascotTaddy variant="home" seed={`${new Date().toISOString().slice(0, 10)}:home`} />

      <div className="space-y-4 lg:space-y-5 mb-6">
        <Card className="p-4">
          <div className="flex justify-between text-sm text-dark-secondary mb-2">
            <span>新词学习</span>
            <span className="text-dark-amber">{counts.newCompleted}/{counts.newTotal}</span>
          </div>
          <div className="w-full bg-dark-surface rounded-full h-2.5 overflow-hidden">
            <div className="progress-gradient h-full rounded-full transition-all duration-500" style={{ width: `${newPct}%` }} />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex justify-between text-sm text-dark-secondary mb-2">
            <span>复习巩固</span>
            <span className="text-dark-amber">{counts.reviewCompleted}/{counts.reviewTotal}</span>
          </div>
          <div className="w-full bg-dark-surface rounded-full h-2.5 overflow-hidden">
            <div className="progress-gradient h-full rounded-full transition-all duration-500" style={{ width: `${reviewPct}%` }} />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:gap-4 mb-6">
        <button
          onClick={() => navigate('/learn')}
          disabled={allNewDone}
          className={cn(
            'rounded-2xl border border-dark-border bg-dark-card p-5 text-left transition-all',
            'hover:bg-dark-hover hover:border-black/12 active:scale-[0.99]',
            allNewDone && 'opacity-60 cursor-not-allowed hover:bg-dark-card hover:border-dark-border active:scale-100',
          )}
        >
          {allNewDone ? (
            <p className="text-dark-amber text-sm">所有新词已学完</p>
          ) : (
            <>
              <p className="text-dark-text font-semibold tracking-tight">新词学习</p>
              <p className="text-dark-muted text-xs mt-1">{counts.newTotal} 个新词待学习</p>
            </>
          )}
        </button>

        <button
          onClick={() => navigate('/review')}
          disabled={noReview}
          className={cn(
            'rounded-2xl border border-dark-border bg-dark-card p-5 text-left transition-all',
            'hover:bg-dark-hover hover:border-black/12 active:scale-[0.99]',
            noReview && 'opacity-60 cursor-not-allowed hover:bg-dark-card hover:border-dark-border active:scale-100',
          )}
        >
          {noReview ? (
            <p className="text-dark-muted text-sm">今天没有需要复习的词</p>
          ) : allReviewDone ? (
            <>
              <p className="text-dark-text font-semibold tracking-tight">复习巩固</p>
              <p className="text-dark-amber text-xs mt-1">本批次已完成，继续刷</p>
            </>
          ) : (
            <>
              <p className="text-dark-text font-semibold tracking-tight">复习巩固</p>
              <p className="text-dark-muted text-xs mt-1">{counts.reviewTotal} 个词待复习</p>
            </>
          )}
        </button>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-dark-secondary">连续打卡</span>
          <span className="text-2xl font-bold text-dark-amber">{streak} 天</span>
        </div>
      </Card>
    </div>
  );
}
