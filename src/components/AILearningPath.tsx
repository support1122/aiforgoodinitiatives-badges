/**
 * AILearningPath — full-featured multi-step AI learning path wizard
 */

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  X, Sparkles, Loader2, ExternalLink, Clock,
  ChevronRight, Lightbulb, ArrowRight,
  ArrowLeft, Check, Share2, Download, RotateCcw,
  TrendingUp, Award, Users, MapPin, CheckCircle2,
  Circle, Star, BarChart3, Briefcase, BookOpen
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { api } from '../services/api';

/* ─── Types ─────────────────────────────────────────────── */
interface PathStep {
  certificationId?: string;
  title: string;
  provider: string;
  level: string;
  reason: string;
  order: number;
  estimatedWeeks?: number;
  link?: string;
  duration?: string;
  category?: string;
}

interface LearningPathResult {
  path: PathStep[];
  summary: string;
  totalWeeks?: number;
  tips?: string[];
  goal?: string;
}

interface AILearningPathProps {
  isOpen: boolean;
  onClose: () => void;
}

/* ─── Static data ────────────────────────────────────────── */
const CAREER_PATHS = [
  { id: 'ml-engineer', label: 'ML Engineer', desc: 'Build & deploy machine learning systems', icon: BarChart3, color: 'from-blue-500 to-cyan-500' },
  { id: 'data-scientist', label: 'Data Scientist', desc: 'Extract insights from complex data', icon: TrendingUp, color: 'from-purple-500 to-violet-500' },
  { id: 'ai-researcher', label: 'AI Researcher', desc: 'Advance the frontier of AI', icon: Sparkles, color: 'from-indigo-500 to-blue-500' },
  { id: 'nlp-engineer', label: 'NLP Engineer', desc: 'Work with language models & text AI', icon: BookOpen, color: 'from-green-500 to-teal-500' },
  { id: 'cloud-ai', label: 'Cloud AI Architect', desc: 'Design AI systems on cloud platforms', icon: MapPin, color: 'from-orange-500 to-amber-500' },
  { id: 'ai-product', label: 'AI Product Manager', desc: 'Lead AI product strategy', icon: Briefcase, color: 'from-rose-500 to-pink-500' },
  { id: 'custom', label: 'Custom Goal', desc: 'Define your own learning objective', icon: Star, color: 'from-gray-500 to-gray-600' },
];

const LEVEL_OPTIONS = [
  { value: 'beginner', label: 'Beginner', desc: 'New to AI / ML' },
  { value: 'intermediate', label: 'Intermediate', desc: 'Some hands-on experience' },
  { value: 'advanced', label: 'Advanced', desc: 'Strong technical background' },
];

const TIME_OPTIONS = [
  { value: '1-2h', label: '1–2 hrs/week', desc: 'Slow & steady' },
  { value: '5-10h', label: '5–10 hrs/week', desc: 'Balanced' },
  { value: 'full-time', label: 'Full-time', desc: 'Fast track' },
];

const SKILL_TAGS = [
  'Python', 'Statistics', 'SQL', 'TensorFlow', 'PyTorch',
  'Cloud (AWS/GCP/Azure)', 'Deep Learning', 'Data Wrangling',
  'NLP', 'Computer Vision', 'MLOps', 'Research Papers',
];

const PROVIDER_COLORS: Record<string, string> = {
  'Google Cloud': 'from-blue-500 to-cyan-400',
  'DeepLearning.AI': 'from-red-500 to-orange-400',
  'IBM': 'from-blue-700 to-blue-500',
  'AWS': 'from-orange-500 to-yellow-400',
  'Microsoft': 'from-blue-600 to-indigo-500',
  'Kaggle': 'from-teal-500 to-cyan-400',
  'Harvard University': 'from-red-700 to-red-500',
  'NVIDIA': 'from-green-500 to-emerald-400',
  'Hugging Face': 'from-yellow-500 to-orange-400',
  'Coursera': 'from-blue-500 to-blue-400',
  'LinkedIn Learning': 'from-blue-700 to-blue-600',
};

const LEVEL_BADGE: Record<string, string> = {
  Foundational: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  Intermediate: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  Advanced: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
};

/* ─── Helpers ────────────────────────────────────────────── */
function gradientFor(provider: string) {
  return PROVIDER_COLORS[provider] || 'from-gray-500 to-gray-400';
}

function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <motion.div
          key={i}
          animate={{ width: i === current ? 20 : 6, opacity: i <= current ? 1 : 0.3 }}
          className={`h-1.5 rounded-full ${i <= current ? 'bg-[#007BFF]' : 'bg-black/15 dark:bg-white/15'}`}
        />
      ))}
    </div>
  );
}

/* ─── Main component ─────────────────────────────────────── */
export default function AILearningPath({ isOpen, onClose }: AILearningPathProps) {
  const TOTAL_STEPS = 3;

  /* Wizard state */
  const [step, setStep] = useState(0);
  const [selectedCareer, setSelectedCareer] = useState('');
  const [customGoal, setCustomGoal] = useState('');
  const [level, setLevel] = useState('beginner');
  const [time, setTime] = useState('5-10h');
  const [skills, setSkills] = useState<string[]>([]);

  /* Result state */
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LearningPathResult | null>(null);
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [copied, setCopied] = useState(false);

  const resultsRef = useRef<HTMLDivElement>(null);
  const customGoalRef = useRef<HTMLTextAreaElement>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setStep(0); setSelectedCareer(''); setCustomGoal(''); setLevel('beginner');
    setTime('5-10h'); setSkills([]); setResult(null); setError(null);
    setActiveStep(null); setCompletedSteps(new Set());
    return () => {
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    };
  }, [isOpen]);

  useEffect(() => {
    if (selectedCareer !== 'custom') return;
    focusTimerRef.current = setTimeout(() => customGoalRef.current?.focus(), 100);
    return () => { if (focusTimerRef.current) clearTimeout(focusTimerRef.current); };
  }, [selectedCareer]);

  const effectiveGoal = useMemo(() =>
    selectedCareer === 'custom'
      ? customGoal.trim()
      : CAREER_PATHS.find(c => c.id === selectedCareer)?.label || '',
  [selectedCareer, customGoal]);

  const canProceedStep0 = selectedCareer && (selectedCareer !== 'custom' || customGoal.trim().length > 5);
  const canProceedStep1 = !!level;
  const canGenerate = canProceedStep0 && canProceedStep1;

  const toggleSkill = useCallback((s: string) =>
    setSkills(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]),
  []);

  const toggleStepComplete = useCallback((idx: number) => {
    setCompletedSteps(prev => {
      const next = new Set(prev);
      next.has(idx) ? next.delete(idx) : next.add(idx);
      return next;
    });
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!canGenerate) return;
    setLoading(true); setError(null); setResult(null); setActiveStep(null);

    const goalText = effectiveGoal + (skills.length ? `. Current skills: ${skills.join(', ')}` : '');

    try {
      const res = await api.ai.getLearningPath(goalText, level, time);
      const raw = (res as any).data ?? res;
      const path: PathStep[] = (raw.path || []).map((item: any, idx: number) => ({
        certificationId: item.certificationId,
        title: item.title ?? item.certification?.title ?? 'Unknown',
        provider: item.provider ?? item.certification?.provider ?? '',
        level: item.level ?? item.certification?.level ?? '',
        reason: item.reason ?? '',
        order: item.order ?? idx + 1,
        estimatedWeeks: item.estimatedWeeks,
        link: item.link ?? item.certification?.link,
        duration: item.duration ?? item.certification?.duration,
        category: item.category ?? item.certification?.category,
      }));
      setResult({ path, summary: raw.summary || raw.explanation || '', totalWeeks: raw.totalWeeks, tips: raw.tips || [], goal: raw.goal || goalText });
      scrollTimerRef.current = setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    } catch (err: any) {
      setError(err?.message || 'Failed to generate. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [canGenerate, effectiveGoal, skills, level, time]);

  const handleShare = useCallback(async () => {
    const text = result?.path.map((s, i) => `${i + 1}. ${s.title} (${s.provider})`).join('\n') || '';
    const shareText = `My AI Learning Path for "${effectiveGoal}":\n\n${text}\n\nGenerated by AI For Good Initiatives`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {}
  }, [result, effectiveGoal]);

  const handleExport = () => {
    if (!result) return;
    const lines = [
      `AI LEARNING PATH: ${effectiveGoal.toUpperCase()}`,
      `Generated: ${new Date().toLocaleDateString()}`,
      `Total Duration: ${result.totalWeeks ? `~${result.totalWeeks} weeks` : 'Varies'}`,
      '',
      'ROADMAP',
      '─'.repeat(50),
      ...result.path.map(s => [
        `Step ${s.order}: ${s.title}`,
        `Provider: ${s.provider} | Level: ${s.level}${s.estimatedWeeks ? ` | ~${s.estimatedWeeks} weeks` : ''}`,
        `Why: ${s.reason}`,
        s.link ? `Link: ${s.link}` : '',
        '',
      ].filter(Boolean).join('\n')),
      '',
      'SUMMARY',
      '─'.repeat(50),
      result.summary,
      '',
      ...(result.tips?.length ? ['PRO TIPS', '─'.repeat(50), ...result.tips.map((t, i) => `${i + 1}. ${t}`)] : []),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `learning-path-${effectiveGoal.toLowerCase().replace(/\s+/g, '-')}.txt`;
    a.click(); URL.revokeObjectURL(url);
  };

  /* ─── Render ─────────────────────────────────────────── */
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div key="bd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md" />

          <motion.div key="panel"
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="fixed inset-x-4 top-[2%] bottom-[2%] z-50 max-w-3xl mx-auto flex flex-col bg-white dark:bg-[#0D0D0D] border border-black/8 dark:border-white/8 rounded-3xl shadow-2xl overflow-hidden"
          >
            {/* Top gradient bar */}
            <div className="h-1 w-full bg-gradient-to-r from-[#007BFF] via-purple-500 to-indigo-500 shrink-0" />

            {/* Header */}
            <div className="flex items-center justify-between px-7 py-4 shrink-0 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gradient-to-br from-[#007BFF] to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25">
                  <Sparkles size={16} className="text-white" />
                </div>
                <div>
                  <h2 className="font-black text-base dark:text-white tracking-tight">AI Learning Path</h2>
                  <p className="text-[11px] text-gray-400 font-medium">Personalised certification roadmap</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {!result && <StepDots total={TOTAL_STEPS} current={step} />}
                <button onClick={onClose} className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/8 text-gray-400 transition-colors">
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto">
              <AnimatePresence mode="wait">

                {/* ── STEP 0: Career goal ─────────────────── */}
                {!result && step === 0 && (
                  <motion.div key="s0" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="px-7 py-6 space-y-5">
                    <div>
                      <h3 className="text-lg font-black dark:text-white">What's your career goal?</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Choose a path or describe your own objective.</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {CAREER_PATHS.map(({ id, label, desc, icon: Icon, color }) => (
                        <button key={id} type="button" onClick={() => setSelectedCareer(id)}
                          className={`flex items-start gap-3 p-4 rounded-2xl border-2 text-left transition-all ${
                            selectedCareer === id
                              ? 'border-[#007BFF] bg-[#007BFF]/6 dark:bg-[#007BFF]/12'
                              : 'border-black/8 dark:border-white/8 hover:border-[#007BFF]/30 bg-[#F5F7FA] dark:bg-[#161616]'
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shrink-0 shadow-sm`}>
                            <Icon size={14} className="text-white" />
                          </div>
                          <div className="min-w-0">
                            <p className={`text-xs font-bold truncate ${selectedCareer === id ? 'text-[#007BFF]' : 'dark:text-white'}`}>{label}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5 leading-tight">{desc}</p>
                          </div>
                          {selectedCareer === id && <Check size={14} className="text-[#007BFF] shrink-0 ml-auto mt-0.5" />}
                        </button>
                      ))}
                    </div>

                    <AnimatePresence>
                      {selectedCareer === 'custom' && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                          <textarea ref={customGoalRef} value={customGoal} onChange={e => setCustomGoal(e.target.value)}
                            placeholder="Describe your specific learning goal in detail…"
                            rows={3}
                            className="w-full px-4 py-3 bg-[#F5F7FA] dark:bg-[#161616] border border-black/8 dark:border-white/8 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#007BFF]/25 focus:border-[#007BFF]/50 text-sm dark:text-white dark:placeholder-gray-600 resize-none"
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button onClick={() => setStep(1)} disabled={!canProceedStep0}
                      className="w-full flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-[#007BFF] to-purple-600 text-white rounded-2xl font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-all shadow-lg shadow-blue-500/20">
                      Continue <ArrowRight size={15} />
                    </button>
                  </motion.div>
                )}

                {/* ── STEP 1: Level + Time ────────────────── */}
                {!result && step === 1 && (
                  <motion.div key="s1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="px-7 py-6 space-y-6">
                    <div>
                      <button onClick={() => setStep(0)} className="flex items-center gap-1 text-xs text-gray-400 hover:text-[#007BFF] transition-colors mb-3">
                        <ArrowLeft size={12} /> Back
                      </button>
                      <h3 className="text-lg font-black dark:text-white">Your profile</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Help us calibrate the right difficulty and pace.</p>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Current level</label>
                      <div className="grid grid-cols-3 gap-3">
                        {LEVEL_OPTIONS.map(opt => (
                          <button key={opt.value} type="button" onClick={() => setLevel(opt.value)}
                            className={`flex flex-col items-center gap-1.5 px-3 py-4 rounded-2xl border-2 text-center transition-all ${
                              level === opt.value
                                ? 'border-[#007BFF] bg-[#007BFF]/8 dark:bg-[#007BFF]/15'
                                : 'border-black/8 dark:border-white/8 hover:border-[#007BFF]/30 bg-[#F5F7FA] dark:bg-[#161616]'
                            }`}
                          >
                            <span className={`text-xs font-bold ${level === opt.value ? 'text-[#007BFF]' : 'dark:text-white'}`}>{opt.label}</span>
                            <span className="text-[10px] text-gray-400">{opt.desc}</span>
                            {level === opt.value && <div className="w-1.5 h-1.5 rounded-full bg-[#007BFF]" />}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Time available</label>
                      <div className="grid grid-cols-3 gap-3">
                        {TIME_OPTIONS.map(opt => (
                          <button key={opt.value} type="button" onClick={() => setTime(opt.value)}
                            className={`flex flex-col items-center gap-1.5 px-3 py-4 rounded-2xl border-2 text-center transition-all ${
                              time === opt.value
                                ? 'border-[#007BFF] bg-[#007BFF]/8 dark:bg-[#007BFF]/15'
                                : 'border-black/8 dark:border-white/8 hover:border-[#007BFF]/30 bg-[#F5F7FA] dark:bg-[#161616]'
                            }`}
                          >
                            <span className={`text-xs font-bold ${time === opt.value ? 'text-[#007BFF]' : 'dark:text-white'}`}>{opt.label}</span>
                            <span className="text-[10px] text-gray-400">{opt.desc}</span>
                            {time === opt.value && <div className="w-1.5 h-1.5 rounded-full bg-[#007BFF]" />}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button onClick={() => setStep(2)} disabled={!canProceedStep1}
                      className="w-full flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-[#007BFF] to-purple-600 text-white rounded-2xl font-bold text-sm disabled:opacity-40 hover:opacity-90 transition-all shadow-lg shadow-blue-500/20">
                      Continue <ArrowRight size={15} />
                    </button>
                  </motion.div>
                )}

                {/* ── STEP 2: Skills + Generate ───────────── */}
                {!result && step === 2 && (
                  <motion.div key="s2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="px-7 py-6 space-y-6">
                    <div>
                      <button onClick={() => setStep(1)} className="flex items-center gap-1 text-xs text-gray-400 hover:text-[#007BFF] transition-colors mb-3">
                        <ArrowLeft size={12} /> Back
                      </button>
                      <h3 className="text-lg font-black dark:text-white">Skills you already have</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Optional — helps skip redundant courses.</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {SKILL_TAGS.map(s => (
                        <button key={s} type="button" onClick={() => toggleSkill(s)}
                          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                            skills.includes(s)
                              ? 'bg-[#007BFF] border-[#007BFF] text-white shadow-md shadow-blue-500/20'
                              : 'bg-[#F5F7FA] dark:bg-[#161616] border-black/8 dark:border-white/8 text-gray-600 dark:text-gray-400 hover:border-[#007BFF]/40'
                          }`}
                        >
                          {skills.includes(s) && <Check size={11} />}
                          {s}
                        </button>
                      ))}
                    </div>

                    {/* Summary card before generation */}
                    <div className="p-4 bg-[#F5F7FA] dark:bg-[#161616] border border-black/8 dark:border-white/8 rounded-2xl space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Your path summary</p>
                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div>
                          <p className="text-sm font-black dark:text-white truncate">{effectiveGoal || '—'}</p>
                          <p className="text-[10px] text-gray-400">Goal</p>
                        </div>
                        <div>
                          <p className="text-sm font-black dark:text-white capitalize">{level}</p>
                          <p className="text-[10px] text-gray-400">Level</p>
                        </div>
                        <div>
                          <p className="text-sm font-black dark:text-white">{TIME_OPTIONS.find(t => t.value === time)?.label}</p>
                          <p className="text-[10px] text-gray-400">Time/week</p>
                        </div>
                      </div>
                    </div>

                    {error && (
                      <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-2xl text-sm text-red-700 dark:text-red-400">
                        {error}
                      </div>
                    )}

                    <motion.button onClick={handleGenerate} disabled={loading || !canGenerate}
                      whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                      className="w-full flex items-center justify-center gap-2 py-4 bg-gradient-to-r from-[#007BFF] to-purple-600 text-white rounded-2xl font-black text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-xl hover:shadow-blue-500/25 transition-all shadow-lg shadow-blue-500/20"
                    >
                      {loading ? <><Loader2 size={16} className="animate-spin" /> Generating your path…</> : <><Sparkles size={16} /> Generate My Learning Path</>}
                    </motion.button>
                  </motion.div>
                )}

                {/* ── RESULTS ─────────────────────────────── */}
                {result && (
                  <motion.div key="results" ref={resultsRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-7 py-6 space-y-6">

                    {/* Goal + actions */}
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-1">Your roadmap for</p>
                        <h3 className="text-xl font-black dark:text-white leading-tight">{effectiveGoal}</h3>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button onClick={handleShare} title="Copy to clipboard"
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:border-[#007BFF]/40 hover:text-[#007BFF] transition-all">
                          {copied ? <><Check size={12} className="text-green-500" /> Copied</> : <><Share2 size={12} /> Share</>}
                        </button>
                        <button onClick={handleExport} title="Export as text"
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:border-[#007BFF]/40 hover:text-[#007BFF] transition-all">
                          <Download size={12} /> Export
                        </button>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: 'Courses', value: result.path.length, color: 'text-[#007BFF]', bg: 'bg-[#F0F4FF] dark:bg-[#1A1F2E] border-[#007BFF]/15' },
                        { label: 'Est. Weeks', value: result.totalWeeks ?? '—', color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200/50 dark:border-purple-800/30' },
                        { label: 'Completed', value: `${completedSteps.size}/${result.path.length}`, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-50 dark:bg-green-900/20 border-green-200/50 dark:border-green-800/30' },
                      ].map(({ label, value, color, bg }) => (
                        <div key={label} className={`flex flex-col items-center gap-1 p-4 rounded-2xl border ${bg}`}>
                          <span className={`text-2xl font-black ${color}`}>{value}</span>
                          <span className="text-[10px] text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wide">{label}</span>
                        </div>
                      ))}
                    </div>

                    {/* Progress bar */}
                    {result.path.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Progress</span>
                          <span className="text-[11px] text-gray-400">{Math.round((completedSteps.size / result.path.length) * 100)}%</span>
                        </div>
                        <div className="h-2 bg-black/6 dark:bg-white/8 rounded-full overflow-hidden">
                          <motion.div
                            className="h-full bg-gradient-to-r from-[#007BFF] to-purple-500 rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${(completedSteps.size / result.path.length) * 100}%` }}
                            transition={{ duration: 0.5 }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Summary */}
                    {result.summary && (
                      <div className="p-5 bg-gradient-to-br from-[#007BFF]/6 to-purple-500/6 dark:from-[#007BFF]/10 dark:to-purple-500/10 border border-[#007BFF]/12 dark:border-[#007BFF]/18 rounded-2xl">
                        <div className="flex items-start gap-3">
                          <div className="w-7 h-7 bg-[#007BFF] rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                            <Sparkles size={12} className="text-white" />
                          </div>
                          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{result.summary}</p>
                        </div>
                      </div>
                    )}

                    {/* Roadmap steps */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Roadmap</p>
                        <p className="text-[11px] text-gray-400">Click to expand · Check to track</p>
                      </div>

                      <div className="relative">
                        {/* Vertical connector line */}
                        <div className="absolute left-[26px] top-8 bottom-8 w-px bg-gradient-to-b from-[#007BFF]/30 via-purple-500/20 to-transparent" />

                        <div className="space-y-2">
                          {result.path.map((s, idx) => {
                            const done = completedSteps.has(idx);
                            const open = activeStep === idx;
                            return (
                              <motion.div key={s.certificationId ?? idx}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.06, type: 'spring', damping: 25 }}
                              >
                                <div className={`rounded-2xl border-2 transition-all overflow-hidden ${
                                  done
                                    ? 'border-green-200 dark:border-green-800/40 bg-green-50/50 dark:bg-green-900/10'
                                    : open
                                      ? 'border-[#007BFF]/40 bg-[#007BFF]/4 dark:bg-[#007BFF]/8'
                                      : 'border-black/5 dark:border-white/5 bg-[#F8F9FA] dark:bg-[#161616] hover:border-[#007BFF]/20'
                                }`}>

                                  {/* Row */}
                                  <div className="flex items-center gap-3 p-4">
                                    {/* Complete toggle */}
                                    <button onClick={() => toggleStepComplete(idx)} className="shrink-0 z-10">
                                      {done
                                        ? <CheckCircle2 size={22} className="text-green-500" />
                                        : <Circle size={22} className="text-gray-300 dark:text-gray-600 hover:text-[#007BFF] transition-colors" />
                                      }
                                    </button>

                                    {/* Provider badge */}
                                    <div className={`shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br ${gradientFor(s.provider)} flex items-center justify-center shadow-sm`}>
                                      <span className="text-white font-black text-xs">{s.order}</span>
                                    </div>

                                    {/* Info — click to expand */}
                                    <button className="flex-1 min-w-0 text-left" onClick={() => setActiveStep(open ? null : idx)}>
                                      <div className="flex items-center justify-between gap-2">
                                        <p className={`text-sm font-bold leading-tight truncate ${done ? 'line-through text-gray-400' : 'dark:text-white'}`}>
                                          {s.title}
                                        </p>
                                        <div className="flex items-center gap-2 shrink-0">
                                          {s.level && (
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${LEVEL_BADGE[s.level] || 'bg-gray-100 text-gray-500'}`}>
                                              {s.level}
                                            </span>
                                          )}
                                          <ChevronRight size={14} className={`text-gray-300 transition-transform ${open ? 'rotate-90 text-[#007BFF]' : ''}`} />
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-3 mt-0.5">
                                        <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">{s.provider}</span>
                                        {s.estimatedWeeks && (
                                          <>
                                            <span className="text-gray-200 dark:text-gray-700">·</span>
                                            <span className="text-[11px] text-gray-400 flex items-center gap-1">
                                              <Clock size={10} /> {s.estimatedWeeks}w
                                            </span>
                                          </>
                                        )}
                                        {s.category && (
                                          <>
                                            <span className="text-gray-200 dark:text-gray-700">·</span>
                                            <span className="text-[11px] text-gray-400">{s.category}</span>
                                          </>
                                        )}
                                      </div>
                                    </button>
                                  </div>

                                  {/* Expanded panel */}
                                  <AnimatePresence>
                                    {open && (
                                      <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.2 }}
                                        className="overflow-hidden"
                                      >
                                        <div className="px-4 pb-4 pt-0 ml-[70px] space-y-3 border-t border-black/5 dark:border-white/5">
                                          <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed pt-3">{s.reason}</p>
                                          <div className="flex items-center gap-2">
                                            {s.link && (
                                              <a href={s.link} target="_blank" rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-gradient-to-r from-[#007BFF] to-purple-600 px-4 py-2 rounded-xl hover:opacity-90 transition-opacity shadow-md shadow-blue-500/20">
                                                <ExternalLink size={11} /> Start this course
                                              </a>
                                            )}
                                            <button onClick={() => toggleStepComplete(idx)}
                                              className={`inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl border-2 transition-all ${
                                                done
                                                  ? 'border-green-300 dark:border-green-700 text-green-600 dark:text-green-400'
                                                  : 'border-black/10 dark:border-white/10 text-gray-500 hover:border-green-400 hover:text-green-600'
                                              }`}
                                            >
                                              <CheckCircle2 size={11} /> {done ? 'Completed' : 'Mark complete'}
                                            </button>
                                          </div>
                                        </div>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Outcome / Jobs section */}
                    <div className="p-5 bg-[#F5F7FA] dark:bg-[#161616] border border-black/8 dark:border-white/8 rounded-2xl space-y-3">
                      <div className="flex items-center gap-2">
                        <Briefcase size={14} className="text-[#007BFF]" />
                        <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">After completing this path</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {[
                          'Industry-recognised certifications',
                          `${result.path.length} verified credentials`,
                          'Job-ready portfolio',
                          '100% free courses',
                        ].map(tag => (
                          <span key={tag} className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-white dark:bg-[#1E1E1E] border border-black/8 dark:border-white/8 rounded-full text-gray-600 dark:text-gray-300">
                            <Award size={11} className="text-[#007BFF]" /> {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Tips */}
                    {result.tips && result.tips.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Lightbulb size={13} className="text-amber-500" />
                          <p className="text-[11px] font-black uppercase tracking-widest text-gray-400">Pro Tips</p>
                        </div>
                        <div className="space-y-2">
                          {result.tips.map((tip, i) => (
                            <motion.div key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.05 }}
                              className="flex items-start gap-3 p-3.5 bg-amber-50 dark:bg-amber-900/12 border border-amber-200/50 dark:border-amber-800/25 rounded-xl">
                              <span className="text-amber-500 font-black text-xs mt-0.5 shrink-0">{i + 1}.</span>
                              <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">{tip}</p>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Community / social proof */}
                    <div className="flex items-center gap-3 p-4 bg-[#F5F7FA] dark:bg-[#161616] rounded-2xl border border-black/5 dark:border-white/5">
                      <Users size={16} className="text-[#007BFF] shrink-0" />
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Share your progress with the <span className="font-bold text-gray-700 dark:text-gray-300">AI For Good</span> community and inspire others.
                      </p>
                      <button onClick={handleShare} className="shrink-0 text-xs font-bold text-[#007BFF] hover:underline">Share</button>
                    </div>

                    {/* Regenerate */}
                    <button onClick={() => { setResult(null); setStep(0); setCompletedSteps(new Set()); setActiveStep(null); }}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border-2 border-dashed border-black/10 dark:border-white/10 text-xs font-bold text-gray-400 hover:border-[#007BFF]/40 hover:text-[#007BFF] transition-all">
                      <RotateCcw size={12} /> Start over with a new goal
                    </button>

                  </motion.div>
                )}

              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
