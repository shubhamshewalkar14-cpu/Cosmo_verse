import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ChatMessage } from '@/types/api';

interface ChatState {
  messages: ChatMessage[];
  addMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  clearMessages: () => void;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Welcome to **Cosmo AI**. I can explain planets, black holes, orbital mechanics, galaxies, space missions, and help you design Gravity Sandbox experiments or take astronomy quizzes. What would you like to explore?',
  timestamp: new Date().toISOString(),
  source: 'offline-knowledge',
  contextLabel: 'System',
};

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      messages: [WELCOME_MESSAGE],
      addMessage: (message) =>
        set((state) => ({
          messages: [
            ...state.messages.slice(-49),
            {
              ...message,
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              timestamp: new Date().toISOString(),
            },
          ],
        })),
      clearMessages: () => set({ messages: [WELCOME_MESSAGE] }),
    }),
    {
      name: 'cosmoverse-chat-v1',
    }
  )
);
