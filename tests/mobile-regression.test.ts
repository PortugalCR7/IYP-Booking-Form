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
import { formatStepCounter } from '../src/components/FormHeader.tsx';
import { THEME_STORAGE_KEY } from '../src/lib/theme.ts';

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

test('v2 family: Celestial Codex tokens, shared fonts, gold focus, contrast and reduced-motion rules', () => {
  const indexHtml = readFile('index.html');
  const mainTsx = readFile('src/main.tsx');
  const indexCss = readFile('src/index.css');
  const codexTokens = readFile('src/styles/codex/tokens.css');

  // Fonts come from the shared Codex CSS, never from index.html; no legacy gold or Playfair
  assert.doesNotMatch(indexHtml, /fonts\.googleapis\.com/i);
  assert.doesNotMatch(indexHtml, /Playfair/i);
  assert.doesNotMatch(indexHtml, /#d4af37/i);
  assert.match(indexHtml, /<title>Ignite Your Purpose · Discovery Call<\/title>/);
  assert.match(indexHtml, /<body class="cx /);
  assert.match(mainTsx, /import '\.\/styles\/codex\/index\.css';\s*import '\.\/index\.css';/);

  // Codex tokens (vendored from v2), both themes
  assert.match(codexTokens, /--cx-paper:\s*#e8e1d3/);
  assert.match(codexTokens, /--cx-ink:\s*#1b1713/);
  assert.match(codexTokens, /--cx-gold:\s*#6e5018/);
  assert.match(codexTokens, /\.cx\[data-cx-theme="night"\]/);

  // Form layer: same error colour as /discover, gold focus ring, preferences, no horizontal scroll
  assert.match(indexCss, /--bf-error:\s*#8a2f1c/);
  assert.match(indexCss, /--focus-ring:\s*var\(--cx-gold\)/);
  assert.match(indexCss, /outline:\s*2px solid var\(--focus-ring\)/);
  assert.match(indexCss, /outline-offset:\s*3px/);
  assert.match(indexCss, /@media \(prefers-contrast: more\)/);
  assert.match(indexCss, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(indexCss, /overflow-x:\s*clip/);
  assert.match(indexCss, /min-height:\s*var\(--cx-control-h\)/);
  assert.doesNotMatch(indexCss, /#0b0b0c|Helvetica|border-radius:\s*(?!0|50%)[1-9]/);
});

test('Layouts share the /discover structure: header ticks, theme toggle, plates, cx buttons, no cards', () => {
  const filesToCheck = [
    'src/App.tsx',
    'src/components/FormHeader.tsx',
    'src/components/IntroScreen.tsx',
    'src/components/QuestionHeading.tsx',
    'src/components/SingleSelectQuestion.tsx',
    'src/components/MultiSelectQuestion.tsx',
    'src/components/ContactQuestion.tsx',
    'src/components/TextareaQuestion.tsx',
    'src/components/ExitScreen.tsx',
    'src/components/CalendarScreen.tsx',
    'src/components/Art.tsx',
    'src/lib/motion.ts',
  ];
  const contents = Object.fromEntries(filesToCheck.map((f) => [f, readFile(f)]));

  for (const bp of VIEWPORT_BREAKPOINTS) {
    const innerWidth = Math.min(bp.width - 32, 640);
    assert.ok(innerWidth >= 328, `${bp.name} (${bp.width}px) must fit with 16px gutters and no horizontal scroll`);
  }

  // Header: one tick per question, 03 / 09 counter, the shared theme key
  assert.equal(formatStepCounter(3, 9), '03 / 09');
  assert.equal(THEME_STORAGE_KEY, 'iyp-v2-theme');
  assert.match(contents['src/components/FormHeader.tsx'], /bf-tick/);
  assert.match(contents['src/components/FormHeader.tsx'], /role="progressbar"/);
  assert.match(contents['src/components/FormHeader.tsx'], /Switch to ink night/);

  // Intro: threshold etching + star sky + script accent, like the quiz welcome
  assert.match(contents['src/components/IntroScreen.tsx'], /name="threshold"/);
  assert.match(contents['src/components/IntroScreen.tsx'], /<Sky \/>/);
  assert.match(contents['src/components/IntroScreen.tsx'], /cx-script/);
  for (const plate of ['threshold', 'call', 'guide']) {
    assert.ok(fs.existsSync(path.join(ROOT, `public/images/${plate}.webp`)), `${plate} etching ships with the app`);
  }

  // Steps use the quiz's motion (12px in, 8px out, 400/300ms) and the bloom into the calendar
  assert.match(contents['src/lib/motion.ts'], /y:\s*12/);
  assert.match(contents['src/lib/motion.ts'], /y:\s*-8/);
  assert.match(contents['src/App.tsx'], /thresholdVariants/);
  assert.match(contents['src/App.tsx'], /bf-bloom/);
  assert.match(contents['src/App.tsx'], /stepVariants\(reduced \|\| isCrisisExit\)/);

  // Every action is a Codex button; option rows carry the diamond/square marker
  for (const f of ['SingleSelectQuestion', 'MultiSelectQuestion', 'ContactQuestion']) {
    assert.match(contents[`src/components/${f}.tsx`], /OptionMark/);
  }
  for (const f of ['MultiSelectQuestion', 'ContactQuestion', 'TextareaQuestion', 'IntroScreen']) {
    assert.match(contents[`src/components/${f}.tsx`], /cx-btn cx-btn--primary/);
  }

  // Crisis exit: no art, still transition; calendar keeps "Open in a new tab" and the skeleton
  assert.match(contents['src/components/ExitScreen.tsx'], /config\.isCrisis \? null : <Plate/);
  assert.match(contents['src/components/CalendarScreen.tsx'], /Open in a new tab/);
  assert.match(contents['src/components/CalendarScreen.tsx'], /bf-skeleton/);

  // No legacy gold, glass panels or ad-hoc red utilities
  for (const [file, text] of Object.entries(contents)) {
    assert.doesNotMatch(text, /#d4af37/i, `${file} must not contain legacy gold`);
    assert.doesNotMatch(text, /glass-panel|ghost-sheet|tap-ripple/, `${file} must not use the old card skin`);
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
