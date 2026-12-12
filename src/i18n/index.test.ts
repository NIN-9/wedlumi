import { beforeEach, describe, expect, it } from 'vitest';
import { getSavedLanguage, languageStorageKey, saveLanguage } from './index';

describe('language preference', () => {
  beforeEach(() => localStorage.clear());

  it('defaults to Swedish', () => {
    expect(getSavedLanguage()).toBe('sv');
  });

  it('stores and reads English across page loads', () => {
    saveLanguage('en');
    expect(localStorage.getItem(languageStorageKey)).toBe('en');
    expect(getSavedLanguage()).toBe('en');
  });

  it('falls back to Swedish for an unsupported saved value', () => {
    localStorage.setItem(languageStorageKey, 'fr');
    expect(getSavedLanguage()).toBe('sv');
  });
});
