import { describe, expect, it } from 'vitest';
import { SOCIAL_PROFILES, socialProfileUrl } from './social-profiles';

describe('official social profiles', () => {
  it('defines the five supported networks with unique keys', () => {
    expect(SOCIAL_PROFILES).toHaveLength(5);
    expect(new Set(SOCIAL_PROFILES.map((p) => p.key)).size).toBe(5);
  });
  it('accepts complete HTTPS profile URLs including legacy Twitter', () => {
    expect(socialProfileUrl('social.facebook', ' https://www.facebook.com/sddo ')).toBe('https://www.facebook.com/sddo');
    expect(socialProfileUrl('social.x', 'https://twitter.com/sddo')).toBe('https://twitter.com/sddo');
    expect(socialProfileUrl('social.youtube', 'https://www.youtube.com/@sddo')).toBe('https://www.youtube.com/@sddo');
  });
  it('does not link blank, relative, unsafe, or wrong-platform values', () => {
    for (const value of ['', '/profile', 'javascript:alert(1)', 'https://facebook.com.evil.example/sddo',
      'https://evil.example/sddo', 'https://user@facebook.com/sddo', 'https://facebook.com/']) {
      expect(socialProfileUrl('social.facebook', value)).toBeNull();
    }
  });
});
