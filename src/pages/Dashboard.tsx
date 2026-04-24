import { useState } from 'react';
import { loadProgress, getStreak, getHistory } from '../utils/storage';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';

const LEVEL_LABELS: Record<number, string> = {
  0: 'L0 新词', 1: 'L1 初识', 2: 'L2 熟悉',
  3: 'L3 巩固', 4: 'L4 熟练', 5: 'L5 掌握',
};

const LEVEL_BARS = ['bg-gray-500', 'bg-red-500', 'bg-yellow-500', 'bg-blue-500', 'bg-indigo-500', 'bg-green-500'];

export default function Dashboard() {
  const [progressMap] = useState(() => loadProgress());
  const streak = getStreak();
  const history = getHistory(30);

  const totalStudied = progressMap.size;
  const graduated = Array.from(progressMap.values()).filter((p) => p.masteryLevel >= 5).length;
  const levelDist: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const p of progressMap.values()) levelDist[p.masteryLevel] = (levelDist[p.masteryLevel] || 0) + 1;

  const totalR = Array.from(progressMap.values()).reduce((s, p) => s + p.reviewCount, 0);
  const totalC = Array.from(progressMap.values()).reduce((s, p) => s + p.correctCount, 0);
  const accuracy = totalR > 0 ? Math.round((totalC / totalR) * 100) : 0;
  const dailyData = history.slice(-7);
  const lowL1 = (levelDist[1] || 0);
  const maxL = Math.max(...Object.values(levelDist), 1);
  const [importMsg, setImportMsg] = useState('');

  const handleExport = () => {
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      word_progress: JSON.parse(localStorage.getItem('word_progress') || '{}'),
      settings: JSON.parse(localStorage.getItem('settings') || '{}'),
      stats: JSON.parse(localStorage.getItem('stats') || '{}'),
      custom_mnemonics: JSON.parse(localStorage.getItem('custom_mnemonics') || '{}'),
      current_index: parseInt(localStorage.getItem('current_index') || '0', 10),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taidy_words_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (!data.word_progress) throw new Error('Invalid backup file');
        for (const key of ['word_progress', 'settings', 'stats', 'custom_mnemonics', 'current_index']) {
          if (data[key] !== undefined) {
            localStorage.setItem(key, typeof data[key] === 'string' ? data[key] : JSON.stringify(data[key]));
          }
        }
        setImportMsg('✓ 数据导入成功，请刷新页面');
        e.target!.value = '';
      } catch {
        setImportMsg('✗ 导入失败：文件格式不正确');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <header className="pt-2">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-dark-text">统计</h1>
        <p className="text-sm text-dark-muted mt-1">把进步看得见。</p>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        {[
          { label: '总学习词汇', value: totalStudied, color: 'text-blue-400' },
          { label: '已掌握', value: graduated, color: 'text-green-400' },
          { label: '连续打卡', value: `${streak}天`, color: 'text-amber-400' },
          { label: '正确率', value: `${accuracy}%`, color: 'text-purple-400' },
        ].map((s) => (
          <Card key={s.label} className="p-4 text-center" elevated={false}>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-dark-muted mt-1">{s.label}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <h2 className="text-sm font-medium text-dark-secondary mb-3">等级分布</h2>
        <div className="space-y-2">
          {[0, 1, 2, 3, 4, 5].map((lv) => {
            const cnt = levelDist[lv] || 0;
            const pct = maxL > 0 ? (cnt / maxL) * 100 : 0;
            return (
              <div key={lv} className="flex items-center gap-2">
                <span className="text-xs text-dark-muted w-16 shrink-0">{LEVEL_LABELS[lv]}</span>
                <div className="flex-1 bg-dark-surface rounded-full h-5 overflow-hidden">
                  <div className={`${LEVEL_BARS[lv]} h-full rounded-full transition-all text-xs text-white/90 flex items-center pl-2 ${cnt === 0 ? 'opacity-0' : ''}`}
                    style={{ width: `${Math.max(pct, cnt > 0 ? 10 : 0)}%` }}>
                    {cnt > 0 ? cnt : ''}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="text-sm font-medium text-dark-secondary mb-3">最近 7 天学习量</h2>
        <div className="space-y-2">
          {dailyData.length === 0 ? (
            <p className="text-dark-muted text-sm text-center py-4">暂无数据</p>
          ) : dailyData.map((d) => (
            <div key={d.date} className="flex items-center gap-2">
              <span className="text-xs text-dark-muted w-12 shrink-0">{d.date.slice(5)}</span>
              <div className="flex-1 bg-dark-surface rounded-full h-5 overflow-hidden">
                <div className="progress-gradient h-full rounded-full transition-all text-xs text-black font-medium flex items-center pl-2"
                  style={{ width: `${Math.min((d.wordsReviewed / 20) * 100, 100)}%` }}>
                  {d.wordsReviewed > 0 ? d.wordsReviewed : ''}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {lowL1 > 3 && (
        <Card className="p-4 bg-red-500/8 border-red-500/25" elevated={false}>
          <p className="text-sm text-red-400 font-medium">薄弱提醒</p>
          <p className="text-xs text-red-400/70 mt-1">L1 积累过多（{lowL1} 个），建议增加复习时间</p>
        </Card>
      )}

      {/* Import / Export */}
      <Card className="p-4">
        <h2 className="text-sm font-medium text-dark-secondary mb-3">数据管理</h2>
        <div className="flex gap-3">
          <Button onClick={handleExport} className="flex-1" variant="secondary">
            导出数据
          </Button>
          <label className="flex-1 cursor-pointer">
            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
            <span className="inline-flex h-11 w-full items-center justify-center gap-2 select-none rounded-xl font-medium transition-all bg-dark-surface text-dark-text hover:bg-dark-hover border border-dark-border active:scale-[0.98] text-sm">
              导入数据
            </span>
          </label>
        </div>
        {importMsg && <p className={`text-xs mt-2 ${importMsg.startsWith('✓') ? 'text-green-400' : 'text-red-400'}`}>{importMsg}</p>}
      </Card>
    </div>
  );
}
