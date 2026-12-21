import React, { useState, useCallback } from "react";
import { PromptModal } from "../components/ui/PromptModal";

interface PromptOptions {
  title?: string;
  defaultValue?: string;
  placeholder?: string;
  confirmText?: string;
  cancelText?: string;
}

interface PromptState {
  isOpen: boolean;
  title: string;
  message: string;
  defaultValue: string;
  placeholder: string;
  confirmText: string;
  cancelText: string;
  resolve: ((value: string | null) => void) | null;
}

const INITIAL_PROMPT_STATE: PromptState = {
  isOpen: false,
  title: "Saisie",
  message: "",
  defaultValue: "",
  placeholder: "",
  confirmText: "Valider",
  cancelText: "Annuler",
  resolve: null,
};

export const usePrompt = () => {
  const [modalState, setModalState] = useState<PromptState>(INITIAL_PROMPT_STATE);

  const prompt = useCallback((message: string, options: PromptOptions = {}) => {
    return new Promise<string | null>((resolve) => {
      setModalState({
        isOpen: true,
        title: options.title || "Saisie",
        message,
        defaultValue: options.defaultValue || "",
        placeholder: options.placeholder || "",
        confirmText: options.confirmText || "Valider",
        cancelText: options.cancelText || "Annuler",
        resolve,
      });
    });
  }, []);

  const handleSubmit = useCallback(
    (value: string) => {
      if (modalState.resolve) {
        modalState.resolve(value);
      }
      setModalState((prev) => ({ ...prev, isOpen: false, resolve: null }));
    },
    [modalState]
  );

  const handleCancel = useCallback(() => {
    if (modalState.resolve) {
      modalState.resolve(null);
    }
    setModalState((prev) => ({ ...prev, isOpen: false, resolve: null }));
  }, [modalState]);

  const PromptDialog = useCallback(
    () => (
      <PromptModal
        isOpen={modalState.isOpen}
        onClose={handleCancel}
        onSubmit={handleSubmit}
        title={modalState.title}
        message={modalState.message}
        defaultValue={modalState.defaultValue}
        placeholder={modalState.placeholder}
        confirmText={modalState.confirmText}
        cancelText={modalState.cancelText}
      />
    ),
    [modalState, handleCancel, handleSubmit]
  );

  return { prompt, PromptDialog };
};
