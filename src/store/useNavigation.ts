import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Preferences {
  folded: string[];
  favorites: string[];
  recent: string[];
  searches: string[];
  dismissed: boolean;
  toggle: (key: 'folded' | 'favorites', value: string) => void;
  remember: (key: 'recent' | 'searches', value: string) => void;
  dismiss: () => void;
}

export const useNavigation = create<Preferences>()(persist(set => ({
  folded: [], favorites: [], recent: [], searches: [], dismissed: false,
  toggle: (key, value) => set(s => ({
    [key]: s[key].includes(value) ? s[key].filter(v => v !== value) : [...s[key], value],
  })),
  remember: (key, value) => set(s => ({
    [key]: [value, ...s[key].filter(v => v !== value)].slice(0, 5),
  })),
  dismiss: () => set({dismissed:true}),
}), {name:'cosmoverse-navigation-v1'}));
