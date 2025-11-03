
// Storage.js — implementación completa y robusta para gestionar torneos en localStorage
const KEY = 'cswo_tournaments_v3';

// ---------- Utilidades ----------
export function slugify(str='') {
  return String(str).toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function todayISO(){
  return new Date().toISOString().slice(0,10);
}

function uid(prefix='id'){
  return `${prefix}_${Math.random().toString(36).slice(2,9)}`;
}

function readDB(){
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); }
  catch { return {}; }
}
function writeDB(db){
  localStorage.setItem(KEY, JSON.stringify(db));
}

// Asegura estructura mínima de un torneo
function normalizeTournament(t){
  if(!t) return null;
  if(!Array.isArray(t.players)) t.players = [];
  if(!Array.isArray(t.rounds)) t.rounds = [];
  if(!t.meta) t.meta = { name: 'Mi Torneo CSWO', date: todayISO(), maxRounds: 5 };
  if(typeof t.finished !== 'boolean') t.finished = false;
  return t;
}
function ensurePlayers(t){ if(!Array.isArray(t.players)) t.players = []; return t; }
function ensureRounds(t){ if(!Array.isArray(t.rounds)) t.rounds = []; return t; }

// ---------- API pública esperada por la app ----------
export function listTournaments(){
  cleanup();
  const db = readDB();
  return Object.values(db).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
}

export function getTournament(slug){
  const db = readDB();
  return normalizeTournament(db[slug] || null);
}

export function saveTournament(t){
  const db = readDB();
  const clean = normalizeTournament({...t});
  clean.updatedAt = Date.now();
  if(!clean.createdAt) clean.createdAt = Date.now();
  db[clean.slug] = clean;
  writeDB(db);
  return clean;
}

export function deleteTournament(slug){
  const db = readDB();
  delete db[slug];
  writeDB(db);
}

export function createTournament(name='Mi Torneo CSWO'){
  const slug = slugify(name);
  const t = {
    slug,
    meta: { name, date: todayISO(), maxRounds: 5 },
    players: [],
    rounds: [],
    finished: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  return saveTournament(t);
}

// ---------- Jugadores ----------
export function addPlayer(t, name){
  ensurePlayers(t);
  const player = { id: uid('p'), name: String(name).trim(), dropped: false };
  t.players.push(player);
  return saveTournament(t);
}

export function removePlayer(t, playerId){
  ensurePlayers(t);
  t.players = t.players.filter(p => p.id !== playerId);
  return saveTournament(t);
}

export function toggleDropPlayer(t, playerId){
  ensurePlayers(t);
  t.players = t.players.map(p => p.id === playerId ? {...p, dropped: !p.dropped} : p);
  return saveTournament(t);
}

export function dropPlayer(t, playerId){
  ensurePlayers(t);
  t.players = t.players.map(p => p.id === playerId ? {...p, dropped: true} : p);
  return saveTournament(t);
}

export function undropPlayer(t, playerId){
  ensurePlayers(t);
  t.players = t.players.map(p => p.id === playerId ? {...p, dropped: false} : p);
  return saveTournament(t);
}

// ---------- Rondas ----------
// Estructura de ronda: { id, number, pairings: [ { id, p1, p2, result } ], createdAt }
export const RESULT = { P1:'P1', P2:'P2', DRAW:'DRAW', BYE:'BYE' };

export function addRound(t, pairings=[]){
  ensureRounds(t);
  const number = t.rounds.length + 1;
  const round = {
    id: uid('r'),
    number,
    pairings: pairings.map(m => ({ id: uid('m'), ...m })),
    createdAt: Date.now(),
  };
  t.rounds.push(round);
  return saveTournament(t);
}

export function deleteRound(t, roundIndexOrId){
  ensureRounds(t);
  if(typeof roundIndexOrId === 'number'){
    if(roundIndexOrId>=0 && roundIndexOrId < t.rounds.length){
      t.rounds.splice(roundIndexOrId, 1);
    }
  } else {
    t.rounds = t.rounds.filter(r => r.id !== roundIndexOrId);
  }
  // re-enumerar
  t.rounds = t.rounds.map((r,i)=>({...r, number: i+1}));
  return saveTournament(t);
}

export function deleteLastRound(t){
  ensureRounds(t);
  if(t.rounds.length>0){
    t.rounds.pop();
    t.rounds = t.rounds.map((r,i)=>({...r, number: i+1}));
    return saveTournament(t);
  }
  return t;
}

export function setMatchResult(t, roundIndex, matchId, result){
  ensureRounds(t);
  const r = t.rounds[roundIndex];
  if(!r) return t;
  r.pairings = r.pairings.map(m => m.id === matchId ? {...m, result} : m);
  return saveTournament(t);
}

// ---------- Limpieza ----------
export function cleanup(){
  // En esta versión no hay migraciones complejas, pero dejamos el hook por si acaso
  const db = readDB();
  let changed = false;
  for(const slug of Object.keys(db)){
    const t = normalizeTournament(db[slug]);
    if(t !== db[slug]){ db[slug] = t; changed = true; }
  }
  if(changed) writeDB(db);
}
