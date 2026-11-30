import { useEffect, useRef, useState } from 'react';
import { Bot, Info, Send, Sparkles, UserRound } from 'lucide-react';
import { motion } from 'framer-motion';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { useLocations } from '@/context/LocationContext';
import { aiService, type ChatMessage } from '@/services/aiService';
import { errorMessage } from '@/services/api';
import { locationLabel } from '@/utils/format';
import { cn } from '@/lib/cn';

const SUGGESTIONS = [
  'Will it rain today?',
  'What will the weather be tomorrow?',
  'Is today suitable for outdoor activities?',
  'What should I wear today?',
  'Explain the forecast in simple language',
  'Is this a good day for travelling?',
];

interface DisplayMessage extends ChatMessage { id: number; meta?: { provider: string; grounded: boolean; sources: string[]; disclaimer: string } }

export default function AIPage() {
  const { location } = useLocations();
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, sending]);

  const ask = async (text: string) => {
    const question = text.trim();
    if (!question || sending) return;
    setInput('');
    setError(null);
    const history: ChatMessage[] = messages.map(({ role, content }) => ({ role, content }));
    setMessages((current) => [...current, { id: Date.now(), role: 'user', content: question }]);
    setSending(true);
    try {
      const response = await aiService.ask(question, location, history);
      setMessages((current) => [...current, {
        id: Date.now() + 1,
        role: 'assistant',
        content: response.reply,
        meta: { provider: response.provider, grounded: response.grounded, sources: response.sources, disclaimer: response.disclaimer },
      }]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="SKYVANTA AI"
        title="Ask the sky"
        description={`A weather assistant grounded in live data for ${locationLabel(location.name, location.admin1, location.country)}. Every answer uses backend-fetched values.`}
        badge="Grounded responses"
        actions={<Badge variant="violet"><Sparkles className="h-3 w-3" />Context-aware</Badge>}
      />

      <div className="grid gap-5 xl:grid-cols-[1fr_290px]">
        <Card className="flex h-[680px] flex-col overflow-hidden p-0">
          <div className="flex items-center gap-3 border-b border-border/60 px-5 py-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-500/25 bg-violet-500/10"><Bot className="h-4 w-4 text-violet-400" /></span>
            <div><div className="text-sm font-semibold">SKYVANTA AI</div><div className="text-[11px] text-muted-foreground">Grounded in live weather data · no invented values</div></div>
            <span className="ml-auto h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_theme(colors.emerald.400)]" />
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="rounded-2xl border border-violet-500/20 bg-violet-500/10 p-5"><Sparkles className="h-8 w-8 text-violet-400" /></div>
                <h2 className="mt-4 font-display text-xl font-semibold">Weather answers, grounded in data</h2>
                <p className="mt-2 max-w-md text-sm text-muted-foreground">Ask about today, tomorrow, outdoor plans, what to wear or how conditions compare. SKYVANTA fetches real weather values before answering.</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {SUGGESTIONS.slice(0, 4).map((item) => <Button key={item} size="sm" variant="outline" onClick={() => void ask(item)}>{item}</Button>)}
                </div>
              </div>
            )}
            {messages.map((message) => (
              <motion.div key={message.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn('flex gap-3', message.role === 'user' && 'flex-row-reverse')}>
                <span className={cn('mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border', message.role === 'user' ? 'border-primary/25 bg-primary/10' : 'border-violet-500/25 bg-violet-500/10')}>
                  {message.role === 'user' ? <UserRound className="h-3.5 w-3.5 text-primary" /> : <Bot className="h-3.5 w-3.5 text-violet-400" />}
                </span>
                <div className={cn('max-w-[85%] rounded-2xl border px-4 py-3 text-sm leading-relaxed', message.role === 'user' ? 'border-primary/20 bg-primary/10' : 'border-border/60 bg-muted/25')}>
                  <p className="whitespace-pre-wrap">{message.content}</p>
                  {message.meta && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/50 pt-2 text-[10px] text-muted-foreground">
                      <Badge variant="outline">{message.meta.provider}</Badge>
                      <Badge variant={message.meta.grounded ? 'success' : 'warning'}>{message.meta.grounded ? 'Data grounded' : 'No live data'}</Badge>
                      {message.meta.sources.slice(0, 2).map((source) => <span key={source}>{source}</span>)}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
            {sending && <div className="flex items-center gap-2 text-sm text-muted-foreground"><span className="flex gap-1"><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:150ms]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:300ms]" /></span>Reading weather context…</div>}
            {error && <p className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-300">{error}</p>}
            <div ref={bottomRef} />
          </div>

          <form
            className="flex items-end gap-2 border-t border-border/60 p-4"
            onSubmit={(event) => { event.preventDefault(); void ask(input); }}
          >
            <Textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void ask(input); } }}
              placeholder={`Ask about weather in ${location.name}…`}
              rows={2}
              aria-label="Ask SKYVANTA AI"
              className="max-h-32 resize-none"
            />
            <Button type="submit" size="icon" disabled={sending || !input.trim()} aria-label="Send message"><Send className="h-4 w-4" /></Button>
          </form>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-3 p-4">
              <div className="text-xs font-semibold">Suggested questions</div>
              {SUGGESTIONS.map((item) => <Button key={item} size="sm" variant="ghost" className="h-auto w-full justify-start whitespace-normal text-left text-xs" onClick={() => void ask(item)}>{item}</Button>)}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3 p-4 text-xs leading-relaxed text-muted-foreground">
              <div className="flex items-center gap-2 font-medium text-foreground"><Info className="h-3.5 w-3.5 text-primary" />Guardrails</div>
              <p>Weather context is fetched from SKYVANTA's backend on every question. The model is instructed not to invent temperatures, warnings or safety claims.</p>
              <p>Without AI credentials, SKYVANTA uses a deterministic grounded responder built from the same live data — the application remains functional.</p>
              <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-2 text-[11px] text-amber-200/80">AI output may be incorrect. For official warnings, contact your national meteorological service.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
