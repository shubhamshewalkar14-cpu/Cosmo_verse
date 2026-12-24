import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ProgressState {
  discoveredBodies: string[];
  visitedModules: string[];
  sandboxRuns: number;
  blackHoleExperiments: number;
  galaxyViews: string[];
  bookmarks: string[];
  quizScores: { quizId: string; score: number; total: number; date: string }[];
  unlockedAchievements: string[];
  recordDiscovery: (bodyId: string) => void;
  recordModuleVisit: (modulePath: string) => void;
  recordSandboxRun: () => void;
  recordBlackHoleExperiment: () => void;
  recordGalaxyView: (galaxyId: string) => void;
  toggleBookmark: (entryId: string) => void;
  recordQuizScore: (quizId: string, score: number, total: number) => void;
  resetProgress: () => void;
}

function evaluateAchievements(state: Pick<ProgressState, 'discoveredBodies' | 'galaxyViews' | 'sandboxRuns' | 'blackHoleExperiments' | 'quizScores' | 'unlockedAchievements'>): string[] {
  const next = new Set(state.unlockedAchievements);
  if (state.discoveredBodies.length >= 5) next.add('solar-explorer');
  if (state.discoveredBodies.some((id) => ['moon', 'europa', 'titan', 'io', 'ganymede', 'enceladus'].includes(id)) || state.discoveredBodies.length >= 3) {
    next.add('moon-hunter');
  }
  if (state.galaxyViews.length >= 3) next.add('galaxy-voyager');
  if (state.sandboxRuns >= 3) next.add('gravity-master');
  if (state.blackHoleExperiments >= 2) next.add('black-hole-researcher');
  if (state.quizScores.some((q) => q.score / q.total >= 0.8)) next.add('astrophysics-scholar');
  return Array.from(next);
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      discoveredBodies: ['earth'],
      visitedModules: [],
      sandboxRuns: 0,
      blackHoleExperiments: 0,
      galaxyViews: ['milky-way'],
      bookmarks: ['james-webb', 'sagittarius-a-star'],
      quizScores: [],
      unlockedAchievements: [],
      recordDiscovery: (bodyId) =>
        set((state) => {
          const discoveredBodies = state.discoveredBodies.includes(bodyId)
            ? state.discoveredBodies
            : [...state.discoveredBodies, bodyId];
          const unlockedAchievements = evaluateAchievements({ ...state, discoveredBodies });
          return { discoveredBodies, unlockedAchievements };
        }),
      recordModuleVisit: (modulePath) =>
        set((state) => ({
          visitedModules: state.visitedModules.includes(modulePath)
            ? state.visitedModules
            : [...state.visitedModules, modulePath],
        })),
      recordSandboxRun: () =>
        set((state) => {
          const sandboxRuns = state.sandboxRuns + 1;
          return {
            sandboxRuns,
            unlockedAchievements: evaluateAchievements({ ...state, sandboxRuns }),
          };
        }),
      recordBlackHoleExperiment: () =>
        set((state) => {
          const blackHoleExperiments = state.blackHoleExperiments + 1;
          return {
            blackHoleExperiments,
            unlockedAchievements: evaluateAchievements({ ...state, blackHoleExperiments }),
          };
        }),
      recordGalaxyView: (galaxyId) =>
        set((state) => {
          const galaxyViews = state.galaxyViews.includes(galaxyId)
            ? state.galaxyViews
            : [...state.galaxyViews, galaxyId];
          return {
            galaxyViews,
            unlockedAchievements: evaluateAchievements({ ...state, galaxyViews }),
          };
        }),
      toggleBookmark: (entryId) =>
        set((state) => ({
          bookmarks: state.bookmarks.includes(entryId)
            ? state.bookmarks.filter((id) => id !== entryId)
            : [...state.bookmarks, entryId],
        })),
      recordQuizScore: (quizId, score, total) =>
        set((state) => {
          const quizScores = [
            { quizId, score, total, date: new Date().toISOString().slice(0, 10) },
            ...state.quizScores,
          ].slice(0, 20);
          return {
            quizScores,
            unlockedAchievements: evaluateAchievements({ ...state, quizScores }),
          };
        }),
      resetProgress: () =>
        set({
          discoveredBodies: ['earth'],
          visitedModules: [],
          sandboxRuns: 0,
          blackHoleExperiments: 0,
          galaxyViews: ['milky-way'],
          bookmarks: [],
          quizScores: [],
          unlockedAchievements: [],
        }),
    }),
    {
      name: 'cosmoverse-progress-v1',
    }
  )
);
