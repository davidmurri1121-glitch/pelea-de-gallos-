import { useState, useEffect, useRef } from "react";

// ─── DATA ───────────────────────────────────────────────────────────────────

const ROOSTERS = [
  {
    id: "rayo",
    name: "El Rayo",
    emoji: "⚡",
    desc: "Velocidad pura. Ataca antes de que parpadees.",
    spd: 9, str: 5, res: 6, stg: 7,
    color: "#FFD600",
    accent: "#FF6B00",
  },
  {
    id: "titan",
    name: "Titán Rojo",
    emoji: "🔴",
    desc: "Fuerza brutal. Cada golpe sacude la arena.",
    spd: 5, str: 10, res: 7, stg: 5,
    color: "#FF3B3B",
    accent: "#FF9A00",
  },
  {
    id: "shadow",
    name: "La Sombra",
    emoji: "🌑",
    desc: "Estratega silencioso. Espera el momento exacto.",
    spd: 7, str: 6, res: 8, stg: 10,
    color: "#7C5CFC",
    accent: "#00E5FF",
  },
  {
    id: "aguila",
    name: "Águila Dorada",
    emoji: "🦅",
    desc: "Resistencia legendaria. Nunca se rinde.",
    spd: 6, str: 7, res: 10, stg: 7,
    color: "#FFB300",
    accent: "#00E676",
  },
];

const OPPONENTS = [
  { name: "El Pollito", emoji: "🐤", spd: 3, str: 2, res: 3, stg: 2, flavor: "Novato nervioso en su primera pelea." },
  { name: "Gallo Loco", emoji: "🐓", spd: 5, str: 4, res: 4, stg: 3, flavor: "Ataca sin ton ni son. Predecible." },
  { name: "Don Patas", emoji: "🦶", spd: 4, str: 6, res: 5, stg: 5, flavor: "Veterano de barrio con patas de piedra." },
  { name: "Vendaval", emoji: "💨", spd: 8, str: 5, res: 4, stg: 6, flavor: "Rapidísimo, pero se agota rápido." },
  { name: "Roca Viva", emoji: "🪨", spd: 4, str: 8, res: 7, stg: 5, flavor: "Cada golpe suyo es un terremoto." },
  { name: "El Zorro", emoji: "🦊", spd: 7, str: 6, res: 6, stg: 8, flavor: "Astuto como pocos. No baja la guardia." },
  { name: "Huracán", emoji: "🌀", spd: 9, str: 7, res: 6, stg: 7, flavor: "Velocidad y fuerza en un solo paquete." },
  { name: "Hierro Negro", emoji: "⚫", spd: 6, str: 9, res: 8, stg: 7, flavor: "Forjado en acero. Difícil de derrumbar." },
  { name: "El Maestro", emoji: "🎓", spd: 8, str: 8, res: 8, stg: 9, flavor: "Campeón regional. Ha visto todo." },
  { name: "Legendario Rex", emoji: "👑", spd: 9, str: 10, res: 10, stg: 10, flavor: "El defensor invicto del campeonato." },
];

const MOVES = [
  { id: "fast", label: "⚡ Ataque Rápido", desc: "Alta probabilidad de impactar", color: "#FFD600" },
  { id: "power", label: "💥 Golpe Fuerte", desc: "Alto daño si conecta", color: "#FF3B3B" },
  { id: "defend", label: "🛡️ Defensa + Contraataque", desc: "Reduce daño y responde", color: "#00E5FF" },
];

const RANDOM_EVENTS = [
  { text: "🌬️ ¡Una ráfaga de viento distrae al rival! +10 energía para ti.", energy: 10, oppDebuff: 0.8 },
  { text: "☀️ ¡El sol ilumina tu plumaje! La multitud te anima. +5 energía.", energy: 5, oppDebuff: 1 },
  { text: "🎺 ¡Un trompetazo inesperado! Ambos se desconciertan.", energy: -5, oppDebuff: 0.9 },
  { text: "🍀 ¡Encuentras una herradura dorada! +15 energía de suerte.", energy: 15, oppDebuff: 1 },
  { text: "🌧️ ¡Lluvia repentina! El piso resbaladizo afecta al rival. -10 su energía.", energy: 0, oppDebuff: 0.75 },
  { text: "🔥 ¡Fuego en el ánimo! Tu gallo entra en modo furia. +8 energía.", energy: 8, oppDebuff: 1 },
  null, null, null, // no event most of the time
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function calcDamage(attacker, move, defender) {
  const base = { fast: 12, power: 22, defend: 8 }[move];
  const hitChance = { fast: 0.85, power: 0.65, defend: 0.9 }[move];
  const hit = Math.random() < hitChance + attacker.spd * 0.01;
  if (!hit) return { dmg: 0, hit: false };
  const dmg = Math.round(base * (0.8 + attacker.str * 0.04) - defender.res * 0.5 + Math.random() * 5);
  return { dmg: Math.max(3, dmg), hit: true };
}

function oppChooseMove(opp, oppEnergy, playerEnergy) {
  const ratio = oppEnergy / 100;
  if (ratio < 0.3) return "defend";
  if (opp.stg > 7 && playerEnergy < 40) return "power";
  const roll = Math.random();
  if (roll < 0.33) return "fast";
  if (roll < 0.66) return "power";
  return "defend";
}

function statBar(val, max = 10, color = "#FFD600") {
  const pct = (val / max) * 100;
  return (
    <div style={{ background: "#1a1a2e", borderRadius: 4, height: 8, width: "100%", overflow: "hidden" }}>
      <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 4, transition: "width 0.4s" }} />
    </div>
  );
}

function EnergyBar({ value, color, label }) {
  const pct = Math.max(0, Math.min(100, value));
  const barColor = pct > 50 ? color : pct > 25 ? "#FFB300" : "#FF3B3B";
  return (
    <div style={{ width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4, color: "#aaa" }}>
        <span>{label}</span><span style={{ color: barColor, fontWeight: 700 }}>{Math.round(pct)}</span>
      </div>
      <div style={{ background: "#0d0d1a", borderRadius: 8, height: 16, width: "100%", overflow: "hidden", border: "1px solid #333" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: `linear-gradient(90deg, ${barColor}99, ${barColor})`, borderRadius: 8, transition: "width 0.5s ease" }} />
      </div>
    </div>
  );
}

// ─── SCREENS ─────────────────────────────────────────────────────────────────

function SelectScreen({ onSelect }) {
  const [hovered, setHovered] = useState(null);
  return (
    <div style={{ maxWidth: 700, margin: "0 auto", padding: "2rem 1rem", fontFamily: "'Cinzel', serif" }}>
      <div style={{ textAlign: "center", marginBottom: "2rem" }}>
        <div style={{ fontSize: 56, marginBottom: 8 }}>🏆</div>
        <h1 style={{ fontSize: "clamp(1.8rem,5vw,3rem)", color: "#FFD600", textShadow: "0 0 30px #FFD60088", margin: 0, letterSpacing: 2 }}>
          ARENA DE CAMPEONES
        </h1>
        <p style={{ color: "#aaa", fontSize: 14, marginTop: 8, fontFamily: "sans-serif" }}>
          10 rondas • Estrategia • Gloria eterna
        </p>
      </div>
      <h2 style={{ color: "#FFB300", fontSize: 18, textAlign: "center", marginBottom: "1.5rem", letterSpacing: 1 }}>
        ELIGE TU CAMPEÓN
      </h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px,1fr))", gap: "1rem" }}>
        {ROOSTERS.map(r => (
          <button
            key={r.id}
            onMouseEnter={() => setHovered(r.id)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => onSelect(r)}
            style={{
              background: hovered === r.id ? `${r.color}22` : "#0d0d1a",
              border: `2px solid ${hovered === r.id ? r.color : "#333"}`,
              borderRadius: 16, padding: "1.2rem 0.8rem", cursor: "pointer",
              transition: "all 0.2s", transform: hovered === r.id ? "translateY(-4px)" : "none",
              boxShadow: hovered === r.id ? `0 8px 24px ${r.color}44` : "none",
              color: "#fff", textAlign: "center",
            }}
          >
            <div style={{ fontSize: 40, marginBottom: 8 }}>{r.emoji}</div>
            <div style={{ fontWeight: 700, fontSize: 14, color: r.color, marginBottom: 4 }}>{r.name}</div>
            <div style={{ fontSize: 11, color: "#aaa", marginBottom: 12, lineHeight: 1.4, fontFamily: "sans-serif" }}>{r.desc}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, textAlign: "left" }}>
              {[["⚡ VEL", r.spd], ["💪 FUE", r.str], ["🛡️ RES", r.res], ["🧠 EST", r.stg]].map(([lbl, v]) => (
                <div key={lbl}>
                  <div style={{ fontSize: 10, color: "#888", marginBottom: 2, fontFamily: "sans-serif" }}>{lbl} {v}</div>
                  {statBar(v, 10, r.color)}
                </div>
              ))}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function FightScreen({ rooster, round, opponent, playerEnergy, oppEnergy, onMove, log, event, upgrades, roundOver, roundResult, onNextRound }) {
  const opp = { ...opponent, res: opponent.res + Math.floor(round / 2) };
  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: "1.5rem 1rem", fontFamily: "'Cinzel', serif" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <div style={{ color: "#FFD600", fontSize: 13, letterSpacing: 1 }}>RONDA {round}/10</div>
        <div style={{ fontSize: 22 }}>⚔️</div>
        <div style={{ color: "#FF3B3B", fontSize: 13, letterSpacing: 1 }}>vs {opponent.name}</div>
      </div>

      {/* Arena */}
      <div style={{ background: "#0d0d1a", border: "1px solid #222", borderRadius: 20, padding: "1.5rem", marginBottom: "1rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 12, alignItems: "center" }}>
          {/* Player */}
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 52, filter: `drop-shadow(0 0 12px ${rooster.color})` }}>{rooster.emoji}</div>
            <div style={{ color: rooster.color, fontWeight: 700, fontSize: 14, marginBottom: 8 }}>{rooster.name}</div>
            <EnergyBar value={playerEnergy} color={rooster.color} label="Energía" />
          </div>
          <div style={{ color: "#555", fontSize: 28, fontWeight: 700 }}>VS</div>
          {/* Opponent */}
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 52 }}>{opponent.emoji}</div>
            <div style={{ color: "#FF3B3B", fontWeight: 700, fontSize: 14, marginBottom: 8 }}>{opponent.name}</div>
            <EnergyBar value={oppEnergy} color="#FF3B3B" label="Energía" />
          </div>
        </div>
      </div>

      {/* Event banner */}
      {event && (
        <div style={{ background: "#FFD60022", border: "1px solid #FFD60066", borderRadius: 12, padding: "0.8rem 1rem", marginBottom: "1rem", fontSize: 13, color: "#FFD600", fontFamily: "sans-serif" }}>
          {event.text}
        </div>
      )}

      {/* Log */}
      <div style={{ background: "#070710", border: "1px solid #1a1a2e", borderRadius: 12, padding: "1rem", minHeight: 80, marginBottom: "1rem", fontSize: 13, color: "#ccc", lineHeight: 1.7, fontFamily: "sans-serif" }}>
        {log.map((l, i) => <div key={i} style={{ color: i === log.length - 1 ? "#fff" : "#888" }}>{l}</div>)}
      </div>

      {/* Upgrades */}
      {upgrades.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: "1rem" }}>
          {upgrades.map((u, i) => (
            <span key={i} style={{ background: "#1a1a2e", border: "1px solid #333", borderRadius: 20, padding: "3px 10px", fontSize: 11, color: "#FFD600", fontFamily: "sans-serif" }}>{u}</span>
          ))}
        </div>
      )}

      {/* Round result */}
      {roundOver ? (
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>{roundResult === "win" ? "🏅" : "💔"}</div>
          <div style={{ fontSize: 18, color: roundResult === "win" ? "#00E676" : "#FF3B3B", marginBottom: "1rem", letterSpacing: 1 }}>
            {roundResult === "win" ? "¡VICTORIA!" : "DERROTA"}
          </div>
          <button
            onClick={onNextRound}
            style={{ background: "#FFD600", color: "#000", border: "none", borderRadius: 12, padding: "0.8rem 2rem", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "'Cinzel', serif", letterSpacing: 1 }}
          >
            {round >= 10 ? "VER RESULTADO FINAL" : "SIGUIENTE RONDA →"}
          </button>
        </div>
      ) : (
        /* Move buttons */
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
          {MOVES.map(m => (
            <button key={m.id} onClick={() => onMove(m.id)}
              style={{ background: "#0d0d1a", border: `2px solid ${m.color}66`, borderRadius: 12, padding: "0.9rem 0.5rem", cursor: "pointer", color: "#fff", transition: "all 0.15s", fontFamily: "'Cinzel', serif" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = m.color; e.currentTarget.style.background = `${m.color}11`; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = `${m.color}66`; e.currentTarget.style.background = "#0d0d1a"; }}
            >
              <div style={{ fontSize: 20, marginBottom: 4 }}>{m.label.split(" ")[0]}</div>
              <div style={{ fontSize: 11, color: m.color, fontWeight: 700 }}>{m.label.split(" ").slice(1).join(" ")}</div>
              <div style={{ fontSize: 10, color: "#777", marginTop: 4, fontFamily: "sans-serif" }}>{m.desc}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function FinalScreen({ rooster, wins, losses, upgrades, onRestart }) {
  const champion = wins >= 7;
  return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: "3rem 1.5rem", textAlign: "center", fontFamily: "'Cinzel', serif" }}>
      <div style={{ fontSize: 80, marginBottom: "1rem" }}>{champion ? "👑" : "🎖️"}</div>
      <h1 style={{ fontSize: "clamp(1.5rem,5vw,2.5rem)", color: champion ? "#FFD600" : "#FF9A00", textShadow: `0 0 40px ${champion ? "#FFD600" : "#FF9A00"}88`, marginBottom: "0.5rem" }}>
        {champion ? "¡CAMPEÓN SUPREMO!" : "TORNEO COMPLETADO"}
      </h1>
      <p style={{ color: "#aaa", fontSize: 14, marginBottom: "2rem", fontFamily: "sans-serif", lineHeight: 1.7 }}>
        {champion
          ? `¡${rooster.name} ha conquistado la Arena de Campeones! Tu nombre resonará por generaciones. La multitud enloquece mientras el trofeo brilla bajo los reflectores.`
          : `${rooster.name} luchó con todo su corazón. ${wins} victorias y ${losses} derrotas cuentan la historia de un guerrero valiente. ¡Vuelve más fuerte!`}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: "2rem" }}>
        {[["🏅 Victorias", wins, "#00E676"], ["💔 Derrotas", losses, "#FF3B3B"], ["⭐ Mejoras", upgrades.length, "#FFD600"]].map(([label, val, color]) => (
          <div key={label} style={{ background: "#0d0d1a", border: `1px solid ${color}44`, borderRadius: 16, padding: "1.2rem" }}>
            <div style={{ fontSize: 28, color, fontWeight: 700 }}>{val}</div>
            <div style={{ fontSize: 12, color: "#888", fontFamily: "sans-serif", marginTop: 4 }}>{label}</div>
          </div>
        ))}
      </div>
      {upgrades.length > 0 && (
        <div style={{ marginBottom: "2rem" }}>
          <div style={{ color: "#FFB300", fontSize: 13, marginBottom: 10 }}>MEJORAS CONSEGUIDAS</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            {upgrades.map((u, i) => (
              <span key={i} style={{ background: "#1a1a2e", border: "1px solid #FFD60044", borderRadius: 20, padding: "4px 12px", fontSize: 12, color: "#FFD600", fontFamily: "sans-serif" }}>{u}</span>
            ))}
          </div>
        </div>
      )}
      <button onClick={onRestart}
        style={{ background: "#FFD600", color: "#000", border: "none", borderRadius: 12, padding: "0.9rem 2.5rem", fontSize: 16, fontWeight: 700, cursor: "pointer", fontFamily: "'Cinzel', serif", letterSpacing: 1 }}>
        JUGAR DE NUEVO
      </button>
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [screen, setScreen] = useState("select"); // select | fight | final
  const [rooster, setRooster] = useState(null);
  const [round, setRound] = useState(1);
  const [wins, setWins] = useState(0);
  const [losses, setLosses] = useState(0);
  const [playerEnergy, setPlayerEnergy] = useState(100);
  const [oppEnergy, setOppEnergy] = useState(100);
  const [log, setLog] = useState([]);
  const [event, setEvent] = useState(null);
  const [roundOver, setRoundOver] = useState(false);
  const [roundResult, setRoundResult] = useState(null);
  const [upgrades, setUpgrades] = useState([]);
  const [playerStats, setPlayerStats] = useState(null);
  const [eventApplied, setEventApplied] = useState(false);

  const opponent = OPPONENTS[Math.min(round - 1, 9)];

  function handleSelect(r) {
    setRooster(r);
    setPlayerStats({ ...r });
    setScreen("fight");
    const ev = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
    setEvent(ev);
    setEventApplied(false);
    setLog([`🎙️ ${opponent.name} entra al ruedo. ${opponent.flavor}`, `¡Que comience la ronda ${1}!`]);
    setPlayerEnergy(100);
    setOppEnergy(100);
  }

  function applyEvent(pEnergy, oEnergy) {
    if (!event || eventApplied) return [pEnergy, oEnergy];
    const newP = Math.min(100, pEnergy + (event.energy || 0));
    const newO = Math.round(oEnergy * (event.oppDebuff || 1));
    setEventApplied(true);
    return [newP, newO];
  }

  function handleMove(moveId) {
    if (roundOver) return;
    const stats = playerStats;
    const opp = { ...opponent, res: opponent.res + Math.floor(round / 2) };
    let pE = playerEnergy;
    let oE = oppEnergy;

    // Apply random event on first move
    if (!eventApplied) {
      [pE, oE] = applyEvent(pE, oE);
    }

    // Player attacks
    const { dmg: pDmg, hit: pHit } = calcDamage(stats, moveId, opp);
    const defBonus = moveId === "defend" ? 0.5 : 1;

    // Opponent move
    const oppMove = oppChooseMove(opp, oE, pE);
    const { dmg: oDmg, hit: oHit } = calcDamage(opp, oppMove, stats);
    const reducedODmg = Math.round(oDmg * defBonus);

    if (pHit) oE = Math.max(0, oE - pDmg);
    if (oHit) pE = Math.max(0, pE - reducedODmg);

    const moveLabel = { fast: "Ataque Rápido", power: "Golpe Fuerte", defend: "Defensa y Contraataque" }[moveId];
    const oppMoveLabel = { fast: "ataque rápido", power: "golpe fuerte", defend: "defensa" }[oppMove];

    const newLog = [...log];
    newLog.push(pHit ? `⚡ ${stats.name} usa ${moveLabel}. ¡${pDmg} de impacto!` : `💨 ${stats.name} usa ${moveLabel}... ¡Falla!`);
    newLog.push(oHit
      ? `💥 ${opp.name} usa ${oppMoveLabel}. ¡${reducedODmg} de daño${moveId === "defend" ? " (reducido)" : ""}!`
      : `🛡️ ${opp.name} intenta ${oppMoveLabel}... ¡Bloqueado!`);

    setPlayerEnergy(pE);
    setOppEnergy(oE);
    setLog(newLog.slice(-6));

    if (oE <= 0 || pE <= 0) {
      const won = oE <= 0;
      setRoundResult(won ? "win" : "lose");
      setRoundOver(true);
      if (won) {
        setLog(prev => [...prev.slice(-5), `🏅 ¡${stats.name} vence a ${opp.name}!`]);
        setWins(w => w + 1);
      } else {
        setLog(prev => [...prev.slice(-5), `💔 ${opp.name} gana esta ronda.`]);
        setLosses(l => l + 1);
      }
    }
  }

  function handleNextRound() {
    if (round >= 10) {
      setScreen("final");
      return;
    }
    const nextRound = round + 1;
    setRound(nextRound);

    // Upgrade on win
    let newStats = { ...playerStats };
    const newUpgrades = [...upgrades];
    if (roundResult === "win" && round % 2 === 0) {
      const options = [
        { label: "⚡ +2 Velocidad", apply: s => ({ ...s, spd: Math.min(10, s.spd + 2) }) },
        { label: "💪 +2 Fuerza", apply: s => ({ ...s, str: Math.min(10, s.str + 2) }) },
        { label: "🛡️ +2 Resistencia", apply: s => ({ ...s, res: Math.min(10, s.res + 2) }) },
        { label: "🧠 +2 Estrategia", apply: s => ({ ...s, stg: Math.min(10, s.stg + 2) }) },
      ];
      const pick = options[Math.floor(Math.random() * options.length)];
      newStats = pick.apply(newStats);
      newUpgrades.push(pick.label);
      setPlayerStats(newStats);
      setUpgrades(newUpgrades);
    }

    const nextOpp = OPPONENTS[nextRound - 1];
    const ev = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
    setEvent(ev);
    setEventApplied(false);
    setPlayerEnergy(Math.min(100, (roundResult === "win" ? playerEnergy + 30 : playerEnergy + 20)));
    setOppEnergy(100);
    setRoundOver(false);
    setRoundResult(null);
    setLog([`🎙️ Ronda ${nextRound}: ${nextOpp.name} acepta el desafío. ${nextOpp.flavor}`]);
  }

  function handleRestart() {
    setScreen("select");
    setRound(1);
    setWins(0);
    setLosses(0);
    setPlayerEnergy(100);
    setOppEnergy(100);
    setLog([]);
    setEvent(null);
    setRoundOver(false);
    setRoundResult(null);
    setUpgrades([]);
    setPlayerStats(null);
    setRooster(null);
    setEventApplied(false);
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "radial-gradient(ellipse at top, #1a0a2e 0%, #0a0a0f 60%)",
      color: "#fff",
      fontFamily: "'Cinzel', serif",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&display=swap" rel="stylesheet" />
      <style>{`* { box-sizing: border-box; margin: 0; padding: 0; } button { outline: none; }`}</style>

      {screen === "select" && <SelectScreen onSelect={handleSelect} />}
      {screen === "fight" && rooster && (
        <FightScreen
          rooster={rooster}
          round={round}
          opponent={opponent}
          playerEnergy={playerEnergy}
          oppEnergy={oppEnergy}
          onMove={handleMove}
          log={log}
          event={event}
          upgrades={upgrades}
          roundOver={roundOver}
          roundResult={roundResult}
          onNextRound={handleNextRound}
        />
      )}
      {screen === "final" && rooster && (
        <FinalScreen rooster={rooster} wins={wins} losses={losses} upgrades={upgrades} onRestart={handleRestart} />
      )}
    </div>
  );
}
