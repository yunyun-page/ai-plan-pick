// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import App from '../App.tsx';
import { TRANSLATIONS } from '../lib/i18n.ts';

describe('App integration', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    vi.stubGlobal('matchMedia', vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })));
    if (!document.querySelector('meta[name="color-scheme"]')) {
      const meta = document.createElement('meta');
      meta.name = 'color-scheme';
      meta.content = 'light dark';
      document.head.appendChild(meta);
    }
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('surfaces a visible banner when latest data refresh fails', async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toContain(TRANSLATIONS.en.fetchErrorBanner);
    });
  });

  it('restores tab and billing state on browser back navigation', async () => {
    window.history.replaceState(null, '', '/?tab=200&mode=sota&billing=annual');
    render(<App />);
    expect(screen.getByRole('tab', { name: '$200' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('button', { name: 'Annual' }).getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('tab', { name: '$20' }));
    expect(screen.getByRole('tab', { name: '$20' }).getAttribute('aria-selected')).toBe('true');
    expect(window.location.search).toContain('tab=20');

    window.history.back();
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: '$200' }).getAttribute('aria-selected')).toBe('true');
    });
  });
});
