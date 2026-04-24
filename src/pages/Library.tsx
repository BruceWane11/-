import { useState, useMemo } from 'react';
import wordBank from '../data/cet4.json';
import { loadProgress } from '../utils/storage';
import type { Word } from '../types';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { cn } from '../utils/cn';

type Filter = 'all' | 'new' | 'learning' | 'mastered';

const LEVEL_CLS = ['bg-gray-500/20 text-gray-300', 'bg-red-500/20 text-red-300', 'bg-yellow-500/20 text-yellow-300', 'bg-blue-500/20 text-blue-300', 'bg-indigo-500/20 text-indigo-300', 'bg-green-500/20 text-green-300'];

export default function Library() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [selectedWord, setSelectedWord] = useState<Word | null>(null);
  const [progressMap] = useState(() => loadProgress());

  const progress = {
    total: wordBank.length,
    studied: progressMap.size,
    mastered: Array.from(progressMap.values()).filter((p) => p.masteryLevel >= 5).length,
  };

  const filtered = useMemo(() => wordBank.filter((w) => {
    if (search && !w.word.toLowerCase().includes(search.toLowerCase()) && !w.translation.includes(search)) return false;
    const lv = progressMap.get(w.id)?.masteryLevel ?? -1;
    if (filter === 'new') return lv === -1 || lv === 0;
    if (filter === 'learning') return lv >= 1 && lv < 5;
    if (filter === 'mastered') return lv >= 5;
    return true;
  }), [search, filter, progressMap]);

  const badge = (lv: number | undefined) => {
    if (lv === undefined || lv === -1) return null;
    return <span className={`text-xs px-1.5 py-0.5 rounded ${LEVEL_CLS[lv] || 'bg-gray-500/20 text-gray-300'}`}>L{lv}</span>;
  };

  if (selectedWord) {
    const p = progressMap.get(selectedWord.id);
    return (
      <div className="space-y-5">
        <div className="pt-2">
          <Button variant="ghost" className="-ml-2" onClick={() => setSelectedWord(null)}>
            <span aria-hidden="true">←</span>
            返回词库
          </Button>
        </div>

        <Card className="p-5">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-semibold tracking-tight text-dark-text">{selectedWord.word}</h2>
            {badge(p?.masteryLevel)}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="text-dark-secondary text-sm">{selectedWord.phonetic}</p>
            <p className="text-dark-muted text-sm">{selectedWord.pos}</p>
          </div>
          <p className="mt-3 text-lg font-medium text-dark-text">{selectedWord.translation}</p>
        </Card>

        <Card className="p-5">
          <p className="text-dark-muted text-xs mb-2">例句</p>
          <p className="text-dark-secondary text-sm italic">"{selectedWord.example}"</p>
          <p className="text-dark-muted text-xs mt-2">{selectedWord.exampleTranslation}</p>
        </Card>

        {p && (
          <Card className="p-5" elevated={false}>
            <p className="text-sm text-dark-secondary font-medium">学习记录</p>
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-dark-muted">
              <p>复习次数：{p.reviewCount}</p>
              <p>正确次数：{p.correctCount}</p>
              <p>记忆等级：L{p.masteryLevel}</p>
              <p>上次复习：{p.lastReviewDate || '暂无'}</p>
              <p className="col-span-2">下次复习：{p.nextReviewDate}</p>
            </div>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="pt-2">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-dark-text">词库</h1>
        <p className="text-sm text-dark-muted mt-1">
          CET-4 · 总词数 {progress.total} · 已学 {progress.studied} · 已掌握 {progress.mastered}
        </p>
      </header>

      <Card className="p-4" elevated={false}>
        <div className="flex items-center gap-2">
          <svg className="h-4 w-4 text-dark-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M21 21l-4.3-4.3" />
            <circle cx="11" cy="11" r="7" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索单词或中文释义…"
            className="w-full bg-transparent text-sm text-dark-text placeholder:text-dark-muted focus:outline-none"
          />
        </div>
      </Card>

      <div className="flex gap-2">
        {(['all', 'new', 'learning', 'mastered'] as Filter[]).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={cn(
              'px-3 py-1.5 text-xs rounded-full border transition-colors',
              filter === f
                ? 'bg-dark-amber text-black font-medium border-dark-amber/30'
                : 'bg-dark-surface text-dark-muted hover:text-dark-secondary border-dark-border hover:border-white/12',
            )}>
            {f === 'all' ? '全部' : f === 'new' ? '新词' : f === 'learning' ? '学习中' : '已掌握'}
          </button>
        ))}
      </div>

      <Card className="p-2" elevated={false}>
        {filtered.length === 0 ? (
          <p className="text-dark-muted text-sm text-center py-8">没有匹配的单词</p>
        ) : filtered.map((w) => {
          const p = progressMap.get(w.id);
          return (
            <button key={w.id} onClick={() => setSelectedWord(w)}
              className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-black/4 text-left transition-colors active:scale-[0.995]">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-dark-text">{w.word}</span>
                  {badge(p?.masteryLevel)}
                </div>
                <p className="text-xs text-dark-muted mt-0.5 truncate">{w.translation}</p>
              </div>
              <span className="text-dark-muted shrink-0 ml-2">→</span>
            </button>
          );
        })}
      </Card>
    </div>
  );
}
