import React, { useMemo, useState } from 'react';
import { Award, Medal, Trophy, UserCheck, UserPlus } from 'lucide-react';
import { FriendConnection, LeaderboardEntry } from '../types/aerolearn';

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
}) => {
  const [scope, setScope] = useState<'all' | 'ipta' | 'class'>('all');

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
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Academy Leaderboard &amp; Achievement Standings
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Rankings calculated dynamically from verified quiz marks, problem-solving accuracy, chapter completions, and inspections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(['global', 'weekly', 'monthly'] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => onChangeTimeframe(tf)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                  timeframe === tf
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              onClick={() => setScope('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                scope === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Global
            </button>
            <button
              onClick={() => setScope('ipta')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                scope === 'ipta' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              My Campus
            </button>
            <button
              onClick={() => setScope('class')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                scope === 'class' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              My Class
            </button>
          </div>
        </div>
      </div>

      {isDemoMode && (
        <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700">
          Sample Demo Mode: Classmate entries across Malaysian IPTAs &amp; Politeknik shown alongside your live local session score. Sign in with Google to compete on the persistent Firestore academy leaderboard.
        </div>
      )}

      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {topThree.map((entry, idx) => {
          const isMe = entry.uid === currentUserId;
          const placeLabel = idx === 0 ? '1st Place' : idx === 1 ? '2nd Place' : '3rd Place';
          return (
            <div
              key={entry.uid}
              className={`rounded-2xl p-5 border flex flex-col justify-between gap-4 ${
                idx === 0
                  ? 'bg-[#0B192C] text-white border-[#0B192C]'
                  : isMe
                    ? 'bg-sky-50 border-sky-400 text-slate-900'
                    : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div
                    className={`text-xs font-semibold ${
                      idx === 0 ? 'text-amber-400' : 'text-sky-700'
                    }`}
                  >
                    {placeLabel} {isMe ? '· You' : ''}
                  </div>
                  <div className="text-lg font-display font-semibold mt-1">
                    {entry.fullName}
                  </div>
                  <div className={`text-xs ${idx === 0 ? 'text-slate-300' : 'text-slate-500'}`}>
                    {entry.studentId} · {entry.university?.split('—')[0].trim() || 'IPTA'} ·{' '}
                    {entry.course}
                  </div>
                </div>
                {idx === 0 ? (
                  <Trophy className="w-7 h-7 text-amber-400 shrink-0" />
                ) : (
                  <Medal
                    className={`w-6 h-6 shrink-0 ${
                      idx === 1 ? 'text-slate-400' : 'text-amber-600'
                    }`}
                  />
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-current/10 text-xs">
                <div>
                  <div className={idx === 0 ? 'text-slate-400' : 'text-slate-500'}>XP</div>
                  <div className="font-mono-num font-semibold text-sm">
                    {getScoreValue(entry).toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className={idx === 0 ? 'text-slate-400' : 'text-slate-500'}>Marks</div>
                  <div className="font-mono-num font-semibold text-sm">{entry.totalMarks}</div>
                </div>
                <div>
                  <div className={idx === 0 ? 'text-slate-400' : 'text-slate-500'}>Avg Quiz</div>
                  <div className="font-mono-num font-semibold text-sm">{entry.avgQuizScore}%</div>
                </div>
              </div>

              <div className={`text-[11px] ${idx === 0 ? 'text-sky-300' : 'text-slate-600'}`}>
                {entry.badges.length > 0 ? entry.badges.join(' · ') : 'Rising Trainee'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Personal Rank Summary */}
      {myEntry && (
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5 font-medium text-slate-900">
            <Award className="w-5 h-5 text-sky-700" />
            <span>
              Your Current Position: <strong className="font-mono-num">#{myIndex + 1}</strong> of{' '}
              {filteredList.length} students
            </span>
          </div>
          <div className="text-slate-700 font-mono-num">
            {getScoreValue(myEntry).toLocaleString()} XP · {myEntry.totalMarks} Total Marks ·{' '}
            {myEntry.quizzesCompleted} Quizzes · {myEntry.avgQuizScore}% Avg
          </div>
        </div>
      )}

      {/* Full Rankings Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2.5 pr-3 font-medium">Rank</th>
              <th className="py-2.5 px-3 font-medium">Student</th>
              <th className="py-2.5 px-3 font-medium">IPTA / Politeknik &amp; Programme</th>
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
              return (
                <tr
                  key={entry.uid}
                  className={`border-b border-slate-100 ${
                    isMe ? 'bg-sky-50/70 font-medium' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-3 pr-3 font-mono-num font-semibold text-slate-900">
                    #{idx + 1}
                  </td>
                  <td className="py-3 px-3 text-slate-900">
                    {entry.fullName} {isMe ? '(You)' : ''}
                    <div className="text-[11px] text-slate-500 font-mono-num">{entry.studentId}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">
                    <div className="font-medium text-slate-800">
                      {entry.university?.split('—')[0].trim() || 'Malaysian IPTA'}
                    </div>
                    <div className="text-[11px] text-slate-500">{entry.course}</div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">{entry.quizzesCompleted}</td>
                  <td className="py-3 px-3 text-right font-mono-num">{entry.avgQuizScore}%</td>
                  <td className="py-3 px-3 text-right font-mono-num">{entry.totalMarks}</td>
                  <td className="py-3 px-3 text-right font-mono-num font-semibold text-sky-700">
                    {getScoreValue(entry).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                    {entry.badges.join(' · ') || '—'}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    {isMe ? (
                      <span className="text-[11px] text-slate-400">—</span>
                    ) : connStatus === 'accepted' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <UserCheck className="w-3.5 h-3.5" /> Friend
                      </span>
                    ) : connStatus === 'pending' ? (
                      <span className="text-[11px] text-amber-700 font-medium">Pending</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onQuickConnect(entry)}
                        className="px-2.5 py-1 rounded-lg bg-[#0B192C] text-white text-[11px] font-medium hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3 h-3" /> Add
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
