#!/bin/sh
# Netlify build step: writes js/config.js from the site's environment variables.
# Set SUPABASE_URL and SUPABASE_ANON_KEY in Netlify → Site configuration → Environment variables.
# If they are not set, js/config.js is left as it is (demo mode).
if [ -n "$SUPABASE_URL" ] && [ -n "$SUPABASE_ANON_KEY" ]; then
  printf 'window.SKD_CONFIG = {\n  supabaseUrl: "%s",\n  supabaseAnonKey: "%s"\n};\n' "$SUPABASE_URL" "$SUPABASE_ANON_KEY" > js/config.js
  echo "config.js written from environment variables"
else
  echo "SUPABASE_URL / SUPABASE_ANON_KEY not set: keeping js/config.js (demo mode)"
fi
