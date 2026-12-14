import { beforeEach, describe, expect, it } from 'vitest';
import { getSavedLanguage, languageStorageKey, saveLanguage } from './index';
import { resources } from './resources';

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

describe('translation resources', () => {
  it('provide a non-empty Swedish and English value for every interface string', () => {
    const swedishKeys = Object.keys(resources.sv.translation).sort();
    const englishKeys = Object.keys(resources.en.translation).sort();

    expect(swedishKeys).toEqual(englishKeys);
    for (const key of swedishKeys as (keyof typeof resources.sv.translation)[]) {
      expect(resources.sv.translation[key].trim(), `Swedish value for ${key}`).not.toBe('');
      expect(resources.en.translation[key].trim(), `English value for ${key}`).not.toBe('');
    }
  });
});
