import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store';
import { setViewport } from '../store/workspaceSlice';
import type { ViewportProfile } from '../types/morphui';

export function detectViewport(width: number): ViewportProfile {
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

export function useViewportSync() {
  const dispatch = useAppDispatch();
  const viewport = useAppSelector((s) => s.workspace.viewport);

  useEffect(() => {
    const update = () => {
      const next = detectViewport(window.innerWidth);
      if (next !== viewport) {
        dispatch(setViewport(next));
      }
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [dispatch, viewport]);

  return viewport;
}

export function useAccessibilityAndThemeSync() {
  const prefs = useAppSelector((s) => s.auth.user?.preferences);

  useEffect(() => {
    const html = document.documentElement;
    const theme = prefs?.theme || (localStorage.getItem('morphui_theme') as 'dark' | 'light') || 'dark';

    html.classList.remove('dark', 'light');
    html.classList.add(theme);

    html.classList.toggle('a11y-reduced-motion', Boolean(prefs?.reducedMotion));
    html.classList.toggle('a11y-high-contrast', Boolean(prefs?.highContrast));
    html.classList.toggle('a11y-larger-text', Boolean(prefs?.largerText));
  }, [prefs?.theme, prefs?.reducedMotion, prefs?.highContrast, prefs?.largerText]);
}
