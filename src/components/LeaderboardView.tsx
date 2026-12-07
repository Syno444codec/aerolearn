import React, { useMemo, useState } from 'react';
import { Award, Medal, Trophy, UserCheck, UserPlus } from 'lucide-react';
import { FriendConnection, LeaderboardEntry } from '../types/aerolearn';
import { CareerRankEvaluation } from '../types/careerRank';
import { evaluateLeaderboardPeerRank } from '../lib/careerRank';
import { evaluateStudentLevel } from '../lib/gamification';
import { CareerRankBadge } from './career/CareerRankBadge';
import { aeroAudio } from '../lib/audio';
import {
  AeroAnimatedNumber,
  AeroButton,
  AeroMetadataLine,
  AeroPageHeader,
  AeroPanel,
  AeroStaggerGroup,
  AeroStaggerItem,
  AeroStatusBadge,
  AeroTabs,
} from './ui';

interface LeaderboardViewProps {
  rankedEntries: LeaderboardEntry[];
  currentUserId: string;
  currentUniversity: string;
  currentCourse: string;
  connections: FriendConnection[];
  timeframe: 'global' | 'weekly' | 'monthly';
  onChangeTimeframe: (tf: 'global' | 'weekly' | 'monthly') => void;
  onQuickConnect: (peer: LeaderboardEntry) => void;
  isDemoMode: boolean;
  currentUserCareerRank?: CareerRankEvaluation | null;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  rankedEntries,
  currentUserId,
  currentUniversity,
  currentCourse,
  connections,
  timeframe,
  onChangeTimeframe,
  onQuickConnect,
  isDemoMode,
  currentUserCareerRank,
}) => {
  const [scope, setScope] = useState<'all' | 'ipta' | 'class'>('ipta');

  const connectionStatusByUid = useMemo(() => {
    const map = new Map<string, FriendConnection['status']>();
    for (const c of connections) {
      const other = c.users.find((u) => u !== currentUserId);
      if (other) map.set(other, c.status);
    }
    return map;
  }, [connections, currentUserId]);

  const filteredList = useMemo(() => {
    if (scope === 'ipta') {
      const myCode = currentUniversity.split('—')[0].trim().toLowerCase();
      return rankedEntries.filter(
        (e) =>
          e.uid === currentUserId ||
          (e.university || '').split('—')[0].trim().toLowerCase() === myCode ||
          e.university === currentUniversity
      );
    }
    if (scope === 'class') {
      return rankedEntries.filter(
        (e) =>
          e.course.toLowerCase().includes(currentCourse.toLowerCase().split(' ')[0]) ||
          e.uid === currentUserId
      );
    }
    return rankedEntries;
  }, [rankedEntries, scope, currentUniversity, currentCourse, currentUserId]);

  const topThree = filteredList.slice(0, 3);
  const myIndex = filteredList.findIndex((e) => e.uid === currentUserId);
  const myEntry = myIndex >= 0 ? filteredList[myIndex] : null;

  const getScoreValue = (entry: LeaderboardEntry) => {
    if (timeframe === 'weekly') return entry.weeklyXp;
    if (timeframe === 'monthly') return entry.monthlyXp;
    return entry.xp;
  };

  return (
    <div className="space-y-6">
      <AeroPageHeader
        theme="leaderboard"
        eyebrow="Cohort Standings"
        title="Academy Leaderboard & Achievement Standings"
        description="Rankings calculated dynamically from verified quiz marks, problem-solving accuracy, chapter completions, and inspections."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <AeroTabs
              ariaLabel="Leaderboard timeframe"
              value={timeframe}
              onChange={onChangeTimeframe}
              items={[
                { id: 'global', label: 'All Time' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
              ]}
            />
            <AeroTabs
              ariaLabel="Leaderboard cohort scope"
              value={scope}
              onChange={setScope}
              items={[
                { id: 'all', label: 'Global' },
                { id: 'ipta', label: 'My Campus' },
                { id: 'class', label: 'My Class' },
              ]}
            />
          </div>
        }
      />

      <AeroPanel variant="subtle" padding="compact" className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
        {isDemoMode
          ? 'Sample Demo Mode: Classmate entries across Malaysian IPTAs & Politeknik shown alongside your live local session score. Sign in with Google to compete on the persistent Firestore academy leaderboard.'
          : 'Privacy & Integrity Notice: Standings default to your campus cohort; Global view shows peers who opted in via Settings. XP and Career Rank are self-study indicators, not official university grades.'}
      </AeroPanel>

      {/* Top 3 Podium Cards */}
      <AeroStaggerGroup
        key={`${timeframe}-${scope}`}
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        {topThree.map((entry, idx) => {
          const isMe = entry.uid === currentUserId;
          const placeLabel = idx === 0 ? '1st Place' : idx === 1 ? '2nd Place' : '3rd Place';
          const peerEvaluation =
            !isMe || !currentUserCareerRank ? evaluateLeaderboardPeerRank(entry) : null;
          const cardRank =
            isMe && currentUserCareerRank ? currentUserCareerRank.currentRank : peerEvaluation!.rank;
          const cardIsProvisional =
            isMe && currentUserCareerRank ? currentUserCareerRank.status !== 'verified' : true;
          const cardStatusLabel =
            isMe && currentUserCareerRank ? currentUserCareerRank.statusLabel : 'Provisional';

          const cardLevel = evaluateStudentLevel(entry.xp);
          const isFirst = idx === 0;
          return (
            <AeroStaggerItem key={entry.uid} className="h-full">
              <div
                className={`h-full rounded-[var(--aero-radius-xl)] p-5 border flex flex-col justify-between gap-4 aero-transition hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 ${
                  isFirst
                    ? 'bg-gradient-to-br from-[#13201E] via-[#172826] to-[#231D12] aero-blueprint-grid text-white border-amber-400/60 shadow-[var(--aero-shadow-glow-amber)]'
                    : isMe
                      ? 'bg-[var(--aero-info-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)] shadow-[var(--aero-shadow-sm)]'
                      : 'bg-[var(--aero-surface)] border-[var(--aero-border)] text-[var(--aero-text-primary)] shadow-[var(--aero-shadow-sm)]'
                }`}
              >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        isFirst ? 'text-amber-400' : 'text-[var(--aero-accent-text)]'
                      }`}
                    >
                      {placeLabel} {isMe ? '· You' : ''}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-[var(--aero-radius-full)] border font-mono tabular-nums text-[10px] font-semibold ${
                        isFirst
                          ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                          : cardLevel.tierBadgeClasses
                      }`}
                    >
                      Lv {cardLevel.level} · {cardLevel.tierName}
                    </span>
                  </div>
                  <div className="text-lg font-display font-semibold mt-1 truncate">
                    {entry.fullName}
                  </div>
                  <div
                    className={`text-xs truncate ${
                      isFirst ? 'text-slate-300' : 'text-[var(--aero-text-muted)]'
                    }`}
                  >
                    {entry.studentId} · {entry.university?.split('—')[0].trim() || 'IPTA'} ·{' '}
                    {entry.course}
                  </div>
                </div>
                {isFirst ? (
                  <Trophy className="w-7 h-7 text-amber-400 shrink-0" />
                ) : (
                  <Medal
                    className={`w-6 h-6 shrink-0 ${
                      idx === 1 ? 'text-slate-400' : 'text-[var(--aero-highlight)]'
                    }`}
                  />
                )}
              </div>

              <div
                className={`flex items-center gap-2.5 px-3 py-2 rounded-[var(--aero-radius-lg)] border ${
                  isFirst
                    ? 'bg-[#06101E]/60 border-[#1E3352]'
                    : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)]'
                }`}
              >
                <div className="p-1 rounded-[var(--aero-radius-md)] bg-[#0B192C] shrink-0">
                  <CareerRankBadge rank={cardRank} size="xs" provisional={cardIsProvisional} />
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-xs font-semibold truncate ${
                      isFirst ? 'text-white' : 'text-[var(--aero-text-primary)]'
                    }`}
                  >
                    {cardRank.shortTitle}
                  </div>
                  <div
                    className={`text-[10px] font-mono tabular-nums ${
                      isFirst
                        ? cardIsProvisional
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                        : cardIsProvisional
                          ? 'text-[var(--aero-warning-text)]'
                          : 'text-[var(--aero-success-text)]'
                    }`}
                  >
                    {cardRank.code} · {cardStatusLabel}
                  </div>
                </div>
              </div>

              <div
                className={`grid grid-cols-3 gap-2 pt-3 border-t text-xs ${
                  isFirst ? 'border-[#1E3352]' : 'border-[var(--aero-border)]'
                }`}
              >
                <div>
                  <div className={isFirst ? 'text-slate-300' : 'text-[var(--aero-text-muted)]'}>
                    XP
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-sm">
                    <AeroAnimatedNumber value={getScoreValue(entry)} />
                  </div>
                </div>
                <div>
                  <div className={isFirst ? 'text-slate-300' : 'text-[var(--aero-text-muted)]'}>
                    Marks
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-sm">
                    <AeroAnimatedNumber value={entry.totalMarks} />
                  </div>
                </div>
                <div>
                  <div className={isFirst ? 'text-slate-300' : 'text-[var(--aero-text-muted)]'}>
                    Avg Quiz
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-sm">
                    <AeroAnimatedNumber
                      value={entry.avgQuizScore}
                      format={(n) => `${Math.round(n)}%`}
                    />
                  </div>
                </div>
              </div>

              <div
                className={`text-[11px] truncate ${
                  isFirst ? 'text-sky-300' : 'text-[var(--aero-text-muted)]'
                }`}
              >
                {entry.badges.length > 0 ? entry.badges.join(' · ') : 'Rising Trainee'}
              </div>
              </div>
            </AeroStaggerItem>
          );
        })}
      </AeroStaggerGroup>

      {/* Personal Rank Summary */}
      {myEntry && (
        <div className="bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] rounded-[var(--aero-radius-lg)] p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3 font-medium text-[var(--aero-text-primary)]">
            {currentUserCareerRank ? (
              <div className="p-1 rounded-[var(--aero-radius-md)] bg-[#0B192C] shrink-0">
                <CareerRankBadge
                  rank={currentUserCareerRank.currentRank}
                  size="sm"
                  provisional={currentUserCareerRank.status !== 'verified'}
                />
              </div>
            ) : (
              <Award className="w-5 h-5 text-[var(--aero-secondary)] shrink-0" />
            )}
            <div>
              <div>
                Your Current Position:{' '}
                <strong className="font-mono tabular-nums">#{myIndex + 1}</strong> of{' '}
                {filteredList.length} students
              </div>
              {currentUserCareerRank && (
                <AeroMetadataLine
                  items={[
                    currentUserCareerRank.currentRank.title,
                    <span
                      key="status"
                      className={
                        currentUserCareerRank.status === 'verified'
                          ? 'text-[var(--aero-success-text)] font-medium'
                          : 'text-[var(--aero-warning-text)] font-medium'
                      }
                    >
                      {currentUserCareerRank.statusLabel}
                    </span>,
                  ]}
                  className="mt-0.5 text-[11px]"
                />
              )}
            </div>
          </div>
          <div className="text-[var(--aero-text-secondary)] font-mono tabular-nums flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded-[var(--aero-radius-full)] bg-[var(--aero-surface)] border border-[var(--aero-border)] text-[var(--aero-accent-text)] font-semibold">
              Lv {evaluateStudentLevel(myEntry.xp).level} · {evaluateStudentLevel(myEntry.xp).tierName}
            </span>
            <span>
              {getScoreValue(myEntry).toLocaleString()} XP · {myEntry.totalMarks} Total Marks ·{' '}
              {myEntry.quizzesCompleted} Quizzes · {myEntry.avgQuizScore}% Avg
            </span>
          </div>
        </div>
      )}

      {/* Full Rankings Table */}
      <AeroPanel className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--aero-border)] text-[var(--aero-text-muted)]">
              <th className="py-2.5 pr-3 font-medium">Rank</th>
              <th className="py-2.5 px-3 font-medium">Student</th>
              <th className="py-2.5 px-3 font-medium">IPTA / Politeknik &amp; Programme</th>
              <th className="py-2.5 px-3 font-medium">Career Rank</th>
              <th className="py-2.5 px-3 font-medium text-right">Quizzes</th>
              <th className="py-2.5 px-3 font-medium text-right">Avg Score</th>
              <th className="py-2.5 px-3 font-medium text-right">Marks</th>
              <th className="py-2.5 px-3 font-medium text-right">XP</th>
              <th className="py-2.5 px-3 font-medium">Achievement Badges</th>
              <th className="py-2.5 pl-3 font-medium text-right">Connect</th>
            </tr>
          </thead>
          <tbody>
            {filteredList.map((entry, idx) => {
              const isMe = entry.uid === currentUserId;
              const connStatus = connectionStatusByUid.get(entry.uid);
              const peerEval =
                !isMe || !currentUserCareerRank ? evaluateLeaderboardPeerRank(entry) : null;
              const rowRank =
                isMe && currentUserCareerRank ? currentUserCareerRank.currentRank : peerEval!.rank;
              const rowProvisional =
                isMe && currentUserCareerRank ? currentUserCareerRank.status !== 'verified' : true;
              const rowStatusText =
                isMe && currentUserCareerRank ? currentUserCareerRank.statusLabel : 'Provisional';
              const rowLevel = evaluateStudentLevel(entry.xp);
              return (
                <tr
                  key={entry.uid}
                  className={`border-b border-[var(--aero-border)] aero-transition ${
                    isMe
                      ? 'bg-[var(--aero-info-soft)] font-medium'
                      : 'hover:bg-[var(--aero-surface-subtle)]'
                  }`}
                >
                  <td className="py-3 pr-3 font-mono tabular-nums font-semibold text-[var(--aero-text-primary)]">
                    #{idx + 1}
                  </td>
                  <td className="py-3 px-3 text-[var(--aero-text-primary)]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>
                        {entry.fullName} {isMe ? '(You)' : ''}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-[var(--aero-radius-sm)] border font-mono tabular-nums text-[10px] font-semibold ${rowLevel.tierBadgeClasses}`}
                      >
                        Lv {rowLevel.level}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--aero-text-muted)] font-mono tabular-nums">
                      {entry.studentId} · {rowLevel.tierName}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-[var(--aero-text-secondary)]">
                    <div className="font-medium text-[var(--aero-text-primary)]">
                      {entry.university?.split('—')[0].trim() || 'Malaysian IPTA'}
                    </div>
                    <div className="text-[11px] text-[var(--aero-text-muted)]">{entry.course}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2 min-w-[165px]">
                      <div className="p-0.5 rounded-[var(--aero-radius-sm)] bg-[#0B192C] shrink-0">
                        <CareerRankBadge rank={rowRank} size="xs" provisional={rowProvisional} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--aero-text-primary)] truncate">
                          {rowRank.shortTitle}
                        </div>
                        <div
                          className={`text-[10px] font-mono tabular-nums ${
                            rowProvisional
                              ? 'text-[var(--aero-warning-text)]'
                              : 'text-[var(--aero-success-text)]'
                          }`}
                        >
                          {rowRank.code} · {rowStatusText}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--aero-text-secondary)]">
                    {entry.quizzesCompleted}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--aero-text-secondary)]">
                    {entry.avgQuizScore}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--aero-text-secondary)]">
                    {entry.totalMarks}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[var(--aero-accent-text)]">
                    {getScoreValue(entry).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-[var(--aero-text-muted)] max-w-xs truncate">
                    {entry.badges.join(' · ') || '—'}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    {isMe ? (
                      <span className="text-[11px] text-[var(--aero-text-muted)]">—</span>
                    ) : connStatus === 'accepted' ? (
                      <AeroStatusBadge
                        tone="nominal"
                        label="Friend"
                        icon={<UserCheck className="w-3 h-3 shrink-0" />}
                      />
                    ) : connStatus === 'pending' ? (
                      <AeroStatusBadge tone="warning" label="Pending" />
                    ) : (
                      <AeroButton
                        variant="navy"
                        size="sm"
                        onClick={() => {
                          aeroAudio.playUiSound('confirm');
                          onQuickConnect(entry);
                        }}
                        leftIcon={<UserPlus className="w-3 h-3" />}
                      >
                        Add
                      </AeroButton>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </AeroPanel>
    </div>
  );
};

