import React, { useEffect } from 'react';

interface AdSpaceProps {
  variant: 'sidebar-left' | 'sidebar-right' | 'bottom-banner';
}

const ADSENSE_CLIENT = (import.meta.env.VITE_ADSENSE_CLIENT as string | undefined)?.trim();

const SLOT_IDS: Record<AdSpaceProps['variant'], string | undefined> = {
  'sidebar-left': (import.meta.env.VITE_ADSENSE_SLOT_LEFT as string | undefined)?.trim(),
  'sidebar-right': (import.meta.env.VITE_ADSENSE_SLOT_RIGHT as string | undefined)?.trim(),
  'bottom-banner': (import.meta.env.VITE_ADSENSE_SLOT_BOTTOM as string | undefined)?.trim(),
};

export const hasConfiguredAds = Boolean(
  ADSENSE_CLIENT &&
    !ADSENSE_CLIENT.includes('XXXX') &&
    (SLOT_IDS['sidebar-left'] || SLOT_IDS['sidebar-right'] || SLOT_IDS['bottom-banner'])
);

function ensureAdSenseScript(client: string): void {
  if (typeof document === 'undefined') return;
  const existing = document.querySelector(
    'script[data-adsense-script="true"], script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
  );
  if (existing) return;

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
    client
  )}`;
  script.crossOrigin = 'anonymous';
  script.setAttribute('data-adsense-script', 'true');
  document.head.appendChild(script);
}

export const AdSpace: React.FC<AdSpaceProps> = ({ variant }) => {
  const isSidebar = variant === 'sidebar-left' || variant === 'sidebar-right';
  const slotId = SLOT_IDS[variant];
  const isConfigured = Boolean(
    ADSENSE_CLIENT &&
      !ADSENSE_CLIENT.includes('XXXX') &&
      slotId
  );

  useEffect(() => {
    if (!isConfigured || !ADSENSE_CLIENT) return;
    ensureAdSenseScript(ADSENSE_CLIENT);
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      // Ignore if blocked by an ad blocker
    }
  }, [isConfigured, variant]);

  // Hide empty ad placeholder boxes when AdSense slot IDs are not configured yet
  if (!isConfigured) {
    return null;
  }

  return (
    <aside
      className={`ad-space ${isSidebar ? 'ad-sidebar' : 'ad-bottom-banner'}`}
      aria-label="Advertisement"
      data-ad-slot={variant}
    >
      <ins
        className="adsbygoogle"
        style={{ display: 'block', width: '100%', height: '100%' }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slotId}
        data-ad-format={isSidebar ? 'vertical' : 'horizontal'}
        data-full-width-responsive="true"
      />
    </aside>
  );
};
