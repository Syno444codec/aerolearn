import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Flame,
  GraduationCap,
  MessageCircle,
  Search,
  Send,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { LECTURER_CONTACTS, MALAYSIAN_IPTA_UNIVERSITIES } from '../data/curriculum';
import {
  DirectMessage,
  FriendConnection,
  LeaderboardEntry,
  LecturerContact,
  UserProfile,
} from '../types/aerolearn';

interface FriendsIptaViewProps {
  profile: UserProfile;
  peers: LeaderboardEntry[];
  connections: FriendConnection[];
  messages: DirectMessage[];
  initialTab?: 'same-ipta' | 'all-ipta' | 'friends' | 'requests' | 'lecturer';
  onSendRequest: (peer: LeaderboardEntry, studyNote: string) => Promise<void>;
  onRespondRequest: (connectionId: string, decision: 'accepted' | 'declined') => Promise<void>;
  onUpdateStudyNote: (connectionId: string, note: string) => Promise<void>;
  onRemoveConnection: (connectionId: string) => Promise<void>;
  onSendDirectMessage: (recipient: { uid: string; fullName: string }, body: string) => Promise<void>;
  onOpenSettings: () => void;
}

export const FriendsIptaView: React.FC<FriendsIptaViewProps> = ({
  profile,
  peers,
  connections,
  messages,
  initialTab = 'same-ipta',
  onSendRequest,
  onRespondRequest,
  onUpdateStudyNote,
  onRemoveConnection,
  onSendDirectMessage,
  onOpenSettings,
}) => {
  const [tab, setTab] = useState<'same-ipta' | 'all-ipta' | 'friends' | 'requests' | 'lecturer'>(
    initialTab
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIptaFilter, setSelectedIptaFilter] = useState<string>('ALL');
  const [inviteTarget, setInviteTarget] = useState<LeaderboardEntry | null>(null);
  const [inviteNote, setInviteNote] = useState(
    'Hi coursemate! Let us revise aircraft systems together.'
  );
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Lecturer / Direct Texting State
  const sortedLecturers = useMemo(() => {
    const myCode = profile.university.split('—')[0].trim().toLowerCase();
    return [...LECTURER_CONTACTS].sort((a, b) => {
      const aMatch = a.university.toLowerCase().includes(myCode) ? 0 : 1;
      const bMatch = b.university.toLowerCase().includes(myCode) ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [profile.university]);

  const [selectedContact, setSelectedContact] = useState<LecturerContact>(sortedLecturers[0]);
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const otherPeers = useMemo(
    () => peers.filter((p) => p.uid !== profile.uid),
    [peers, profile.uid]
  );

  const connectionByPeerUid = useMemo(() => {
    const map = new Map<string, FriendConnection>();
    for (const conn of connections) {
      const otherUid = conn.users.find((u) => u !== profile.uid);
      if (otherUid) map.set(otherUid, conn);
    }
    return map;
  }, [connections, profile.uid]);

  const acceptedConnections = useMemo(
    () => connections.filter((c) => c.status === 'accepted'),
    [connections]
  );
  const incomingRequests = useMemo(
    () => connections.filter((c) => c.status === 'pending' && c.recipientId === profile.uid),
    [connections, profile.uid]
  );
  const outgoingRequests = useMemo(
    () => connections.filter((c) => c.status === 'pending' && c.requesterId === profile.uid),
    [connections, profile.uid]
  );

  const isSameUniversity = (uni?: string) => {
    if (!uni || !profile.university) return false;
    const myCode = profile.university.split('—')[0].trim().toLowerCase();
    const otherCode = uni.split('—')[0].trim().toLowerCase();
    return otherCode === myCode || uni === profile.university;
  };

  const isSameCourse = (course?: string) => {
    if (!course || !profile.course) return false;
    const normA = course.toLowerCase();
    const normB = profile.course.toLowerCase();
    return (
      normA === normB ||
      normA.includes(normB.split(' ')[0]) ||
      normB.includes(normA.split(' ')[0])
    );
  };

  const sameIptaPeers = useMemo(
    () => otherPeers.filter((p) => isSameUniversity(p.university)),
    [otherPeers, profile.university]
  );

  const filteredDirectory = useMemo(() => {
    const base = tab === 'same-ipta' ? sameIptaPeers : otherPeers;
    return base.filter((p) => {
      if (tab === 'all-ipta' && selectedIptaFilter !== 'ALL') {
        if (!(p.university || '').startsWith(selectedIptaFilter)) return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.studentId.toLowerCase().includes(q) ||
        (p.university || '').toLowerCase().includes(q) ||
        p.course.toLowerCase().includes(q)
      );
    });
  }, [tab, sameIptaPeers, otherPeers, selectedIptaFilter, searchQuery]);

  // Also show connected friends in Lecturer/Direct chat selector if user wants to text them, or keep lecturers first
  const chatRecipients = useMemo(() => {
    const friendContacts: LecturerContact[] = acceptedConnections.map((c) => {
      const isReq = c.requesterId === profile.uid;
      return {
        uid: isReq ? c.recipientId : c.requesterId,
        fullName: isReq ? c.recipientName : c.requesterName,
        title: 'Connected Coursemate',
        university: isReq ? c.recipientUniversity : c.requesterUniversity,
        specialty: isReq ? c.recipientCourse : c.requesterCourse,
      };
    });
    return [...sortedLecturers, ...friendContacts];
  }, [sortedLecturers, acceptedConnections, profile.uid]);

  const activeThreadMessages = useMemo(() => {
    return messages
      .filter((m) => m.participants.includes(selectedContact.uid))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [messages, selectedContact.uid]);

  const handleConfirmInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteTarget) return;
    setBusyId(inviteTarget.uid);
    try {
      await onSendRequest(inviteTarget, inviteNote.trim().slice(0, 300));
      setInviteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    setSendingMsg(true);
    setChatInput('');
    try {
      await onSendDirectMessage(
        { uid: selectedContact.uid, fullName: selectedContact.fullName },
        trimmed.slice(0, 600)
      );
    } finally {
      setSendingMsg(false);
    }
  };

  const renderPeerStatusAction = (peer: LeaderboardEntry) => {
    const conn = connectionByPeerUid.get(peer.uid);
    if (!conn) {
      return (
        <button
          type="button"
          onClick={() => setInviteTarget(peer)}
          className="px-3 py-1.5 rounded-lg bg-[#0B192C] text-white text-xs font-medium hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" />
          Connect
        </button>
      );
    }

    if (conn.status === 'accepted') {
      return (
        <button
          type="button"
          onClick={() => {
            setSelectedContact({
              uid: peer.uid,
              fullName: peer.fullName,
              title: 'Connected Coursemate',
              university: peer.university || 'Malaysian IPTA',
              specialty: peer.course,
            });
            setTab('lecturer');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg hover:bg-emerald-100 cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          Text
        </button>
      );
    }

    if (conn.status === 'pending' && conn.recipientId === profile.uid) {
      return (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={busyId === conn.id}
            onClick={async () => {
              setBusyId(conn.id);
              try {
                await onRespondRequest(conn.id, 'accepted');
              } finally {
                setBusyId(null);
              }
            }}
            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Accept
          </button>
          <button
            type="button"
            disabled={busyId === conn.id}
            onClick={async () => {
              setBusyId(conn.id);
              try {
                await onRespondRequest(conn.id, 'declined');
              } finally {
                setBusyId(null);
              }
            }}
            className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 text-xs hover:bg-slate-100 cursor-pointer"
          >
            Decline
          </button>
        </div>
      );
    }

    if (conn.status === 'pending') {
      return (
        <button
          type="button"
          onClick={() => onRemoveConnection(conn.id)}
          className="px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-xs font-medium hover:bg-amber-100 cursor-pointer"
        >
          Sent
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={async () => {
          await onRemoveConnection(conn.id);
          setInviteTarget(peer);
        }}
        className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer"
      >
        Reconnect
      </button>
    );
  };

  return (
    <div className="space-y-5">
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            IPTA &amp; Politeknik Friends &amp; Lecturer Chat
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {profile.university.split('—')[0].trim()} · {profile.course}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-sky-400 inline-flex items-center gap-2 w-fit cursor-pointer"
        >
          <Building2 className="w-4 h-4 text-sky-600" />
          Switch Campus
        </button>
      </div>

      {/* Campus Summary Strip */}
      <div className="bg-[#0B192C] text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold">{profile.university}</div>
            <div className="text-[11px] text-slate-300">Matric {profile.studentId}</div>
          </div>
        </div>

        <div className="flex items-center gap-5 text-xs">
          <div>
            <span className="font-mono-num font-semibold text-base">{sameIptaPeers.length}</span>{' '}
            <span className="text-slate-300">Campus Peers</span>
          </div>
          <div>
            <span className="font-mono-num font-semibold text-base text-emerald-300">
              {acceptedConnections.length}
            </span>{' '}
            <span className="text-slate-300">Friends</span>
          </div>
          <div>
            <span className="font-mono-num font-semibold text-base text-amber-300">
              {incomingRequests.length}
            </span>{' '}
            <span className="text-slate-300">Requests</span>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('same-ipta')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'same-ipta' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            My Campus ({sameIptaPeers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('all-ipta')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'all-ipta' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            All Campuses ({otherPeers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('friends')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'friends' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Friends ({acceptedConnections.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('requests')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'requests' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Requests ({incomingRequests.length + outgoingRequests.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('lecturer')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'lecturer' ? 'bg-[#0B192C] text-white shadow-sm' : 'text-slate-700'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            Text Lecturer
          </button>
        </div>

        {(tab === 'same-ipta' || tab === 'all-ipta') && (
          <div className="flex flex-wrap items-center gap-2">
            {tab === 'all-ipta' && (
              <select
                value={selectedIptaFilter}
                onChange={(e) => setSelectedIptaFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="ALL">All IPTAs &amp; Politekniks</option>
                <optgroup label="Public Universities (IPTA)">
                  {MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === 'IPTA').map(
                    (u) => (
                      <option key={u.code} value={u.code}>
                        {u.code} ({u.campus})
                      </option>
                    )
                  )}
                </optgroup>
                <optgroup label="Politeknik Malaysia">
                  {MALAYSIAN_IPTA_UNIVERSITIES.filter(
                    (u) => u.institutionType === 'Politeknik'
                  ).map((u) => (
                    <option key={u.code} value={u.code}>
                      {u.code} ({u.campus})
                    </option>
                  ))}
                </optgroup>
              </select>
            )}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or ID..."
                className="pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-lg bg-white w-48"
              />
            </div>
          </div>
        )}
      </div>

      {/* Text Lecturer & Peer Messenger Tab */}
      {tab === 'lecturer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Contact Roster */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-3 space-y-1.5">
            <div className="px-2 py-1 text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
              Lecturers &amp; Friends
            </div>
            {chatRecipients.map((contact) => {
              const active = selectedContact.uid === contact.uid;
              const sameUni = isSameUniversity(contact.university);
              return (
                <button
                  key={contact.uid}
                  type="button"
                  onClick={() => setSelectedContact(contact)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B192C] text-white border-[#0B192C]'
                      : 'bg-slate-50/70 text-slate-900 border-slate-200 hover:border-sky-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">{contact.fullName}</span>
                    {sameUni && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                          active ? 'bg-sky-500 text-slate-950' : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        Your Campus
                      </span>
                    )}
                  </div>
                  <div className={`text-[11px] mt-0.5 truncate ${active ? 'text-sky-200' : 'text-slate-500'}`}>
                    {contact.title} · {contact.university.split('—')[0].trim()}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Chat Thread */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl flex flex-col h-[480px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-slate-900">{selectedContact.fullName}</div>
                <div className="text-[11px] text-slate-500">
                  {selectedContact.title} · {selectedContact.specialty}
                </div>
              </div>
              {profile.isDemo && (
                <span className="text-[11px] text-amber-700 font-medium">Demo Preview</span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/60">
              {activeThreadMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 space-y-2">
                  <MessageCircle className="w-7 h-7 text-slate-300" />
                  <p>Start texting {selectedContact.fullName} about labs, quizzes, or notes.</p>
                </div>
              ) : (
                activeThreadMessages.map((msg) => {
                  const isMine = msg.senderId === profile.uid;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          isMine
                            ? 'bg-[#0B192C] text-white'
                            : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        {!isMine && (
                          <div className="text-[10px] font-semibold text-sky-700 mb-0.5">
                            {msg.senderName}
                          </div>
                        )}
                        <div>{msg.body}</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Prompts + Input */}
            <div className="p-3 border-t border-slate-200 bg-white space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Can we review turbine EGT limits?',
                  'Question about this week’s quiz',
                  'Need help with 3D Engine Lab',
                ].map((quick) => (
                  <button
                    key={quick}
                    type="button"
                    onClick={() => setChatInput(quick)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sky-50 text-[11px] text-slate-700 cursor-pointer"
                  >
                    {quick}
                  </button>
                ))}
              </div>
              <form onSubmit={handleSendText} className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={600}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Message ${selectedContact.fullName}...`}
                  className="flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
                <button
                  type="submit"
                  disabled={sendingMsg || !chatInput.trim()}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Directory Tab */}
      {(tab === 'same-ipta' || tab === 'all-ipta') && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDirectory.length === 0 ? (
            <div className="md:col-span-2 xl:col-span-3 bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-800">No students matched</div>
              <p className="text-xs text-slate-500">
                Try &ldquo;All Campuses&rdquo; to browse peers across Malaysian IPTAs &amp; Politeknik.
              </p>
            </div>
          ) : (
            filteredDirectory.map((peer) => {
              const sameUni = isSameUniversity(peer.university);
              const sameCourse = isSameCourse(peer.course);
              return (
                <div
                  key={peer.uid}
                  className={`bg-white border rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                    sameUni ? 'border-sky-200' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{peer.fullName}</div>
                        <div className="text-[11px] font-mono-num text-slate-500">
                          {peer.studentId}
                        </div>
                      </div>
                      {sameUni && (
                        <span className="text-[10px] font-medium text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md shrink-0">
                          {sameCourse ? 'Same Course' : 'Same Campus'}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-700 font-medium">
                      {peer.university?.split('—')[0].trim() || 'Malaysian IPTA'}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{peer.course}</div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                      <div>
                        <div className="text-[10px] text-slate-400">XP</div>
                        <div className="font-mono-num font-semibold text-slate-900">
                          {peer.xp.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Quiz</div>
                        <div className="font-mono-num font-semibold text-slate-900">
                          {peer.avgQuizScore}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Streak</div>
                        <div className="font-mono-num font-semibold text-amber-700 inline-flex items-center gap-0.5">
                          <Flame className="w-3 h-3" />
                          {peer.streakDays ?? 3}d
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div className="text-[11px] text-slate-500 truncate">
                      {peer.badges[0] || 'AME Student'}
                    </div>
                    {renderPeerStatusAction(peer)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Connected Friends Tab */}
      {tab === 'friends' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {acceptedConnections.length === 0 ? (
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-800">No friends connected yet</div>
            </div>
          ) : (
            acceptedConnections.map((conn) => {
              const isRequester = conn.requesterId === profile.uid;
              const friendUid = isRequester ? conn.recipientId : conn.requesterId;
              const friendName = isRequester ? conn.recipientName : conn.requesterName;
              const friendUni = isRequester
                ? conn.recipientUniversity
                : conn.requesterUniversity;
              const friendCourse = isRequester ? conn.recipientCourse : conn.requesterCourse;
              const peerStats = peers.find((p) => p.uid === friendUid);

              return (
                <div
                  key={conn.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{friendName}</div>
                      <div className="text-xs text-sky-700 font-medium">
                        {friendUni.split('—')[0].trim()} · {friendCourse}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedContact({
                            uid: friendUid,
                            fullName: friendName,
                            title: 'Connected Friend',
                            university: friendUni,
                            specialty: friendCourse,
                          });
                          setTab('lecturer');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#0B192C] text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <MessageCircle className="w-3 h-3" /> Text
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveConnection(conn.id)}
                        className="text-xs text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Disconnect"
                      >
                        <UserMinus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {peerStats && (
                    <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                      <div>
                        <span className="text-slate-400">XP </span>
                        <span className="font-mono-num font-semibold">
                          {peerStats.xp.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Quiz </span>
                        <span className="font-mono-num font-semibold text-sky-700">
                          {peerStats.avgQuizScore}%
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Streak </span>
                        <span className="font-mono-num font-semibold text-amber-700">
                          {peerStats.streakDays ?? 3}d
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="p-2.5 rounded-xl bg-sky-50/70 border border-sky-100 text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-sky-800 font-medium">
                      <span className="inline-flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5" /> Study Note
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(conn.id);
                          setEditingNoteText(conn.studyNote);
                        }}
                        className="text-sky-700 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    {editingNoteId === conn.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={300}
                          value={editingNoteText}
                          onChange={(e) => setEditingNoteText(e.target.value)}
                          className="flex-1 px-2.5 py-1 text-xs border border-sky-200 rounded-lg bg-white"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await onUpdateStudyNote(conn.id, editingNoteText.trim());
                            setEditingNoteId(null);
                          }}
                          className="px-3 py-1 bg-sky-600 text-white rounded-lg text-xs cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <p className="text-slate-700">{conn.studyNote || 'No note yet.'}</p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Pending Requests Tab */}
      {tab === 'requests' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Incoming ({incomingRequests.length})
            </h2>
            {incomingRequests.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">None right now.</p>
            ) : (
              incomingRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
                >
                  <div className="text-sm font-semibold text-slate-900">{req.requesterName}</div>
                  <div className="text-xs text-sky-700">{req.requesterUniversity}</div>
                  {req.studyNote && (
                    <p className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-2">
                      &ldquo;{req.studyNote}&rdquo;
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onRespondRequest(req.id, 'accepted')}
                      className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-medium rounded-lg hover:bg-emerald-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondRequest(req.id, 'declined')}
                      className="px-3 py-1.5 border border-slate-200 text-slate-600 text-xs rounded-lg hover:bg-white cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Sent ({outgoingRequests.length})
            </h2>
            {outgoingRequests.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">None pending.</p>
            ) : (
              outgoingRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{req.recipientName}</div>
                    <div className="text-xs text-slate-500">{req.recipientUniversity}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveConnection(req.id)}
                    className="px-3 py-1.5 border border-slate-200 text-xs text-slate-600 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Send Friend Invite Modal */}
      {inviteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmInvite}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Connect with {inviteTarget.fullName}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{inviteTarget.university}</p>
              </div>
              <button
                type="button"
                onClick={() => setInviteTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              rows={2}
              maxLength={300}
              value={inviteNote}
              onChange={(e) => setInviteNote(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              placeholder="Short message..."
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setInviteTarget(null)}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === inviteTarget.uid}
                className="px-4 py-2 text-xs font-medium bg-sky-600 text-white rounded-lg hover:bg-sky-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Send Invite
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
