import React from 'react';
import { ThemeId } from '../types';

interface ThemeDecorationsProps {
  themeId: ThemeId;
}

const PARTICLES = [
  { left: '5%', delay: '0s', duration: '15s', scale: 1 },
  { left: '15%', delay: '2.5s', duration: '18s', scale: 0.8 },
  { left: '27%', delay: '1s', duration: '16s', scale: 1.05 },
  { left: '41%', delay: '4s', duration: '19s', scale: 0.85 },
  { left: '57%', delay: '0.8s', duration: '17s', scale: 0.95 },
  { left: '71%', delay: '3.2s', duration: '16s', scale: 1.1 },
  { left: '84%', delay: '1.8s', duration: '15s', scale: 0.85 },
  { left: '93%', delay: '4.5s', duration: '20s', scale: 1 },
];

function renderSvgGlyph(themeId: ThemeId, variant: number): React.ReactNode {
  switch (themeId) {
    case 'cny':
      return variant % 2 === 0 ? (
        <svg width="32" height="40" viewBox="0 0 32 40" fill="none">
          <line x1="16" y1="0" x2="16" y2="5" stroke="#F7C948" strokeWidth="2" />
          <rect x="11" y="5" width="10" height="3" rx="1" fill="#F7C948" />
          <ellipse cx="16" cy="18" rx="11" ry="11" fill="#DC2626" stroke="#F7C948" strokeWidth="1.5" />
          <path d="M16 7C12 12 12 24 16 29M16 7C20 12 20 24 16 29" stroke="#F7C948" strokeWidth="1.2" />
          <rect x="12" y="28" width="8" height="3" rx="1" fill="#F7C948" />
          <line x1="16" y1="31" x2="16" y2="39" stroke="#F7C948" strokeWidth="1.8" />
        </svg>
      ) : (
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <circle cx="14" cy="14" r="12" fill="#F7C948" stroke="#B45309" strokeWidth="1.5" />
          <rect x="10" y="10" width="8" height="8" rx="1" fill="#7F0A16" />
        </svg>
      );

    case 'newyear':
      return variant % 2 === 0 ? (
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
          <path
            d="M16 2L18.8 11.2L28 14L18.8 16.8L16 26L13.2 16.8L4 14L13.2 11.2L16 2Z"
            fill="#FACC15"
          />
          <circle cx="7" cy="6" r="2" fill="#38BDF8" />
          <circle cx="25" cy="24" r="2" fill="#C084FC" />
        </svg>
      ) : (
        <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
          <circle cx="15" cy="15" r="2.5" fill="#FDE047" />
          <path
            d="M15 3V8M15 22V27M3 15H8M22 15H27M6.5 6.5L10 10M20 20L23.5 23.5M23.5 6.5L20 10M10 20L6.5 23.5"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'easter':
      return variant % 2 === 0 ? (
        <svg width="28" height="34" viewBox="0 0 28 34" fill="none">
          <path
            d="M14 2C8 2 3 12 3 20C3 27 7.8 32 14 32C20.2 32 25 27 25 20C25 12 20 2 14 2Z"
            fill="#F9A8D4"
            stroke="#EC4899"
            strokeWidth="1.5"
          />
          <path d="M5 17H23M6 23H22" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="14" cy="11" r="2.5" fill="#A78BFA" />
        </svg>
      ) : (
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <circle cx="14" cy="8" r="4" fill="#FDE047" />
          <circle cx="20" cy="14" r="4" fill="#A78BFA" />
          <circle cx="14" cy="20" r="4" fill="#34D399" />
          <circle cx="8" cy="14" r="4" fill="#F472B6" />
          <circle cx="14" cy="14" r="3.5" fill="#FFFFFF" />
        </svg>
      );

    case 'christmas':
      return variant % 2 === 0 ? (
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <path
            d="M14 2V26M2 14H26M5.5 5.5L22.5 22.5M22.5 5.5L5.5 22.5"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="14" cy="14" r="3" fill="#BAE6FD" />
        </svg>
      ) : (
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <rect x="5" y="11" width="18" height="14" rx="2" fill="#EF4444" />
          <rect x="3" y="8" width="22" height="4" rx="1.5" fill="#DC2626" />
          <rect x="12.5" y="8" width="3" height="17" fill="#FACC15" />
          <circle cx="11" cy="6" r="2.5" stroke="#FACC15" strokeWidth="1.8" />
          <circle cx="17" cy="6" r="2.5" stroke="#FACC15" strokeWidth="1.8" />
        </svg>
      );

    case 'light':
      return variant % 2 === 0 ? (
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
          <path
            d="M13 2L15.6 10.4L24 13L15.6 15.6L13 24L10.4 15.6L2 13L10.4 10.4L13 2Z"
            fill="#3B82F6"
            opacity="0.7"
          />
        </svg>
      ) : (
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
          <rect
            x="6"
            y="6"
            width="14"
            height="14"
            rx="4"
            transform="rotate(20 13 13)"
            stroke="#7C3AED"
            strokeWidth="2.2"
          />
        </svg>
      );

    case 'dark':
    default:
      return variant % 2 === 0 ? (
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <path
            d="M19.5 18.5A8.5 8.5 0 0 1 9.5 8.5A8.5 8.5 0 1 0 19.5 18.5Z"
            fill="#38BDF8"
          />
        </svg>
      ) : (
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
          <path
            d="M13 2L15.6 10.4L24 13L15.6 15.6L13 24L10.4 15.6L2 13L10.4 10.4L13 2Z"
            fill="#A855F7"
          />
        </svg>
      );
  }
}

export const ThemeDecorations: React.FC<ThemeDecorationsProps> = ({ themeId }) => {
  return (
    <div className="theme-decorations" aria-hidden="true">
      {PARTICLES.map((p, idx) => (
        <span
          key={`${themeId}-${idx}`}
          className={`floating-glyph ${themeId === 'christmas' ? 'fall-down' : 'float-gentle'}`}
          style={{
            left: p.left,
            animationDelay: p.delay,
            animationDuration: p.duration,
            transform: `scale(${p.scale})`,
          }}
        >
          {renderSvgGlyph(themeId, idx)}
        </span>
      ))}
    </div>
  );
};

export const ThemeCornerShowcase: React.FC<ThemeDecorationsProps> = ({ themeId }) => {
  return (
    <div className="arena-corner-items" aria-hidden="true">
      <div className="corner-item corner-left">{renderSvgGlyph(themeId, 0)}</div>
      <div className="corner-item corner-right">{renderSvgGlyph(themeId, 1)}</div>
    </div>
  );
};
