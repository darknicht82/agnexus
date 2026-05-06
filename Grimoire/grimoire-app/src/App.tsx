import { useState, useEffect, useRef } from 'react'
import { ToggleSwitch } from './components/ToggleSwitch'
import { SliderConfig } from './components/SliderConfig'

function AccordionSection({ title, icon, children, defaultOpen = false }: { title: string, icon: string, children: React.ReactNode, defaultOpen?: boolean }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  return (
    <section className="mb-4">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between py-3 px-4 bg-[#18181b] rounded-t-xl hover:bg-[#202025] transition-colors border border-[#2a2a2e]"
      >
        <div className="flex items-center gap-3">
          <span className="text-[#888] text-lg">{icon}</span>
          <span className="font-semibold tracking-wide text-[#f0f0f0]">{title}</span>
        </div>
        <span className="text-[#888]">{isOpen ? '▼' : '▶'}</span>
      </button>
      {isOpen && (
        <div className="bg-[#121214] p-5 border-x border-b border-[#2a2a2e] rounded-b-xl shadow-inner">
          {children}
        </div>
      )}
    </section>
  )
}

const DEFAULT_CHEATS = {
  player: {
    infiniteHealth: false,
    infiniteStamina: false,
    noFlyingStamina: false,
    infiniteSatiety: false,
    normalTemperature: false,
    techPoints: 0
  },
  inventory: {
    zeroWeight: false,
    lifmunkEffigies: 0
  },
  physics: {
    walkSpeedMultiplier: 1.0,
    jumpHeightMultiplier: 1.0
  },
  weapons: {
    infiniteDurability: false,
    noReload: false,
    noHeat: false
  },
  game: {
    massiveWorkSpeed: false,
    noCraftingCost: false,
    instantFishing: false,
    allShiny: false
  },
  stats: {
    xpMultiplier: 1.0
  },
  externalMods: {
    vuxWeight100k: false,
    vuxFlightStamina: false,
    vuxWorldSettings1000: false,
    extendedBaseRange: false
  }
};

function App() {
  const [cheats, setCheats] = useState(DEFAULT_CHEATS);

  const [detectedGames, setDetectedGames] = useState<{ type: string, path: string }[]>([]);
  const [selectedGameIdx, setSelectedGameIdx] = useState<number>(0);
  const [isSearching, setIsSearching] = useState(true);
  const [gameIsRunning, setGameIsRunning] = useState(false);
  const [sessionState, setSessionState] = useState("Esperando partida...");
  const wasRunningRef = useRef(false);

  useEffect(() => {
    // Buscar el juego al iniciar
    fetch('http://localhost:3001/api/detect-game')
      .then(res => res.json())
      .then(data => {
        setIsSearching(false);
        if (data.status === 'success' && data.games.length > 0) {
          setDetectedGames(data.games);
        } else {
          setDetectedGames([]);
        }
      })
      .catch(err => {
        console.error(err);
        setIsSearching(false);
        setDetectedGames([]);
      });

    // Polling del estado del juego cada 2 segundos
    const statusInterval = setInterval(() => {
      fetch('http://localhost:3001/api/status')
        .then(res => res.json())
        .then(data => {
          setGameIsRunning(data.isRunning);
          
          // Si el juego se acaba de cerrar (pas de true a false)
          if (wasRunningRef.current && !data.isRunning) {
            console.log("[Grimoire] Juego cerrado. Reseteando trucos por seguridad.");
            setCheats(DEFAULT_CHEATS);
            sendIPC(DEFAULT_CHEATS);
            setSessionState("Esperando partida...");
          }
          
          // Si est corriendo, consultar la sesin
          if (data.isRunning) {
            fetch('http://localhost:3001/api/session')
              .then(sres => sres.json())
              .then(sdata => setSessionState(sdata.session))
              .catch(() => {});
          }
          
          wasRunningRef.current = data.isRunning;
        })
        .catch(() => setGameIsRunning(false));
    }, 2000);

    return () => clearInterval(statusInterval);
  }, []);

  const sendIPC = (newCheats: typeof cheats) => {
    fetch('http://localhost:3001/api/cheat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCheats)
    }).catch(err => console.error(err));
  };

  const handleToggle = (category: keyof typeof cheats, key: string) => {
    if (!gameIsRunning) return; // Solo permitir clicks si est corriendo
    const newValue = !(cheats[category] as any)[key];
    const newCheats = { 
      ...cheats, 
      [category]: { ...(cheats[category] as any), [key]: newValue } 
    };
    setCheats(newCheats);
    sendIPC(newCheats);
  };

  const handleSlider = (category: keyof typeof cheats, key: string, value: number) => {
    if (!gameIsRunning) return;
    const newCheats = { 
      ...cheats, 
      [category]: { ...(cheats[category] as any), [key]: value } 
    };
    setCheats(newCheats);
    sendIPC(newCheats);
  };

  const [logContent, setLogContent] = useState<string>("");
  const [showLog, setShowLog] = useState(false);
  const [serverOnline, setServerOnline] = useState(false);

  // Verificar que el servidor esté funcionando
  useEffect(() => {
    fetch('http://localhost:3001/api/ping')
      .then(res => res.json())
      .then(data => {
        if (data.status === 'ok') {
          setServerOnline(true);
        }
      })
      .catch(() => {
        setServerOnline(false);
      });
  }, []);

  const fetchLog = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/log');
      if (!res.ok) {
        throw new Error('Error HTTP: ' + res.status);
      }
      const data = await res.json();
      setLogContent(data.log);
      setShowLog(true);
    } catch (err) {
      setLogContent("Error al obtener log: " + err);
      setShowLog(true);
    }
  };

  const activeGame = detectedGames[selectedGameIdx];

  return (
    <div className="min-h-screen bg-[#0f0f11] text-white p-8 font-sans">
      <header className="mb-8 border-b border-[#2a2a2e] pb-4 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-bold text-[#f0f0f0] tracking-tight mb-1">Grimoire</h1>
          <p className="text-[#888] text-sm">Palworld Mod Manager & Trainer</p>
        </div>
        
        <div className="text-right">
          {isSearching ? (
             <div className="flex items-center gap-2 justify-end mb-1">
               <span className="w-2 h-2 rounded-full bg-[#eab308] animate-pulse"></span>
               <span className="text-sm font-semibold uppercase tracking-wide text-[#f0f0f0]">Buscando...</span>
             </div>
          ) : detectedGames.length > 0 ? (
            <div className="flex flex-col items-end">
              <div className="flex items-center gap-2 justify-end mb-1">
                <span className={`w-2 h-2 rounded-full ${gameIsRunning ? 'bg-[#18a058] shadow-[0_0_8px_#18a058]' : 'bg-[#eab308]'}`}></span>
                {detectedGames.length > 1 && !gameIsRunning ? (
                  <select 
                    className="bg-[#18181b] border border-[#2a2a2e] text-sm font-semibold uppercase tracking-wide text-[#f0f0f0] rounded px-2 py-1 outline-none focus:border-[#18a058]"
                    value={selectedGameIdx}
                    onChange={(e) => setSelectedGameIdx(Number(e.target.value))}
                  >
                    {detectedGames.map((g, idx) => (
                      <option key={idx} value={idx}>{g.type}</option>
                    ))}
                  </select>
                ) : (
                  <span className="text-sm font-semibold uppercase tracking-wide text-[#f0f0f0]">
                    {activeGame.type}
                  </span>
                )}
              </div>
              <p className="text-[#666] text-xs max-w-xs truncate mb-2" title={activeGame?.path}>
                {activeGame?.path}
              </p>
              
              <div className="mb-3">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${gameIsRunning && sessionState.includes('Partida') ? 'bg-[#18a058]/20 text-[#18a058] border border-[#18a058]/50' : 'bg-[#2a2a2e] text-[#888]'}`}>
                  💉 {gameIsRunning ? sessionState : 'Esperando partida...'}
                </span>
              </div>
              
              {gameIsRunning ? (
                <button 
                  disabled
                  className="bg-[#18181b] border border-[#18a058] text-[#18a058] px-4 py-1 rounded text-sm font-bold uppercase cursor-default flex items-center gap-2"
                >
                  <span className="w-2 h-2 bg-[#18a058] rounded-full animate-pulse"></span>
                  Jugando
                </button>
              ) : (
                <button 
                  onClick={() => {
                    fetch('http://localhost:3001/api/launch-game', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ type: activeGame.type, gamePath: activeGame.path })
                    }).catch(err => console.error(err));
                  }}
                  className="bg-[#18a058] hover:bg-[#158f4e] text-white px-4 py-1 rounded text-sm font-bold uppercase transition-colors"
                >
                  Lanzar Juego
                </button>
              )}
            </div>
          ) : (
             <div className="flex flex-col items-end">
               <div className="flex items-center gap-2 justify-end mb-1">
                 <span className="w-2 h-2 rounded-full bg-red-500"></span>
                 <span className="text-sm font-semibold uppercase tracking-wide text-[#f0f0f0]">No Encontrado</span>
               </div>
               <p className="text-[#666] text-xs max-w-xs truncate">
                 Abre el juego o configralo manualmente
               </p>
             </div>
          )}
        </div>
      </header>

      {!gameIsRunning && (
        <div className="max-w-3xl mx-auto mb-6 bg-yellow-900/20 border border-yellow-700/50 p-4 rounded-lg flex items-center gap-3">
          <span className="text-2xl">⚠️</span>
          <p className="text-yellow-200/80 text-sm font-medium">El juego no está abierto. Las opciones están deshabilitadas por seguridad para evitar corrupción de partida. Abre el juego para usarlas.</p>
        </div>
      )}

      <main className={`max-w-3xl mx-auto transition-opacity duration-300 ${!gameIsRunning ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
        <AccordionSection title="Jugador" icon="👤" defaultOpen={true}>
          <ToggleSwitch label="Salud del jugador infinita" active={cheats.player.infiniteHealth} onToggle={() => handleToggle('player', 'infiniteHealth')} />
          <ToggleSwitch label="Resistencia infinita" active={cheats.player.infiniteStamina} onToggle={() => handleToggle('player', 'infiniteStamina')} />
          <ToggleSwitch label="Estamina de Vuelo Infinita" active={cheats.player.noFlyingStamina} onToggle={() => handleToggle('player', 'noFlyingStamina')} />
          <ToggleSwitch label="Saciedad infinita" active={cheats.player.infiniteSatiety} onToggle={() => handleToggle('player', 'infiniteSatiety')} />
          <ToggleSwitch label="Temperatura Siempre Normal" active={cheats.player.normalTemperature} onToggle={() => handleToggle('player', 'normalTemperature')} />
          <SliderConfig label="Establecer Puntos de Tecnología" value={cheats.player.techPoints} min={0} max={9999} step={100} onChange={(val) => handleSlider('player', 'techPoints', val)} />
        </AccordionSection>

        <AccordionSection title="Inventario" icon="🎒">
          <ToggleSwitch label="Sin peso de objeto" active={cheats.inventory.zeroWeight} onToggle={() => handleToggle('inventory', 'zeroWeight')} />
          <SliderConfig label="Establecer Efigies de Lifmunk" value={cheats.inventory.lifmunkEffigies} min={0} max={1000} step={10} onChange={(val) => handleSlider('inventory', 'lifmunkEffigies', val)} />
        </AccordionSection>

        <AccordionSection title="Armas" icon="🔫">
          <ToggleSwitch label="Durabilidad Infinita de Arma" active={cheats.weapons.infiniteDurability} onToggle={() => handleToggle('weapons', 'infiniteDurability')} />
          <ToggleSwitch label="Sin Recarga" active={cheats.weapons.noReload} onToggle={() => handleToggle('weapons', 'noReload')} />
          <ToggleSwitch label="Sin Sobrecalentamiento" active={cheats.weapons.noHeat} onToggle={() => handleToggle('weapons', 'noHeat')} />
        </AccordionSection>

        <AccordionSection title="Juego" icon="🌍">
          <ToggleSwitch label="Velocidad de Trabajo Masiva (Jugador)" active={cheats.game.massiveWorkSpeed} onToggle={() => handleToggle('game', 'massiveWorkSpeed')} />
          <ToggleSwitch label="Sin Requisitos de Crafteo" active={cheats.game.noCraftingCost} onToggle={() => handleToggle('game', 'noCraftingCost')} />
          <ToggleSwitch label="Pesca Instantánea" active={cheats.game.instantFishing} onToggle={() => handleToggle('game', 'instantFishing')} />
          <ToggleSwitch label="Todos los Pals son Raros (Shiny)" active={cheats.game.allShiny} onToggle={() => handleToggle('game', 'allShiny')} />
        </AccordionSection>

        <AccordionSection title="Física" icon="🏃">
          <SliderConfig label="Establecer Multiplicador de Velocidad de Caminata" value={cheats.physics.walkSpeedMultiplier} min={1} max={10} step={0.5} onChange={(val) => handleSlider('physics', 'walkSpeedMultiplier', val)} />
          <SliderConfig label="Establecer Multiplicador de Altura de Salto" value={cheats.physics.jumpHeightMultiplier} min={1} max={10} step={0.5} onChange={(val) => handleSlider('physics', 'jumpHeightMultiplier', val)} />
        </AccordionSection>
        
        <AccordionSection title="Estadísticas" icon="📊">
          <SliderConfig label="Establecer Multiplicador de Experiencia" value={cheats.stats.xpMultiplier} min={1} max={100} step={1} onChange={(val) => handleSlider('stats', 'xpMultiplier', val)} />
        </AccordionSection>

        <AccordionSection title="Módulos Externos (Bypass)" icon="🏴‍☠️" defaultOpen={false}>
          <ToggleSwitch label="Lógica de Peso (100k Style)" active={cheats.externalMods.vuxWeight100k} onToggle={() => handleToggle('externalMods', 'vuxWeight100k')} />
          <ToggleSwitch label="Lógica de Vuelo (No Stamina)" active={cheats.externalMods.vuxFlightStamina} onToggle={() => handleToggle('externalMods', 'vuxFlightStamina')} />
          <ToggleSwitch label="Límites de Mundo (Bypass 1000x)" active={cheats.externalMods.vuxWorldSettings1000} onToggle={() => handleToggle('externalMods', 'vuxWorldSettings1000')} />
          <ToggleSwitch label="Rango de Base Extendido (200x)" active={cheats.externalMods.extendedBaseRange} onToggle={() => handleToggle('externalMods', 'extendedBaseRange')} />
        </AccordionSection>

        <div className="mt-8 text-center">
          {!serverOnline && (
            <div className="mb-4 bg-red-900/20 border border-red-700/50 p-3 rounded-lg text-red-200/80 text-sm">
              ⚠️ El servidor backend no está respondiendo. Asegúrate de que el servidor esté ejecutándose.
            </div>
          )}
          <button
            onClick={fetchLog}
            disabled={!serverOnline}
            className={`bg-[#2a2a2e] hover:bg-[#3a3a3e] text-[#f0f0f0] px-4 py-2 rounded text-sm font-bold uppercase transition-colors ${!serverOnline ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            📋 Ver Log
          </button>
        </div>
      </main>

      {showLog && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50" onClick={() => setShowLog(false)}>
          <div className="bg-[#121214] border border-[#2a2a2e] rounded-xl p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-[#f0f0f0]">📋 Log de Grimoire</h2>
              <button onClick={() => setShowLog(false)} className="text-[#888] hover:text-[#f0f0f0] text-xl">&times;</button>
            </div>
            {logContent ? (
              <pre className="text-xs text-[#ccc] whitespace-pre-wrap font-mono bg-[#0a0a0c] p-4 rounded max-h-[60vh] overflow-auto">{logContent}</pre>
            ) : (
              <p className="text-[#888] text-sm">No hay logs aún. Asegúrate de que el juego esté abierto y que el script Lua se haya ejecutado.</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default App
