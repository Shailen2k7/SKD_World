// Supabase connection for saving enquiries.
// Fill these two values from Supabase → Project Settings → API.
// The "anon public" key is meant to be used in the browser: the table only
// allows adding rows, never reading them (see supabase/schema.sql).
window.SKD_CONFIG = {
  supabaseUrl: '',      // e.g. https://abcdefgh.supabase.co
  supabaseAnonKey: ''   // the long "anon public" key
};
