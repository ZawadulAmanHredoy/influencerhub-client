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

export const PLATFORM_TINTS = { tiktok: '#E4DEFF', instagram: '#FFE3D6', youtube: '#D8F1E6', facebook: '#FFF1C9' };

/** Small Cloudinary transform for thumbnails. */
export function cld(url, transform = 'c_fill,w_600,h_750,q_auto,f_auto') {
  if (!url || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/${transform}/`);
}
