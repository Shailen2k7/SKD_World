#!/bin/sh
# Netlify build step: writes js/config.js from the site's environment variables.
# Set SUPABASE_URL and SUPABASE_ANON_KEY in Netlify → Site configuration → Environment variables.
# If they are not set, js/config.js is left as it is (demo mode).
if [ -n "$SUPABASE_URL" ] && [ -n "$SUPABASE_ANON_KEY" ]; then
  printf 'window.SKD_CONFIG = {\n  supabaseUrl: "%s",\n  supabaseAnonKey: "%s"\n};\n' "$SUPABASE_URL" "$SUPABASE_ANON_KEY" > js/config.js
  echo "config.js written from environment variables"
  # Also keep a copy of the text and photo changes made in the CRM, so first-time visitors see them at once.
  # Newer changes are still fetched live by js/cms.js. If this step fails, nothing else is affected.
  CONTENT=$(curl -fsS -m 20 -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $SUPABASE_ANON_KEY" "${SUPABASE_URL%/}/rest/v1/site_content?select=page,key,value" 2>/dev/null || true)
  case "$CONTENT" in
    "["*"]") printf 'window.SKD_CONTENT = %s;\n' "$CONTENT" >> js/config.js; echo "website content copied" ;;
    *) echo "no website content yet" ;;
  esac
else
  echo "SUPABASE_URL / SUPABASE_ANON_KEY not set: keeping js/config.js (demo mode)"
fi
