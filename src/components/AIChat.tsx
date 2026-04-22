/**
 * AIChat — floating chat button + expandable panel for AI Learning Advisor
 */

import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Sparkles, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { api } from '../services/api';
import { ChatMessage } from '../types';

const STARTERS = [
  'What should I learn first?',
  'Compare Google and AWS AI certs',
  'Best path for NLP?',
];

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function inlineStyles(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return <>{parts.map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i} className="font-bold">{part.slice(2, -2)}</strong>;
    if (/^\*[^*]+\*$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
    return <React.Fragment key={i}>{part}</React.Fragment>;
  })}</>;
}

function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Table: detect a line that starts with |
    if (/^\|/.test(line.trim())) {
      const tableLines: string[] = [];
      while (i < lines.length && /^\|/.test(lines[i].trim())) {
        tableLines.push(lines[i]);
        i++;
      }
      // Parse table
      const rows = tableLines
        .filter(l => !/^\|[-| :]+\|$/.test(l.trim())) // skip separator rows
        .map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));

      if (rows.length > 0) {
        nodes.push(
          <div key={`table-${i}`} className="overflow-x-auto my-2 rounded-xl border border-black/10 dark:border-white/10">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-black/5 dark:bg-white/5">
                  {rows[0].map((cell, ci) => (
                    <th key={ci} className="px-3 py-2 text-left font-bold text-gray-700 dark:text-gray-300 whitespace-nowrap">{inlineStyles(cell)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(1).map((row, ri) => (
                  <tr key={ri} className="border-t border-black/5 dark:border-white/5 even:bg-black/[0.02] dark:even:bg-white/[0.02]">
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 text-gray-700 dark:text-gray-300">{inlineStyles(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      continue;
    }

    // H2/H3 heading
    if (/^#{1,3}\s+/.test(line)) {
      nodes.push(<p key={i} className="font-black text-sm mt-3 mb-1 text-gray-900 dark:text-white">{line.replace(/^#+\s+/, '')}</p>);
      i++; continue;
    }

    // Bullet list — group consecutive bullets
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*]\s+/, ''));
        i++;
      }
      nodes.push(
        <ul key={`ul-${i}`} className="my-1 space-y-0.5 pl-4">
          {items.map((item, ii) => <li key={ii} className="list-disc text-gray-700 dark:text-gray-300">{inlineStyles(item)}</li>)}
        </ul>
      );
      continue;
    }

    // Numbered list — group consecutive items
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s+/, ''));
        i++;
      }
      nodes.push(
        <ol key={`ol-${i}`} className="my-1 space-y-0.5 pl-4">
          {items.map((item, ii) => <li key={ii} className="list-decimal text-gray-700 dark:text-gray-300">{inlineStyles(item)}</li>)}
        </ol>
      );
      continue;
    }

    // Empty line
    if (line.trim() === '') { nodes.push(<div key={i} className="h-2" />); i++; continue; }

    // Normal paragraph
    nodes.push(<p key={i} className="text-gray-700 dark:text-gray-300">{inlineStyles(line)}</p>);
    i++;
  }

  return <div className="space-y-0.5 text-sm leading-relaxed">{nodes}</div>;
}

export default function AIChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: "Hi! I'm your AI Learning Advisor. Ask me anything about AI certifications — I can help you choose a path, compare providers, or find the right course for your goals.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        inputRef.current?.focus();
      }, 150);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    const userMsg: ChatMessage = { role: 'user', content: trimmed, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    // Build history for API (exclude the initial greeting for cleanliness)
    const history = messages
      .filter((m) => m.role !== 'assistant' || messages.indexOf(m) !== 0)
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      const reply = await api.ai.chat(trimmed, history);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: reply, timestamp: new Date() },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: "Sorry, I couldn't reach the AI backend right now. Please try again later.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <>
      {/* Floating button */}
      <motion.button
        onClick={() => setIsOpen((v) => !v)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        aria-label={isOpen ? 'Close AI chat' : 'Open AI Learning Advisor'}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-[#007BFF] to-purple-600 text-white shadow-xl shadow-blue-300/40 dark:shadow-blue-900/40 flex items-center justify-center"
      >
        <AnimatePresence mode="wait" initial={false}>
          {isOpen ? (
            <motion.span key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <X size={22} />
            </motion.span>
          ) : (
            <motion.span key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <Sparkles size={22} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      {/* Chat panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="chat-panel"
            initial={{ opacity: 0, scale: 0.92, y: 20, originX: 1, originY: 1 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: 'spring', damping: 24, stiffness: 300 }}
            className="fixed bottom-24 right-6 z-50 w-[min(400px,calc(100vw-2rem))] h-[500px] flex flex-col bg-white dark:bg-[#111111] border border-black/10 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-black/5 dark:border-white/5 shrink-0 bg-gradient-to-r from-[#007BFF]/5 to-purple-600/5 dark:from-[#007BFF]/10 dark:to-purple-600/10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-br from-[#007BFF] to-purple-600 rounded-xl flex items-center justify-center shadow">
                  <Sparkles size={15} className="text-white" />
                </div>
                <div>
                  <h3 className="font-black text-sm dark:text-white leading-none">AI Learning Advisor</h3>
                  <p className="text-[10px] text-emerald-500 font-bold mt-0.5 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                    Online
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-gray-400 transition-colors"
                aria-label="Close chat"
              >
                <X size={16} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {messages.map((msg, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#007BFF] text-white rounded-br-md'
                        : 'bg-[#F8F9FA] dark:bg-[#1A1A1A] text-[#1A1A1A] dark:text-[#F8F9FA] border border-black/5 dark:border-white/5 rounded-bl-md'
                    }`}
                  >
                    {msg.role === 'assistant' ? renderMarkdown(msg.content) : <p className="text-sm leading-relaxed">{msg.content}</p>}
                    <p
                      className={`text-[10px] mt-1 ${
                        msg.role === 'user' ? 'text-blue-200' : 'text-gray-400 dark:text-gray-500'
                      }`}
                    >
                      {formatTime(msg.timestamp)}
                    </p>
                  </div>
                </motion.div>
              ))}

              {/* Typing indicator */}
              <AnimatePresence>
                {isTyping && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex justify-start"
                  >
                    <div className="px-4 py-3 bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-black/5 dark:border-white/5 rounded-2xl rounded-bl-md flex items-center gap-1.5">
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          className="w-1.5 h-1.5 rounded-full bg-[#007BFF]"
                          animate={{ y: [0, -4, 0] }}
                          transition={{ duration: 0.6, delay: i * 0.15, repeat: Infinity }}
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </div>

            {/* Starter suggestions — only shown before first user message */}
            {messages.filter((m) => m.role === 'user').length === 0 && (
              <div className="px-4 pb-2 flex flex-wrap gap-2 shrink-0">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="text-[11px] px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-[#007BFF] rounded-xl font-medium border border-blue-100 dark:border-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="px-4 pb-4 pt-2 shrink-0 border-t border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2 px-4 py-2 bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-2xl focus-within:ring-2 focus-within:ring-[#007BFF]/30 focus-within:border-[#007BFF] transition-all">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about AI certifications…"
                  disabled={isTyping}
                  className="flex-1 bg-transparent text-sm dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none disabled:opacity-50"
                  aria-label="Chat message"
                />
                <button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || isTyping}
                  className="w-8 h-8 flex items-center justify-center bg-[#007BFF] text-white rounded-xl disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#0056b3] transition-colors shrink-0"
                  aria-label="Send message"
                >
                  {isTyping ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
