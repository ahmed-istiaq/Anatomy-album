// Get both values from Supabase Dashboard > Project Settings > API.
// Leave them empty to run in demo mode (data stays in your own browser).
// Use only the "anon" / "publishable" key. NEVER put the "service_role" / "secret" key here.
window.APP_CONFIG = {
  SUPABASE_URL: 'https://ekmozifrilosaavckjbs.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_pYClpWYQXtVoLZvqqrBrtQ_JCOEzjUU',
  // Optional. Paste a Google "Web application" OAuth Client ID here (it is public, not a secret) to let a Like also land on the real YouTube video.
  // Leave it empty and Likes are counted on this website only. See the README, "YouTube likes".
  GOOGLE_CLIENT_ID: '',
  // Optional. The PUBLIC VAPID key for new-video alerts (see README, "New video alerts"). The private key lives only in Supabase.
  VAPID_PUBLIC_KEY: 'BLpRRjB7fT7wgKsIUJFjGT9URTl7-O7Zf4jFQ5TJdvPQ7aKSJ_d00iyWLoD9R9hCSby8T45bGJRGGQBMeqj_mRk'
};
