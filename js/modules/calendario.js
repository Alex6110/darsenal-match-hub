// -------------------------------------------------------------
// CALENDARIO MENSILE (Partite -> vista "Calendario")
// Mostra partite di torneo (T), amichevoli (AM) e allenamenti (A) di tutte le fasi
// -------------------------------------------------------------
let calMese = new Date();            // mese mostrato
let calGiornoSel = null;             // 'YYYY-MM-DD' del giorno toccato
let calEventi = [];                  // tutti gli eventi caricati
let calVistaAttiva = 'elenco';

const CAL_STILI = {
  torneo:      { sigla: 'T',  nome: 'TORNEO',      badge: 'bg-burgundy text-white',  scheda: 'border-burgundy',   testo: 'text-burgundy' },
  amichevole:  { sigla: 'AM', nome: 'AMICHEVOLE',  badge: 'bg-amber-500 text-white', scheda: 'border-amber-500',  testo: 'text-amber-700' },
  allenamento: { sigla: 'A',  nome: 'ALLENAMENTO', badge: 'bg-sky-600 text-white',   scheda: 'border-sky-600',    testo: 'text-sky-700' }
};

function calChiave(d) {
  const x = new Date(d);
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
}

function impostaVistaPartite(vista) {
  calVistaAttiva = vista;
  const isCal = vista === 'calendario';
  document.getElementById('partite-vista-elenco')?.classList.toggle('hidden', isCal);
  document.getElementById('partite-vista-calendario')?.classList.toggle('hidden', !isCal);
  const bE = document.getElementById('btn-vista-elenco');
  const bC = document.getElementById('btn-vista-calendario');
  if (bE) bE.className = 'py-3 rounded-xl text-sm font-black ' + (isCal ? 'text-slate-500' : 'bg-white text-burgundy shadow-sm');
  if (bC) bC.className = 'py-3 rounded-xl text-sm font-black ' + (isCal ? 'bg-white text-burgundy shadow-sm' : 'text-slate-500');
  if (isCal) caricaCalendarioMensile();
}

async function caricaCalendarioMensile() {
  const box = document.getElementById('cal-griglia');
  if (!box) return;
  if (calEventi.length === 0) box.innerHTML = '<div class="text-center text-sm text-slate-400 py-8">Caricamento...</div>';

  const [{ data: cal, error: e1 }, { data: sond, error: e2 }] = await Promise.all([
    db.from('calendario_torneo').select('id, data_ora, squadra_casa, squadra_trasferta, luogo'),
    db.from('partite').select('id, data_ora, squadra_avversaria, luogo, tipo_sondaggio, id_calendario')
  ]);
  if (e1 || e2) {
    box.innerHTML = '<div class="text-center text-sm text-rose-500 py-8">Errore nel caricamento del calendario.</div>';
    return;
  }

  const sondaggi = (sond || []).filter(s => s.tipo_sondaggio !== 'annullato');
  const eventi = [];

  (cal || []).forEach(c => {
    const avv = (c.squadra_casa || '').toLowerCase().includes('darsenal') ? c.squadra_trasferta : c.squadra_casa;
    const sondaggio = (typeof trovaSondaggioPerPartita === 'function') ? trovaSondaggioPerPartita(sond, c) : null;
    eventi.push({ tipo: 'torneo', data_ora: c.data_ora, titolo: 'Darsenal vs ' + avv, luogo: c.luogo, sondaggioId: sondaggio ? sondaggio.id : null });
  });

  sondaggi.forEach(s => {
    if (s.tipo_sondaggio === 'amichevole') {
      eventi.push({ tipo: 'amichevole', data_ora: s.data_ora, titolo: 'Darsenal vs ' + s.squadra_avversaria, luogo: s.luogo, sondaggioId: s.id });
    } else if (s.tipo_sondaggio === 'allenamento') {
      eventi.push({ tipo: 'allenamento', data_ora: s.data_ora, titolo: 'Allenamento', luogo: s.luogo, sondaggioId: s.id });
    }
  });

  calEventi = eventi.sort((a, b) => new Date(a.data_ora) - new Date(b.data_ora));
  renderCalendarioMensile();
}

function calCambiaMese(delta) {
  calMese = new Date(calMese.getFullYear(), calMese.getMonth() + delta, 1);
  calGiornoSel = null;
  renderCalendarioMensile();
}

function calSelezionaGiorno(chiave) {
  calGiornoSel = (calGiornoSel === chiave) ? null : chiave;
  renderCalendarioMensile();
}

function renderCalendarioMensile() {
  const box = document.getElementById('cal-griglia');
  const dettaglio = document.getElementById('cal-dettaglio');
  if (!box || !dettaglio) return;

  const anno = calMese.getFullYear();
  const mese = calMese.getMonth();
  const nomeMese = new Date(anno, mese, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
  const primoGiorno = (new Date(anno, mese, 1).getDay() + 6) % 7;   // lunedì = 0
  const giorniNelMese = new Date(anno, mese + 1, 0).getDate();
  const oggi = calChiave(new Date());

  const perGiorno = {};
  calEventi.forEach(e => { (perGiorno[calChiave(e.data_ora)] = perGiorno[calChiave(e.data_ora)] || []).push(e); });

  let celle = '';
  for (let i = 0; i < primoGiorno; i++) celle += '<div></div>';
  for (let g = 1; g <= giorniNelMese; g++) {
    const chiave = anno + '-' + String(mese + 1).padStart(2, '0') + '-' + String(g).padStart(2, '0');
    const ev = perGiorno[chiave] || [];
    const sel = chiave === calGiornoSel;
    const classeCella = sel ? 'bg-burgundy/10 border-burgundy' : (chiave === oggi ? 'bg-white border-slate-400' : 'bg-white border-slate-100');
    const badge = ev.slice(0, 2).map(e => `<span class="${CAL_STILI[e.tipo].badge} rounded text-xs font-black px-1 leading-5">${CAL_STILI[e.tipo].sigla}</span>`).join('');
    const altri = ev.length > 2 ? `<span class="text-xs font-black text-slate-500">+${ev.length - 2}</span>` : '';
    celle += `
      <button type="button" onclick="calSelezionaGiorno('${chiave}')" aria-label="${g} ${nomeMese}${ev.length ? ', ' + ev.length + ' eventi' : ''}"
        class="min-h-[56px] rounded-xl border-2 ${classeCella} flex flex-col items-center justify-start pt-1 gap-0.5">
        <span class="text-sm ${chiave === oggi ? 'font-black text-burgundy' : 'font-bold text-slate-700'}">${g}</span>
        <span class="flex flex-wrap justify-center gap-0.5">${badge}${altri}</span>
      </button>`;
  }

  const giorniSett = ['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(x => `<div class="text-center text-xs font-black text-slate-400">${x}</div>`).join('');

  box.innerHTML = `
    <div class="flex items-center justify-between mb-3">
      <button type="button" onclick="calCambiaMese(-1)" aria-label="Mese precedente" class="w-11 h-11 rounded-xl bg-white border border-slate-200 text-burgundy font-black text-lg">‹</button>
      <h3 class="text-lg font-black text-slate-900 capitalize">${nomeMese}</h3>
      <button type="button" onclick="calCambiaMese(1)" aria-label="Mese successivo" class="w-11 h-11 rounded-xl bg-white border border-slate-200 text-burgundy font-black text-lg">›</button>
    </div>
    <div class="grid grid-cols-7 gap-1 mb-1">${giorniSett}</div>
    <div class="grid grid-cols-7 gap-1">${celle}</div>
    <div class="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-sm font-bold text-slate-600">
      <span><span class="${CAL_STILI.torneo.badge} rounded text-xs font-black px-1">T</span> Torneo</span>
      <span><span class="${CAL_STILI.amichevole.badge} rounded text-xs font-black px-1">AM</span> Amichevole</span>
      <span><span class="${CAL_STILI.allenamento.badge} rounded text-xs font-black px-1">A</span> Allenamento</span>
    </div>`;

  // Dettaglio: eventi del giorno toccato, oppure i prossimi appuntamenti
  let lista, titolo;
  if (calGiornoSel) {
    lista = perGiorno[calGiornoSel] || [];
    titolo = new Date(calGiornoSel + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  } else {
    const adesso = new Date();
    lista = calEventi.filter(e => new Date(e.data_ora) >= adesso).slice(0, 5);
    titolo = 'Prossimi appuntamenti';
  }

  const schede = lista.length === 0
    ? '<div class="text-sm text-slate-500 py-4 text-center">Nessun evento.</div>'
    : lista.map(e => {
        const st = CAL_STILI[e.tipo];
        const d = new Date(e.data_ora);
        const quando = d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
        const azione = e.sondaggioId
          ? `<button type="button" onclick="apriSondaggioDaCalendario('${e.sondaggioId}', '${e.tipo === 'torneo' ? 'torneo' : 'amichevole'}')" class="mt-2 w-full py-3 rounded-xl bg-slate-900 text-white text-sm font-black">Vai al sondaggio</button>`
          : '<div class="mt-2 text-sm font-bold text-slate-400">Nessun sondaggio ancora</div>';
        return `
          <div class="bg-white rounded-2xl border-l-4 ${st.scheda} shadow-sm p-4">
            <div class="text-xs font-black tracking-widest ${st.testo}">${st.nome}</div>
            <div class="text-base font-black text-slate-900 mt-0.5">${e.titolo}</div>
            <div class="text-sm font-bold text-slate-700 mt-1">${quando}${e.luogo ? ' - ' + e.luogo : ''}</div>
            ${azione}
          </div>`;
      }).join('');

  dettaglio.innerHTML = `
    <h3 class="text-sm font-black uppercase tracking-wider text-slate-500 mb-2 capitalize">${titolo}</h3>
    <div class="space-y-3">${schede}</div>`;
}

// Apre la pagina Sondaggi, la categoria giusta e evidenzia la scheda
async function apriSondaggioDaCalendario(id, cat) {
  await switchTab('sondaggi');
  if (typeof cambiaCategoriaSondaggi === 'function') cambiaCategoriaSondaggi(cat);
  const evidenzia = (tentativi = 0) => {
    const el = document.getElementById('partita-' + id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('ring-4', 'ring-burgundy');
      setTimeout(() => el.classList.remove('ring-4', 'ring-burgundy'), 3000);
    } else if (tentativi < 10) {
      setTimeout(() => evidenzia(tentativi + 1), 300);
    }
  };
  setTimeout(() => evidenzia(), 400);
}
