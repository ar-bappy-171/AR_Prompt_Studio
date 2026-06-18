'use client';

import { useEffect, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, X, Share, PlusSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * InstallPrompt
 * -------------
 * Helps users discover that AR Prompt Studio is installable as a PWA.
 *
 * Behaviour:
 *  - Captures `beforeinstallprompt` (Chrome/Edge/Android).
 *  - On iOS Safari (which never fires that event) we show a one-time hint
 *    explaining the "Share → Add to Home Screen" flow.
 *  - A dismiss is remembered in localStorage for 14 days so we don't nag.
 *  - Never shows again once the app is running in standalone mode.
 */

const DISMISS_KEY = 'ar-prompt-install-dismissed-v1';
const DISMISS_TTL = 1000 * 60 * 60 * 24 * 14; // 14 days

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function isIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIOSDevice = /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;
  return isIOSDevice;
}

function isDismissed(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return true;
    return Date.now() - ts < DISMISS_TTL;
  } catch {
    return false;
  }
}

function markDismissed() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIOS, setShowIOS] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isStandalone() || isDismissed()) return;

    const onBefore = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      // Small delay so it doesn't feel like a popup bomb on first paint
      setTimeout(() => setVisible(true), 2500);
    };

    const onInstalled = () => {
      setVisible(false);
      setDeferred(null);
      try {
        localStorage.setItem('ar-prompt-installed', '1');
      } catch {
        /* ignore */
      }
    };

    window.addEventListener('beforeinstallprompt', onBefore);
    window.addEventListener('appinstalled', onInstalled);

    // iOS never fires beforeinstallprompt — surface a one-time hint.
    if (isIOS() && !isDismissed()) {
      const t = setTimeout(() => setVisible(true), 3500);
      return () => {
        clearTimeout(t);
        window.removeEventListener('beforeinstallprompt', onBefore);
        window.removeEventListener('appinstalled', onInstalled);
      };
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBefore);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstall = useCallback(async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === 'accepted') {
      setVisible(false);
    } else {
      markDismissed();
      setVisible(false);
    }
    setDeferred(null);
  }, [deferred]);

  const handleDismiss = useCallback(() => {
    markDismissed();
    setVisible(false);
  }, []);

  const ios = showIOS || (isIOS() && !deferred);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-1.5rem)] max-w-md px-3"
          role="dialog"
          aria-label="Install app"
        >
          <div className="rounded-2xl border border-border/60 bg-card/95 backdrop-blur-xl shadow-2xl p-4">
            <div className="flex items-start gap-3">
              <div className="shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-teal-500 flex items-center justify-center">
                <Download className="w-5 h-5 text-white" />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  Install AR Prompt Studio
                </p>
                {ios ? (
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    Tap the <Share className="inline w-3 h-3 -mt-0.5 mx-0.5" /> Share button in Safari, then{' '}
                    <PlusSquare className="inline w-3 h-3 -mt-0.5 mx-0.5" /> Add to Home Screen for a full-screen app experience.
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    Add it to your device for a fast, full-screen app experience — works offline.
                  </p>
                )}
              </div>

              <button
                onClick={handleDismiss}
                aria-label="Dismiss install prompt"
                className="shrink-0 w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!ios && (
              <div className="flex items-center gap-2 mt-3">
                <Button
                  size="sm"
                  onClick={handleInstall}
                  className="flex-1 bg-blue-600 hover:bg-blue-500 text-white gap-2"
                >
                  <Download className="w-4 h-4" />
                  Install app
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleDismiss}
                  className="text-muted-foreground"
                >
                  Not now
                </Button>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
