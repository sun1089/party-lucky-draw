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

  return (
    <aside
      className={`ad-space ${isSidebar ? 'ad-sidebar' : 'ad-bottom-banner'}`}
      aria-label="Advertisement space"
      data-ad-slot={variant}
    >
      {isConfigured ? (
        <ins
          className="adsbygoogle"
          style={{ display: 'block', width: '100%', height: '100%' }}
          data-ad-client={ADSENSE_CLIENT}
          data-ad-slot={slotId}
          data-ad-format={isSidebar ? 'vertical' : 'horizontal'}
          data-full-width-responsive="true"
        />
      ) : (
        <>
          <div className="ad-label">AD SPACE</div>
          <div className="ad-dimensions">
            {isSidebar ? '160 × 600' : '728 × 90'}
          </div>
          <div className="ad-subtext">
            {isSidebar ? 'Sponsor / Side Ad Slot' : 'Sponsor / Bottom Banner Ad Slot'}
          </div>
        </>
      )}
    </aside>
  );
};
