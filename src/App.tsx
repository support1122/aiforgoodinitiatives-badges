/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useCallback, useRef, memo } from 'react';
import {
  Search, Filter, ExternalLink, Globe, Clock, Award, ChevronDown, X,
  Bookmark, BookmarkCheck, LayoutGrid, List, Info, Linkedin, Heart,
  Twitter, Link as LinkIcon, Check, Sun, Moon, Zap, ShieldCheck,
  TrendingUp, Layers, Route, ArrowRight, Sparkles, Wand2, Users, Star,
  Brain, Target, ChevronRight, BarChart2, GitCompare, Trophy, Mail,
} from 'lucide-react';
import { motion, AnimatePresence, LazyMotion, domMax } from 'motion/react';
import { certifications as staticCertifications, providers, levels, categories } from './data';
import { Certification, FilterState, Level, ProgressStatus } from './types';
import CertificationCard from './components/CertificationCard';
import AILearningPath from './components/AILearningPath';
import AIChat from './components/AIChat';
import Toast, { ToastMessage } from './components/Toast';
import CompareModal from './components/CompareModal';
import ImpactDashboard from './components/ImpactDashboard';
import ProgressDashboard from './components/ProgressDashboard';
import { api, isApiAvailable, CertificationResponse } from './services/api';

// ─── Animated Counter Hook ───────────────────────────────────────────────────
function useCountUp(target: number, duration = 1800, start = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    let current = 0;
    const steps = 60;
    const increment = target / steps;
    const interval = duration / steps;
    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, interval);
    return () => clearInterval(timer);
  }, [target, duration, start]);
  return count;
}

// ─── Stats Bar ───────────────────────────────────────────────────────────────
function StatsBar({ total }: { total: number }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVisible(true); }, { threshold: 0.3 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const certCount = useCountUp(total || 317, 1800, visible);
  const providerCount = useCountUp(11, 1200, visible);
  const freeCount = useCountUp(100, 1500, visible);
  const learnerCount = useCountUp(50000, 2000, visible);

  const stats = [
    { value: certCount, suffix: '+', label: 'Free Certifications', icon: <Award size={20} className="text-[#007BFF]" /> },
    { value: providerCount, suffix: '', label: 'World-Class Providers', icon: <ShieldCheck size={20} className="text-emerald-500" /> },
    { value: freeCount, suffix: '%', label: 'Free Forever', icon: <Heart size={20} className="text-rose-500" fill="currentColor" /> },
    { value: learnerCount, suffix: '+', label: 'Learners Empowered', icon: <Users size={20} className="text-purple-500" /> },
  ];

  return (
    <div ref={ref} className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
      {stats.map((s, i) => (
        <motion.div
          key={s.label}
          initial={{ opacity: 0, y: 20 }}
          animate={visible ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: i * 0.1, duration: 0.5 }}
          className="bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/5 rounded-2xl p-5 flex items-center gap-4 shadow-sm"
        >
          <div className="w-10 h-10 rounded-xl bg-black/5 dark:bg-white/5 flex items-center justify-center shrink-0">
            {s.icon}
          </div>
          <div>
            <div className="text-2xl font-black text-[#0A0A0A] dark:text-white leading-none tabular-nums">
              {s.value.toLocaleString()}{s.suffix}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-0.5">{s.label}</div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Provider Marquee ─────────────────────────────────────────────────────────
function ProviderMarquee() {
  const logos = staticCertifications
    .reduce((acc, c) => {
      if (c.logo && !acc.find(x => x.provider === c.provider)) acc.push({ provider: c.provider, logo: c.logo });
      return acc;
    }, [] as { provider: string; logo: string }[]);

  const doubled = [...logos, ...logos];

  return (
    <div className="relative mb-14 overflow-hidden">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-px flex-1 bg-black/5 dark:bg-white/5" />
        <span className="text-[10px] font-black uppercase tracking-[0.25em] text-gray-400 dark:text-gray-500 px-2">Trusted Providers</span>
        <div className="h-px flex-1 bg-black/5 dark:bg-white/5" />
      </div>
      <div className="flex animate-marquee gap-8 w-max">
        {doubled.map((p, i) => (
          <div
            key={`${p.provider}-${i}`}
            className="flex items-center gap-3 px-6 py-3 bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/5 rounded-2xl shadow-sm shrink-0 hover:border-[#007BFF]/30 transition-colors"
          >
            <img src={p.logo} alt={p.provider} className="h-6 w-auto object-contain" referrerPolicy="no-referrer" loading="lazy" />
            <span className="text-xs font-bold text-gray-600 dark:text-gray-400 whitespace-nowrap">{p.provider}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Category Pills ───────────────────────────────────────────────────────────
const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'Generative AI': <Sparkles size={13} />,
  'Core ML': <Brain size={13} />,
  'NLP': <Zap size={13} />,
  'MLOps': <Target size={13} />,
  'AI Ethics': <ShieldCheck size={13} />,
  'Cloud AI': <Globe size={13} />,
  'Data Science': <TrendingUp size={13} />,
  'Computer Vision': <Star size={13} />,
};

function CategoryPills({ active, onChange }: { active: string; onChange: (c: string) => void }) {
  const allCategories = ['All', ...categories];
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 mb-6 scrollbar-hide" style={{ scrollbarWidth: 'none' }}>
      {allCategories.map(cat => (
        <button
          key={cat}
          onClick={() => onChange(cat)}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 border ${
            active === cat
              ? 'bg-[#007BFF] text-white border-[#007BFF] shadow-lg shadow-blue-200 dark:shadow-blue-900/30'
              : 'bg-white dark:bg-[#1A1A1A] border-black/10 dark:border-white/10 text-gray-600 dark:text-gray-400 hover:border-[#007BFF]/40 hover:text-[#007BFF]'
          }`}
        >
          {CATEGORY_ICONS[cat]}
          {cat}
        </button>
      ))}
    </div>
  );
}

// ─── Loading Skeleton ─────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-3xl p-6 animate-pulse space-y-4">
      <div className="flex justify-between items-start">
        <div className="h-14 w-14 rounded-2xl bg-black/5 dark:bg-white/5" />
        <div className="flex gap-2">
          <div className="h-5 w-16 rounded-full bg-black/5 dark:bg-white/5" />
          <div className="h-5 w-10 rounded-full bg-black/5 dark:bg-white/5" />
        </div>
      </div>
      <div className="h-6 w-3/4 rounded-xl bg-black/5 dark:bg-white/5" />
      <div className="h-4 w-full rounded-lg bg-black/5 dark:bg-white/5" />
      <div className="h-4 w-5/6 rounded-lg bg-black/5 dark:bg-white/5" />
      <div className="flex gap-2 pt-1">
        <div className="h-5 w-14 rounded-md bg-black/5 dark:bg-white/5" />
        <div className="h-5 w-14 rounded-md bg-black/5 dark:bg-white/5" />
      </div>
      <div className="pt-3 border-t border-black/5 dark:border-white/5 flex justify-between">
        <div className="h-4 w-16 rounded-md bg-black/5 dark:bg-white/5" />
        <div className="h-4 w-20 rounded-md bg-black/5 dark:bg-white/5" />
      </div>
    </div>
  );
}

// ─── Mission Strip ────────────────────────────────────────────────────────────
function MissionStrip() {
  const pillars = [
    { icon: <Heart size={18} fill="currentColor" className="text-rose-500" />, title: 'Free Forever', desc: 'Every certification listed costs nothing to access' },
    { icon: <Brain size={18} className="text-purple-500" />, title: 'AI-Powered', desc: 'Personalized paths generated by advanced AI' },
    { icon: <Globe size={18} className="text-emerald-500" />, title: 'Global Access', desc: 'Open to learners in every country worldwide' },
    { icon: <ShieldCheck size={18} className="text-[#007BFF]" />, title: 'Expert Curated', desc: 'Vetted from the world\'s leading AI institutions' },
  ];
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-14">
      {pillars.map((p, i) => (
        <motion.div
          key={p.title}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 + i * 0.08 }}
          className="flex flex-col gap-2 p-5 bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/5 rounded-2xl"
        >
          <div className="w-9 h-9 rounded-xl bg-black/5 dark:bg-white/5 flex items-center justify-center">{p.icon}</div>
          <div className="font-bold text-sm dark:text-white">{p.title}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{p.desc}</div>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    level: 'All',
    provider: 'All',
    category: 'All',
    durationCategory: 'All',
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSection, setActiveSection] = useState<'all' | 'foundational' | 'advanced' | 'providers' | 'impact' | 'mypath'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  // Progress tracking
  const [progress, setProgress] = useState<Record<string, ProgressStatus>>({});
  // Star ratings
  const [ratings, setRatings] = useState<Record<string, number>>({});
  // Compare
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  // Newsletter
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterDone, setNewsletterDone] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ai-badges-theme');
      if (saved) return saved as 'light' | 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  // API state
  const [apiCerts, setApiCerts] = useState<Certification[] | null>(null);
  const [apiTotal, setApiTotal] = useState<number>(0);
  const [apiPage, setApiPage] = useState<number>(1);
  const [apiTotalPages, setApiTotalPages] = useState<number>(1);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiAvailable, setApiAvailable] = useState(false);

  // AI features state
  const [showLearningPath, setShowLearningPath] = useState(false);
  const [semanticSearch, setSemanticSearch] = useState(false);
  const [semanticResults, setSemanticResults] = useState<Certification[] | null>(null);
  const [semanticLoading, setSemanticLoading] = useState(false);

  // Toast helpers
  const addToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);
  const removeToast = useCallback((id: string) => setToasts(prev => prev.filter(t => t.id !== id)), []);

  useEffect(() => { isApiAvailable().then(setApiAvailable); }, []);

  useEffect(() => {
    if (!apiAvailable) return;
    if (['providers', 'impact', 'mypath'].includes(activeSection)) return;
    if (semanticSearch && filters.search) return;

    const params: Record<string, any> = { page: apiPage, limit: 12 };
    if (filters.search) params.search = filters.search;
    if (filters.level !== 'All') params.level = filters.level;
    if (filters.provider !== 'All') params.provider = filters.provider;
    if (filters.category !== 'All') params.category = filters.category;
    if (activeSection === 'foundational') params.level = 'Foundational';
    if (activeSection === 'advanced') params.level = 'Advanced';

    setApiLoading(true);
    api.certifications.getAll(params)
      .then((res: CertificationResponse) => {
        setApiCerts(res.data);
        setApiTotal(res.total);
        setApiTotalPages(res.totalPages);
      })
      .catch(() => setApiCerts(null))
      .finally(() => setApiLoading(false));
  }, [apiAvailable, apiPage, filters, activeSection, semanticSearch]);

  useEffect(() => {
    if (!semanticSearch || !filters.search || !apiAvailable) { setSemanticResults(null); return; }
    const timer = setTimeout(() => {
      setSemanticLoading(true);
      api.certifications.semanticSearch(filters.search)
        .then(setSemanticResults)
        .catch(() => setSemanticResults(null))
        .finally(() => setSemanticLoading(false));
    }, 500);
    return () => clearTimeout(timer);
  }, [filters.search, semanticSearch, apiAvailable]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: searchTerm }));
      setVisibleCount(12);
      setApiPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('ai-badges-theme', theme);
  }, [theme]);

  useEffect(() => {
    const saved = localStorage.getItem('ai-badges-bookmarks');
    if (saved) { try { setBookmarks(JSON.parse(saved)); } catch {} }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('ai-badges-progress');
    if (saved) { try { setProgress(JSON.parse(saved)); } catch {} }
    const savedR = localStorage.getItem('ai-badges-ratings');
    if (savedR) { try { setRatings(JSON.parse(savedR)); } catch {} }
  }, []);

  const toggleBookmark = useCallback((id: string) => {
    setBookmarks(prev => {
      const next = prev.includes(id) ? prev.filter(b => b !== id) : [...prev, id];
      localStorage.setItem('ai-badges-bookmarks', JSON.stringify(next));
      addToast(prev.includes(id) ? 'Removed from saved' : 'Saved to bookmarks', 'bookmark');
      return next;
    });
  }, [addToast]);

  const handleProgressChange = useCallback((id: string, status: ProgressStatus) => {
    setProgress(prev => {
      const next = { ...prev, [id]: status };
      if (status === 'none') delete next[id];
      localStorage.setItem('ai-badges-progress', JSON.stringify(next));
      return next;
    });
    const label = status === 'in-progress' ? 'Marked as In Progress' : status === 'completed' ? '🎉 Marked as Completed!' : 'Progress reset';
    addToast(label, status === 'completed' ? 'success' : 'info');
  }, [addToast]);

  const handleRating = useCallback((id: string, stars: number) => {
    setRatings(prev => {
      const next = { ...prev, [id]: stars };
      localStorage.setItem('ai-badges-ratings', JSON.stringify(next));
      return next;
    });
    if (stars > 0) addToast(`Rated ${stars} star${stars > 1 ? 's' : ''}`, 'success');
  }, [addToast]);

  const handleCompareToggle = useCallback((id: string) => {
    setCompareIds(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= 3) { addToast('Maximum 3 certifications to compare', 'info'); return prev; }
      return [...prev, id];
    });
  }, [addToast]);

  const copyToClipboard = useCallback((id: string, link: string) => {
    navigator.clipboard.writeText(link);
    setCopiedId(id);
    addToast('Link copied to clipboard', 'success');
    setTimeout(() => setCopiedId(null), 2000);
  }, [addToast]);

  const shareOnTwitter = useCallback((title: string, link: string) => {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out this AI certification: ${title}`)}&url=${encodeURIComponent(link)}`, '_blank');
  }, []);

  const shareOnLinkedIn = useCallback((link: string) => {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`, '_blank');
  }, []);

  const filteredCerts = useMemo(() => {
    if (semanticSearch && semanticResults !== null) return semanticResults;
    if (apiAvailable && apiCerts !== null && !apiLoading) return apiCerts;

    let base = staticCertifications;
    if (activeSection === 'foundational') base = base.filter(c => c.level === 'Foundational');
    else if (activeSection === 'advanced') base = base.filter(c => c.level === 'Advanced');

    const q = filters.search.toLowerCase();
    return base.filter(cert => {
      const matchesSearch = !q || cert.title.toLowerCase().includes(q) || cert.provider.toLowerCase().includes(q) || cert.description.toLowerCase().includes(q);
      const matchesLevel = filters.level === 'All' || cert.level === filters.level;
      const matchesProvider = filters.provider === 'All' || cert.provider === filters.provider;
      const matchesCategory = filters.category === 'All' || cert.category === filters.category;
      const matchesDur = filters.durationCategory === 'All' ||
        (filters.durationCategory === 'Short' && cert.durationHours < 5) ||
        (filters.durationCategory === 'Medium' && cert.durationHours >= 5 && cert.durationHours <= 20) ||
        (filters.durationCategory === 'Long' && cert.durationHours > 20);
      return matchesSearch && matchesLevel && matchesProvider && matchesCategory && matchesDur;
    });
  }, [filters, activeSection, apiCerts, apiAvailable, apiLoading, semanticSearch, semanticResults]);

  const totalCount = apiAvailable && apiCerts !== null ? apiTotal : filteredCerts.length;
  const isApiPaginated = apiAvailable && apiCerts !== null && !semanticSearch;
  const displayedCerts = isApiPaginated ? filteredCerts : filteredCerts.slice(0, visibleCount);

  const providerStats = useMemo(() => {
    const counts = staticCertifications.reduce((acc, cert) => {
      acc[cert.provider] = (acc[cert.provider] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    return providers.map(p => ({ name: p, count: counts[p] || 0, logo: staticCertifications.find(c => c.provider === p)?.logo }));
  }, []);

  const resetFilters = () => {
    setSearchTerm('');
    setFilters({ search: '', level: 'All', provider: 'All', category: 'All', durationCategory: 'All' });
    setVisibleCount(12);
    setApiPage(1);
    setSemanticSearch(false);
    setSemanticResults(null);
  };

  const hasActiveFilters = filters.level !== 'All' || filters.provider !== 'All' || filters.category !== 'All' || filters.durationCategory !== 'All' || filters.search !== '';

  return (
    <LazyMotion features={domMax}>
      <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0A0A0A] text-[#1A1A1A] dark:text-[#F8F9FA] font-sans selection:bg-blue-100 selection:text-blue-900 transition-colors duration-300">

        {/* ── Header ─────────────────────────────────────────── */}
        <header className="sticky top-0 z-50 bg-white/80 dark:bg-[#0A0A0A]/80 backdrop-blur-xl border-b border-black/5 dark:border-white/5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-20">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-[#007BFF] to-purple-600 rounded-xl flex items-center justify-center text-white font-black text-lg shadow-lg shadow-blue-200 dark:shadow-blue-900/30">
                  AI
                </div>
                <div className="flex flex-col leading-none">
                  <span className="text-lg font-black tracking-tight text-black dark:text-white">AI FOR GOOD INITIATIVES</span>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#007BFF] mt-0.5">Badge Directory</span>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setShowLearningPath(true)}
                  className="hidden sm:flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#007BFF] to-purple-600 text-white rounded-full text-sm font-bold shadow-lg shadow-blue-200/60 dark:shadow-blue-900/30 hover:opacity-90 transition-all"
                >
                  <Wand2 size={15} />
                  AI Learning Path
                </motion.button>

                <button
                  onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                  className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-full transition-colors text-gray-500 dark:text-gray-400"
                  aria-label="Toggle theme"
                >
                  {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
                </button>
                <a
                  href="https://www.linkedin.com/company/ai-for-good-initiatives/"
                  target="_blank" rel="noopener noreferrer"
                  className="p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-gray-500 hover:text-[#0077B5] rounded-full transition-all"
                  aria-label="Follow on LinkedIn"
                >
                  <Linkedin size={20} />
                </a>
                <button
                  onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
                  className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-full transition-colors hidden sm:block text-gray-500 dark:text-gray-400"
                  aria-label="Toggle view"
                >
                  {viewMode === 'grid' ? <List size={20} /> : <LayoutGrid size={20} />}
                </button>
                <button
                  className="flex items-center gap-2 px-3 py-1.5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 rounded-full transition-colors text-sm font-semibold"
                  aria-label={`${bookmarks.length} saved`}
                >
                  <BookmarkCheck size={16} className="text-[#007BFF]" />
                  <span className="dark:text-gray-300">{bookmarks.length}</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

          {/* ── Hero ───────────────────────────────────────────── */}
          <div className="relative mb-12 overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#007BFF] via-[#0056b3] to-purple-700 p-10 sm:p-16 shadow-2xl shadow-blue-500/20">
            {/* Background decoration */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="absolute -top-20 -right-20 w-96 h-96 rounded-full bg-white/5 blur-3xl" />
              <div className="absolute -bottom-20 -left-10 w-80 h-80 rounded-full bg-purple-500/20 blur-3xl" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full opacity-5"
                style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }}
              />
            </div>

            <div className="relative z-10 max-w-3xl">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/15 backdrop-blur-sm text-white rounded-full text-xs font-bold uppercase tracking-wider mb-5 border border-white/20"
              >
                <Heart size={11} fill="currentColor" />
                AI For Good Initiatives — Badge Directory
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 }}
                className="text-4xl sm:text-6xl font-black mb-5 text-white leading-[1.05] tracking-tight"
              >
                Master the Future with{' '}
                <span className="text-yellow-300">Free AI Certifications</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14 }}
                className="text-lg text-blue-100 max-w-2xl leading-relaxed mb-8 font-medium"
              >
                The world's most comprehensive directory of free AI badges and professional learning paths — curated from Google, Microsoft, IBM, AWS, and more.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="flex flex-wrap gap-3"
              >
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setActiveSection('all')}
                  className="flex items-center gap-2 px-6 py-3.5 bg-white text-[#007BFF] rounded-full font-black text-sm shadow-xl hover:bg-blue-50 transition-colors"
                >
                  Browse Certifications
                  <ArrowRight size={16} />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setShowLearningPath(true)}
                  className="flex items-center gap-2 px-6 py-3.5 bg-white/15 backdrop-blur-sm text-white border border-white/25 rounded-full font-bold text-sm hover:bg-white/25 transition-colors"
                >
                  <Wand2 size={15} />
                  Generate My Path
                </motion.button>
              </motion.div>
            </div>
          </div>

          {/* ── Stats Bar ──────────────────────────────────────── */}
          <StatsBar total={apiAvailable ? apiTotal : staticCertifications.length} />

          {/* ── Mission Pillars ────────────────────────────────── */}
          <MissionStrip />

          {/* ── Provider Marquee ───────────────────────────────── */}
          <ProviderMarquee />

          {/* ── Nav Tabs ───────────────────────────────────────── */}
          <div className="flex flex-wrap items-center gap-2 mb-8 p-1.5 bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/5 rounded-3xl shadow-sm w-fit">
            {([
              { key: 'all', label: 'All Certifications', icon: <Layers size={16} /> },
              { key: 'foundational', label: 'Foundational', icon: <Zap size={16} /> },
              { key: 'advanced', label: 'Advanced Paths', icon: <TrendingUp size={16} /> },
              { key: 'providers', label: 'Providers', icon: <ShieldCheck size={16} /> },
              { key: 'impact', label: 'Impact', icon: <BarChart2 size={16} /> },
              { key: 'mypath', label: 'My Journey', icon: <Trophy size={16} />, badge: Object.keys(progress).length || undefined },
            ] as const).map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveSection(tab.key)}
                className={`relative flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-bold transition-all ${
                  activeSection === tab.key
                    ? 'bg-[#007BFF] text-white shadow-lg shadow-blue-200 dark:shadow-blue-900/20'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {tab.icon}
                {tab.label}
                {'badge' in tab && tab.badge ? (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] font-black flex items-center justify-center">{tab.badge}</span>
                ) : null}
              </button>
            ))}
          </div>

          {/* ── Sections ───────────────────────────────────────── */}
          <AnimatePresence mode="wait">
            {activeSection !== 'providers' ? (
              <motion.div
                key="certs-section"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {/* Search + Filter Bar */}
                <div className="flex flex-col md:flex-row gap-4 mb-5">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder={semanticSearch ? 'Describe what you want to learn (AI-powered)…' : 'Search certifications, providers, topics…'}
                      className="w-full pl-11 pr-16 py-3.5 bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#007BFF]/20 focus:border-[#007BFF] transition-all shadow-sm dark:text-white dark:placeholder-gray-500 text-sm"
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                    />
                    {apiAvailable && (
                      <button
                        onClick={() => { setSemanticSearch(v => !v); setSemanticResults(null); }}
                        className={`absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wide transition-all ${
                          semanticSearch
                            ? 'bg-gradient-to-r from-[#007BFF] to-purple-600 text-white shadow-md'
                            : 'bg-black/5 dark:bg-white/10 text-gray-500 dark:text-gray-400 hover:bg-black/10'
                        }`}
                      >
                        <Sparkles size={10} />
                        AI
                      </button>
                    )}
                    {searchTerm && (
                      <button onClick={() => setSearchTerm('')} className="absolute right-20 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-gray-600 transition-colors">
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => setShowFilters(!showFilters)}
                    className={`flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl font-semibold transition-all text-sm relative ${
                      showFilters ? 'bg-[#007BFF] text-white shadow-lg' : 'bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:bg-black/5'
                    }`}
                  >
                    <Filter size={17} />
                    Filters
                    {hasActiveFilters && !showFilters && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#007BFF] border-2 border-white dark:border-[#0A0A0A]" />
                    )}
                    <ChevronDown size={15} className={`transition-transform ${showFilters ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                {/* Category Pills */}
                {activeSection !== 'advanced' && (
                  <CategoryPills
                    active={filters.category}
                    onChange={cat => { setFilters(f => ({ ...f, category: cat })); setApiPage(1); }}
                  />
                )}

                {/* Expanded Filters */}
                <AnimatePresence>
                  {showFilters && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden mb-6"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-6 bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-3xl shadow-sm">
                        {[
                          { id: 'level-filter', label: 'Level', value: filters.level, options: [['All', 'All Levels'], ...levels.map(l => [l, l])], key: 'level' },
                          { id: 'provider-filter', label: 'Provider', value: filters.provider, options: [['All', 'All Providers'], ...providers.map(p => [p, p])], key: 'provider' },
                          { id: 'duration-filter', label: 'Duration', value: filters.durationCategory, options: [['All', 'Any Duration'], ['Short', 'Short (<5h)'], ['Medium', 'Medium (5-20h)'], ['Long', 'Long (>20h)']], key: 'durationCategory' },
                        ].map(f => (
                          <div key={f.id} className="space-y-2">
                            <label htmlFor={f.id} className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">{f.label}</label>
                            <select
                              id={f.id}
                              className="w-full p-2.5 bg-[#F8F9FA] dark:bg-[#0A0A0A] border border-black/5 dark:border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white text-sm"
                              value={f.value}
                              onChange={e => setFilters(prev => ({ ...prev, [f.key]: e.target.value as any }))}
                            >
                              {f.options.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
                            </select>
                          </div>
                        ))}
                        <div className="flex items-end">
                          <button onClick={resetFilters} className="w-full py-2.5 text-sm text-gray-500 dark:text-gray-400 hover:text-[#007BFF] font-semibold transition-colors border border-dashed border-black/10 dark:border-white/10 rounded-xl hover:border-[#007BFF]/40">
                            Reset all
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Results Info */}
                <div className="flex justify-between items-center mb-6">
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                    {activeSection === 'advanced' ? (
                      <span className="flex items-center gap-2"><Route size={15} className="text-[#007BFF]" />Curated Advanced Learning Paths</span>
                    ) : semanticLoading ? (
                      <span className="flex items-center gap-2"><Sparkles size={13} className="text-[#007BFF] animate-pulse" />Searching with AI…</span>
                    ) : semanticSearch && semanticResults !== null ? (
                      <span className="flex items-center gap-2"><Sparkles size={13} className="text-[#007BFF]" /><b className="text-black dark:text-white">{semanticResults.length}</b> AI-matched results</span>
                    ) : (
                      <>Showing <b className="text-black dark:text-white mx-1">{isApiPaginated ? `${filteredCerts.length} of ${totalCount}` : filteredCerts.length}</b> certifications{apiAvailable && <span className="ml-2 text-[10px] font-black text-emerald-500 uppercase tracking-wide">• Live</span>}</>
                    )}
                  </p>
                  {hasActiveFilters && (
                    <button onClick={resetFilters} className="flex items-center gap-1.5 text-xs font-bold text-[#007BFF] hover:underline">
                      <X size={12} /> Clear filters
                    </button>
                  )}
                </div>

                {/* Advanced Paths */}
                {activeSection === 'advanced' && filters.search === '' && (
                  <div className="mb-12 space-y-12">
                    {Array.from(new Set(filteredCerts.map(c => c.category))).map(category => (
                      <div key={category}>
                        <div className="flex items-center gap-4 mb-8">
                          <div className="h-px flex-1 bg-black/5 dark:bg-white/5" />
                          <h4 className="text-sm font-black uppercase tracking-widest text-gray-400 dark:text-gray-500 px-4">{category} Path</h4>
                          <div className="h-px flex-1 bg-black/5 dark:bg-white/5" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {filteredCerts.filter(c => c.category === category).map((cert, idx) => (
                            <motion.div
                              key={`path-${cert.id}`}
                              initial={{ opacity: 0, x: -16 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.08 }}
                              className="relative"
                            >
                              {idx < filteredCerts.filter(c => c.category === category).length - 1 && (
                                <div className="hidden lg:block absolute top-1/2 -right-6 w-6 h-px bg-blue-200 dark:bg-blue-900/30 z-0" />
                              )}
                              <div className="relative z-10 bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-3xl p-6 hover:border-[#007BFF]/40 hover:shadow-lg hover:shadow-blue-500/5 transition-all group">
                                <div className="flex items-center gap-3 mb-4">
                                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#007BFF] to-purple-600 flex items-center justify-center text-white font-black text-xs shadow-md">
                                    {idx + 1}
                                  </div>
                                  <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">{cert.provider}</span>
                                </div>
                                <h5 className="font-bold mb-2 group-hover:text-[#007BFF] transition-colors dark:text-white line-clamp-2">{cert.title}</h5>
                                <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-4">{cert.description}</p>
                                <a href={cert.link} target="_blank" rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#007BFF] hover:gap-2.5 transition-all">
                                  Start Module <ExternalLink size={13} />
                                </a>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Featured Section */}
                {activeSection === 'all' && !filters.search && filters.level === 'All' && filters.provider === 'All' && filters.category === 'All' && (
                  <div className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-[#007BFF] rounded-xl">
                        <Star size={20} fill="currentColor" />
                      </div>
                      <div>
                        <h3 className="text-xl font-black dark:text-white">Featured Badges</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Hand-picked certifications to kickstart your AI journey</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {staticCertifications.filter(c => c.trending).slice(0, 2).map((cert, fi) => (
                        <motion.div
                          key={`featured-${cert.id}`}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: fi * 0.1 }}
                          whileHover={{ scale: 1.015 }}
                          className="relative overflow-hidden bg-gradient-to-br from-[#007BFF] to-[#0056b3] p-8 rounded-[2.5rem] text-white shadow-xl shadow-blue-500/20"
                        >
                          <div className="absolute top-0 right-0 p-6 opacity-10"><Award size={100} /></div>
                          <div className="relative z-10">
                            <div className="flex items-center gap-3 mb-4">
                              <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-black uppercase tracking-widest">⭐ Featured</span>
                              <span className="px-3 py-1 bg-emerald-400 text-emerald-950 rounded-full text-[10px] font-black uppercase tracking-widest">Free</span>
                              <div className="ml-auto flex items-center gap-1.5">
                                <button onClick={() => shareOnTwitter(cert.title, cert.link)} className="p-2 rounded-full text-white/60 hover:text-white hover:bg-white/20 transition-colors"><Twitter size={16} /></button>
                                <button onClick={() => shareOnLinkedIn(cert.link)} className="p-2 rounded-full text-white/60 hover:text-white hover:bg-white/20 transition-colors"><Linkedin size={16} /></button>
                                <button onClick={() => copyToClipboard(cert.id, cert.link)} className="p-2 rounded-full text-white/60 hover:text-white hover:bg-white/20 transition-colors">{copiedId === cert.id ? <Check size={16} /> : <LinkIcon size={16} />}</button>
                                <button onClick={() => toggleBookmark(cert.id)} className="p-2 rounded-full text-white/60 hover:text-white hover:bg-white/20 transition-colors">{bookmarks.includes(cert.id) ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}</button>
                              </div>
                            </div>
                            <h4 className="text-2xl font-black mb-3 leading-tight line-clamp-2">{cert.title}</h4>
                            <p className="text-blue-100 mb-6 line-clamp-2 text-sm font-medium">{cert.description}</p>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4 text-xs font-bold">
                                <span className="flex items-center gap-1.5"><Clock size={13} /> {cert.duration}</span>
                                <span className="flex items-center gap-1.5"><Award size={13} /> {cert.provider}</span>
                              </div>
                              <a href={cert.link} target="_blank" rel="noopener noreferrer"
                                className="px-5 py-2.5 bg-white text-[#007BFF] rounded-xl text-sm font-black hover:bg-blue-50 transition-colors shadow-lg">
                                Get Started →
                              </a>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Grid / List */}
                {(activeSection !== 'advanced' || filters.search !== '') && (
                  <>
                    {(apiLoading || semanticLoading) && (
                      <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6' : 'flex flex-col gap-4'}>
                        {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
                      </div>
                    )}

                    {!apiLoading && !semanticLoading && displayedCerts.length > 0 ? (
                      <div className="space-y-8">
                        <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6' : 'flex flex-col gap-4'}>
                          {displayedCerts.map(cert => (
                            <CertificationCard
                              key={cert.id}
                              cert={cert}
                              viewMode={viewMode}
                              bookmarks={bookmarks}
                              toggleBookmark={toggleBookmark}
                              shareOnTwitter={shareOnTwitter}
                              shareOnLinkedIn={shareOnLinkedIn}
                              copyToClipboard={copyToClipboard}
                              copiedId={copiedId}
                              progress={progress[cert.id] || 'none'}
                              onProgressChange={handleProgressChange}
                              rating={ratings[cert.id] || 0}
                              onRating={handleRating}
                              isComparing={compareIds.includes(cert.id)}
                              onCompareToggle={handleCompareToggle}
                              compareDisabled={compareIds.length >= 3}
                            />
                          ))}
                        </div>

                        {isApiPaginated && apiTotalPages > 1 ? (
                          <div className="flex items-center justify-center gap-3 pt-8">
                            <button onClick={() => setApiPage(p => Math.max(1, p - 1))} disabled={apiPage <= 1}
                              className="px-5 py-2.5 bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-2xl font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#007BFF] hover:text-[#007BFF] transition-all text-sm">
                              ← Prev
                            </button>
                            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 min-w-[90px] text-center bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-2xl px-4 py-2.5">
                              {apiPage} / {apiTotalPages}
                            </span>
                            <button onClick={() => setApiPage(p => Math.min(apiTotalPages, p + 1))} disabled={apiPage >= apiTotalPages}
                              className="px-5 py-2.5 bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-2xl font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#007BFF] hover:text-[#007BFF] transition-all text-sm">
                              Next →
                            </button>
                          </div>
                        ) : !isApiPaginated && visibleCount < filteredCerts.length ? (
                          <div className="flex justify-center pt-8">
                            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}
                              onClick={() => setVisibleCount(p => p + 12)}
                              className="flex items-center gap-2 px-8 py-4 bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-2xl font-bold hover:border-[#007BFF] hover:text-[#007BFF] transition-all shadow-sm text-sm group">
                              Load More Certifications
                              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                            </motion.button>
                          </div>
                        ) : null}
                      </div>
                    ) : !apiLoading && !semanticLoading && displayedCerts.length === 0 ? (
                      <div className="text-center py-24 bg-white dark:bg-[#1A1A1A] border border-dashed border-black/10 dark:border-white/10 rounded-3xl">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-black/5 dark:bg-white/5 rounded-2xl mb-4">
                          <Search size={28} className="text-black/20 dark:text-white/20" />
                        </div>
                        <h3 className="text-lg font-bold mb-2 dark:text-white">No certifications found</h3>
                        <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">Try adjusting your filters or search query.</p>
                        <button onClick={resetFilters}
                          className="px-6 py-2.5 bg-[#007BFF] text-white rounded-full font-bold hover:opacity-90 transition-opacity text-sm">
                          Clear all filters
                        </button>
                      </div>
                    ) : null}
                  </>
                )}
              </motion.div>
            ) : (
              /* ── Providers Section ───────────────────────────── */
              <motion.div
                key="providers-section"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {providerStats.map((provider, i) => (
                  <motion.button
                    key={provider.name}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.07 }}
                    whileHover={{ y: -4 }}
                    onClick={() => { setFilters(f => ({ ...f, provider: provider.name })); setActiveSection('all'); }}
                    className="group p-8 bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-[2.5rem] text-left transition-all hover:shadow-2xl hover:shadow-blue-500/10 hover:border-[#007BFF]/20 flex flex-col items-center text-center"
                  >
                    <div className="w-24 h-24 mb-6 p-4 bg-white dark:bg-white/5 border border-black/5 dark:border-white/10 rounded-3xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-500">
                      {provider.logo
                        ? <img src={provider.logo} alt={provider.name} className="max-h-12 w-auto object-contain" referrerPolicy="no-referrer" />
                        : <Award size={40} className="text-[#007BFF]" />
                      }
                    </div>
                    <h3 className="text-xl font-black mb-1 dark:text-white group-hover:text-[#007BFF] transition-colors">{provider.name}</h3>
                    <p className="text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-widest mb-5">{provider.count} Certifications</p>
                    <div className="flex items-center gap-1.5 text-[#007BFF] font-bold text-sm opacity-0 group-hover:opacity-100 transition-all translate-y-1 group-hover:translate-y-0">
                      Browse All <ChevronRight size={15} />
                    </div>
                  </motion.button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Impact Dashboard */}
          <AnimatePresence>
            {activeSection === 'impact' && (
              <motion.div key="impact" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-[#007BFF] rounded-xl"><BarChart2 size={22} /></div>
                  <div>
                    <h2 className="text-2xl font-black dark:text-white">Impact Dashboard</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Real-time metrics on our AI education mission</p>
                  </div>
                </div>
                <ImpactDashboard />
              </motion.div>
            )}
          </AnimatePresence>

          {/* My Journey / Progress */}
          <AnimatePresence>
            {activeSection === 'mypath' && (
              <motion.div key="mypath" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 rounded-xl"><Trophy size={22} /></div>
                  <div>
                    <h2 className="text-2xl font-black dark:text-white">My Learning Journey</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Track your progress across all certifications</p>
                  </div>
                </div>
                <ProgressDashboard
                  certifications={staticCertifications}
                  progress={progress}
                  onStatusChange={handleProgressChange}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Newsletter Strip */}
          {activeSection === 'all' && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className="mt-20 bg-gradient-to-r from-[#007BFF]/10 to-purple-600/10 dark:from-[#007BFF]/5 dark:to-purple-600/5 border border-[#007BFF]/20 rounded-3xl p-8 sm:p-10 text-center">
              <div className="text-3xl mb-3">📬</div>
              <h3 className="text-xl font-black dark:text-white mb-2">Stay Ahead of AI</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">Get weekly updates on new certifications, AI trends, and learning resources — straight to your inbox.</p>
              {newsletterDone ? (
                <div className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-2xl font-bold text-sm">
                  <Check size={16} /> You're subscribed! Welcome aboard 🎉
                </div>
              ) : (
                <form
                  onSubmit={e => { e.preventDefault(); if (newsletterEmail.includes('@')) { setNewsletterDone(true); addToast('Subscribed! Welcome aboard 🎉', 'success'); } }}
                  className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
                >
                  <input
                    type="email"
                    value={newsletterEmail}
                    onChange={e => setNewsletterEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                    className="flex-1 px-4 py-3 bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007BFF]/20 focus:border-[#007BFF] dark:text-white"
                  />
                  <button type="submit"
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-[#007BFF] text-white rounded-2xl font-bold text-sm hover:opacity-90 transition-opacity shadow-lg shadow-blue-200 dark:shadow-blue-900/30 whitespace-nowrap">
                    <Mail size={15} /> Subscribe
                  </button>
                </form>
              )}
            </motion.div>
          )}
        </main>

        {/* ── Footer ─────────────────────────────────────────── */}
        <footer className="bg-white dark:bg-[#0A0A0A] border-t border-black/5 dark:border-white/5 py-16 mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-[#007BFF] to-purple-600 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-lg">AI</div>
                  <div>
                    <div className="font-black tracking-tight text-base leading-none dark:text-white uppercase">AI FOR GOOD INITIATIVES</div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-[#007BFF] mt-0.5">Badge Directory</div>
                  </div>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed italic">
                  "Unleashing AI's full potential to transform how we learn, connect, and create the future together."
                </p>
                <a href="https://www.linkedin.com/company/ai-for-good-initiatives/" target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077B5] text-white rounded-xl text-sm font-bold hover:bg-[#006396] transition-all shadow-md">
                  <Linkedin size={15} /> Follow on LinkedIn
                </a>
              </div>

              <div>
                <h4 className="font-black text-xs uppercase tracking-wider mb-5 text-gray-500 dark:text-gray-400">Explore</h4>
                <ul className="space-y-3 text-sm text-gray-600 dark:text-gray-300 font-medium">
                  {[
                    ['all', 'All Certifications'],
                    ['foundational', 'Foundational Badges'],
                    ['advanced', 'Advanced AI Paths'],
                    ['providers', 'Provider Directory'],
                  ].map(([key, label]) => (
                    <li key={key}>
                      <button onClick={() => setActiveSection(key as any)} className="hover:text-[#007BFF] transition-colors flex items-center gap-1.5 group">
                        <ChevronRight size={13} className="opacity-0 group-hover:opacity-100 -ml-5 transition-all group-hover:ml-0 text-[#007BFF]" />
                        {label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-black text-xs uppercase tracking-wider mb-5 text-gray-500 dark:text-gray-400">AI Tools</h4>
                <ul className="space-y-3 text-sm text-gray-600 dark:text-gray-300 font-medium">
                  <li><button onClick={() => setShowLearningPath(true)} className="hover:text-[#007BFF] transition-colors flex items-center gap-2"><Wand2 size={13} /> AI Learning Path Generator</button></li>
                  <li><span className="flex items-center gap-2"><Sparkles size={13} /> AI-Powered Search</span></li>
                  <li><span className="flex items-center gap-2"><Brain size={13} /> Chat Advisor</span></li>
                </ul>
              </div>
            </div>

            <div className="pt-8 border-t border-black/5 dark:border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="space-y-1 text-center sm:text-left">
                <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">
                  © 2026 AI For Good Initiatives. Empowering the future through accessible AI education.
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-bold flex items-center justify-center sm:justify-start gap-1.5">
                  Prototype by
                  <a href="https://www.linkedin.com/in/akhilmakol/" target="_blank" rel="noopener noreferrer"
                    className="text-[#007BFF] hover:underline flex items-center gap-1">
                    Akhil Makol <Linkedin size={11} />
                  </a>
                </p>
              </div>
              <div className="flex items-center gap-4">
                <a href="#" className="text-gray-400 hover:text-[#007BFF] transition-colors"><Globe size={17} /></a>
                <a href="#" className="text-gray-400 hover:text-[#007BFF] transition-colors"><Info size={17} /></a>
              </div>
            </div>
          </div>
        </footer>

        {/* ── Modals & Overlays ──────────────────────────────── */}
        <AILearningPath isOpen={showLearningPath} onClose={() => setShowLearningPath(false)} />
        <AIChat />
        <Toast toasts={toasts} removeToast={removeToast} />

        {/* ── Floating Compare Bar ───────────────────────────── */}
        <AnimatePresence>
          {compareIds.length > 0 && (
            <motion.div
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: 'spring', damping: 24, stiffness: 300 }}
              className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-5 py-3 bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-2xl shadow-2xl shadow-black/10"
            >
              <GitCompare size={16} className="text-[#007BFF]" />
              <span className="text-sm font-bold dark:text-white">{compareIds.length} selected</span>
              <div className="flex gap-1">
                {compareIds.map(id => {
                  const cert = staticCertifications.find(c => c.id === id) || (apiCerts || []).find(c => c.id === id);
                  return cert ? (
                    <div key={id} className="flex items-center gap-1 px-2 py-1 bg-black/5 dark:bg-white/5 rounded-lg text-xs font-medium dark:text-gray-300 max-w-[120px]">
                      <span className="truncate">{cert.provider}</span>
                      <button onClick={() => handleCompareToggle(id)} className="text-gray-400 hover:text-gray-600 shrink-0"><X size={10} /></button>
                    </div>
                  ) : null;
                })}
              </div>
              <button
                onClick={() => setShowCompare(true)}
                disabled={compareIds.length < 2}
                className="px-4 py-1.5 bg-[#007BFF] text-white rounded-xl text-xs font-black disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
              >
                Compare {compareIds.length >= 2 ? '→' : `(need ${2 - compareIds.length} more)`}
              </button>
              <button onClick={() => setCompareIds([])} className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-gray-400"><X size={14} /></button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Compare Modal ──────────────────────────────────── */}
        {showCompare && compareIds.length >= 2 && (
          <CompareModal
            certs={[...staticCertifications, ...(apiCerts || [])].filter((c, i, arr) => compareIds.includes(c.id) && arr.findIndex(x => x.id === c.id) === i)}
            onClose={() => setShowCompare(false)}
            onRemove={id => { handleCompareToggle(id); if (compareIds.length <= 2) setShowCompare(false); }}
          />
        )}
      </div>
    </LazyMotion>
  );
}
