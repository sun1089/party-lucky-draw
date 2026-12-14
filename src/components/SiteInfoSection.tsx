import React from 'react';
import { HelpCircle, Sparkles, Shield, Users } from 'lucide-react';

export const SiteInfoSection: React.FC = () => {
  return (
    <section className="site-info-section" aria-label="Guide and Frequently Asked Questions">
      <div className="info-grid">
        <article className="card info-card">
          <div className="info-card-title">
            <Sparkles size={18} />
            <h2>How to Use Party Lucky Draw</h2>
          </div>
          <ol className="info-list">
            <li>
              <strong>Set Your Pool:</strong> Open <em>Settings &amp; Pool</em> to pick a number
              range (such as <code>1–100</code>), paste a custom list, or upload an{' '}
              <code>.xlsx</code> / <code>.csv</code> guest list.
            </li>
            <li>
              <strong>Choose Prize &amp; Theme:</strong> Set the prize label, how many numbers to
              draw per round, and switch between 6 themes (White, Dark, Chinese Lunar New Year,
              New Year&apos;s Eve, Easter, and Christmas).
            </li>
            <li>
              <strong>Run the Draw:</strong> Click <strong>DRAW</strong> for an animated reveal
              with confetti and optional sound effects. Drawn numbers are automatically excluded
              from future rounds unless you turn repeat prevention off.
            </li>
            <li>
              <strong>Go Fullscreen or Share Live:</strong> Use the top-right fullscreen button for
              projectors and TVs (all menus and ads are hidden), or start a <strong>Party Room</strong>{' '}
              so guests can scan the QR code to watch live.
            </li>
          </ol>
        </article>

        <article className="card info-card">
          <div className="info-card-title">
            <Users size={18} />
            <h2>Built for Every Celebration</h2>
          </div>
          <p className="info-para">
            Party Lucky Draw is designed for hosts running raffles, door-prize giveaways, and
            team-building games without complicated setup:
          </p>
          <ul className="info-list">
            <li>
              <strong>Chinese Lunar New Year:</strong> Crimson &amp; imperial gold lantern theme
              for family gatherings and company banquets.
            </li>
            <li>
              <strong>Christmas &amp; New Year&apos;s Eve:</strong> Festive holiday gift exchanges
              and midnight countdown raffles.
            </li>
            <li>
              <strong>Easter &amp; Spring Events:</strong> Bright pastel styling for school
              activities, community fairs, and seasonal parties.
            </li>
            <li>
              <strong>Clean White &amp; Dark Modes:</strong> Minimalist layouts for corporate
              town halls, classrooms, and livestreams.
            </li>
          </ul>
        </article>
      </div>

      <article className="card info-card faq-card">
        <div className="info-card-title">
          <HelpCircle size={18} />
          <h2>Frequently Asked Questions</h2>
        </div>
        <div className="faq-grid">
          <div className="faq-item">
            <h3>Are the lucky draw results fair and random?</h3>
            <p>
              Yes. Each draw shuffles the available pool using the browser&apos;s cryptographic
              random generator (<code>crypto.getRandomValues</code>) so every remaining entry has
              an equal chance of being selected.
            </p>
          </div>
          <div className="faq-item">
            <h3>Is my uploaded Excel guest list stored on a server?</h3>
            <p>
              No. Excel and CSV files are parsed directly inside your browser, and your draw
              records stay in local browser storage (<code>localStorage</code>). You can export
              your draw history back to <code>.xlsx</code> at any time.
            </p>
          </div>
          <div className="faq-item">
            <h3>Can I prevent the same number from winning twice?</h3>
            <p>
              Yes. Auto-exclude is enabled by default so drawn numbers are removed from the
              available pool. You can also manually exclude specific numbers or restore them in{' '}
              <em>Settings &amp; Pool</em>.
            </p>
          </div>
          <div className="faq-item">
            <h3>How do I hide ads and menus when projecting on a TV?</h3>
            <p>
              Click the <strong>Fullscreen</strong> icon in the top-right header. Fullscreen mode
              automatically hides navigation bars, room controls, footer links, and all ad units.
            </p>
          </div>
        </div>
      </article>

      <article className="card info-card about-contact-card">
        <div className="info-card-title">
          <Shield size={18} />
          <h2>About &amp; Contact</h2>
        </div>
        <p className="info-para">
          <strong>Party Lucky Draw</strong> (<code>luckydraw.space</code>) is a free,
          browser-based raffle and prize drawing tool built for events, parties, and classrooms.
          For questions, feedback, or support, contact{' '}
          <a href="mailto:support@luckydraw.space">support@luckydraw.space</a>.
        </p>
      </article>
    </section>
  );
};
