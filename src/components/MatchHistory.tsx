import React, { useState, useMemo } from 'react';
import type { Match, Player, TournamentSeries } from '../types';
import { 
  RotateCcw, 
  AlertTriangle, 
  Swords, 
  Trophy, 
  Crown, 
  ChevronDown, 
  ChevronUp, 
  Calendar, 
  Users, 
  CheckCircle2, 
  Clock
} from 'lucide-react';

interface MatchHistoryProps {
  matches: Match[];
  players: Player[];
  tournaments?: TournamentSeries[];
  onUndoLastMatch: () => void;
}

export const MatchHistory: React.FC<MatchHistoryProps> = ({
  matches,
  players,
  tournaments = [],
  onUndoLastMatch,
}) => {
  const [activeView, setActiveView] = useState<'tournaments' | 'matches'>(
    tournaments.length > 0 ? 'tournaments' : 'tournaments'
  );
  const [showUndoConfirm, setShowUndoConfirm] = useState(false);
  const [expandedTournamentIds, setExpandedTournamentIds] = useState<Record<string, boolean>>({});

  const playerMap = useMemo(() => new Map(players.map((p) => [p.id, p.name])), [players]);

  const getPlayerName = (id?: string) => {
    if (!id) return 'TBD';
    return playerMap.get(id) || id;
  };

  // Build unified tournament list (combining state.tournaments with any matches grouped by tournament)
  const unifiedTournaments = useMemo(() => {
    const list: TournamentSeries[] = [...tournaments];
    const tournamentIdSet = new Set(list.map((t) => t.id));

    // Also check if matches have tournamentId not yet in list
    const matchesByTourney = new Map<string, Match[]>();
    matches.forEach((m) => {
      if (m.tournamentId) {
        const arr = matchesByTourney.get(m.tournamentId) || [];
        arr.push(m);
        matchesByTourney.set(m.tournamentId, arr);
      }
    });

    // For any tournamentId found in matches but not in list, synthesize entry
    matchesByTourney.forEach((tMatches, tId) => {
      if (!tournamentIdSet.has(tId)) {
        const firstMatch = tMatches[0];
        const seriesNum = firstMatch.tournamentSeriesNumber || 1;
        const lastMatch = tMatches[tMatches.length - 1];
        const championTeam: [string, string] | undefined =
          lastMatch.winner === 'teamA'
            ? [lastMatch.teamA.slot1PlayerId, lastMatch.teamA.slot2PlayerId]
            : [lastMatch.teamB.slot1PlayerId, lastMatch.teamB.slot2PlayerId];

        list.push({
          id: tId,
          seriesNumber: seriesNum,
          totalPlayers: 7,
          format: '7_players_odd_series',
          teamsDistributed: {
            teamA: [firstMatch.teamA.slot1PlayerId, firstMatch.teamA.slot2PlayerId],
            teamB: [firstMatch.teamB.slot1PlayerId, firstMatch.teamB.slot2PlayerId],
          },
          currentMatchIndex: tMatches.length,
          matches: tMatches.map((m, idx) => ({
            matchIndex: idx + 1,
            stageName: m.tournamentStageName || `Match ${idx + 1}`,
            teamA: m.teamA,
            teamB: m.teamB,
            winner: m.winner,
            scoreA: m.scoreA,
            scoreB: m.scoreB,
            stake: m.stake,
            isCompleted: true,
            recordedMatchId: m.id,
          })),
          championTeam,
          isCompleted: true,
          createdAt: firstMatch.timestamp,
          completedAt: lastMatch.timestamp,
        });
      }
    });

    // Sort latest tournaments first
    return list.sort((a, b) => {
      const timeA = a.completedAt || a.createdAt || 0;
      const timeB = b.completedAt || b.createdAt || 0;
      return timeB - timeA;
    });
  }, [tournaments, matches]);

  const toggleExpand = (id: string) => {
    setExpandedTournamentIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const reversedMatches = useMemo(() => [...matches].reverse(), [matches]);

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-4 pb-24 md:pb-8">
      {/* Header & Undo action */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span>Tournament &amp; Match History</span>
          </h1>
          <p className="text-xs text-slate-400">
            Tournament-wise champion records &amp; full match feeds
          </p>
        </div>

        {matches.length > 0 && (
          <button
            type="button"
            onClick={() => setShowUndoConfirm(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-court-800 hover:bg-court-750 border border-court-600 text-amber-400 hover:text-amber-300 text-xs font-bold transition-all min-h-[44px] active:scale-95"
            title="Undo the most recent match"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Undo Last</span>
          </button>
        )}
      </div>

      {/* View Switcher Tabs */}
      <div className="flex items-center gap-2 bg-[#111f1a] p-1 rounded-xl border border-court-700 mb-4">
        <button
          type="button"
          onClick={() => setActiveView('tournaments')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 min-h-[40px] ${
            activeView === 'tournaments'
              ? 'bg-amber-400 text-black font-black shadow-md'
              : 'text-slate-300 hover:text-white hover:bg-court-800'
          }`}
        >
          <Crown className="w-4 h-4" />
          <span>Tournament History</span>
          {unifiedTournaments.length > 0 && (
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                activeView === 'tournaments' ? 'bg-black text-amber-400' : 'bg-court-800 text-amber-300'
              }`}
            >
              {unifiedTournaments.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveView('matches')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 min-h-[40px] ${
            activeView === 'matches'
              ? 'bg-gator-lime text-black font-black shadow-lime-glow'
              : 'text-slate-300 hover:text-white hover:bg-court-800'
          }`}
        >
          <Swords className="w-4 h-4" />
          <span>All Matches Feed</span>
          {matches.length > 0 && (
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                activeView === 'matches' ? 'bg-black text-gator-lime' : 'bg-court-800 text-slate-300'
              }`}
            >
              {matches.length}
            </span>
          )}
        </button>
      </div>

      {/* Undo Confirmation Modal */}
      {showUndoConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#111f1a] border border-court-600 rounded-2xl w-full max-w-sm p-5 shadow-2xl relative">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-extrabold text-white mb-1">
              Undo Most Recent Match?
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              This will remove the last recorded match and automatically reverse its generated debts. Outstanding balances will recalculate instantly.
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowUndoConfirm(false)}
                className="flex-1 py-2.5 px-3 rounded-xl border border-court-600 text-slate-300 font-semibold text-xs hover:bg-court-800 transition-colors min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUndoConfirm(false);
                  onUndoLastMatch();
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500 text-black font-black text-xs hover:bg-amber-400 transition-all min-h-[44px]"
              >
                Yes, Undo Match
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 1: TOURNAMENT-WISE HISTORY */}
      {activeView === 'tournaments' && (
        <div className="space-y-4">
          {unifiedTournaments.length === 0 ? (
            <div className="bg-[#111f1a] border border-court-700 rounded-2xl p-8 text-center my-6">
              <div className="w-16 h-16 rounded-2xl bg-court-800 text-amber-400 flex items-center justify-center mx-auto mb-3">
                <Crown className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-extrabold text-white mb-1">No Tournaments Completed Yet</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
                Head to the <strong>Play</strong> tab to start a Tournament Series (4, 6, 7, or 8 players). Once the Grand Final is recorded, the full tournament bracket and champions will be permanently saved here!
              </p>
              <button
                type="button"
                onClick={() => setActiveView('matches')}
                className="px-4 py-2 rounded-xl bg-court-800 border border-court-600 text-gator-lime text-xs font-bold hover:bg-court-750 transition-colors"
              >
                View Individual Matches Feed ({matches.length})
              </button>
            </div>
          ) : (
            unifiedTournaments.map((t) => {
              const isExpanded = expandedTournamentIds[t.id] !== false; // Default expanded
              const c1 = t.championTeam ? getPlayerName(t.championTeam[0]) : null;
              const c2 = t.championTeam ? getPlayerName(t.championTeam[1]) : null;
              const completedDate = t.completedAt || t.createdAt;
              const dateStr = completedDate
                ? new Date(completedDate).toLocaleDateString([], {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'Recent Session';

              // Matches belonging to this tournament
              const tourneyMatches = t.matches || [];

              return (
                <div
                  key={t.id}
                  className="bg-[#111f1a] border-2 border-court-600 rounded-2xl p-4 shadow-xl relative overflow-hidden transition-all hover:border-court-500"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-black border border-amber-500/30">
                        <Trophy className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-extrabold text-white">
                            Tournament Series #{t.seriesNumber}
                          </h2>
                          {t.isCompleted ? (
                            <span className="px-2 py-0.5 rounded-full bg-gator-lime/20 text-gator-lime text-[10px] font-black border border-gator-lime/30 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>COMPLETED 🏆</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-black border border-amber-400/30 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>IN PROGRESS 🏸</span>
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-500" />
                            {dateStr}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3 text-slate-500" />
                            {t.totalPlayers} Players
                          </span>
                          <span>•</span>
                          <span>{tourneyMatches.length} Matches</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpand(t.id)}
                      className="p-1.5 rounded-lg bg-court-800 text-slate-400 hover:text-white transition-colors"
                      title={isExpanded ? 'Collapse matches' : 'Expand matches'}
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* TOURNAMENT WINNER / CHAMPION BANNER */}
                  {t.isCompleted && c1 && c2 && (
                    <div className="bg-gradient-to-r from-amber-500/20 via-gator-lime/15 to-amber-500/20 border border-amber-400/50 rounded-xl p-3 mb-3 text-center">
                      <div className="flex items-center justify-center gap-1.5 text-amber-400 text-xs font-black uppercase tracking-wider mb-0.5">
                        <Crown className="w-4 h-4 text-amber-400" />
                        <span>Tournament #{t.seriesNumber} Champions</span>
                        <Crown className="w-4 h-4 text-amber-400" />
                      </div>
                      <div className="text-base font-black text-white flex items-center justify-center gap-2">
                        <span>🏆</span>
                        <span className="text-amber-300">{c1}</span>
                        <span className="text-slate-400">&amp;</span>
                        <span className="text-amber-300">{c2}</span>
                        <span>🏆</span>
                      </div>
                    </div>
                  )}

                  {/* TOURNAMENT MATCHES BREAKDOWN */}
                  {isExpanded && (
                    <div className="space-y-2.5 pt-2 border-t border-court-700/80">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        <span>Matches in Tournament #{t.seriesNumber}</span>
                        <span className="text-slate-500">{tourneyMatches.filter((m) => m.isCompleted).length} of {tourneyMatches.length} completed</span>
                      </div>

                      <div className="space-y-2">
                        {tourneyMatches.map((m, mIdx) => {
                          const a1Name = getPlayerName(m.teamA.slot1PlayerId);
                          const a2Name = getPlayerName(m.teamA.slot2PlayerId);
                          const b1Name = getPlayerName(m.teamB.slot1PlayerId);
                          const b2Name = getPlayerName(m.teamB.slot2PlayerId);

                          const aWon = m.winner === 'teamA';
                          const bWon = m.winner === 'teamB';
                          const hasWinner = m.isCompleted && (aWon || bWon);

                          return (
                            <div
                              key={m.matchIndex || mIdx}
                              className={`p-3 rounded-xl border transition-all ${
                                m.isCompleted
                                  ? 'bg-[#0d1713] border-court-700'
                                  : 'bg-[#0b1410] border-court-750 opacity-70'
                              }`}
                            >
                              {/* Stage Header */}
                              <div className="flex items-center justify-between text-[11px] mb-2">
                                <span className="font-extrabold text-amber-300 flex items-center gap-1">
                                  <span>🏸</span>
                                  <span>{m.stageName || `Match ${m.matchIndex}`}</span>
                                </span>
                                {hasWinner ? (
                                  <span className="px-2 py-0.5 rounded bg-gator-lime/20 text-gator-lime font-black text-[10px]">
                                    WINNER: {aWon ? `${a1Name} & ${a2Name}` : `${b1Name} & ${b2Name}`} 🏆
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded bg-court-800 text-slate-400 text-[10px] font-mono">
                                    UP NEXT
                                  </span>
                                )}
                              </div>

                              {/* Teams Grid */}
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                {/* Team A */}
                                <div
                                  className={`p-2 rounded-lg border ${
                                    aWon
                                      ? 'bg-gator-lime/10 border-gator-lime/40 text-white'
                                      : 'bg-court-900 border-court-750 text-slate-400'
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-black uppercase text-gator-lime">
                                      Team A {aWon ? '✓' : ''}
                                    </span>
                                    {m.scoreA !== undefined && (
                                      <span className="font-mono font-black text-white text-xs">
                                        {m.scoreA}
                                      </span>
                                    )}
                                  </div>
                                  <div className="font-bold text-slate-200 truncate">
                                    {a1Name} &amp; {a2Name}
                                  </div>
                                </div>

                                {/* Team B */}
                                <div
                                  className={`p-2 rounded-lg border ${
                                    bWon
                                      ? 'bg-gator-lime/10 border-gator-lime/40 text-white'
                                      : 'bg-court-900 border-court-750 text-slate-400'
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-black uppercase text-gator-orange">
                                      Team B {bWon ? '✓' : ''}
                                    </span>
                                    {m.scoreB !== undefined && (
                                      <span className="font-mono font-black text-white text-xs">
                                        {m.scoreB}
                                      </span>
                                    )}
                                  </div>
                                  <div className="font-bold text-slate-200 truncate">
                                    {b1Name} &amp; {b2Name}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* VIEW 2: ALL INDIVIDUAL MATCHES FEED */}
      {activeView === 'matches' && (
        <div>
          {reversedMatches.length === 0 ? (
            <div className="bg-[#111f1a] border border-court-700 rounded-2xl p-8 text-center my-6">
              <div className="w-16 h-16 rounded-2xl bg-court-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Swords className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-extrabold text-white mb-1">No Matches Played Yet</h3>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                Head to the Play tab, select 4 players, pick a stake, and record your first badminton showdown!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {reversedMatches.map((match, idx) => {
                const matchIndex = matches.length - idx;
                const a1 = getPlayerName(match.teamA.slot1PlayerId);
                const a2 = getPlayerName(match.teamA.slot2PlayerId);
                const b1 = getPlayerName(match.teamB.slot1PlayerId);
                const b2 = getPlayerName(match.teamB.slot2PlayerId);

                const aWon = match.winner === 'teamA';
                const timeStr = new Date(match.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const dateStr = new Date(match.timestamp).toLocaleDateString([], {
                  month: 'short',
                  day: 'numeric',
                });

                return (
                  <div
                    key={match.id}
                    className="bg-[#111f1a] border border-court-700 rounded-2xl p-4 shadow-lg"
                  >
                    {/* Top header row */}
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-slate-400 font-bold">
                          Match #{matchIndex} • {dateStr} at {timeStr}
                        </span>
                        {match.tournamentSeriesNumber && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold border border-amber-500/30">
                            Tournament #{match.tournamentSeriesNumber}
                          </span>
                        )}
                        {match.tournamentStageName && (
                          <span className="text-[10px] text-slate-400">
                            ({match.tournamentStageName})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-court-800 border border-court-700 text-[10px] text-slate-300 font-medium">
                          {match.mode === 'strict_slots' ? 'Slot-to-Slot' : 'Pool Mode'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-court-800 border border-court-700 text-[10px] text-gator-lime font-bold">
                          {match.stake} 🍾 Stake
                        </span>
                      </div>
                    </div>

                    {/* Teams vs block */}
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      {/* Team A */}
                      <div
                        className={`p-2.5 rounded-xl border ${
                          aWon
                            ? 'bg-gator-lime/10 border-gator-lime/50 text-white'
                            : 'bg-court-900 border-court-750 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] font-black uppercase tracking-wider text-gator-lime">
                            Team A {aWon ? '🏆 WON' : ''}
                          </span>
                          {match.scoreA !== undefined && (
                            <span className="font-mono font-black text-sm text-white">
                              {match.scoreA}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold text-slate-200">
                          <div className="truncate">
                            <span className="text-[10px] text-slate-400 mr-1">S1:</span>
                            {a1}
                          </div>
                          <div className="truncate">
                            <span className="text-[10px] text-slate-400 mr-1">S2:</span>
                            {a2}
                          </div>
                        </div>
                      </div>

                      {/* Team B */}
                      <div
                        className={`p-2.5 rounded-xl border ${
                          !aWon
                            ? 'bg-gator-orange/10 border-gator-orange/50 text-white'
                            : 'bg-court-900 border-court-750 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] font-black uppercase tracking-wider text-gator-orange">
                            Team B {!aWon ? '🏆 WON' : ''}
                          </span>
                          {match.scoreB !== undefined && (
                            <span className="font-mono font-black text-sm text-white">
                              {match.scoreB}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold text-slate-200">
                          <div className="truncate">
                            <span className="text-[10px] text-slate-400 mr-1">S1:</span>
                            {b1}
                          </div>
                          <div className="truncate">
                            <span className="text-[10px] text-slate-400 mr-1">S2:</span>
                            {b2}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Debts generated */}
                    <div className="bg-[#0b1410] border border-court-750 rounded-xl p-2.5 text-xs">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                        Debts Generated
                      </span>
                      <div className="space-y-1">
                        {match.debtsGenerated.map((d, dIdx) => {
                          const debtor = getPlayerName(d.debtorId);
                          const creditor = getPlayerName(d.creditorId);
                          return (
                            <div
                              key={dIdx}
                              className="flex items-center justify-between text-slate-300 font-medium"
                            >
                              <span className="text-gator-orange font-bold">{debtor}</span>
                              <span className="text-slate-400 text-[10px]">owes</span>
                              <span className="text-gator-lime font-bold">{creditor}</span>
                              <span className="font-mono font-bold text-white">
                                {d.amount} 🍾
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {match.notes && (
                      <p className="mt-2 text-xs text-slate-400 italic">
                        &quot;{match.notes}&quot;
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
