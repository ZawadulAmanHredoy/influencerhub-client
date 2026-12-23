const bdt = new Intl.NumberFormat('en-IN');

export const formatBDT = (n) => (n == null ? '' : `৳${bdt.format(n)}`);

export function formatCount(n) {
  if (!n) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, '')}K`;
  return String(n);
}

export const PLATFORM_LABELS = { tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube', facebook: 'Facebook' };
export const PLATFORMS = Object.keys(PLATFORM_LABELS);

export const NICHES = ['fashion', 'beauty', 'food', 'tech', 'lifestyle', 'travel', 'fitness', 'gaming', 'education', 'comedy', 'music', 'parenting', 'business', 'other'];
export const nicheLabel = (n) => n.charAt(0).toUpperCase() + n.slice(1);

export const DIVISIONS = ['Dhaka', 'Chattogram', 'Rajshahi', 'Khulna', 'Barishal', 'Sylhet', 'Rangpur', 'Mymensingh'];

export const LANGUAGES = ['Bangla', 'English', 'Hindi', 'Urdu', 'Arabic'];

export const PLATFORM_TINTS = { tiktok: '#F0EEF0', instagram: '#E9E6EA', youtube: '#E0DCE1', facebook: '#F4F3F4' };

/** Small Cloudinary transform for thumbnails. */
export function cld(url, transform = 'c_fill,w_600,h_750,q_auto,f_auto') {
  if (!url || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/${transform}/`);
}

// Hire posts. Keys must match the server's constants.js.
export const INDUSTRY_LABELS = {
  fashion: 'Fashion', beauty: 'Beauty', travel: 'Travel', food: 'Food', tech: 'Tech', fitness: 'Fitness',
  lifestyle: 'Lifestyle', education: 'Education', gaming: 'Gaming', parenting: 'Parenting', health: 'Health',
  finance: 'Finance', automotive: 'Automotive', real_estate: 'Real estate', other: 'Other',
};
export const INDUSTRIES = Object.keys(INDUSTRY_LABELS);

export const VIDEO_LENGTH_LABELS = {
  under_15s: 'Under 15 seconds', '15_30s': '15 to 30 seconds', '30_60s': '30 to 60 seconds',
  '1_3m': '1 to 3 minutes', '3_10m': '3 to 10 minutes', over_10m: 'Over 10 minutes',
};
export const VIDEO_LENGTHS = Object.keys(VIDEO_LENGTH_LABELS);

export const CONTENT_TYPE_LABELS = { review: 'Review or try-on', unboxing: 'Unboxing', tutorial: 'Tutorial', vlog: 'Vlog', shoutout: 'Shout-out', other: 'Other' };
export const CONTENT_TYPES = Object.keys(CONTENT_TYPE_LABELS);

export const platformList = (ps = []) => ps.map((p) => PLATFORM_LABELS[p] || p).join(', ');

/** "Unlimited hire posts", "1 hire post", "5 hire posts": a plan limit, where -1 means no limit. */
export const limitText = (n, one, many) => (n === -1 ? `Unlimited ${many}` : `${n} ${n === 1 ? one : many}`);

/**
 * The like count to show next to a connected account's followers: a Facebook Page's own likes, else
 * the likes (reactions on Facebook) added up over its latest posts. Labelled for what it really is.
 * @returns {{ short: string, long: string, value: number } | null}
 */
export function socialLikes(s) {
  if (s.platform === 'facebook' && s.pageLikes != null) return { short: 'Page likes', long: 'Page likes', value: s.pageLikes };
  if (s.recentLikes != null && s.postsSampled > 0) {
    const word = s.platform === 'facebook' ? 'Reactions' : 'Likes';
    return { short: `${word} (last ${s.postsSampled} posts)`, long: `${word} on the last ${s.postsSampled} posts`, value: s.recentLikes };
  }
  return null;
}
