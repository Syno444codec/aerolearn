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
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { MALAYSIAN_IPTA_UNIVERSITIES } from '../data/curriculum';
import { motion, useReducedMotion } from 'motion/react';
import { AERO_MOTION } from '../design-system/tokens';
import { aeroAudio } from '../lib/audio';
import {
  DirectMessage,
  FriendConnection,
  LeaderboardEntry,
  UserProfile,
} from '../types/aerolearn';
import {
  AeroButton,
  AeroEmptyState,
  AeroIconButton,
  AeroInput,
  AeroMetadataLine,
  AeroModal,
  AeroPageHeader,
  AeroPanel,
  AeroSectionHeader,
  AeroSelect,
  AeroStatusBadge,
  AeroTabs,
  AeroTextarea,
} from './ui';

interface CampusChatContact {
  uid: string;
  fullName: string;
  title: string;
  university: string;
  specialty: string;
}

interface FriendsIptaViewProps {
  profile: UserProfile;
  peers: LeaderboardEntry[];
  connections: FriendConnection[];
  messages: DirectMessage[];
  initialTab?: 'same-ipta' | 'all-ipta' | 'friends' | 'requests' | 'chat';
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
  const [tab, setTab] = useState<'same-ipta' | 'all-ipta' | 'friends' | 'requests' | 'chat'>(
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
  const prefersReducedMotion = useReducedMotion();

  const [selectedContact, setSelectedContact] = useState<CampusChatContact | null>(null);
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

  // Connected Campus Friends for Direct Campus Chat
  const chatRecipients = useMemo<CampusChatContact[]>(() => {
    return acceptedConnections.map((c) => {
      const isReq = c.requesterId === profile.uid;
      return {
        uid: isReq ? c.recipientId : c.requesterId,
        fullName: isReq ? c.recipientName : c.requesterName,
        title: 'Connected Coursemate',
        university: isReq ? c.recipientUniversity : c.requesterUniversity,
        specialty: isReq ? c.recipientCourse : c.requesterCourse,
      };
    });
  }, [acceptedConnections, profile.uid]);

  const activeContact = useMemo(() => {
    if (selectedContact && chatRecipients.some((c) => c.uid === selectedContact.uid)) {
      return selectedContact;
    }
    return chatRecipients[0] ?? null;
  }, [selectedContact, chatRecipients]);

  const activeThreadMessages = useMemo(() => {
    if (!activeContact) return [];
    return messages
      .filter((m) => m.participants.includes(activeContact.uid))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [messages, activeContact]);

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
    if (!trimmed || !activeContact) return;
    aeroAudio.playUiSound('confirm');
    setSendingMsg(true);
    setChatInput('');
    try {
      await onSendDirectMessage(
        { uid: activeContact.uid, fullName: activeContact.fullName },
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
        <AeroButton
          variant="navy"
          size="sm"
          onClick={() => setInviteTarget(peer)}
          leftIcon={<UserPlus className="w-3.5 h-3.5" />}
        >
          Connect
        </AeroButton>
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
            setTab('chat');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--aero-success-text)] bg-[var(--aero-success-soft)] border border-[var(--aero-success-border)] px-3 py-1.5 rounded-[var(--aero-radius-md)] hover:opacity-90 cursor-pointer"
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
            className="px-2.5 py-1.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-success-solid)] text-[var(--aero-success-contrast)] text-xs font-medium hover:opacity-90 inline-flex items-center gap-1 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Accept
          </button>
          <AeroButton
            variant="secondary"
            size="sm"
            disabled={busyId === conn.id}
            onClick={async () => {
              setBusyId(conn.id);
              try {
                await onRespondRequest(conn.id, 'declined');
              } finally {
                setBusyId(null);
              }
            }}
          >
            Decline
          </AeroButton>
        </div>
      );
    }

    if (conn.status === 'pending') {
      return (
        <button
          type="button"
          onClick={() => onRemoveConnection(conn.id)}
          className="px-2.5 py-1.5 rounded-[var(--aero-radius-md)] border border-[var(--aero-warning-border)] bg-[var(--aero-warning-soft)] text-[var(--aero-warning-text)] text-xs font-medium hover:opacity-90 cursor-pointer"
        >
          Sent
        </button>
      );
    }

    return (
      <AeroButton
        variant="secondary"
        size="sm"
        onClick={async () => {
          await onRemoveConnection(conn.id);
          setInviteTarget(peer);
        }}
      >
        Reconnect
      </AeroButton>
    );
  };

  return (
    <div className="space-y-5">
      <AeroPageHeader
        theme="community"
        eyebrow="Campus Network"
        title="IPTA & Politeknik Friends & Campus Chat"
        description={`${profile.university.split('—')[0].trim()} · ${profile.course}`}
        actions={
          <AeroButton
            variant="secondary"
            size="sm"
            onClick={onOpenSettings}
            leftIcon={<Building2 className="w-4 h-4 text-[var(--aero-secondary)]" />}
          >
            Campus &amp; Privacy Settings
          </AeroButton>
        }
      />

      {/* Campus Summary Strip */}
      <div
        className="rounded-[var(--aero-radius-xl)] bg-gradient-to-r from-[#171929] via-[#1C2036] to-[#13222A] border border-indigo-400/35 p-4 text-white aero-blueprint-grid flex flex-wrap items-center justify-between gap-4 shadow-[var(--aero-shadow-sm)]"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[var(--aero-radius-md)] bg-[#0284C7]/20 border border-[#0284C7]/35 text-sky-300 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display text-sm font-semibold text-white">
              {profile.university}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-300">
              Matric {profile.studentId}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs">
          <div>
            <span className="font-mono tabular-nums font-semibold text-base text-white">
              {sameIptaPeers.length}
            </span>{' '}
            <span className="text-slate-300">Campus Peers</span>
          </div>
          <div>
            <span className="font-mono tabular-nums font-semibold text-base text-emerald-300">
              {acceptedConnections.length}
            </span>{' '}
            <span className="text-slate-300">Friends</span>
          </div>
          <div>
            <span className="font-mono tabular-nums font-semibold text-base text-amber-300">
              {incomingRequests.length}
            </span>{' '}
            <span className="text-slate-300">Requests</span>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AeroTabs
          ariaLabel="Campus community tabs"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'same-ipta', label: 'My Campus', count: sameIptaPeers.length },
            { id: 'all-ipta', label: 'All Campuses', count: otherPeers.length },
            { id: 'friends', label: 'Friends', count: acceptedConnections.length },
            {
              id: 'requests',
              label: 'Requests',
              count: incomingRequests.length + outgoingRequests.length,
            },
            {
              id: 'chat',
              label: 'Campus Chat',
              icon: <MessageCircle className="w-3.5 h-3.5" />,
            },
          ]}
        />

        {(tab === 'same-ipta' || tab === 'all-ipta') && (
          <div className="flex flex-wrap items-center gap-2">
            {tab === 'all-ipta' && (
              <AeroSelect
                aria-label="Filter by IPTA or Politeknik"
                value={selectedIptaFilter}
                onChange={(e) => setSelectedIptaFilter(e.target.value)}
                className="w-56"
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
              </AeroSelect>
            )}
            <AeroInput
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name or ID..."
              leftIcon={<Search className="w-3.5 h-3.5" />}
              className="w-52"
            />
          </div>
        )}
      </div>

      <motion.div
        key={tab}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
        animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: AERO_MOTION.easings.settle }}
      >
      {/* Campus Peer Messenger Tab */}
      {tab === 'chat' && (
        !activeContact ? (
          <AeroEmptyState
            icon={<MessageCircle className="w-6 h-6" />}
            title="No connected Campus Friends yet"
            description="Connect with peers in My Campus or All Campuses to start direct Campus Chat study conversations."
            action={
              <AeroButton
                variant="navy"
                size="sm"
                onClick={() => setTab('same-ipta')}
                leftIcon={<Users className="w-3.5 h-3.5" />}
              >
                Browse My Campus
              </AeroButton>
            }
          />
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Contact Roster */}
          <AeroPanel padding="compact" className="lg:col-span-4 space-y-2">
            <div className="px-2 py-1 text-[11px] font-semibold text-[var(--aero-text-muted)] uppercase tracking-wide">
              Campus Friends
            </div>
            {chatRecipients.map((contact) => {
              const active = activeContact.uid === contact.uid;
              const sameUni = isSameUniversity(contact.university);
              return (
                <button
                  key={contact.uid}
                  type="button"
                  onClick={() => setSelectedContact(contact)}
                  className={`w-full text-left p-3 rounded-[var(--aero-radius-lg)] border aero-transition cursor-pointer ${
                    active
                      ? 'bg-[#0B192C] dark:bg-[#172E4D] text-white border-[#0369A1] dark:border-[#38BDF8]'
                      : 'bg-[var(--aero-surface-subtle)] text-[var(--aero-text-primary)] border-[var(--aero-border)] hover:border-[var(--aero-secondary)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">{contact.fullName}</span>
                    {sameUni && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0 ${
                          active
                            ? 'bg-[#0EA5E9] text-slate-950'
                            : 'bg-[var(--aero-info-soft)] text-[var(--aero-info-text)]'
                        }`}
                      >
                        Your Campus
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 truncate ${
                      active ? 'text-sky-200' : 'text-[var(--aero-text-muted)]'
                    }`}
                  >
                    {contact.title} · {contact.university.split('—')[0].trim()}
                  </div>
                </button>
              );
            })}
          </AeroPanel>

          {/* Chat Thread */}
          <AeroPanel padding="none" className="lg:col-span-8 flex flex-col h-[480px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--aero-border)] flex items-center justify-between gap-2">
              <div>
                <div className="font-display text-sm font-semibold text-[var(--aero-text-primary)]">
                  {activeContact.fullName}
                </div>
                <AeroMetadataLine
                  items={[activeContact.title, activeContact.specialty]}
                  className="text-[11px]"
                />
              </div>
              {profile.isDemo && <AeroStatusBadge tone="warning" label="Demo Preview" />}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--aero-surface-subtle)]">
              {activeThreadMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[var(--aero-text-muted)] space-y-2">
                  <MessageCircle className="w-7 h-7 text-[var(--aero-text-muted)]" />
                  <p>Start texting {activeContact.fullName} about labs, quizzes, or notes.</p>
                </div>
              ) : (
                activeThreadMessages.map((msg) => {
                  const isMine = msg.senderId === profile.uid;
                  return (
                    <motion.div
                      key={msg.id}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
                      animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
                      transition={{ duration: 0.16, ease: AERO_MOTION.easings.settle }}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-[var(--aero-radius-xl)] px-3.5 py-2.5 text-xs leading-relaxed ${
                          isMine
                            ? 'bg-[#0B192C] dark:bg-[#172E4D] text-white border border-[#1E3352] dark:border-[#355480]'
                            : 'bg-[var(--aero-surface)] border border-[var(--aero-border)] text-[var(--aero-text-primary)]'
                        }`}
                      >
                        {!isMine && (
                          <div className="text-[10px] font-semibold text-[var(--aero-accent-text)] mb-0.5">
                            {msg.senderName}
                          </div>
                        )}
                        <div>{msg.body}</div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>

            {/* Quick Prompts + Input */}
            <div className="p-3.5 border-t border-[var(--aero-border)] bg-[var(--aero-surface)] space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Want to revise turbine EGT limits together?',
                  'Let us compare this week’s quiz notes',
                  'Want to pair up in the 3D Engine Lab?',
                ].map((quick) => (
                  <button
                    key={quick}
                    type="button"
                    onClick={() => setChatInput(quick)}
                    className="px-2.5 py-1 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] hover:border-[var(--aero-secondary)] border border-[var(--aero-border)] text-[11px] text-[var(--aero-text-secondary)] cursor-pointer"
                  >
                    {quick}
                  </button>
                ))}
              </div>
              <form onSubmit={handleSendText} className="flex items-center gap-2">
                <AeroInput
                  type="text"
                  maxLength={600}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Message ${activeContact.fullName}...`}
                  className="flex-1"
                />
                <AeroButton
                  type="submit"
                  variant="accent"
                  loading={sendingMsg}
                  disabled={sendingMsg || !chatInput.trim()}
                  leftIcon={<Send className="w-3.5 h-3.5" />}
                >
                  Send
                </AeroButton>
              </form>
            </div>
          </AeroPanel>
        </div>
        )
      )}

      {/* Directory Tab */}
      {(tab === 'same-ipta' || tab === 'all-ipta') && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDirectory.length === 0 ? (
            <div className="md:col-span-2 xl:col-span-3">
              <AeroEmptyState
                icon={<Users className="w-6 h-6" />}
                title="No students matched"
                description='Try "All Campuses" to browse peers across Malaysian IPTAs & Politeknik.'
              />
            </div>
          ) : (
            filteredDirectory.map((peer) => {
              const sameUni = isSameUniversity(peer.university);
              const sameCourse = isSameCourse(peer.course);
              return (
                <AeroPanel
                  key={peer.uid}
                  padding="compact"
                  className={`flex flex-col justify-between gap-3 ${
                    sameUni ? 'border-[var(--aero-info-border)]' : ''
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-display text-sm font-semibold text-[var(--aero-text-primary)] truncate">
                          {peer.fullName}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-[var(--aero-text-muted)]">
                          {peer.studentId}
                        </div>
                      </div>
                      {sameUni && (
                        <AeroStatusBadge
                          tone="info"
                          label={sameCourse ? 'Same Course' : 'Same Campus'}
                        />
                      )}
                    </div>

                    <div>
                      <div className="text-xs text-[var(--aero-text-primary)] font-medium">
                        {peer.university?.split('—')[0].trim() || 'Malaysian IPTA'}
                      </div>
                      <div className="text-[11px] text-[var(--aero-text-muted)] truncate">
                        {peer.course}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--aero-border)] text-xs">
                      <div>
                        <div className="text-[10px] text-[var(--aero-text-muted)]">XP</div>
                        <div className="font-mono tabular-nums font-semibold text-[var(--aero-text-primary)]">
                          {peer.xp.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--aero-text-muted)]">Quiz</div>
                        <div className="font-mono tabular-nums font-semibold text-[var(--aero-text-primary)]">
                          {peer.avgQuizScore}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--aero-text-muted)]">Streak</div>
                        <div className="font-mono tabular-nums font-semibold text-[var(--aero-highlight)] inline-flex items-center gap-0.5">
                          <Flame className="w-3 h-3" />
                          {peer.streakDays ?? 3}d
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--aero-border)]">
                    <div className="text-[11px] text-[var(--aero-text-muted)] truncate">
                      {peer.badges[0] || 'AME Student'}
                    </div>
                    {renderPeerStatusAction(peer)}
                  </div>
                </AeroPanel>
              );
            })
          )}
        </div>
      )}

      {/* Connected Friends Tab */}
      {tab === 'friends' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {acceptedConnections.length === 0 ? (
            <div className="lg:col-span-2">
              <AeroEmptyState
                icon={<Users className="w-6 h-6" />}
                title="No friends connected yet"
                description="Browse peers in My Campus or All Campuses to send a study invite."
              />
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
                <AeroPanel key={conn.id} padding="compact" className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-display text-sm font-semibold text-[var(--aero-text-primary)]">
                        {friendName}
                      </div>
                      <div className="text-xs text-[var(--aero-accent-text)] font-medium">
                        {friendUni.split('—')[0].trim()} · {friendCourse}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <AeroButton
                        variant="navy"
                        size="sm"
                        onClick={() => {
                          setSelectedContact({
                            uid: friendUid,
                            fullName: friendName,
                            title: 'Connected Friend',
                            university: friendUni,
                            specialty: friendCourse,
                          });
                          setTab('chat');
                        }}
                        leftIcon={<MessageCircle className="w-3 h-3" />}
                      >
                        Text
                      </AeroButton>
                      <AeroIconButton
                        label="Disconnect"
                        variant="ghost"
                        size="sm"
                        onClick={() => onRemoveConnection(conn.id)}
                        className="hover:!text-[var(--aero-error)]"
                      >
                        <UserMinus className="w-4 h-4" />
                      </AeroIconButton>
                    </div>
                  </div>

                  {peerStats && (
                    <div className="grid grid-cols-3 gap-2 p-2.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs">
                      <div>
                        <span className="text-[var(--aero-text-muted)]">XP </span>
                        <span className="font-mono tabular-nums font-semibold text-[var(--aero-text-primary)]">
                          {peerStats.xp.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--aero-text-muted)]">Quiz </span>
                        <span className="font-mono tabular-nums font-semibold text-[var(--aero-accent-text)]">
                          {peerStats.avgQuizScore}%
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--aero-text-muted)]">Streak </span>
                        <span className="font-mono tabular-nums font-semibold text-[var(--aero-highlight)]">
                          {peerStats.streakDays ?? 3}d
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[var(--aero-info-text)] font-medium">
                      <span className="inline-flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5" /> Study Note
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(conn.id);
                          setEditingNoteText(conn.studyNote);
                        }}
                        className="text-[var(--aero-accent-text)] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    {editingNoteId === conn.id ? (
                      <div className="flex items-center gap-2">
                        <AeroInput
                          type="text"
                          maxLength={300}
                          value={editingNoteText}
                          onChange={(e) => setEditingNoteText(e.target.value)}
                          className="flex-1"
                        />
                        <AeroButton
                          variant="accent"
                          size="sm"
                          onClick={async () => {
                            await onUpdateStudyNote(conn.id, editingNoteText.trim());
                            setEditingNoteId(null);
                          }}
                        >
                          Save
                        </AeroButton>
                      </div>
                    ) : (
                      <p className="text-[var(--aero-text-secondary)]">
                        {conn.studyNote || 'No note yet.'}
                      </p>
                    )}
                  </div>
                </AeroPanel>
              );
            })
          )}
        </div>
      )}

      {/* Pending Requests Tab */}
      {tab === 'requests' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <AeroPanel padding="compact" className="space-y-3">
            <AeroSectionHeader title={`Incoming (${incomingRequests.length})`} />
            {incomingRequests.length === 0 ? (
              <p className="text-xs text-[var(--aero-text-muted)] py-3">None right now.</p>
            ) : (
              incomingRequests.map((req) => (
                <AeroPanel
                  key={req.id}
                  variant="subtle"
                  padding="compact"
                  className="space-y-2.5"
                >
                  <div>
                    <div className="text-sm font-semibold text-[var(--aero-text-primary)]">
                      {req.requesterName}
                    </div>
                    <div className="text-xs text-[var(--aero-accent-text)]">
                      {req.requesterUniversity}
                    </div>
                  </div>
                  {req.studyNote && (
                    <p className="text-xs text-[var(--aero-text-secondary)] bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-[var(--aero-radius-md)] p-2.5">
                      &ldquo;{req.studyNote}&rdquo;
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onRespondRequest(req.id, 'accepted')}
                      className="px-3 py-1.5 bg-[var(--aero-success-solid)] text-[var(--aero-success-contrast)] text-xs font-medium rounded-[var(--aero-radius-md)] hover:opacity-90 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Accept
                    </button>
                    <AeroButton
                      variant="secondary"
                      size="sm"
                      onClick={() => onRespondRequest(req.id, 'declined')}
                    >
                      Decline
                    </AeroButton>
                  </div>
                </AeroPanel>
              ))
            )}
          </AeroPanel>

          <AeroPanel padding="compact" className="space-y-3">
            <AeroSectionHeader title={`Sent (${outgoingRequests.length})`} />
            {outgoingRequests.length === 0 ? (
              <p className="text-xs text-[var(--aero-text-muted)] py-3">None pending.</p>
            ) : (
              outgoingRequests.map((req) => (
                <AeroPanel
                  key={req.id}
                  variant="subtle"
                  padding="compact"
                  className="flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-[var(--aero-text-primary)]">
                      {req.recipientName}
                    </div>
                    <div className="text-xs text-[var(--aero-text-muted)]">
                      {req.recipientUniversity}
                    </div>
                  </div>
                  <AeroButton
                    variant="secondary"
                    size="sm"
                    onClick={() => onRemoveConnection(req.id)}
                  >
                    Cancel
                  </AeroButton>
                </AeroPanel>
              ))
            )}
          </AeroPanel>
        </div>
      )}
      </motion.div>

      {/* Send Friend Invite Modal */}
      <AeroModal
        open={Boolean(inviteTarget)}
        onClose={() => setInviteTarget(null)}
        title={inviteTarget ? `Connect with ${inviteTarget.fullName}` : ''}
        description={inviteTarget?.university}
        size="sm"
      >
        {inviteTarget && (
          <form onSubmit={handleConfirmInvite} className="space-y-4">
            <AeroTextarea
              label="Study Note"
              rows={2}
              maxLength={300}
              value={inviteNote}
              onChange={(e) => setInviteNote(e.target.value)}
              placeholder="Short message..."
            />

            <div className="flex items-center justify-end gap-2">
              <AeroButton variant="secondary" size="sm" onClick={() => setInviteTarget(null)}>
                Cancel
              </AeroButton>
              <AeroButton
                type="submit"
                variant="accent"
                size="sm"
                loading={busyId === inviteTarget.uid}
                disabled={busyId === inviteTarget.uid}
                leftIcon={<Send className="w-3.5 h-3.5" />}
              >
                Send Invite
              </AeroButton>
            </div>
          </form>
        )}
      </AeroModal>
    </div>
  );
};

