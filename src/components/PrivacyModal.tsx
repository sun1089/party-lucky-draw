import React from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface PrivacyModalProps {
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ onClose }) => {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      onClick={onClose}
    >
      <div
        className="modal-card privacy-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="privacy-modal-header">
          <div className="privacy-title-wrap">
            <ShieldCheck size={20} />
            <h3 id="privacy-modal-title">Privacy Policy</h3>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close Privacy Policy"
          >
            <X size={18} />
          </button>
        </div>

        <div className="privacy-modal-body">
          <p>
            <strong>Local Data Storage:</strong> Party Lucky Draw stores your number pools,
            draw settings, uploaded Excel entries, and draw history locally in your browser
            (<code>localStorage</code>). We do not upload your participant lists or draw
            records to any external server.
          </p>
          <p>
            <strong>Advertising &amp; Cookies:</strong> When third-party advertising (such as
            Google AdSense) is enabled on this site, ad partners may use cookies or web
            beacons to serve relevant ads and measure ad performance. You can manage or
            opt out of personalized advertising in your browser or Google Ad Settings.
          </p>
          <p>
            <strong>Live Room Sync:</strong> Room codes and draw state are synchronized
            using browser storage and same-origin broadcast channels.
          </p>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
