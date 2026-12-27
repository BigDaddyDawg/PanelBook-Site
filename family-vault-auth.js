/**
 * Family Vault sign-in. One shared family login for every collector app.
 * Asks for the family password once per phone, then remembers the session
 * (and refreshes it quietly). The public anon key alone no longer opens the data.
 */
(function () {
  const KEY = "family_vault_session_v1";
  let pending = null;
  let declined = false;

  const EMAIL = "family@family-vault.app";
  const cfg = () => window.FAMILY_VAULT || window.TOPLOADER_SUPABASE || window.LARDER_CONFIG || {};
  const base = () => String(cfg().url || "").trim().replace(/\/$/, "");
  const anon = () => String(cfg().anonKey || "").trim();

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "null");
    } catch {
      return null;
    }
  }
  function save(s) {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* ignore */
    }
  }
  function clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }

  async function grant(type, body) {
    const res = await fetch(`${base()}/auth/v1/token?grant_type=${type}`, {
      method: "POST",
      headers: { apikey: anon(), "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    const j = await res.json();
    if (!j.access_token) return null;
    return {
      access_token: j.access_token,
      refresh_token: j.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (j.expires_in || 3600),
    };
  }

  async function signInWithPrompt() {
    for (let i = 0; i < 3; i++) {
      const pw = window.prompt(
        i ? "That password didn't work. Family password:" : "Family password (asked once on this phone):"
      );
      if (!pw) {
        declined = true;
        return null;
      }
      const s = await grant("password", { email: EMAIL, password: pw });
      if (s) {
        save(s);
        return s;
      }
    }
    declined = true;
    return null;
  }

  async function session() {
    let s = load();
    const now = Math.floor(Date.now() / 1000);
    if (s && s.expires_at - 60 > now) return s;
    if (s && s.refresh_token) {
      const r = await grant("refresh_token", { refresh_token: s.refresh_token }).catch(() => null);
      if (r) {
        save(r);
        return r;
      }
      clear();
    }
    if (declined) return null;
    return signInWithPrompt();
  }

  /** Access token for the signed-in family login, or null if not signed in. */
  function token() {
    if (!pending) {
      pending = session()
        .then((s) => (s ? s.access_token : null))
        .catch(() => null)
        .finally(() => {
          pending = null;
        });
    }
    return pending;
  }

  /** Headers for a Supabase REST call. Falls back to the anon key when signed out. */
  async function headers(extra) {
    const t = await token();
    return { apikey: anon(), Authorization: `Bearer ${t || anon()}`, ...(extra || {}) };
  }

  window.FamilyVaultAuth = { token, headers, signOut: clear };
})();
