import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Award, Users, Globe, TrendingUp, Zap, Star, BookOpen, Target } from 'lucide-react';
import { certifications } from '../data';

function useCountUp(target: number, duration = 1600, start = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    let c = 0;
    const steps = 50;
    const inc = target / steps;
    const timer = setInterval(() => {
      c += inc;
      if (c >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(c));
    }, duration / steps);
    return () => clearInterval(timer);
  }, [target, duration, start]);
  return count;
}

function BarChart({ data, color }: { data: { label: string; value: number }[]; color: string }) {
  const max = Math.max(...data.map(d => d.value));
  return (
    <div className="space-y-2.5">
      {data.map((item, i) => (
        <motion.div key={item.label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-gray-600 dark:text-gray-400 truncate max-w-[160px]">{item.label}</span>
            <span className="text-xs font-black text-gray-800 dark:text-gray-200 ml-2">{item.value}</span>
          </div>
          <div className="h-2 bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(item.value / max) * 100}%` }}
              transition={{ duration: 0.8, delay: i * 0.05, ease: 'easeOut' }}
              className={`h-full rounded-full ${color}`}
            />
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function DonutChart({ segments }: { segments: { label: string; value: number; color: string }[] }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  let offset = 0;
  const r = 40;
  const circ = 2 * Math.PI * r;

  return (
    <div className="flex items-center gap-6">
      <svg width="100" height="100" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="12" className="text-black/5 dark:text-white/5" />
        {segments.map((seg, i) => {
          const pct = seg.value / total;
          const dash = pct * circ;
          const gap = circ - dash;
          const el = (
            <motion.circle
              key={seg.label}
              cx="50" cy="50" r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth="12"
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={-offset * circ}
              initial={{ strokeDasharray: `0 ${circ}` }}
              animate={{ strokeDasharray: `${dash} ${gap}` }}
              transition={{ duration: 1, delay: i * 0.2 }}
              style={{ transform: 'rotate(-90deg)', transformOrigin: '50px 50px' }}
            />
          );
          offset += pct;
          return el;
        })}
        <text x="50" y="55" textAnchor="middle" className="text-xs font-black fill-current text-gray-800" fontSize="12" fontWeight="900">{total}</text>
      </svg>
      <div className="space-y-2">
        {segments.map(s => (
          <div key={s.label} className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
            <span className="text-xs text-gray-600 dark:text-gray-400">{s.label}</span>
            <span className="text-xs font-bold text-gray-800 dark:text-gray-200 ml-auto">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ImpactDashboard() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVisible(true); }, { threshold: 0.1 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  const totalCerts = useCountUp(317, 1400, visible);
  const providers = useCountUp(11, 1000, visible);
  const countries = useCountUp(195, 1800, visible);
  const learners = useCountUp(50000, 2000, visible);

  // Provider breakdown
  const providerData = Object.entries(
    certifications.reduce((acc, c) => { acc[c.provider] = (acc[c.provider] || 0) + 1; return acc; }, {} as Record<string, number>)
  ).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));

  // Category breakdown (top 8)
  const categoryData = Object.entries(
    certifications.reduce((acc, c) => { acc[c.category] = (acc[c.category] || 0) + 1; return acc; }, {} as Record<string, number>)
  ).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, value]) => ({ label, value }));

  const levelSegments = [
    { label: 'Foundational', value: certifications.filter(c => c.level === 'Foundational').length, color: '#3b82f6' },
    { label: 'Intermediate', value: certifications.filter(c => c.level === 'Intermediate').length, color: '#f59e0b' },
    { label: 'Advanced', value: certifications.filter(c => c.level === 'Advanced').length, color: '#a855f7' },
  ];

  const kpis = [
    { icon: <Award size={22} className="text-[#007BFF]" />, value: totalCerts, suffix: '+', label: 'Free Certifications', bg: 'bg-blue-50 dark:bg-blue-900/20' },
    { icon: <Users size={22} className="text-emerald-500" />, value: learners, suffix: '+', label: 'Learners Empowered', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
    { icon: <Globe size={22} className="text-purple-500" />, value: countries, suffix: '', label: 'Countries Reached', bg: 'bg-purple-50 dark:bg-purple-900/20' },
    { icon: <Star size={22} fill="currentColor" className="text-yellow-500" />, value: providers, suffix: '', label: 'Expert Providers', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
  ];

  return (
    <div ref={ref} className="space-y-8">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, i) => (
          <motion.div key={kpi.label} initial={{ opacity: 0, y: 16 }} animate={visible ? { opacity: 1, y: 0 } : {}} transition={{ delay: i * 0.1 }}
            className="bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/5 rounded-2xl p-5 flex flex-col gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${kpi.bg}`}>{kpi.icon}</div>
            <div>
              <div className="text-3xl font-black text-[#0A0A0A] dark:text-white tabular-nums">{kpi.value.toLocaleString()}{kpi.suffix}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-0.5">{kpi.label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Provider Breakdown */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={visible ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.2 }}
          className="lg:col-span-2 bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/5 rounded-2xl p-6">
          <h4 className="text-sm font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-5">Certifications by Provider</h4>
          <BarChart data={providerData} color="bg-gradient-to-r from-[#007BFF] to-purple-500" />
        </motion.div>

        {/* Level Distribution */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={visible ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.3 }}
          className="bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/5 rounded-2xl p-6">
          <h4 className="text-sm font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-5">Level Distribution</h4>
          <DonutChart segments={levelSegments} />
        </motion.div>
      </div>

      {/* Category Breakdown */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={visible ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.35 }}
        className="bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/5 rounded-2xl p-6">
        <h4 className="text-sm font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-5">Top Categories</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-1">
          {categoryData.map((item, i) => (
            <motion.div key={item.label} initial={{ opacity: 0 }} animate={visible ? { opacity: 1 } : {}} transition={{ delay: 0.4 + i * 0.04 }}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{item.label}</span>
                <span className="text-xs font-black text-gray-800 dark:text-gray-200">{item.value}</span>
              </div>
              <div className="h-1.5 bg-black/5 dark:bg-white/5 rounded-full overflow-hidden mb-3">
                <motion.div
                  initial={{ width: 0 }}
                  animate={visible ? { width: `${(item.value / categoryData[0].value) * 100}%` } : {}}
                  transition={{ duration: 0.8, delay: 0.4 + i * 0.04 }}
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500"
                />
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Mission Statement */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={visible ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.5 }}
        className="relative overflow-hidden bg-gradient-to-br from-[#007BFF] to-purple-700 rounded-2xl p-8 text-white text-center">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        <div className="relative z-10">
          <div className="text-4xl mb-3">🌍</div>
          <h3 className="text-2xl font-black mb-2">Our Mission</h3>
          <p className="text-blue-100 max-w-2xl mx-auto text-sm leading-relaxed font-medium">
            Democratizing AI education by making world-class certifications discoverable, accessible, and free — for every learner, in every country, at every stage of their journey.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-6 text-xs font-black uppercase tracking-widest text-blue-200">
            <span>🎓 Free Forever</span>
            <span>🤖 AI-Powered</span>
            <span>🌐 Global Reach</span>
            <span>✅ Expert Curated</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
