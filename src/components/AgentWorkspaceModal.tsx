import { useState, useRef, useEffect, type FormEvent } from 'react';
import { ArrowLeft, ArrowUp, RotateCcw } from 'lucide-react';

interface AgentWorkspaceModalProps {
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const STARTER_PROMPTS = [
  'I have a lot on my mind right now and it feels tangled.',
  'I walked away from a conversation feeling unsettled.',
  'I want to think through a decision calmly before reacting.',
];

export function AgentWorkspaceModal({ onClose }: AgentWorkspaceModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInputValue('');
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/sushruta/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };

      if (!response.ok || !data.reply) {
        setErrorMessage(
          data.error || 'Unable to receive a response from Sushruta right now.'
        );
        return;
      }

      const modelMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        text: data.reply,
      };
      setMessages((prev) => [...prev, modelMsg]);
    } catch {
      setErrorMessage(
        'Network error while connecting to Sushruta. Please check your connection and try again.'
      );
    } finally {
      setIsLoading(false);
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  const handleResetSession = () => {
    setMessages([]);
    setInputValue('');
    setErrorMessage(null);
    inputRef.current?.focus();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sushruta AI Companion Workspace"
      className="fixed inset-0 z-50 bg-black text-white flex flex-col overflow-y-auto"
    >
      {/* Workspace Header Strip */}
      <div className="bg-zinc-950 sticky top-0 z-10">
        <div className="mx-auto max-w-[1040px] px-6 md:px-10 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onClose}
              className="font-mono-label text-[11px] font-semibold text-zinc-400 hover:text-white inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Product</span>
            </button>

            <span className="font-mono-label text-[11px] font-semibold text-white whitespace-nowrap">
              SUSHRUTA / COMPANION MVP
            </span>
          </div>

          <div className="flex items-center gap-5">
            <span className="hidden md:inline-block font-mono-label text-[10px] font-medium text-zinc-500">
              AI COMPANION · NOT A HUMAN PROFESSIONAL
            </span>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleResetSession}
                className="font-mono-label text-[11px] font-semibold text-zinc-400 hover:text-white inline-flex items-center gap-1.5 bg-white/[0.04] hover:bg-white/[0.08] px-3 py-1.5 transition-colors cursor-pointer rounded-none whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>New session</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Conversation Area */}
      <div className="flex-1 mx-auto w-full max-w-[1040px] px-6 md:px-10 py-10 md:py-14 flex flex-col justify-between gap-8">
        {messages.length === 0 ? (
          <div className="my-auto max-w-[680px]">
            <p className="font-mono-label text-[11px] font-semibold text-[#1450D8] mb-5">
              A MOMENT FOR YOU
            </p>
            <h2 className="font-display font-bold text-[34px] sm:text-[42px] leading-[1.08] tracking-[-0.03em] text-white mb-4 text-balance">
              Start where you are.
            </h2>
            <p className="text-[16px] leading-[1.65] text-zinc-400 mb-10 max-w-[540px]">
              There is no right way to begin. Share what is on your mind in your
              own words—Sushruta listens first, asks gentle questions to
              understand context, and helps you find a steady next step.
            </p>

            <div className="flex flex-col gap-3">
              <p className="font-mono-label text-[10px] font-semibold text-zinc-500 mb-1">
                OPTIONAL STARTING POINTS
              </p>
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="text-left bg-white/[0.03] hover:bg-white/[0.07] px-5 py-4 text-[15px] text-zinc-300 hover:text-white transition-colors rounded-none cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6 pb-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[720px] p-5 sm:p-6 rounded-none ${
                    msg.role === 'user'
                      ? 'bg-[#1450D8] text-white'
                      : 'bg-white/[0.04] text-white'
                  }`}
                >
                  <p className="font-mono-label text-[10px] font-semibold mb-2.5 opacity-80">
                    {msg.role === 'user' ? 'YOU' : 'SUSHRUTA'}
                  </p>
                  <div className="text-[15px] sm:text-[16px] leading-[1.65] whitespace-pre-wrap">
                    {msg.text}
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex flex-col items-start">
                <div className="max-w-[720px] p-5 sm:p-6 rounded-none bg-white/[0.04]">
                  <p className="font-mono-label text-[10px] font-semibold text-zinc-500 mb-2">
                    SUSHRUTA
                  </p>
                  <p className="text-[15px] text-zinc-400">
                    Listening and organising thoughts...
                  </p>
                </div>
              </div>
            )}

            <div ref={threadEndRef} />
          </div>
        )}

        {/* Composer + Safety Notice */}
        <div className="flex flex-col gap-3 pt-4">
          {errorMessage && (
            <div
              role="alert"
              className="bg-white/[0.05] px-4 py-3 text-[14px] text-white"
            >
              {errorMessage}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex items-stretch bg-white/[0.04] focus-within:bg-white/[0.07] transition-colors rounded-none"
          >
            <label htmlFor="sushruta-agent-input" className="sr-only">
              Write what is on your mind
            </label>
            <textarea
              ref={inputRef}
              id="sushruta-agent-input"
              rows={2}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage(inputValue);
                }
              }}
              placeholder="A space to put it into words..."
              disabled={isLoading}
              className="w-full resize-none bg-transparent px-4 sm:px-5 py-4 text-[15px] text-white placeholder:text-zinc-500 focus:outline-none rounded-none"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              aria-label="Send message to Sushruta"
              className="px-5 sm:px-6 bg-[#1450D8] hover:bg-[#1142B5] disabled:bg-white/[0.04] disabled:text-zinc-600 text-white transition-colors cursor-pointer disabled:cursor-default flex items-center justify-center shrink-0 rounded-none"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </form>

          <p className="font-mono-label text-[10px] text-zinc-500">
            SUSHRUTA IS AN AI COMPANION, NOT A HEALTHCARE PROFESSIONAL OR
            EMERGENCY SERVICE. IF YOU ARE IN IMMEDIATE DANGER, PLEASE CONTACT A
            TRUSTED PERSON OR LOCAL EMERGENCY SERVICES.
          </p>
        </div>
      </div>
    </div>
  );
}
