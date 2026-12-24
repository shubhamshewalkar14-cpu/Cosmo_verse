import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface SavedObject {
  id: string;
  name: string;
  kind: string;
  route: string;
  savedAt: string;
}

interface ExplorerState {
  selectedBodyId: string;
  followBodyId: string | null;
  contextLabel: string;
  recentObjects: SavedObject[];
  savedObjects: SavedObject[];
  setSelectedBodyId: (id: string, name?: string, kind?: string, route?: string) => void;
  setFollowBodyId: (id: string | null) => void;
  setContextLabel: (label: string) => void;
  toggleSavedObject: (obj: Omit<SavedObject, 'savedAt'>) => void;
  isSaved: (id: string) => boolean;
}

export const useExplorerStore = create<ExplorerState>()(
  persist(
    (set, get) => ({
      selectedBodyId: 'earth',
      followBodyId: null,
      contextLabel: 'Earth',
      recentObjects: [
        { id: 'earth', name: 'Earth', kind: 'Planet', route: '/planets?body=earth', savedAt: 'Initial' },
        { id: 'saturn', name: 'Saturn', kind: 'Planet', route: '/planets?body=saturn', savedAt: 'Initial' },
        { id: 'sagittarius-a', name: 'Sagittarius A*', kind: 'Black Hole', route: '/black-hole', savedAt: 'Initial' },
      ],
      savedObjects: [
        { id: 'earth', name: 'Earth', kind: 'Planet', route: '/planets?body=earth', savedAt: 'Pinned' },
        { id: 'jwst', name: 'James Webb Space Telescope', kind: 'Mission', route: '/missions?id=jwst', savedAt: 'Pinned' },
      ],
      setSelectedBodyId: (id, name, kind = 'Planet', route) => {
        set((state) => {
          const entryName = name || id.charAt(0).toUpperCase() + id.slice(1);
          const nextRecent = [
            {
              id,
              name: entryName,
              kind,
              route: route || `/planets?body=${id}`,
              savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
            ...state.recentObjects.filter((item) => item.id !== id),
          ].slice(0, 8);
          return {
            selectedBodyId: id,
            contextLabel: entryName,
            recentObjects: nextRecent,
          };
        });
      },
      setFollowBodyId: (id) => set({ followBodyId: id }),
      setContextLabel: (label) => set({ contextLabel: label }),
      toggleSavedObject: (obj) => {
        set((state) => {
          const exists = state.savedObjects.some((item) => item.id === obj.id);
          if (exists) {
            return { savedObjects: state.savedObjects.filter((item) => item.id !== obj.id) };
          }
          return {
            savedObjects: [
              { ...obj, savedAt: new Date().toISOString().slice(0, 10) },
              ...state.savedObjects,
            ],
          };
        });
      },
      isSaved: (id) => get().savedObjects.some((item) => item.id === id),
    }),
    {
      name: 'cosmoverse-explorer-v1',
    }
  )
);
