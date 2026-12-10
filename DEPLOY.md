# Deploying Party Lucky Draw & Enabling Google AdSense

## 1. Enable Google AdSense (Optional)
1. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Replace the placeholder values in `.env` with your real Google AdSense Publisher ID and Ad Unit Slot IDs:
   ```env
   VITE_ADSENSE_CLIENT=ca-pub-YOUR_PUBLISHER_ID
   VITE_ADSENSE_SLOT_LEFT=1111111111
   VITE_ADSENSE_SLOT_RIGHT=2222222222
   VITE_ADSENSE_SLOT_BOTTOM=3333333333
   ```
   - When `VITE_ADSENSE_CLIENT` and the slot IDs are configured, `src/components/AdSpace.tsx` automatically loads the AdSense script and renders live `<ins class="adsbygoogle">` units.
   - When left unconfigured, `AdSpace.tsx` shows clean placeholder Ad Space boxes.
   - All ads and the footer are automatically hidden when entering **Fullscreen** mode.

## 2. Build for Production
```powershell
npm.cmd run build
```
This outputs the static production site into `dist/`.

## 3. Deploy Static Site
Upload `dist/` (or connect this `lucky-draw-app/` directory) to any static host:
- **Vercel / Netlify / Cloudflare Pages**: Set root directory to `lucky-draw-app`, build command `npm run build`, output directory `dist`, and add the `VITE_ADSENSE_*` environment variables in your hosting dashboard.
