
import React, { useEffect, useState } from 'react'
import {
  listTournaments, getTournament, createTournament, saveTournament, deleteTournament,
  addPlayer, toggleDropPlayer, deleteRound, deleteLastRound, addRound, RESULT, slugify
} from './components/Storage'

export default function App(){
  const [tournaments, setTournaments] = useState([])
  const [current, setCurrent] = useState(null)
  const [newName, setNewName] = useState('Mi Torneo CSWO')
  const [playerName, setPlayerName] = useState('')

  useEffect(()=>{ setTournaments(listTournaments()) },[])

  // ------ Torneos ------
  function handleCreate(){
    const t = createTournament(newName.trim() || 'Mi Torneo CSWO')
    setTournaments(listTournaments())
    setCurrent(t)
  }
  function handleOpen(slug){
    const t = getTournament(slug)
    setCurrent(t)
  }
  function handleDelete(slug){
    if(!confirm('¿Eliminar este torneo?')) return
    deleteTournament(slug)
    setTournaments(listTournaments())
    if(current?.slug===slug) setCurrent(null)
  }

  // ------ Jugadores ------
  function handleAddPlayer(){
    if(!current) return
    if(!playerName.trim()) return
    const t = addPlayer(current, playerName.trim())
    setCurrent(t); setTournaments(listTournaments()); setPlayerName('')
  }
  function handleToggleDrop(id){
    const t = toggleDropPlayer(current, id)
    setCurrent(t); setTournaments(listTournaments())
  }

  // ------ Rondas ------
  function handleAddRound(){
    // Para este “repair”, la creación de emparejamientos es mínima:
    // simplemente agrupa jugadores activos de 2 en 2 y genera BYE si hay impar.
    const active = (current.players || []).filter(p => !p.dropped)
    const pairings = []
    for(let i=0;i<active.length;i+=2){
      const p1 = active[i]?.id
      const p2 = active[i+1]?.id
      if(p1 && p2) pairings.push({ p1, p2, result: null })
      else if(p1 && !p2) pairings.push({ p1, p2: null, result: RESULT.BYE })
    }
    const t = addRound(current, pairings)
    setCurrent(t); setTournaments(listTournaments())
  }
  function handleDeleteRound(index){
    const t = deleteRound(current, index)
    setCurrent(t); setTournaments(listTournaments())
  }
  function handleDeleteLastRound(){
    const t = deleteLastRound(current)
    setCurrent(t); setTournaments(listTournaments())
  }

  return (
    <div className="min-h-screen text-white bg-slate-950">
      <header className="p-4 sm:p-6 border-b border-white/10">
        <h1 className="text-xl sm:text-2xl font-bold">Arena CSWO — Gestor de Torneos</h1>
        <p className="text-sm text-gray-400">Funciones clave: Drop/Reintegrar jugadores y eliminar rondas.</p>
      </header>

      <main className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panel izquierdo: listado y creación de torneos */}
        <section className="lg:col-span-1 space-y-4">
          <div className="p-4 rounded-xl border border-white/10 bg-white/5">
            <h2 className="font-semibold mb-2">Crear torneo</h2>
            <div className="flex gap-2">
              <input value={newName} onChange={e=>setNewName(e.target.value)}
                     className="flex-1 px-3 py-2 rounded-lg bg-black/40 border border-white/10" />
              <button onClick={handleCreate} className="px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 font-semibold">
                Crear
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-white/10 bg-white/5">
            <h2 className="font-semibold mb-2">Torneos</h2>
            <ul className="space-y-2">
              {tournaments.map(t => (
                <li key={t.slug} className={`p-3 rounded-lg border ${current?.slug===t.slug?'border-cyan-400 bg-cyan-400/10':'border-white/10 bg-black/30'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium">{t.meta?.name}</div>
                      <div className="text-xs text-gray-400">{t.meta?.date}</div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={()=>handleOpen(t.slug)} className="text-sm px-2 py-1 rounded-md bg-white/10 hover:bg-white/20">Abrir</button>
                      <button onClick={()=>handleDelete(t.slug)} className="text-sm px-2 py-1 rounded-md bg-red-600/80 hover:bg-red-600">Eliminar</button>
                    </div>
                  </div>
                </li>
              ))}
              {tournaments.length===0 && <li className="text-gray-400 text-sm">No hay torneos aún.</li>}
            </ul>
          </div>
        </section>

        {/* Panel derecho: detalles del torneo */}
        <section className="lg:col-span-2 space-y-6">
          {!current ? (
            <div className="p-8 rounded-xl border border-dashed border-white/20 text-gray-400">
              Selecciona o crea un torneo para comenzar.
            </div>
          ):(
            <>
              {/* Jugadores */}
              <div className="p-4 rounded-xl border border-white/10 bg-white/5">
                <h2 className="font-semibold mb-3">Jugadores inscritos</h2>
                <div className="flex gap-2 mb-3">
                  <input value={playerName} onChange={e=>setPlayerName(e.target.value)}
                         placeholder="Nombre del jugador"
                         className="flex-1 px-3 py-2 rounded-lg bg-black/40 border border-white/10" />
                  <button onClick={handleAddPlayer} className="px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 font-semibold">
                    ➕ Agregar
                  </button>
                </div>
                {(!current.players || current.players.length===0) ? (
                  <p className="text-gray-400">No hay jugadores registrados.</p>
                ) : (
                  <ul className="space-y-2">
                    {current.players.map(p => (
                      <li key={p.id} className={`flex items-center justify-between p-3 rounded-lg border ${p.dropped?'bg-red-900/20 border-red-700/50':'bg-green-900/20 border-green-700/50'}`}>
                        <span className={`font-medium ${p.dropped?'line-through text-gray-400':'text-white'}`}>{p.name}</span>
                        <button onClick={()=>handleToggleDrop(p.id)} className="px-2 py-1 text-sm rounded-md bg-white/10 hover:bg-white/20">
                          {p.dropped ? '🔄 Reintegrar' : '❌ Drop'}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Rondas */}
              <div className="p-4 rounded-xl border border-white/10 bg-white/5">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-semibold">Rondas</h2>
                  <div className="flex gap-2">
                    <button onClick={handleAddRound} className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-semibold">➕ Nueva ronda</button>
                    <button onClick={handleDeleteLastRound} className="px-3 py-2 rounded-lg bg-red-600/80 hover:bg-red-600 font-semibold">🗑️ Eliminar última</button>
                  </div>
                </div>

                {(!current.rounds || current.rounds.length===0) ? (
                  <p className="text-gray-400">No hay rondas creadas.</p>
                ) : (
                  <ul className="space-y-3">
                    {current.rounds.map((r, idx) => (
                      <li key={r.id} className="p-3 rounded-lg border border-white/10 bg-black/30">
                        <div className="flex items-center justify-between mb-2">
                          <div className="font-medium">Ronda {r.number}</div>
                          <button onClick={()=>handleDeleteRound(idx)} className="text-sm px-2 py-1 rounded-md bg-red-600/80 hover:bg-red-600">
                            Eliminar ronda
                          </button>
                        </div>
                        <div className="text-sm text-gray-300">
                          {r.pairings.length === 0 ? 'Sin emparejamientos' : (
                            <ul className="space-y-1">
                              {r.pairings.map(m => (
                                <li key={m.id}>
                                  {m.p1 || 'BYE'} vs {m.p2 || 'BYE'} {m.result ? `— ${m.result}` : ''}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </section>
      </main>

      <footer className="text-center text-xs text-gray-400 py-8">By CSWO Team</footer>
    </div>
  )
}
