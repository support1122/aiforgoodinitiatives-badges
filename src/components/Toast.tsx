import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Bookmark, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'bookmark' | 'info';
}

interface ToastProps {
  toasts: ToastMessage[];
  removeToast: (id: string) => void;
}

export default function Toast({ toasts, removeToast }: ToastProps) {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-2 items-center pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastItem({ toast, onRemove }: { key?: string; toast: ToastMessage; onRemove: (id: string) => void }) {
  useEffect(() => {
    const t = setTimeout(() => onRemove(toast.id), 2500);
    return () => clearTimeout(t);
  }, [toast.id, onRemove]);

  const icon = toast.type === 'bookmark' ? <Bookmark size={14} fill="currentColor" /> : <Check size={14} />;
  const colors = toast.type === 'success' ? 'bg-emerald-600 text-white' :
                 toast.type === 'bookmark' ? 'bg-[#007BFF] text-white' :
                 'bg-gray-900 text-white dark:bg-white dark:text-gray-900';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.9 }}
      transition={{ type: 'spring', damping: 25, stiffness: 350 }}
      className={`pointer-events-auto flex items-center gap-2 px-4 py-2.5 rounded-2xl shadow-xl text-sm font-bold ${colors}`}
    >
      {icon}
      {toast.message}
    </motion.div>
  );
}
