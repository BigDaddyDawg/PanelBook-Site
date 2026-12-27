/* PanelBook scanner config.
   Anon key is safe to expose: RLS allows read of owned_comics + insert to scan inbox.
   Writes to the live master go through the commit-owned Edge Function, gated by PIN. */
window.PANELBOOK_CONFIG = {
  SUPABASE_URL: "https://oaonarmpqybbvtldlusx.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_OrFwBgK_07qSvS6myJNHGA_84D6Z-Oj",
  SCANS_TABLE: "panelbook_scans",
  OWNED_TABLE: "owned_comics",
  COMMIT_FUNCTION: "commit-owned",
};

/* Shared family login (password asked once per phone, never stored here). */
window.FAMILY_VAULT = { url: window.PANELBOOK_CONFIG.SUPABASE_URL, anonKey: window.PANELBOOK_CONFIG.SUPABASE_ANON_KEY };
