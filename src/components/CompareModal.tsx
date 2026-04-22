import React from 'react';
import { X, ExternalLink, Clock, Globe, Award, Check, Minus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Certification } from '../types';

interface CompareModalProps {
  certs: Certification[];
  onClose: () => void;
  onRemove: (id: string) => void;
}

const LEVEL_COLOR: Record<string, string> = {
  Foundational: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400',
  Intermediate: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20 dark:text-amber-400',
  Advanced: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20 dark:text-purple-400',
};

function Row({ label, values }: { label: string; values: React.ReactNode[] }) {
  const allSame = values.every(v => JSON.stringify(v) === JSON.stringify(values[0]));
  return (
    <tr className="border-t border-black/5 dark:border-white/5">
      <td className="py-3 pr-4 text-xs font-black uppercase tracking-wider text-gray-400 dark:text-gray-500 whitespace-nowrap w-28">{label}</td>
      {values.map((v, i) => (
        <td key={i} className={`py-3 px-3 text-sm ${!allSame && values.length > 1 ? 'font-semibold' : ''}`}>{v}</td>
      ))}
    </tr>
  );
}

export default function CompareModal({ certs, onClose, onRemove }: CompareModalProps) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          className="bg-white dark:bg-[#111] border border-black/10 dark:border-white/10 rounded-3xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-black/5 dark:border-white/5 shrink-0">
            <div>
              <h2 className="text-xl font-black dark:text-white">Compare Certifications</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Side-by-side comparison of {certs.length} certifications</p>
            </div>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-gray-400 transition-colors">
              <X size={20} />
            </button>
          </div>

          {/* Content */}
          <div className="overflow-auto flex-1 p-6">
            <table className="w-full table-fixed">
              <colgroup>
                <col className="w-28" />
                {certs.map((_, i) => <col key={i} />)}
              </colgroup>
              <thead>
                <tr>
                  <td />
                  {certs.map(cert => (
                    <th key={cert.id} className="pb-4 px-3 text-left align-top">
                      <div className="relative bg-[#F8F9FA] dark:bg-[#1A1A1A] rounded-2xl p-4 border border-black/5 dark:border-white/5">
                        <button
                          onClick={() => onRemove(cert.id)}
                          className="absolute top-2 right-2 p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-gray-400 transition-colors"
                        >
                          <X size={12} />
                        </button>
                        {cert.logo && (
                          <img src={cert.logo} alt={cert.provider} className="h-8 w-auto object-contain mb-3" referrerPolicy="no-referrer" />
                        )}
                        <p className="text-sm font-black dark:text-white leading-snug line-clamp-3">{cert.title}</p>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <Row label="Provider" values={certs.map(c => <span className="font-semibold dark:text-white">{c.provider}</span>)} />
                <Row label="Level" values={certs.map(c => (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${LEVEL_COLOR[c.level]}`}>{c.level}</span>
                ))} />
                <Row label="Duration" values={certs.map(c => <span className="flex items-center gap-1 dark:text-gray-300"><Clock size={12} />{c.duration}</span>)} />
                <Row label="Category" values={certs.map(c => <span className="dark:text-gray-300">{c.category}</span>)} />
                <Row label="Language" values={certs.map(c => <span className="flex items-center gap-1 dark:text-gray-300"><Globe size={12} />{c.language[0]}</span>)} />
                <Row label="Cost" values={certs.map(() => (
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold"><Check size={12} /> Free</span>
                ))} />
                <Row label="Certificate" values={certs.map(c => c.accreditation
                  ? <span className="flex items-center gap-1 text-[#007BFF]"><Award size={12} />{c.accreditation}</span>
                  : <span className="text-gray-400"><Minus size={12} /></span>
                )} />
                <Row label="Tags" values={certs.map(c => (
                  <div className="flex flex-wrap gap-1">
                    {c.tags.slice(0, 3).map(t => (
                      <span key={t} className="px-1.5 py-0.5 bg-black/5 dark:bg-white/5 rounded text-[10px] text-gray-600 dark:text-gray-400">{t}</span>
                    ))}
                  </div>
                ))} />
                <Row label="Description" values={certs.map(c => (
                  <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-3">{c.description}</p>
                ))} />
                <Row label="Enroll" values={certs.map(c => (
                  <a href={c.link} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#007BFF] text-white text-xs font-bold rounded-xl hover:opacity-90 transition-opacity">
                    Enroll <ExternalLink size={10} />
                  </a>
                ))} />
              </tbody>
            </table>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
