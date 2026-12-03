import { useEffect, useMemo, useState } from 'react'
import LiveDot from './LiveDot.jsx'
import { fetchJson } from './fetchJson.js'

const dayLabel = (kickoff) =>
  kickoff ? new Date(kickoff).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) : 'Date to be confirmed'
const timeLabel = (kickoff) => (kickoff ? new Date(kickoff).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBC')

// Every Premier League fixture for the chosen gameweek, grouped by day, with scores once a match has started.
export default function Fixtures({ currentGw, liveGw }) {
  const [fixtures, setFixtures] = useState(null)
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    let cancelled = false
    fetchJson('/api/fixtures')
      .then((data) => {
        if (!cancelled) setFixtures(data.fixtures)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const gameweeks = useMemo(() => (fixtures ? [...new Set(fixtures.map((f) => f.event))].sort((a, b) => a - b) : []), [fixtures])
  const gw = selected ?? (gameweeks.includes(currentGw) ? currentGw : gameweeks[0])

  const days = useMemo(() => {
    if (!fixtures) return []
    const byDay = new Map()
    for (const f of fixtures.filter((x) => x.event === gw).sort((a, b) => (a.kickoff ?? '9').localeCompare(b.kickoff ?? '9'))) {
      const day = dayLabel(f.kickoff)
      byDay.set(day, [...(byDay.get(day) ?? []), f])
    }
    return [...byDay]
  }, [fixtures, gw])

  if (failed && !fixtures) return null
  if (!fixtures || gw == null) return null

  return (
    <>
      <h2>
        Gameweek {gw} Fixtures
        {gw === liveGw && <LiveDot />}
      </h2>
      <select className="gw-select" value={gw} aria-label="Choose a gameweek for fixtures" onChange={(e) => setSelected(Number(e.target.value))}>
        {gameweeks.map((g) => (
          <option key={g} value={g}>
            Gameweek {g}
            {g === liveGw ? ' (live)' : g === currentGw ? ' (current)' : ''}
          </option>
        ))}
      </select>
      {days.map(([day, list]) => (
        <section key={day} className="fixture-day">
          <h3>{day}</h3>
          <ul className="fixture-list">
            {list.map((f) => (
              <li key={f.id} className="fixture">
                <span className="fixture-home">{f.home.name}</span>
                <span className={`fixture-mid${f.started ? ' fixture-score' : ''}`}>
                  {f.started ? (
                    <>
                      {f.homeScore ?? 0} – {f.awayScore ?? 0}
                      {!f.finished && <LiveDot />}
                    </>
                  ) : (
                    timeLabel(f.kickoff)
                  )}
                </span>
                <span className="fixture-away">{f.away.name}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
