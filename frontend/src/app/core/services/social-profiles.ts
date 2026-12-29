/** Official platform destinations only; a blank or invalid setting means no active link. */
export const SOCIAL_PROFILES = [
  { key: 'social.facebook', label: 'Facebook', icon: 'facebook', hosts: ['facebook.com', 'fb.com'] },
  { key: 'social.instagram', label: 'Instagram', icon: 'instagram', hosts: ['instagram.com'] },
  { key: 'social.youtube', label: 'YouTube', icon: 'youtube', hosts: ['youtube.com', 'youtu.be'] },
  { key: 'social.x', label: 'X (Twitter)', icon: 'x', hosts: ['x.com', 'twitter.com'] },
  { key: 'social.linkedin', label: 'LinkedIn', icon: 'linkedin', hosts: ['linkedin.com'] },
] as const;

export type SocialIcon = (typeof SOCIAL_PROFILES)[number]['icon'];

export function socialProfileUrl(key: string, value: string | null | undefined): string | null {
  const profile = SOCIAL_PROFILES.find((item) => item.key === key);
  if (!profile || !value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    if (!(profile.hosts as readonly string[]).some((host) =>
      url.hostname === host || url.hostname.endsWith('.' + host))) return null;
    if (url.pathname === '/' && !url.search) return null;
    return url.href;
  } catch {
    return null;
  }
}
