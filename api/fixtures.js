import { cachedFplJson, fplJsonOrLast } from './_lib/fpl.js'

// Every Premier League fixture, trimmed to what the page shows, with team names resolved.
export default async function handler(req, res) {
  try {
    const [bootstrap, fixtures] = await Promise.all([cachedFplJson('/bootstrap-static/'), fplJsonOrLast('/fixtures/')])
    const teams = new Map(bootstrap.teams.map((t) => [t.id, { name: t.name, short: t.short_name }]))

    // Scores change while matches are on, so keep this cache short; serve the last copy if FPL errors.
    res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300, stale-if-error=86400')
    res.status(200).json({
      fixtures: fixtures
        .filter((f) => f.event != null)
        .map((f) => ({
          id: f.id,
          event: f.event,
          kickoff: f.kickoff_time,
          home: teams.get(f.team_h),
          away: teams.get(f.team_a),
          homeScore: f.team_h_score,
          awayScore: f.team_a_score,
          started: Boolean(f.started),
          finished: Boolean(f.finished || f.finished_provisional),
        })),
    })
  } catch (err) {
    res.status(502).json({ error: 'Failed to reach FPL API' })
  }
}
