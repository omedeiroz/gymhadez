// Camada de dados. Tudo que o app salva passa por aqui.
// Para virar multiusuário de verdade, troque Auth e save/load por um servidor
// (Supabase, Firebase, API própria) mantendo as mesmas funções.
{
  const KEY = 'ficha:contas', DATA = 'ficha:dados:';
  const mem = {};
  const read = k => { try { const v = localStorage.getItem(k); if (v !== null) return JSON.parse(v); } catch {} return mem[k] ?? null; };
  const write = (k, v) => { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  async function hash(pass, salt) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
    return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: 210000 }, k, 256));
  }
  const accounts = () => read(KEY) || { users: [], current: null };
  const mail = s => String(s).trim().toLowerCase();

  const Auth = {
    hasUsers: () => accounts().users.length > 0,
    current() { const a = accounts(); return a.users.find(u => u.id === a.current) || null; },
    async signUp({ name, email, pass }) {
      const a = accounts(); email = mail(email);
      if (a.users.some(u => u.email === email)) throw Error('Já existe uma conta com esse e-mail neste aparelho.');
      const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
      const u = { id: uid(), name: name.trim(), email, salt, hash: await hash(pass, salt), created: Date.now() };
      a.users.push(u); a.current = u.id; write(KEY, a);
      navigator.storage?.persist?.().catch(() => {});
      return u;
    },
    async signIn({ email, pass }) {
      const a = accounts(), u = a.users.find(u => u.email === mail(email));
      if (!u || await hash(pass, u.salt) !== u.hash) throw Error('E-mail ou senha não conferem.');
      a.current = u.id; write(KEY, a); return u;
    },
    async resetPass({ email, pass }) {
      const a = accounts(), u = a.users.find(u => u.email === mail(email));
      if (!u) throw Error('Não há conta com esse e-mail neste aparelho.');
      u.salt = b64(crypto.getRandomValues(new Uint8Array(16))); u.hash = await hash(pass, u.salt);
      a.current = u.id; write(KEY, a); return u;
    },
    rename(name) { const a = accounts(); const u = a.users.find(u => u.id === a.current); u.name = name; write(KEY, a); },
    signOut() { const a = accounts(); a.current = null; write(KEY, a); },
    remove(id) {
      const a = accounts(); a.users = a.users.filter(u => u.id !== id); a.current = null; write(KEY, a);
      delete mem[DATA + id]; try { localStorage.removeItem(DATA + id); } catch {}
    }
  };

  const blank = () => ({ v: 1, profile: { height: null, goal: null, rest: 60, sound: true }, weights: [], fichas: [], custom: [], sessions: [], active: null });
  const Store = {
    uid, blank,
    load(id) { const d = read(DATA + id), b = blank(); return d ? { ...b, ...d, profile: { ...b.profile, ...d.profile } } : b; },
    save: (id, d) => write(DATA + id, d),
    // Aceita só o formato que o próprio app exporta.
    parseBackup(text) {
      const d = JSON.parse(text)?.dados;
      const ok = d && ['weights', 'fichas', 'sessions'].every(k => Array.isArray(d[k]))
        && d.fichas.every(f => f && f.id && Array.isArray(f.ex)) && d.weights.every(w => w && +w.t && +w.kg)
        && d.sessions.every(s => s && +s.start && +s.end && Array.isArray(s.ex) && s.ex.every(x => x && Array.isArray(x.sets)));
      if (!ok) throw Error('Esse arquivo não é um backup do GymHadez.');
      d.custom = Array.isArray(d.custom) ? d.custom.filter(c => c && typeof c.name === 'string') : [];
      const b = blank(); return { ...b, ...d, profile: { ...b.profile, ...d.profile }, active: null };
    }
  };
  Object.assign(self, { Auth, Store });
}
