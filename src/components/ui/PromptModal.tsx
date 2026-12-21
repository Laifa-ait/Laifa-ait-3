import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquareText, X } from "lucide-react";

interface PromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (value: string) => void;
  title: string;
  message: string;
  defaultValue?: string;
  placeholder?: string;
  confirmText?: string;
  cancelText?: string;
}

export const PromptModal: React.FC<PromptModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  title,
  message,
  defaultValue = "",
  placeholder = "",
  confirmText = "Valider",
  cancelText = "Annuler",
}) => {
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setValue(defaultValue);
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [isOpen, defaultValue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(value);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none p-4">
            <motion.form
              onSubmit={handleSubmit}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-xl pointer-events-auto relative overflow-hidden"
            >
              <div className="flex justify-between items-start mb-4 relative z-10">
                <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center text-stone-600 shrink-0">
                  <MessageSquareText className="w-6 h-6" aria-hidden="true" />
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={cancelText}
                  className="p-2 text-stone-400 hover:text-stone-600 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <h3 className="text-xl font-sans font-bold text-slate-900 mb-2 relative z-10">{title}</h3>
              <p className="text-stone-500 font-medium text-sm mb-4 leading-relaxed relative z-10">{message}</p>

              <input
                ref={inputRef}
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={placeholder}
                className="w-full px-4 py-3 mb-6 bg-stone-50 border border-stone-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900 relative z-10"
              />

              <div className="flex gap-3 relative z-10">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-3 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl font-bold tracking-wide transition-colors cursor-pointer"
                >
                  {cancelText}
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold tracking-wide transition-all duration-200 active:scale-95 shadow-md hover:shadow-lg cursor-pointer"
                >
                  {confirmText}
                </button>
              </div>
            </motion.form>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};
