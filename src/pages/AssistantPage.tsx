import React, { useState, useRef, useEffect } from 'react';
import { Send, Trash2, Bot, User, Sparkles } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/controls';
import { Badge } from '@/components/ui/badge';
import { useChatStore } from '@/store/useChatStore';
import { useExplorerStore } from '@/store/useExplorerStore';
import { sendAssistantMessage } from '@/lib/apiClient';

const SUGGESTED_PROMPTS = [
  'Tell me about Saturn and its rings',
  'Compare Earth and Mars',
  'Explain black holes and the Schwarzschild radius',
  'Tell me about Chandrayaan-3 and Aditya-L1',
  'Suggest a Gravity Sandbox experiment',
  'Give me a quick astronomy quiz',
];

function renderSimpleMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, j) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={j} className="font-semibold text-white">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return <em key={j} className="italic text-sky-200/90">{part.slice(1, -1)}</em>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={j} className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[11px] text-cyan-300">{part.slice(1, -1)}</code>;
      }
      return <span key={j}>{part}</span>;
    });
    return (
      <p key={i} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
        {parts}
      </p>
    );
  });
}

export default function AssistantPage() {
  const messages = useChatStore((s) => s.messages);
  const addMessage = useChatStore((s) => s.addMessage);
  const clearMessages = useChatStore((s) => s.clearMessages);
  const contextLabel = useExplorerStore((s) => s.contextLabel);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || loading) return;
    setInput('');
    addMessage({ role: 'user', content: text, contextLabel });
    setLoading(true);
    try {
      const res = await sendAssistantMessage(text, messages, contextLabel);
      addMessage({
        role: 'assistant',
        content: res.reply,
        source: res.source,
        contextLabel,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl flex flex-col h-[calc(100vh-96px)] min-h-[520px]">
      <PageHeader
        title="Cosmo AI – Space Assistant"
        subtitle="Ask astronomy questions, explain simulations, compare worlds, or request quizzes. Powered by Gemini via FastAPI with an offline curated astronomy engine."
        source={`Active exploration context: ${contextLabel}`}
        actions={
          <Button size="sm" variant="ghost" onClick={clearMessages}>
            <Trash2 className="h-3.5 w-3.5" /> Clear History
          </Button>
        }
      />

      {/* Suggested prompts */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => handleSend(prompt)}
            className="rounded-full border border-sky-400/20 bg-slate-900/60 px-3 py-1 text-[11px] text-sky-200 hover:border-sky-400/50 hover:bg-sky-500/10 transition-colors disabled:opacity-50"
          >
            <Sparkles className="inline h-3 w-3 mr-1 text-cyan-400" />
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat container */}
      <Card className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-lg px-3.5 py-2.5 text-xs sm:text-sm space-y-1 ${
                  msg.role === 'user'
                    ? 'bg-sky-500/20 border border-sky-400/35 text-slate-100'
                    : 'bg-slate-900/80 border border-sky-400/15 text-slate-200'
                }`}
              >
                {renderSimpleMarkdown(msg.content)}
                <div className="mt-1.5 flex items-center gap-2 pt-1 border-t border-white/5">
                  {msg.source && (
                    <Badge variant={msg.source === 'gemini' ? 'live' : 'cached'} className="text-[9px] py-0">
                      {msg.source === 'gemini' ? 'Gemini AI' : 'Offline Knowledge'}
                    </Badge>
                  )}
                  <span className="font-mono text-[9px] text-slate-500">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
              {msg.role === 'user' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-sky-400/30 bg-sky-500/15 text-sky-200">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-md border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                <Bot className="h-4 w-4 animate-pulse" />
              </div>
              <div className="rounded-lg border border-sky-400/15 bg-slate-900/80 px-3.5 py-2.5 font-mono text-xs text-sky-300">
                Computing response...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="border-t border-sky-400/12 bg-slate-950/70 p-3 flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask Cosmo AI about ${contextLabel}, black holes, orbits, or missions...`}
            className="flex-1"
          />
          <Button type="submit" disabled={loading || !input.trim()}>
            <Send className="h-4 w-4" /> Send
          </Button>
        </form>
      </Card>
    </div>
  );
}
