import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, CheckCircle2 } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { AeroButton, AeroModal, AeroPanel, AeroStatusBadge } from './ui';

interface PWAInstallButtonProps {
  variant?: 'header' | 'dark' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <AeroStatusBadge
          tone="nominal"
          icon={<CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
          label="Installed as Mobile App (Standalone Mode)"
        />
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuideModal(true);
    }
  };

  const label = isInstallable
    ? 'Install App'
    : isIOS
      ? 'iPhone App'
      : isAndroid
        ? 'Android App'
        : 'Mobile App';

  return (
    <>
      <AeroButton
        type="button"
        onClick={handleClick}
        variant={variant === 'dark' ? 'accent' : 'navy'}
        size={variant === 'card' ? 'md' : 'sm'}
        leftIcon={
          isInstallable ? (
            <Download className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
          )
        }
      >
        {label}
      </AeroButton>

      <AeroModal
        open={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        title="Install AEROLEARN on Mobile"
        description="Runs full-screen like a native app on iPhone & Android"
        size="sm"
        footer={
          <AeroButton variant="navy" fullWidth onClick={() => setShowGuideModal(false)}>
            Got It
          </AeroButton>
        }
      >
        <div className="space-y-3 text-xs text-[var(--aero-text-secondary)]">
          <AeroPanel variant="subtle" padding="compact" className="space-y-1.5">
            <div className="font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
              <Share className="w-3.5 h-3.5 text-[var(--aero-secondary)]" />
              iPhone / iPad (Safari)
            </div>
            <ol className="list-decimal list-inside space-y-1 text-[var(--aero-text-muted)]">
              <li>
                Open this page in <strong className="text-[var(--aero-text-primary)]">Safari</strong>.
              </li>
              <li>
                Tap the <strong className="text-[var(--aero-text-primary)]">Share</strong> icon in the bottom or top toolbar.
              </li>
              <li>
                Scroll down and tap <strong className="text-[var(--aero-text-primary)]">Add to Home Screen</strong>, then tap{' '}
                <strong className="text-[var(--aero-text-primary)]">Add</strong>.
              </li>
            </ol>
          </AeroPanel>

          <AeroPanel variant="subtle" padding="compact" className="space-y-1.5">
            <div className="font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5 text-[var(--aero-success)]" />
              Android (Chrome / Edge)
            </div>
            <ol className="list-decimal list-inside space-y-1 text-[var(--aero-text-muted)]">
              <li>
                Tap the <strong className="text-[var(--aero-text-primary)]">⋮ Menu</strong> button at the top-right corner of Chrome.
              </li>
              <li>
                Tap <strong className="text-[var(--aero-text-primary)]">Install app</strong> (or{' '}
                <strong className="text-[var(--aero-text-primary)]">Add to Home screen</strong>).
              </li>
              <li>Launch AEROLEARN directly from your app drawer with offline caching.</li>
            </ol>
          </AeroPanel>
        </div>
      </AeroModal>
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-[var(--aero-radius-lg)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] px-3.5 py-2 text-xs font-semibold text-[var(--aero-warning-text)] shadow-[var(--aero-shadow-md)]">
      <WifiOff className="w-3.5 h-3.5 shrink-0 text-[var(--aero-warning)]" />
      <span>Offline Mode — Cached study data active</span>
    </div>
  );
};
