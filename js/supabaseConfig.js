// Sceglie il database in base all'indirizzo da cui si apre l'app:
// - darsenal-info.netlify.app (l'app vera)  -> database VERO
// - qualsiasi altro indirizzo (anteprime Netlify, localhost) -> database di PROVA
const PROD_HOST = 'darsenal-info.netlify.app';
const IS_PROD = location.hostname === PROD_HOST;

const SUPABASE_URL = IS_PROD
  ? 'https://uoicamwesrlpixdeymqe.supabase.co'
  : 'https://eaywunfjsrszwhotutxo.supabase.co';
const SUPABASE_KEY = IS_PROD
  ? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVvaWNhbXdlc3JscGl4ZGV5bXFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAyMzgyMjUsImV4cCI6MjEwNTgxNDIyNX0.MjqXHwzagfRTB6o9GpANeM_QopCso_48UUu2Blune-o'
  : 'sb_publishable_faKLyBHh_yg1Y70Jx5TmRQ_iqgzxUqV';

if (!IS_PROD && SUPABASE_URL.startsWith('INCOLLA')) {
  alert("Database di prova non configurato: l'app non si collega, per non toccare i dati veri.");
  throw new Error('Database di prova non configurato');
}

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  global: { fetch: window.fetchResiliente || fetch }
});

// Etichetta rossa ben visibile quando si usa il database di prova
if (!IS_PROD) {
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('div');
    b.textContent = 'AMBIENTE DI PROVA';
    b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:env(safe-area-inset-top,0px);z-index:99998;' +
      'background:#dc2626;color:#fff;font:800 10px sans-serif;letter-spacing:.08em;padding:2px 10px;border-radius:0 0 8px 8px;pointer-events:none';
    document.body.appendChild(b);
  });
}
