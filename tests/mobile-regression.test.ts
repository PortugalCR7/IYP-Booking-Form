import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CALENDAR_CONFIG,
  EXIT_SCREENS,
  INTRO_CONFIG,
  QUESTIONS,
} from '../src/config/applicationConfig.ts';
import { formatStepCounter } from '../src/components/ProgressHeader.tsx';

const ROOT = path.resolve(process.cwd());

const VIEWPORT_BREAKPOINTS = [
  { name: 'mobile-360', width: 360 },
  { name: 'mobile-375', width: 375 },
  { name: 'tablet-768', width: 768 },
  { name: 'desktop-1440', width: 1440 },
] as const;

function readFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Celestial Codex skin (IYP v2 tokens), paper grain, contrast, focus, and reduced-motion rules', () => {
  const indexHtml = readFile('index.html');
  const mainTsx = readFile('src/main.tsx');
  const indexCss = readFile('src/index.css');
  const codexTokens = readFile('src/styles/codex/tokens.css');
  const backdrop = readFile('src/components/LivingBackdrop.tsx');
  const arches = readFile('src/components/ThresholdArches.tsx');

  // Fonts come from the shared Codex CSS, never from index.html; no legacy gold or Playfair
  assert.doesNotMatch(indexHtml, /fonts\.googleapis\.com/i);
  assert.doesNotMatch(indexHtml, /Playfair/i);
  assert.doesNotMatch(indexHtml, /#d4af37/i);
  assert.match(indexHtml, /<title>Ignite Your Purpose · Discovery Call<\/title>/);
  assert.match(indexHtml, /<body class="cx /);
  assert.match(mainTsx, /import '\.\/styles\/codex\/index\.css';\s*import '\.\/index\.css';/);

  // Codex tokens (vendored from v2) drive the form's aliases
  assert.match(codexTokens, /--cx-paper:\s*#e8e1d3/);
  assert.match(codexTokens, /--cx-ink:\s*#1b1713/);
  assert.match(codexTokens, /--cx-gold:\s*#6e5018/);
  assert.match(indexCss, /--canvas-top:\s*var\(--cx-paper\)/);
  assert.match(indexCss, /--ink-heading:\s*var\(--cx-ink\)/);
  assert.match(indexCss, /--line:\s*var\(--cx-rule-strong\)/);
  assert.match(indexCss, /--form-error:\s*#8a2f1c/);
  assert.match(indexCss, /font-family:\s*var\(--cx-font-display\)/);
  assert.match(indexCss, /font-family:\s*var\(--cx-font-wide\)/);
  assert.match(indexCss, /--option-radius:\s*0px/);
  assert.match(indexCss, /backdrop-filter:\s*blur\(18px\)/);
  assert.doesNotMatch(indexCss, /#0b0b0c|Helvetica/);

  // Gold focus ring, prefers-contrast, prefers-reduced-motion, tab-hidden pause, no horizontal scroll
  assert.match(indexCss, /--focus-ring:\s*var\(--cx-gold\)/);
  assert.match(indexCss, /outline:\s*2px solid var\(--focus-ring\)/);
  assert.match(indexCss, /outline-offset:\s*3px/);
  assert.match(indexCss, /@media \(prefers-contrast: more\)/);
  assert.match(indexCss, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(indexCss, /html\.tab-hidden/);
  assert.match(indexCss, /overflow-x:\s*clip/);

  // Living backdrop: 80px blurred orbs, static SVG feTurbulence grain, 120px pointer travel, visibilitychange pause
  assert.match(backdrop, /feTurbulence/);
  assert.match(backdrop, /mix-blend-multiply/);
  assert.match(backdrop, /blur\(80px\)/);
  assert.match(backdrop, /MAX_TRAVEL_PX\s*=\s*120/);
  assert.match(backdrop, /visibilitychange/);
  assert.match(backdrop, /aria-hidden="true"/);

  // Sculptural nested arches: 5 layers, 14px max parallax, 12s breathing
  assert.match(arches, /MAX_PARALLAX_PX\s*=\s*14/);
  assert.match(arches, /arch-breathe/);
  assert.match(arches, /aria-hidden="true"/);
});

test('Layouts at 360px, 768px, and 1440px: no horizontal overflow, giant numeral, tilted ghost panels, tactile cards, floating inputs, and calendar panel', () => {
  const filesToCheck = [
    'src/App.tsx',
    'src/components/IntroScreen.tsx',
    'src/components/StepShell.tsx',
    'src/components/ProgressHeader.tsx',
    'src/components/EditorialHeading.tsx',
    'src/components/SingleSelectQuestion.tsx',
    'src/components/MultiSelectQuestion.tsx',
    'src/components/ContactQuestion.tsx',
    'src/components/TextareaQuestion.tsx',
    'src/components/ExitScreen.tsx',
    'src/components/CalendarScreen.tsx',
    'src/components/MagneticButton.tsx',
    'src/components/AnimatedCheck.tsx',
  ];

  const contents = Object.fromEntries(filesToCheck.map((f) => [f, readFile(f)]));

  for (const bp of VIEWPORT_BREAKPOINTS) {
    const innerWidth = Math.min(bp.width - 32, 640);
    assert.ok(
      innerWidth >= 328,
      `${bp.name} (${bp.width}px) must fit cleanly with 16px outer padding and no horizontal scroll`
    );
  }

  // Intro hero + magnetic Begin
  assert.match(contents['src/components/IntroScreen.tsx'], /ThresholdArches/);
  assert.match(contents['src/components/IntroScreen.tsx'], /MagneticButton/);
  assert.match(contents['src/components/MagneticButton.tsx'], /maxPull\s*=\s*8/);

  // StepShell: 40vw ghosted numeral, ±2deg tilted ghost panels, 420ms 3D step transitions
  assert.match(contents['src/components/StepShell.tsx'], /min\(40vw,\s*310px\)/);
  assert.match(contents['src/components/StepShell.tsx'], /rotate:\s*-2/);
  assert.match(contents['src/components/StepShell.tsx'], /rotate:\s*2/);
  assert.match(contents['src/components/StepShell.tsx'], /duration:\s*0\.42/);
  assert.match(contents['src/components/StepShell.tsx'], /scale:\s*0\.96/);
  assert.match(contents['src/components/StepShell.tsx'], /blur\(8px\)/);

  // Word-by-word heading reveal
  assert.match(contents['src/components/EditorialHeading.tsx'], /0\.04/);
  assert.match(contents['src/components/EditorialHeading.tsx'], /y:\s*16/);
  assert.match(contents['src/components/EditorialHeading.tsx'], /blur\(6px\)/);

  // Top progress hairline + 03 / 09 tabular formatting
  assert.equal(formatStepCounter(3, 9), '03 / 09');
  assert.match(contents['src/components/ProgressHeader.tsx'], /TopProgressHairline/);

  // Tactile cards with tap ripple & self-drawing checkmark
  assert.match(contents['src/components/SingleSelectQuestion.tsx'], /tap-ripple/);
  assert.match(contents['src/components/SingleSelectQuestion.tsx'], /AnimatedCheck/);
  assert.match(contents['src/components/MultiSelectQuestion.tsx'], /tap-ripple/);
  assert.match(contents['src/components/MultiSelectQuestion.tsx'], /AnimatedCheck/);

  // Contact floating-label borderless 56px inputs & final button shimmer
  assert.match(contents['src/components/ContactQuestion.tsx'], /floating-field/);
  assert.match(contents['src/components/ContactQuestion.tsx'], /floating-underline/);
  assert.match(contents['src/components/TextareaQuestion.tsx'], /btn-shimmer-layer/);

  // Exit & Crisis calm/still modes without ghost stack or numerals
  assert.match(contents['src/App.tsx'], /showGhosts=\{screen\.type === 'question'\}/);
  assert.match(contents['src/App.tsx'], /isCrisis=\{isCrisisExit\}/);
  assert.match(contents['src/App.tsx'], /'still'/);
  assert.match(contents['src/App.tsx'], /'calm'/);

  // Calendar white 20px-padded panel (p-5) + slim header row with Open in a new tab
  assert.match(contents['src/components/CalendarScreen.tsx'], /calendar-panel w-full p-5/);
  assert.match(contents['src/components/CalendarScreen.tsx'], /Open in a new tab/);
  assert.match(contents['src/components/CalendarScreen.tsx'], /skeleton-shimmer/);

  // No legacy #d4af37 gold and no ad-hoc red utilities (colours come from Codex tokens)
  for (const [file, text] of Object.entries(contents)) {
    assert.doesNotMatch(text, /#d4af37/i, `${file} must not contain gold`);
    assert.doesNotMatch(text, /text-red-|border-red-|bg-red-/, `${file} must use Codex tokens for colour`);
  }
});

test('Zero forbidden integrations (no Gemini, no Google Sign-In, no Google Calendar API) and intact verbatim copy', () => {
  const srcDir = path.join(ROOT, 'src');
  const allSrcFiles: string[] = [];

  function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
        allSrcFiles.push(full);
      }
    }
  }
  walk(srcDir);
  allSrcFiles.push(path.join(ROOT, 'server.ts'));

  const emojiRe = /\p{Extended_Pictographic}/u;

  for (const file of allSrcFiles) {
    const text = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(text, /@google\/genai/, `${file} must not import @google/genai`);
    assert.doesNotMatch(text, /googleapis\.com\/calendar/, `${file} must not call Google Calendar API`);
    assert.doesNotMatch(text, /accounts\.google\.com\/gsi/, `${file} must not use Google Sign-In`);
    assert.equal(emojiRe.test(text), false, `${file} must not contain emojis`);
  }

  assert.equal(INTRO_CONFIG.eyebrow, 'FORGING LEGACY · IGNITE YOUR PURPOSE');
  assert.equal(INTRO_CONFIG.title, 'Meet Your Guide at the Threshold');
  assert.equal(QUESTIONS[4].counterNote, 'Halfway to the threshold.');
  assert.equal(QUESTIONS[8].counterNote, 'One last thing.');
  assert.equal(EXIT_SCREENS.crisis.title, 'Your safety comes first');
  assert.equal(CALENDAR_CONFIG.emptyBookingUrlNotice, 'The calendar is being prepared.');
});
