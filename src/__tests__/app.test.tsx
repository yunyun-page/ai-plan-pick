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

  it('surfaces a visible banner when latest data refresh fails and keeps ad slots hidden', async () => {
    render(<App />);
    await waitFor(() => {
      const banner = screen.getByText(TRANSLATIONS.en.fetchErrorBanner);
      expect(banner.getAttribute('role')).toBe('status');
    });
    const slot = document.querySelector('[data-ad-slot="below-table"]');
    expect(slot).not.toBeNull();
    expect(slot?.hasAttribute('hidden')).toBe(true);
    expect(slot?.getAttribute('aria-hidden')).toBe('true');
  });

  it('uses preset defaults on a clean URL without adding a history entry', async () => {
    const historyLength = window.history.length;
    render(<App />);
    await waitFor(() => {
      expect(window.location.search).toContain('tab=20');
    });
    expect(window.location.search).not.toContain('in=0');
    expect(window.location.search).not.toContain('cache=0');
    expect(window.location.search).not.toContain('out=0');
    expect(window.history.length).toBe(historyLength);
    expect(document.body.textContent).not.toContain('~0 tasks');
    expect(document.body.textContent).toMatch(/~[1-9][\d,]* tasks/);
  });

  it('clamps task parameters to the visible control ranges', async () => {
    window.history.replaceState(null, '', '/?in=999999&cache=1&out=0');
    render(<App />);
    await waitFor(() => {
      expect(window.location.search).toContain('in=50000');
    });
    expect(window.location.search).toContain('cache=0.95');
    expect(window.location.search).toContain('out=200');
    expect(document.body.textContent).not.toContain('~0 tasks');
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
