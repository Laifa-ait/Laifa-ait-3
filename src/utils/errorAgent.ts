import { auth } from '../lib/firebaseAuth';
import { captureSentryException } from '../config/sentry';
import { safeLogger } from './logger';
import { isDynamicChunkLoadError, triggerStaleChunkReload } from './lazyWithRetry';

interface ErrorInfo {
  message: string;
  stack?: string;
  componentStack?: string;
  type: 'react_boundary' | 'unhandled_promise' | 'window_error';
  url: string;
  userAgent: string;
  timestamp: string;
}

const sanitizeErrorInfo = (info: Omit<ErrorInfo, 'timestamp' | 'url' | 'userAgent'>) => {
  const scrubText = (text: string | undefined): string => {
    if (!text) return "";
    return text
      .replace(/(?:\/[^/\s]+)*\/src\/[^\s)]+/g, '[internal_code]')
      .replace(/(?:http|https):\/\/[^\s)]+/gi, '[origin_source]')
      .replace(/at\s+([a-zA-Z0-9_$]+)\s+\([^)]+\)/g, 'at $1([internal])')
      .trim();
  };

  return {
    ...info,
    message: info.message ? info.message.replace(/(?:\/[^/\s]+)*\/src\/[^\s]+/g, '[path]') : '',
    stack: scrubText(info.stack),
    componentStack: scrubText(info.componentStack),
  };
};

const sendErrorToAgent = async (errorInfo: Omit<ErrorInfo, 'timestamp' | 'url' | 'userAgent'>) => {
  try {
    const sanitized = sanitizeErrorInfo(errorInfo);

    // Capture exception in Sentry when configured in production
    captureSentryException(new Error(errorInfo.message), {
      extra: {
        stack: errorInfo.stack,
        componentStack: errorInfo.componentStack,
        type: errorInfo.type,
      },
    });

    if (!auth.currentUser) {
      // Only log to database if user is authenticated (prevents anonymous spamming of the database)
      return;
    }

    // Call server-side endpoint via standard fetch
    await fetch('/api/v1/logs/error', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: JSON.stringify({
        ...sanitized,
        url: window.location.href,
        userAgent: navigator.userAgent,
        userId: auth.currentUser?.uid || null,
      })
    });

    if (import.meta.env.DEV) {
      safeLogger.info('[ErrorAgent] Erreur reportée avec succès.');
    }
  } catch (err) {
    if (import.meta.env.DEV) {
      safeLogger.error('[ErrorAgent] Impossible de reporter l\'erreur', { err: err instanceof Error ? err.message : "Erreur" });
    }
  }
};

export const setupErrorAgent = () => {
  window.addEventListener('error', (event) => {
    if (isDynamicChunkLoadError(event.error || event.message)) {
      triggerStaleChunkReload();
      return;
    }
    sendErrorToAgent({
      message: event.message,
      stack: event.error?.stack,
      type: 'window_error'
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (isDynamicChunkLoadError(event.reason)) {
      event.preventDefault();
      triggerStaleChunkReload();
      return;
    }
    sendErrorToAgent({
      message: event.reason?.message || 'Unhandled Promise Rejection',
      stack: event.reason?.stack,
      type: 'unhandled_promise'
    });
  });
};

export const logReactErrorBoundary = (error: unknown, info: { componentStack?: string | null }) => {
  if (isDynamicChunkLoadError(error)) {
    triggerStaleChunkReload();
    return;
  }
  const err = error instanceof Error ? error : new Error(String(error));
  sendErrorToAgent({
    message: err.message,
    stack: err.stack,
    type: 'react_boundary',
    componentStack: info.componentStack || undefined,
  });
};
