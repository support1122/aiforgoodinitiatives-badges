import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle, Clock, Circle, ExternalLink, Trophy, Target, Zap } from 'lucide-react';
import { Certification, ProgressStatus } from '../types';

interface Props {
  certifications: Certification[];
  progress: Record<string, ProgressStatus>;
  onStatusChange: (id: string, status: ProgressStatus) => void;
}

const STATUS_CONFIG = {
  none: { label: 'Not Started', icon: <Circle size={14} />, color: 'text-gray-400', bg: 'bg-gray-100 dark:bg-white/5' },
  'in-progress': { label: 'In Progress', icon: <Clock size={14} />, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20' },
  completed: { label: 'Completed', icon: <CheckCircle size={14} />, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
};

const NEXT_STATUS: Record<ProgressStatus, ProgressStatus> = {
  none: 'in-progress',
  'in-progress': 'completed',
  completed: 'none',
};

export default function ProgressDashboard({ certifications, progress, onStatusChange }: Props) {
  const inProgress = certifications.filter(c => progress[c.id] === 'in-progress');
  const completed = certifications.filter(c => progress[c.id] === 'completed');
  const totalTracked = inProgress.length + completed.length;
  const completedPct = totalTracked > 0 ? Math.round((completed.length / totalTracked) * 100) : 0;

  if (totalTracked === 0) {
    return (
      <div className="text-center py-20 bg-white dark:bg-[#1A1A1A] border border-dashed border-black/10 dark:border-white/10 rounded-3xl">
        <div className="text-5xl mb-4">🎯</div>
        <h3 className="text-xl font-black dark:text-white mb-2">Start Tracking Your Journey</h3>
        <p className="text-gray-500 dark:text-gray-400 text-sm max-w-sm mx-auto">
          Click the progress button on any certification card to start tracking. Mark courses as In Progress or Completed.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/5 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center">
            <Clock size={22} className="text-amber-500" />
          </div>
          <div>
            <div className="text-3xl font-black dark:text-white">{inProgress.length}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">In Progress</div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/5 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
            <Trophy size={22} className="text-emerald-500" />
          </div>
          <div>
            <div className="text-3xl font-black dark:text-white">{completed.length}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Completed</div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/5 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Overall Progress</div>
            <div className="text-sm font-black dark:text-white">{completedPct}%</div>
          </div>
          <div className="h-2.5 bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${completedPct}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500"
            />
          </div>
          <div className="text-xs text-gray-400 dark:text-gray-500 mt-2">{completed.length} of {totalTracked} tracked</div>
        </motion.div>
      </div>

      {/* In Progress */}
      {inProgress.length > 0 && (
        <div>
          <h3 className="text-base font-black dark:text-white mb-4 flex items-center gap-2">
            <Clock size={16} className="text-amber-500" /> In Progress
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {inProgress.map((cert, i) => (
              <ProgressCard key={cert.id} cert={cert} status="in-progress" onStatusChange={onStatusChange} index={i} />
            ))}
          </div>
        </div>
      )}

      {/* Completed */}
      {completed.length > 0 && (
        <div>
          <h3 className="text-base font-black dark:text-white mb-4 flex items-center gap-2">
            <Trophy size={16} className="text-emerald-500" /> Completed
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {completed.map((cert, i) => (
              <ProgressCard key={cert.id} cert={cert} status="completed" onStatusChange={onStatusChange} index={i} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ProgressCard({ cert, status, onStatusChange, index }: { key?: string; cert: Certification; status: ProgressStatus; onStatusChange: (id: string, s: ProgressStatus) => void; index: number }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/5 rounded-2xl p-4 flex flex-col gap-3"
    >
      <div className="flex items-start justify-between gap-2">
        {cert.logo && <img src={cert.logo} alt={cert.provider} className="h-7 w-auto object-contain" referrerPolicy="no-referrer" />}
        <button
          onClick={() => onStatusChange(cert.id, NEXT_STATUS[status])}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide transition-all ${cfg.color} ${cfg.bg}`}
        >
          {cfg.icon} {cfg.label}
        </button>
      </div>
      <p className="text-sm font-bold dark:text-white line-clamp-2 leading-snug">{cert.title}</p>
      <div className="flex items-center justify-between mt-auto">
        <span className="text-[10px] text-gray-400 dark:text-gray-500 font-medium">{cert.provider} · {cert.duration}</span>
        <a href={cert.link} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-[#007BFF] transition-colors">
          <ExternalLink size={13} />
        </a>
      </div>
    </motion.div>
  );
}
