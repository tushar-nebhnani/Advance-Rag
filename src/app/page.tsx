'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, Bot, User, RefreshCw, 
  HelpCircle, ShieldAlert, Plus, MessageSquare, 
  Trash2, Sun, Moon, PanelLeftClose, PanelLeft
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  isBlocked?: boolean;
  timestamp: string;
}

interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  messages: ChatMessage[];
}

const SUGGESTED_QUERIES = [
  "What is mobile development and why is it important?",
  "What is the difference between React Native and Expo?",
  "How do we set up the environment and create our first Expo project?",
  "What operating systems do mobile apps run on?"
];

function getFormattedTime(): string {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = (hours % 12 || 12).toString().padStart(2, '0');
  return `${displayHours}:${minutes} ${ampm}`;
}

const DEFAULT_WELCOME_MSG: ChatMessage = {
  id: 'welcome',
  sender: 'assistant',
  text: `Hello! I am your ChaiCode Course AI Teaching Assistant. 🎓\n\nAsk me any question about your course materials, and I will provide detailed answers along with the exact **Module**, **Chapter**, and **Timestamp** (` + '`HH:MM:SS`' + `) where it is taught!`,
  timestamp: '08:00 PM'
};

export default function Home() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  // Chat sessions state
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Apply Theme Function
  const applyTheme = (newTheme: 'dark' | 'light') => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    const root = document.documentElement;
    if (newTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  };

  // Load Theme & Sessions on mount with automatic ChaiCode welcome message migration
  useEffect(() => {
    setIsMounted(true);
    const savedTheme = (localStorage.getItem('theme') as 'dark' | 'light') || 'dark';
    applyTheme(savedTheme);

    const savedSessions = localStorage.getItem('rag_chat_sessions');
    if (savedSessions) {
      try {
        let parsed: ChatSession[] = JSON.parse(savedSessions);
        if (parsed.length > 0) {
          // Replace any legacy Udemy welcome messages with ChaiCode
          parsed = parsed.map(s => ({
            ...s,
            messages: s.messages.map(m => {
              if (m.id === 'welcome' || m.text.includes('Udemy Course AI Teaching Assistant')) {
                return {
                  ...m,
                  text: DEFAULT_WELCOME_MSG.text
                };
              }
              return m;
            })
          }));

          setSessions(parsed);
          setActiveSessionId(parsed[0].id);
          localStorage.setItem('rag_chat_sessions', JSON.stringify(parsed));
          return;
        }
      } catch (e) {
        console.error('Failed to parse saved chat sessions');
      }
    }

    const initSession: ChatSession = {
      id: `session_${Date.now()}`,
      title: 'Course Q&A',
      createdAt: getFormattedTime(),
      messages: [DEFAULT_WELCOME_MSG]
    };
    setSessions([initSession]);
    setActiveSessionId(initSession.id);
  }, []);

  // Save sessions to localStorage
  useEffect(() => {
    if (isMounted && sessions.length > 0) {
      localStorage.setItem('rag_chat_sessions', JSON.stringify(sessions));
    }
  }, [sessions, isMounted]);

  // Toggle Theme
  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
  };

  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];
  const messages = activeSession ? activeSession.messages : [DEFAULT_WELCOME_MSG];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleNewChat = () => {
    const newSession: ChatSession = {
      id: `session_${Date.now()}`,
      title: 'New Conversation',
      createdAt: getFormattedTime(),
      messages: [DEFAULT_WELCOME_MSG]
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  };

  const handleDeleteSession = (e: React.MouseEvent, idToDelete: string) => {
    e.stopPropagation();
    const updated = sessions.filter(s => s.id !== idToDelete);
    if (updated.length === 0) {
      const fresh: ChatSession = {
        id: `session_${Date.now()}`,
        title: 'Course Q&A',
        createdAt: getFormattedTime(),
        messages: [DEFAULT_WELCOME_MSG]
      };
      setSessions([fresh]);
      setActiveSessionId(fresh.id);
    } else {
      setSessions(updated);
      if (activeSessionId === idToDelete) {
        setActiveSessionId(updated[0].id);
      }
    }
  };

  const handleSendMessage = async (queryText: string) => {
    if (!queryText.trim() || loading || !activeSessionId) return;

    const userMsgId = `user_${Date.now()}`;
    const userMessage: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text: queryText,
      timestamp: getFormattedTime()
    };

    setSessions(prev => prev.map(s => {
      if (s.id === activeSessionId) {
        const isFirstQuery = s.messages.length <= 1;
        const newTitle = isFirstQuery 
          ? (queryText.length > 25 ? queryText.slice(0, 25) + '...' : queryText) 
          : s.title;
        return {
          ...s,
          title: newTitle,
          messages: [...s.messages, userMessage]
        };
      }
      return s;
    }));

    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: queryText }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to process question.');
      }

      const assistantMessage: ChatMessage = {
        id: `assistant_${Date.now()}`,
        sender: 'assistant',
        text: data.answer,
        isBlocked: data.guardrails && !data.guardrails.inputPassed,
        timestamp: getFormattedTime()
      };

      setSessions(prev => prev.map(s => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            messages: [...s.messages, assistantMessage]
          };
        }
        return s;
      }));

    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `err_${Date.now()}`,
        sender: 'assistant',
        text: `⚠️ Error: ${err.message || 'An unexpected error occurred.'}`,
        timestamp: getFormattedTime()
      };
      setSessions(prev => prev.map(s => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            messages: [...s.messages, errorMsg]
          };
        }
        return s;
      }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      
      {/* LEFT SIDEBAR: Chat History */}
      <aside className={`${
        sidebarOpen ? 'w-64 sm:w-72' : 'w-0 -translate-x-full'
      } transition-all duration-300 ease-in-out flex flex-col bg-slate-200 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-800 z-30 overflow-hidden relative shrink-0`}>
        
        {/* Sidebar Header */}
        <div className="p-4 border-b border-slate-300 dark:border-slate-800 flex items-center justify-between">
          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-medium text-xs transition-all shadow-md shadow-orange-600/20"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </button>
        </div>

        {/* Saved Sessions List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block px-2 mb-1">
            Chat History
          </span>

          {sessions.map((s) => {
            const isActive = s.id === activeSessionId;
            return (
              <div
                key={s.id}
                onClick={() => setActiveSessionId(s.id)}
                className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-orange-500/20 dark:bg-orange-500/20 text-orange-800 dark:text-orange-300 border border-orange-500/40 font-semibold'
                    : 'hover:bg-slate-300 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate pr-2">
                  <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-orange-600 dark:text-orange-400' : 'text-slate-400'}`} />
                  <span className="truncate">{s.title}</span>
                </div>

                <button
                  onClick={(e) => handleDeleteSession(e, s.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 transition-opacity"
                  title="Delete conversation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-slate-300 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 text-center font-mono">
          ChaiCode
        </div>
      </aside>

      {/* RIGHT MAIN AREA */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        
        {/* Header Bar */}
        <header className="border-b border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 z-20 shadow-sm transition-colors duration-200">
          <div className="w-full px-4 sm:px-6 py-3 flex items-center justify-between">
            
            {/* EXTREME LEFT ALIGNED CONTAINER */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                title={sidebarOpen ? "Hide Sidebar" : "Show Chat History Sidebar"}
              >
                {sidebarOpen ? <PanelLeftClose className="w-5 h-5 text-orange-600 dark:text-orange-400" /> : <PanelLeft className="w-5 h-5 text-orange-600 dark:text-orange-400" />}
              </button>

              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-orange-600 rounded-lg shadow-sm">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <h1 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                  ChaiCode Course Assistant
                </h1>
              </div>
            </div>

            {/* Theme Toggle Button (Light/Dark) */}
            <div className="flex items-center gap-3">
              <button
                onClick={toggleTheme}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-all border border-slate-300 dark:border-slate-700 shadow-sm"
                title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-400" />
                    <span>Light Mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-indigo-600" />
                    <span>Dark Mode</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Chat Messages Container */}
        <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 flex flex-col justify-between">
          
          {/* Messages List */}
          <div className="flex-1 space-y-6 mb-6">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div 
                  key={msg.id} 
                  className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  {/* Avatar */}
                  <div className={`p-2 rounded-xl shrink-0 ${
                    isUser 
                      ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20' 
                      : 'bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-orange-600 dark:text-orange-400'
                  }`}>
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  {/* Message Bubble */}
                  <div className={`max-w-[85%] sm:max-w-[78%] rounded-2xl p-4 shadow-sm ${
                    isUser 
                      ? 'bg-orange-600 text-white rounded-tr-none' 
                      : msg.isBlocked
                      ? 'bg-rose-100 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800/60 text-rose-900 dark:text-rose-200 rounded-tl-none'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-tl-none'
                  }`}>
                    {msg.isBlocked && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 mb-2 border-b border-rose-200 dark:border-rose-800/40 pb-1.5">
                        <ShieldAlert className="w-4 h-4" /> Guardrail Policy Blocked
                      </div>
                    )}

                    {/* Message Content */}
                    <div className="prose prose-sm dark:prose-invert max-w-none leading-relaxed whitespace-pre-wrap font-sans text-sm">
                      {msg.text}
                    </div>

                    {/* Timestamp */}
                    <span 
                      suppressHydrationWarning 
                      className={`text-[10px] block mt-2 text-right ${isUser ? 'text-orange-100' : 'text-slate-400'}`}
                    >
                      {isMounted ? msg.timestamp : '08:00 PM'}
                    </span>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-orange-600 dark:text-orange-400 shrink-0">
                  <Bot className="w-4 h-4 animate-bounce" />
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-tl-none p-4 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 shadow-sm">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-orange-500" />
                  Searching VTT transcripts & generating answer...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Queries Chips */}
          {messages.length <= 2 && (
            <div className="mb-4">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-2 uppercase tracking-wider flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-orange-500" />
                Suggested Questions:
              </span>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUERIES.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(q)}
                    className="text-xs bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-orange-600 dark:hover:text-orange-300 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 transition-colors text-left shadow-sm"
                  >
                    "{q}"
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-2.5 border border-slate-300 dark:border-slate-800 shadow-xl sticky bottom-4">
            <form 
              onSubmit={(e) => { e.preventDefault(); handleSendMessage(input); }} 
              className="flex items-center gap-2"
            >
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage(input);
                  }
                }}
                placeholder="Ask a question about the course..."
                rows={1}
                className="flex-1 bg-transparent border-0 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none resize-none max-h-32"
              />

              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="p-3 bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 disabled:opacity-40 text-white rounded-xl transition-all shadow-md shadow-orange-500/25 shrink-0"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          </div>

        </main>
      </div>
    </div>
  );
}
