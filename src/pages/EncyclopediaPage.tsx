import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Bookmark, Award, CheckCircle2, XCircle, RotateCcw, BookOpen } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/controls';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ENCYCLOPEDIA_CATEGORIES, ENCYCLOPEDIA_ENTRIES } from '@/data/encyclopedia';
import { ACHIEVEMENTS, QUIZ_QUESTIONS } from '@/data/quizzes';
import { useProgressStore } from '@/store/useProgressStore';
import { useSettingsStore } from '@/store/useSettingsStore';

export default function EncyclopediaPage() {
  const [params, setParams] = useSearchParams();
  const activeTab = (params.get('tab') as 'library' | 'quiz' | 'achievements') || 'library';
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [onlyBookmarks, setOnlyBookmarks] = useState(false);

  // Quiz state
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const bookmarks = useProgressStore((s) => s.bookmarks);
  const toggleBookmark = useProgressStore((s) => s.toggleBookmark);
  const unlockedAchievements = useProgressStore((s) => s.unlockedAchievements);
  const quizScores = useProgressStore((s) => s.quizScores);
  const recordQuizScore = useProgressStore((s) => s.recordQuizScore);
  const discoveredBodies = useProgressStore((s) => s.discoveredBodies);
  const sandboxRuns = useProgressStore((s) => s.sandboxRuns);
  const galaxyViews = useProgressStore((s) => s.galaxyViews);
  const learningMode = useSettingsStore((s) => s.learningMode);

  const filteredEntries = ENCYCLOPEDIA_ENTRIES.filter((entry) => {
    const catOk = category === 'All' || entry.category === category;
    const bmOk = !onlyBookmarks || bookmarks.includes(entry.id);
    const q = search.trim().toLowerCase();
    const searchOk = !q || entry.title.toLowerCase().includes(q) || entry.summary.toLowerCase().includes(q);
    return catOk && bmOk && searchOk;
  });

  const currentQ = QUIZ_QUESTIONS[qIndex];

  const handleAnswer = (idx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    if (idx === currentQ.correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 >= QUIZ_QUESTIONS.length) {
      const finalScore = score;
      recordQuizScore('core-astronomy', finalScore, QUIZ_QUESTIONS.length);
      setQuizDone(true);
    } else {
      setQIndex((i) => i + 1);
      setSelectedOpt(null);
    }
  };

  const resetQuiz = () => {
    setQIndex(0);
    setSelectedOpt(null);
    setScore(0);
    setQuizDone(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        title="Astronomy Encyclopedia & Learning Hub"
        subtitle={`Searchable reference library across 13 astrophysics categories, interactive quizzes, and exploration achievements. Mode: ${learningMode.toUpperCase()}.`}
        provenance="HISTORICAL"
        source="NASA · JPL · ESA · ISRO · IAU · Planck Collaboration"
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-sky-400/15 pb-3">
        {[
          { id: 'library', label: 'Encyclopedia Library', icon: BookOpen },
          { id: 'quiz', label: 'Astronomy Quiz', icon: CheckCircle2 },
          { id: 'achievements', label: `Achievements (${unlockedAchievements.length}/${ACHIEVEMENTS.length})`, icon: Award },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <Button
              key={tab.id}
              size="sm"
              variant={activeTab === tab.id ? 'default' : 'secondary'}
              onClick={() => setParams({ tab: tab.id })}
            >
              <Icon className="h-3.5 w-3.5" /> {tab.label}
            </Button>
          );
        })}
      </div>

      {activeTab === 'library' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search planets, black holes, cosmology..."
                className="pl-9"
              />
            </div>
            <Button
              size="sm"
              variant={onlyBookmarks ? 'default' : 'outline'}
              onClick={() => setOnlyBookmarks((v) => !v)}
            >
              <Bookmark className="h-3.5 w-3.5" /> Bookmarks ({bookmarks.length})
            </Button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ENCYCLOPEDIA_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded px-2.5 py-1 font-mono text-[10px] border transition-colors ${
                  category === cat
                    ? 'border-sky-400 bg-sky-500/20 text-white'
                    : 'border-sky-400/12 bg-slate-900/50 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredEntries.map((entry) => {
              const saved = bookmarks.includes(entry.id);
              return (
                <Card key={entry.id} className="glass-hover">
                  <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
                    <div>
                      <Badge variant="default" className="mb-2">{entry.category}</Badge>
                      <CardTitle className="text-lg">{entry.title}</CardTitle>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(entry.id)}
                      aria-label={`Bookmark ${entry.title}`}
                      className={`rounded p-1.5 border ${saved ? 'border-amber-400/50 bg-amber-500/15 text-amber-300' : 'border-sky-400/15 text-slate-400 hover:text-white'}`}
                    >
                      <Bookmark className="h-4 w-4" />
                    </button>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <p className="text-slate-200 leading-relaxed">{entry.summary}</p>
                    <ul className="space-y-1 text-slate-400">
                      {entry.details.map((d, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="text-sky-400">•</span>
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
                      {entry.keyStats.map((st) => (
                        <div key={st.label} className="rounded bg-slate-900/70 p-2 border border-sky-400/10">
                          <div className="text-slate-500 truncate">{st.label}</div>
                          <div className="text-slate-100 mt-0.5 truncate">{st.value}</div>
                        </div>
                      ))}
                    </div>
                    <div className="font-mono text-[9px] text-slate-500">
                      Refs: {entry.references.join(' · ')}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'quiz' && (
        <div className="mx-auto max-w-2xl">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>CosmoVerse Astrophysics Quiz</CardTitle>
                <Badge variant="default">
                  {quizDone ? 'Completed' : `Question ${qIndex + 1} / ${QUIZ_QUESTIONS.length}`}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {quizDone ? (
                <div className="text-center py-6 space-y-3">
                  <Award className="h-12 w-12 mx-auto text-amber-300" />
                  <h3 className="font-display text-2xl font-bold text-white">
                    Score: {score} / {QUIZ_QUESTIONS.length} ({Math.round((score / QUIZ_QUESTIONS.length) * 100)}%)
                  </h3>
                  <p className="text-sm text-slate-400">
                    {score / QUIZ_QUESTIONS.length >= 0.8
                      ? 'Excellent mastery! The Astrophysics Scholar achievement is unlocked.'
                      : 'Great effort—review the encyclopedia and try again to unlock Astrophysics Scholar!'}
                  </p>
                  <Button onClick={resetQuiz}>
                    <RotateCcw className="h-4 w-4" /> Retake Quiz
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase text-sky-300">
                    <span>{currentQ.category}</span>
                    <span className="text-slate-600">•</span>
                    <span>{currentQ.difficulty}</span>
                  </div>
                  <h3 className="font-display text-lg font-medium text-white">{currentQ.question}</h3>
                  <div className="space-y-2">
                    {currentQ.options.map((opt, idx) => {
                      const isPicked = selectedOpt === idx;
                      const isCorrect = idx === currentQ.correctIndex;
                      let cls = 'border-sky-400/15 bg-slate-900/50 hover:border-sky-400/45 text-slate-200';
                      if (selectedOpt !== null) {
                        if (isCorrect) cls = 'border-emerald-400 bg-emerald-500/15 text-emerald-100';
                        else if (isPicked) cls = 'border-rose-400 bg-rose-500/15 text-rose-100';
                        else cls = 'border-slate-700/60 bg-slate-900/30 text-slate-500';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleAnswer(idx)}
                          className={`flex w-full items-center justify-between rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors ${cls}`}
                        >
                          <span>{opt}</span>
                          {selectedOpt !== null && isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                          {selectedOpt !== null && isPicked && !isCorrect && <XCircle className="h-4 w-4 text-rose-400" />}
                        </button>
                      );
                    })}
                  </div>
                  {selectedOpt !== null && (
                    <div className="rounded-md border border-sky-400/20 bg-sky-500/8 p-3 text-xs text-slate-200">
                      <strong className="text-sky-300">Explanation:</strong> {currentQ.explanation}
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-2">
                    <span className="font-mono text-xs text-slate-400">Current Score: {score}</span>
                    <Button disabled={selectedOpt === null} onClick={handleNextQuestion}>
                      {qIndex + 1 >= QUIZ_QUESTIONS.length ? 'Finish Quiz' : 'Next Question'}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {quizScores.length > 0 && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Recent Quiz Attempts</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 font-mono text-xs">
                {quizScores.slice(0, 5).map((q, idx) => (
                  <div key={idx} className="flex justify-between rounded bg-slate-900/60 px-3 py-1.5">
                    <span className="text-slate-400">{q.date}</span>
                    <span className="text-sky-300">{q.score} / {q.total} ({Math.round((q.score / q.total) * 100)}%)</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'achievements' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 font-mono text-xs">
            <div className="glass-panel rounded-md p-3">
              <div className="text-slate-500 uppercase text-[10px]">Bodies Discovered</div>
              <div className="text-lg text-sky-300 font-semibold mt-0.5">{discoveredBodies.length}</div>
            </div>
            <div className="glass-panel rounded-md p-3">
              <div className="text-slate-500 uppercase text-[10px]">Galaxies Inspected</div>
              <div className="text-lg text-purple-300 font-semibold mt-0.5">{galaxyViews.length}</div>
            </div>
            <div className="glass-panel rounded-md p-3">
              <div className="text-slate-500 uppercase text-[10px]">Sandbox Runs</div>
              <div className="text-lg text-indigo-300 font-semibold mt-0.5">{sandboxRuns}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = unlockedAchievements.includes(ach.id);
              return (
                <Card
                  key={ach.id}
                  className={unlocked ? 'border-amber-400/45 bg-amber-500/8' : 'opacity-70'}
                >
                  <CardContent className="p-4 flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border ${
                        unlocked ? 'border-amber-400/50 bg-amber-500/20 text-amber-300' : 'border-slate-700 bg-slate-900 text-slate-500'
                      }`}
                    >
                      <Award className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-display text-sm font-semibold text-white">{ach.title}</h4>
                        {unlocked && <Badge variant="cached">Unlocked</Badge>}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{ach.description}</p>
                      <div className="mt-1.5 font-mono text-[9px] uppercase text-slate-500">{ach.category}</div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
