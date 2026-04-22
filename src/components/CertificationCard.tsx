import React, { memo } from 'react';
import {
  ExternalLink, Globe, Clock, Award, Bookmark, BookmarkCheck,
  Twitter, Linkedin, Link as LinkIcon, Check, Zap, Star,
  Circle, Clock3, CheckCircle, GitCompare,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Certification, ProgressStatus } from '../types';

interface CertificationCardProps {
  cert: Certification;
  viewMode: 'grid' | 'list';
  bookmarks: string[];
  toggleBookmark: (id: string) => void;
  shareOnTwitter: (title: string, link: string) => void;
  shareOnLinkedIn: (link: string) => void;
  copyToClipboard: (id: string, link: string) => void;
  copiedId: string | null;
  // Progress
  progress?: ProgressStatus;
  onProgressChange?: (id: string, status: ProgressStatus) => void;
  // Rating
  rating?: number;
  onRating?: (id: string, stars: number) => void;
  // Compare
  isComparing?: boolean;
  onCompareToggle?: (id: string) => void;
  compareDisabled?: boolean;
}

const NEXT_STATUS: Record<ProgressStatus, ProgressStatus> = {
  none: 'in-progress',
  'in-progress': 'completed',
  completed: 'none',
};

const PROGRESS_CONFIG = {
  none: { label: 'Track', icon: <Circle size={11} />, color: 'text-gray-400 hover:text-[#007BFF]', bg: 'bg-black/5 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-900/20' },
  'in-progress': { label: 'In Progress', icon: <Clock3 size={11} />, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/20' },
  completed: { label: 'Completed', icon: <CheckCircle size={11} />, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
};

const CertificationCard = memo(({
  cert, viewMode, bookmarks, toggleBookmark, shareOnTwitter, shareOnLinkedIn,
  copyToClipboard, copiedId,
  progress = 'none', onProgressChange,
  rating = 0, onRating,
  isComparing = false, onCompareToggle, compareDisabled = false,
}: CertificationCardProps) => {
  const pCfg = PROGRESS_CONFIG[progress];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      className={`group bg-white dark:bg-[#1A1A1A] border rounded-3xl overflow-hidden transition-all hover:shadow-xl hover:shadow-black/5 dark:hover:shadow-white/5 hover:-translate-y-1 ${
        isComparing
          ? 'border-[#007BFF] ring-2 ring-[#007BFF]/20'
          : 'border-black/10 dark:border-white/10'
      } ${viewMode === 'list' ? 'flex flex-col sm:flex-row' : ''}`}
    >
      <div className={`p-6 flex flex-col h-full ${viewMode === 'list' ? 'flex-1' : ''}`}>
        {/* Top Row */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3 flex-wrap">
            {cert.logo && (
              <div className="h-12 min-w-[3rem] px-3 rounded-2xl bg-white dark:bg-white/5 border border-black/5 dark:border-white/10 flex items-center justify-center overflow-hidden shrink-0 shadow-sm group-hover:scale-105 transition-transform duration-300">
                <img src={cert.logo} alt={cert.provider} className="max-h-7 w-auto object-contain" referrerPolicy="no-referrer" loading="lazy" />
              </div>
            )}
            <div className="flex flex-wrap gap-1.5">
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                cert.level === 'Foundational' ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400' :
                cert.level === 'Intermediate' ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400' :
                'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400'
              }`}>{cert.level}</span>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400">Free</span>
              {cert.trending && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 flex items-center gap-1">
                  <Zap size={9} fill="currentColor" />Trending
                </span>
              )}
            </div>
          </div>

          {/* Action icons */}
          <div className="flex items-center gap-1 shrink-0">
            <button onClick={() => shareOnTwitter(cert.title, cert.link)} className="p-1.5 rounded-full text-gray-400 hover:text-[#1DA1F2] hover:bg-[#1DA1F2]/10 transition-colors" title="Share on Twitter"><Twitter size={14} /></button>
            <button onClick={() => shareOnLinkedIn(cert.link)} className="p-1.5 rounded-full text-gray-400 hover:text-[#0A66C2] hover:bg-[#0A66C2]/10 transition-colors" title="Share on LinkedIn"><Linkedin size={14} /></button>
            <button onClick={() => copyToClipboard(cert.id, cert.link)} className="p-1.5 rounded-full text-gray-400 hover:text-[#007BFF] hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors" title="Copy Link">
              {copiedId === cert.id ? <Check size={14} className="text-emerald-500" /> : <LinkIcon size={14} />}
            </button>
            <div className="w-px h-4 bg-black/5 dark:bg-white/5 mx-0.5" />
            <button onClick={() => toggleBookmark(cert.id)} className="p-1.5 rounded-full text-gray-400 hover:text-[#007BFF] hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
              {bookmarks.includes(cert.id) ? <BookmarkCheck size={16} className="text-[#007BFF]" /> : <Bookmark size={16} />}
            </button>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-lg font-bold mb-2 group-hover:text-[#007BFF] transition-colors leading-snug dark:text-white line-clamp-2 min-h-[3.25rem]">
          {cert.title}
        </h3>

        {/* Description */}
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 line-clamp-2 leading-relaxed">{cert.description}</p>

        {/* Star Rating */}
        {onRating && (
          <div className="flex items-center gap-0.5 mb-3">
            {[1, 2, 3, 4, 5].map(star => (
              <button key={star} onClick={() => onRating(cert.id, rating === star ? 0 : star)}
                className="transition-transform hover:scale-110">
                <Star size={14} className={star <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200 dark:text-gray-700'} />
              </button>
            ))}
            {rating > 0 && <span className="text-[10px] text-gray-400 ml-1">{rating}/5</span>}
          </div>
        )}

        {/* Tags */}
        {cert.tags && cert.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {cert.tags.slice(0, 4).map(tag => (
              <span key={tag} className="px-2 py-0.5 bg-gray-100 dark:bg-white/5 text-[10px] text-gray-500 dark:text-gray-400 rounded-md font-medium border border-black/5 dark:border-white/5">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="mt-auto space-y-3">
          <div className="flex flex-wrap gap-y-1.5 gap-x-3 text-[11px] text-gray-500 dark:text-gray-400 font-medium">
            <span className="flex items-center gap-1"><Award size={12} />{cert.provider}</span>
            <span className="flex items-center gap-1"><Clock size={12} />{cert.duration}</span>
            <span className="flex items-center gap-1"><Globe size={12} />{cert.language[0]}</span>
          </div>

          <div className="pt-3 border-t border-black/5 dark:border-white/5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {/* Progress tracker button */}
              {onProgressChange && (
                <button
                  onClick={() => onProgressChange(cert.id, NEXT_STATUS[progress])}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all ${pCfg.color} ${pCfg.bg}`}
                  title="Track progress"
                >
                  {pCfg.icon} {pCfg.label}
                </button>
              )}
              {/* Compare toggle */}
              {onCompareToggle && (
                <button
                  onClick={() => onCompareToggle(cert.id)}
                  disabled={compareDisabled && !isComparing}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                    isComparing
                      ? 'bg-[#007BFF] text-white'
                      : 'bg-black/5 dark:bg-white/5 text-gray-500 dark:text-gray-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-[#007BFF]'
                  }`}
                  title="Compare"
                >
                  <GitCompare size={10} /> {isComparing ? 'Added' : 'Compare'}
                </button>
              )}
            </div>
            <a href={cert.link} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs font-bold text-[#007BFF] hover:text-[#0056b3] transition-colors whitespace-nowrap">
              Enroll Now <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </div>
    </motion.div>
  );
});

CertificationCard.displayName = 'CertificationCard';
export default CertificationCard;
