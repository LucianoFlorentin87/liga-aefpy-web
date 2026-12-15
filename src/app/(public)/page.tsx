import { CommunityHome } from "./comunidad/home";
import Image from "next/image";
import { LeagueHighlights } from "@/components/LeagueHighlights";
import { registrationIsOpen } from "@/lib/league-validation";
import Link from "next/link";
import { prisma, getCurrentSeason } from "@/lib/db";
import { computeStandingsWithTrend, computeScorers, computeDiscipline, getRecentResults, getUpcomingMatches } from "@/lib/stats";
import { MatchSpotlight } from "@/components/MatchSpotlight";
import { NextMatchCard } from "@/components/NextMatchCard";
import { ResultsList } from "@/components/ResultsList";
import { StandingsWidget } from "@/components/StandingsWidget";
import { DisciplineWidget } from "@/components/DisciplineWidget";
import { VideoPlayer } from "@/components/VideoPlayer";
import { UpcomingMatchesSlider } from "@/components/UpcomingMatchesSlider";
import { TeamsCardSlider } from "@/components/TeamsCardSlider";
import { WidgetCard } from "@/components/WidgetCard";
import { TeamCrest } from "@/components/TeamCrest";
import { PlayerCardThumb } from "@/components/PlayerCardThumb";
import { formatDateShort } from "@/lib/format";
import { hasCompetitiveStandings } from "@/lib/standings-presentation";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [upcomingMatches, recentResults, standings, scorers, discipline, settings, featuredVideos, teams, news] = await Promise.all([
    getUpcomingMatches(8), getRecentResults(5), computeStandingsWithTrend(), computeScorers(), computeDiscipline(),
    prisma.tournamentSettings.findUnique({ where: { id: "settings" } }),
    prisma.video.findMany({ where: { featured: true }, orderBy: { createdAt: "desc" }, take: 4 }),
    prisma.team.findMany({ where: { status: "ACTIVO" }, orderBy: { name: "asc" }, select: { id: true, name: true, shortName: true, logoUrl: true } }),
    prisma.news.findMany({
      orderBy: { publishedAt: "desc" },
      take: 3,
      select: { id: true, publishedAt: true, sourceName: true, title: true, imageUrl: true },
    }),
  ]);
  const season = await getCurrentSeason();
  const nextMatch = upcomingMatches[0] ?? null;
  const playing = season.status === "EN_CURSO";
  const agenda = playing ? upcomingMatches.slice(1) : upcomingMatches;
  const [primaryVideo, ...videos] = featuredVideos;
  const leaders = standings.slice(0, 3);
  const acceptingTeams = registrationIsOpen(season);
  const ranked = hasCompetitiveStandings(standings, season.status);

  return (
    <div className="league-home">
      {playing && <MatchSpotlight next={nextMatch} latest={recentResults[0]} />}
      {season.status === "INSCRIPCION" && (
        <div className="arena-registration-strip">
          <div className="container-page flex items-center justify-between gap-3 py-3">
            <div className="min-w-0 break-words">
              <p className="arena-overline">{acceptingTeams ? "Inscripciones abiertas" : "Inscripciones cerradas"}</p>
              <strong className="text-sm">{season.name}</strong>
            </div>
            <Link href={"/inscripcion/" + season.slug} className="arena-section-link shrink-0">
              {acceptingTeams ? "Inscribí tu equipo" : "Ver detalles"} ↗
            </Link>
          </div>
        </div>
      )}
      <section className="arena-hero arena-cover">

        <div className="container-page arena-hero-grid">
          <div className="league-enter arena-intro">
            <div className="arena-identity">
              <Image src="/logo-liga-aefpy.png" alt="" width={96} height={96} />
              <p className="arena-kicker">{settings?.orgTagline || "Asociación de Efootball Paraguay"}</p>
              <p className="arena-edition">{settings?.orgName || "Liga AEFPY"} / {season.name}</p>
            </div>
            <h1 className="arena-headline">La liga.<br /><em>Tu juego.</em></h1>
            <p className="arena-description">{settings?.heroSubtitle || "Cada fecha cuenta. Seguí los partidos, los protagonistas y la carrera por el título."}</p>
            <nav aria-label="Accesos rápidos del torneo" className="arena-actions">
              <Link className="arena-button" href="/fixture">Explorar fixture</Link>
              <Link className="arena-text-link" href="/resultados">Ver resultados</Link>
            </nav>
          </div>
          <div className="arena-hero-art">
            <Image src="/duelo-aefpy.webp" alt="" width={1536} height={1024} sizes="(max-width: 768px) 100vw, 61vw" preload />
          </div>
        </div>
        <div className="container-page arena-bottomline">
          <span>Competición. Comunidad. eFootball.</span>
          <span><b>{teams.length}</b> equipos <i aria-hidden="true">/</i> {ranked ? <><b>{standings.length}</b> en la clasificación</> : "Clasificación pendiente"}</span>
        </div>
      </section>

      {agenda.length > 0 && <section className="arena-schedule arena-section">
        <div className="container-page">
          <div className="arena-section-heading"><div><p className="arena-overline">En agenda</p><h2>La próxima jugada.</h2></div><Link href="/fixture" className="arena-section-link">Todo el fixture</Link></div>
          <UpcomingMatchesSlider matches={agenda} />
        </div>
      </section>}

      <section className="container-page arena-section arena-spotlight">
        <div className="arena-section-heading"><div><p className="arena-overline">{ranked ? "La pelea por el título" : "La liga se prepara"}</p><h2>{ranked ? "Arriba de todos." : "Equipos participantes."}</h2></div><Link href={ranked ? "/posiciones" : "/equipos"} className="arena-section-link">{ranked ? "Clasificación completa" : "Ver todos los equipos"}</Link></div>
        {!ranked && <p className="mb-6 text-sm text-[var(--color-gray-500)]">Todavía no hay clasificación deportiva. Los puestos y el líder se mostrarán cuando la liga esté en curso y haya resultados registrados.</p>}
        {!ranked && teams.length > 0 && <ul className="arena-podium" aria-label="Equipos participantes, sin clasificación">{teams.slice(0, 3).map(team => <li key={team.id} className="arena-leader"><Link href={"/equipos/" + team.id}><span className="arena-leader-label">Equipo participante</span><div className="arena-leader-team"><TeamCrest name={team.name} shortName={team.shortName} logoUrl={team.logoUrl} size={108} /><h3>{team.name}</h3></div></Link></li>)}</ul>}
        {ranked && leaders.length > 0 && <ol className="arena-podium" aria-label="Primeros puestos de la clasificación">
          {leaders.map((team, index) => <li key={team.teamId} className={index === 0 ? "arena-leader arena-leader-first" : "arena-leader"}>
            <Link href={"/equipos/" + team.teamId}>
              <span className="arena-rank" aria-hidden="true">0{index + 1}</span>
              <span className="arena-leader-label">{index === 0 ? "Líder del torneo" : "Puesto " + (index + 1)}</span>
              <div className="arena-leader-team"><TeamCrest name={team.teamName} shortName={team.teamShortName} logoUrl={team.logoUrl} size={108} /><h3>{team.teamName}</h3></div>
              <div className="arena-leader-stats"><span><b>{team.pts}</b> PTS</span><span>{team.pj} PJ <i aria-hidden="true">/</i> {team.dg > 0 ? "+" : ""}{team.dg} DG</span></div>
            </Link>
          </li>)}
        </ol>}
      </section>
      <div className="container-page arena-section arena-data-grid">
        <div className="arena-score-column">
          <WidgetCard title="Últimos resultados" href="/resultados" ariaLabel="Ver todos los resultados">
            {recentResults.length ? <ResultsList matches={recentResults} /> : (
              <p className="text-sm leading-relaxed">Los resultados aparecerán acá cuando termine el primer partido.</p>
            )}
          </WidgetCard>
          {(!recentResults.length || nextMatch) && !(playing && nextMatch) && <NextMatchCard match={nextMatch} />}
        </div>
        <StandingsWidget rows={standings} limit={10} ranked={ranked} />
      </div>

      {scorers.length > 0 && <section className="arena-scorers-section">
        <div className="container-page arena-section">
          <div className="arena-section-heading"><div><p className="arena-overline">Los protagonistas</p><h2>Instinto de gol.</h2></div><Link href="/goleadores" className="arena-section-link">Todos los goleadores</Link></div>
          <ol className="arena-scorer-grid" aria-label="Máximos goleadores">
            {scorers.slice(0, 4).map((player, index) => <li key={player.playerId} className="arena-scorer">
              <div className="arena-scorer-top"><span>0{index + 1}</span><span>Goleador</span></div>
              <div className="arena-player-art"><span aria-hidden="true">{String(player.goals).padStart(2, "0")}</span><PlayerCardThumb name={player.playerName} cardImageUrl={player.cardImageUrl} size={108} /></div>
              <div className="arena-player-info"><h3>{player.playerName}</h3><p>{player.teamName}</p><strong>{player.goals} <span>goles</span></strong></div>
            </li>)}
          </ol>
        </div>
      </section>}

      <LeagueHighlights news={news.map(item => ({
        href: "/noticias/" + item.id,
        title: item.title,
        label: (item.sourceName || "Liga AEFPY") + " · " + formatDateShort(item.publishedAt),
        image: item.imageUrl,
      }))} />

      {primaryVideo && <section className="container-page arena-section arena-videos">
        <div className="arena-section-heading"><div><p className="arena-overline">Dentro de la cancha</p><h2>Volvé a vivirlo.</h2></div><Link href="/videos" className="arena-section-link">Todos los videos</Link></div>
        <div className="arena-media-grid"><div className="arena-featured-video"><VideoPlayer url={primaryVideo.url} title={primaryVideo.title} /><div><span className="arena-overline">Destacado / {formatDateShort(primaryVideo.createdAt)}</span><h3>{primaryVideo.title}</h3></div></div>
          {videos.length > 0 && <div className="arena-video-list">{videos.map(video => <article key={video.id}><VideoPlayer url={video.url} title={video.title} /><h3>{video.title}</h3></article>)}</div>}
        </div>
      </section>}

      <CommunityHome />
      <section className="container-page arena-section arena-final-grid">
        <div><div className="arena-section-heading"><div><p className="arena-overline">Identidad de liga</p><h2>Nuestros clubes.</h2></div><Link href="/equipos" className="arena-section-link">Ver equipos</Link></div>
          {teams.length > 0 ? <TeamsCardSlider teams={teams} /> : <p className="text-sm text-[var(--color-gray-500)]">Los equipos aparecerán aquí cuando estén registrados.</p>}
        </div>
        <DisciplineWidget rows={discipline} limit={5} />
      </section>
    </div>
  );
}
