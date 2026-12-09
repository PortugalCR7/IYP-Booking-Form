import { useEffect, useState } from 'react';

/** Celestial Codex themes, same as the v2 page and /discover: parchment leads, night is the alternate. */
export type CodexTheme = 'parchment' | 'night';

/** Same key as the v2 landing page and the quiz. */
export const THEME_STORAGE_KEY = 'iyp-v2-theme';

const THEME_COLOR: Record<CodexTheme, string> = { parchment: '#e8e1d3', night: '#11100e' };

function savedTheme(): CodexTheme {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'night' ? 'night' : 'parchment';
  } catch {
    return 'parchment'; // storage blocked
  }
}

/** Theme state; written to <body class="cx" data-cx-theme> so the whole page, overscroll included, follows it. */
export function useCodexTheme(): [CodexTheme, () => void] {
  const [theme, setTheme] = useState<CodexTheme>(savedTheme);

  useEffect(() => {
    document.body.dataset.cxTheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme === 'night' ? 'dark' : 'light');
  }, [theme]);

  const toggle = () =>
    setTheme((current) => {
      const next: CodexTheme = current === 'parchment' ? 'night' : 'parchment';
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // storage blocked: the choice lasts for this visit only
      }
      return next;
    });

  return [theme, toggle];
}
