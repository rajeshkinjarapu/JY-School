import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import api from '../../api/axios';
import { Avatar } from '../../components/UI/Avatar';
import { PageHeader } from '../../components/UI/PageHeader';
import { io, Socket } from 'socket.io-client';
import {
  ArrowLeft,
  CheckCheck,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getPhotoUrl } from '../../utils/photo';
import { SCHOOL_SHORT_NAME } from '../../config/branding';

export const MessagesPage: React.FC = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<any[]>([]);
  const [activePartner, setActivePartner] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const activePartnerRef = useRef<any>(null);

  const getSocketUrl = () => {
    if (import.meta.env.VITE_SOCKET_URL) return import.meta.env.VITE_SOCKET_URL;
    if (typeof window !== 'undefined') {
      const host = window.location.hostname;
      if (host.includes('vercel.app')) {
        return 'https://oxidize-entangled-spendable.ngrok-free.dev';
      }
      if (host === 'localhost' || host === '127.0.0.1') {
        return 'http://localhost:5000';
      }
    }
    return window.location.origin;
  };

  useEffect(() => {
    activePartnerRef.current = activePartner;
  }, [activePartner]);

  const fetchConversations = async () => {
    try {
      const res: any = await api.get('/api/messages/conversations');
      const raw = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setConversations(Array.isArray(raw) ? raw : []);
    } catch (e) {
      console.error(e);
      setConversations([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (partnerId: string) => {
    try {
      const res: any = await api.get(`/api/messages/conversation/${partnerId}`);
      const raw = Array.isArray(res.data)
        ? res.data
        : res.data?.data || res.data?.messages || [];
      setMessages(Array.isArray(raw) ? raw : []);
    } catch (e) {
      console.error(e);
      setMessages([]);
    }
  };

  // Socket.io initialization & real-time updates
  useEffect(() => {
    const socket = io(getSocketUrl(), {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    if (user?.id) {
      socket.emit('join', user.id);
    }

    socket.on('new_message', (data) => {
      const partner = activePartnerRef.current;
      if (partner && (data.senderId === partner.id || data.receiverId === partner.id)) {
        setMessages((prev) => {
          const list = Array.isArray(prev) ? prev : [];
          if (
            list.some(
              (m) => m.id === data.id || (m.content === data.content && m.senderId === data.senderId)
            )
          ) {
            return list;
          }
          return [...list, data];
        });
      }
      fetchConversations();
    });

    return () => {
      socket.disconnect();
    };
  }, [user?.id]);

  useEffect(() => {
    fetchConversations();
  }, []);

  // Poll messages every 3 seconds when chat is active
  useEffect(() => {
    if (activePartner?.id) {
      fetchMessages(activePartner.id);
      const interval = setInterval(() => {
        fetchMessages(activePartner.id);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [activePartner?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSelectPartner = (partner: any) => {
    setActivePartner(partner);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activePartner?.id || !user?.id) return;

    const content = newMessage.trim();
    setNewMessage('');

    const tempMsg = {
      id: 'temp-' + Date.now(),
      senderId: user.id,
      receiverId: activePartner.id,
      content,
      sentAt: new Date().toISOString(),
    };
    setMessages((prev) => [...(Array.isArray(prev) ? prev : []), tempMsg]);

    try {
      const res: any = await api.post('/api/messages', {
        receiverId: activePartner.id,
        content,
      });

      const savedMessage = res.data?.data || res.data;
      if (savedMessage?.id) {
        setMessages((prev) =>
          (Array.isArray(prev) ? prev : []).map((m) => (m.id === tempMsg.id ? savedMessage : m))
        );
      }

      socketRef.current?.emit('send_message', {
        senderId: user.id,
        senderName: user.name,
        receiverId: activePartner.id,
        content,
      });

      fetchConversations();
    } catch {
      toast.error('Message failed to send');
      setMessages((prev) => (Array.isArray(prev) ? prev : []).filter((m) => m.id !== tempMsg.id));
    }
  };

  const fetchUsers = async () => {
    try {
      const res: any = await api.get('/api/messages/users', { params: { search: userSearch } });
      const raw = Array.isArray(res.data) ? res.data : res.data?.data || res.data?.users || [];
      const list = Array.isArray(raw) ? raw.filter((u: any) => u.id !== user?.id) : [];
      setUsersList(list);
    } catch (e) {
      console.error(e);
      setUsersList([]);
    }
  };

  useEffect(() => {
    if (showNewChatModal) {
      fetchUsers();
    }
  }, [showNewChatModal, userSearch]);

  const handleStartChat = (selectedUser: any) => {
    setActivePartner(selectedUser);
    setShowNewChatModal(false);
  };

  const safeConversations = Array.isArray(conversations) ? conversations : [];
  const filteredConversations = safeConversations.filter((c) => {
    if (!searchQuery.trim()) return true;
    return c.partner?.name?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const totalUnread = safeConversations.reduce(
    (sum, c) => sum + (Number(c.unreadCount) || 0),
    0
  );

  return (
    <div
      className="flex flex-col bg-[#F4F7FC] w-full overflow-hidden"
      style={{ height: 'calc(100vh - 64px)' }}
    >
      <PageHeader
        title={`${SCHOOL_SHORT_NAME} Messenger`}
        icon={<MessageSquare className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2.5">
            {totalUnread > 0 && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                {totalUnread} Unread
              </span>
            )}
            <button
              type="button"
              onClick={fetchConversations}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-semibold transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sync</span>
            </button>
            <button
              type="button"
              onClick={() => setShowNewChatModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#5B21B6] hover:bg-[#F5F3FF] text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Chat</span>
            </button>
          </div>
        }
      />

      {/* Split Workspace Container */}
      <div className="flex-1 p-3 sm:p-4 lg:p-5 overflow-hidden min-h-0">
        <div className="h-full max-w-[1600px] mx-auto bg-white rounded-2xl border border-[#DDD7F3] shadow-sm flex overflow-hidden min-h-0">
          {/* LEFT SIDEBAR: Conversations */}
          <div
            className={`${
              activePartner ? 'hidden md:flex' : 'flex'
            } w-full md:w-80 lg:w-96 flex-col border-r border-[#DDD7F3] bg-white shrink-0 h-full`}
          >
            {/* Current User Profile Strip */}
            <div className="px-4 py-3.5 border-b border-[#EDE9FE] bg-gradient-to-r from-[#F5F3FF] via-white to-[#EEF2FF] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={user?.name || 'User'} src={getPhotoUrl(user?.photoUrl)} size="sm" />
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-slate-800 truncate">{user?.name}</h3>
                  <span className="text-[11px] text-emerald-600 font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Active • {user?.role}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowNewChatModal(true)}
                className="p-2 rounded-xl bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#5B21B6] transition-all cursor-pointer shrink-0"
                title="Start New Chat"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Search Input */}
            <div className="p-3 border-b border-slate-100 bg-white shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#DDD7F3] bg-[#F8FAFC] focus:bg-white text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED] transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Conversations List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredConversations.map((c) => {
                const partner = c.partner;
                if (!partner) return null;
                const isSelected = activePartner?.id === partner.id;

                return (
                  <button
                    key={partner.id}
                    type="button"
                    onClick={() => handleSelectPartner(partner)}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#F5F3FF] border-l-4 border-[#6D38EA]'
                        : 'hover:bg-slate-50 border-l-4 border-transparent'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <Avatar name={partner.name} src={getPhotoUrl(partner.photoUrl)} size="md" />
                      <span
                        className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                          partner.isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline gap-2 mb-0.5">
                        <h4
                          className={`font-bold text-sm truncate ${
                            isSelected ? 'text-[#5B21B6]' : 'text-slate-800'
                          }`}
                        >
                          {partner.name}
                        </h4>
                        <span className="text-[11px] font-medium text-slate-400 shrink-0">
                          {c.lastMessage?.sentAt &&
                            new Date(c.lastMessage.sentAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-slate-500 truncate">
                          {c.lastMessage?.content || 'Tap to chat...'}
                        </p>
                        {c.unreadCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#6D38EA] text-white text-[10px] font-bold shrink-0 shadow-xs">
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}

              {filteredConversations.length === 0 && !loading && (
                <div className="text-center py-14 px-5 space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#F5F3FF] border border-[#DDD6FE] text-[#7C3AED] flex items-center justify-center mx-auto">
                    <MessageSquare className="w-7 h-7" />
                  </div>
                  <p className="text-sm font-bold text-slate-700">No Conversations Yet</p>
                  <p className="text-xs text-slate-500">
                    Connect instantly with teachers, staff, or students.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowNewChatModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#5B21B6] text-white font-bold text-xs shadow-sm cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Start New Chat</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT CHAT ROOM */}
          <div
            className={`${
              !activePartner ? 'hidden md:flex' : 'flex'
            } flex-1 flex-col h-full bg-[#F8FAFF] relative min-w-0`}
          >
            {activePartner ? (
              <>
                {/* Active Contact Header */}
                <div className="px-4 py-3 bg-white border-b border-[#DDD7F3] flex items-center justify-between gap-3 shrink-0 shadow-2xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setActivePartner(null)}
                      className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 md:hidden shrink-0 cursor-pointer"
                      title="Back to Chats"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>

                    <div className="relative shrink-0">
                      <Avatar
                        name={activePartner.name}
                        src={getPhotoUrl(activePartner.photoUrl)}
                        size="sm"
                      />
                      <span
                        className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${
                          activePartner.isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                      />
                    </div>

                    <div className="min-w-0">
                      <h4 className="font-bold text-sm sm:text-base text-slate-800 truncate leading-tight">
                        {activePartner.name}
                      </h4>
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[#6D28D9] font-bold uppercase tracking-wider mt-0.5">
                        {activePartner.role} • {SCHOOL_SHORT_NAME}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => fetchMessages(activePartner.id)}
                    className="p-2 rounded-xl bg-[#F5F3FF] hover:bg-[#EDE9FE] text-[#6D28D9] border border-[#DDD6FE] cursor-pointer"
                    title="Refresh Messages"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>

                {/* Chat Messages Stream */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
                  {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center py-10">
                      <div className="px-4 py-2 rounded-full bg-white border border-[#DDD7F3] text-xs font-semibold text-slate-500 shadow-2xs">
                        Say hello to start your conversation with {activePartner.name}
                      </div>
                    </div>
                  )}

                  {messages.map((m, index) => {
                    const isSelf = m.senderId === user?.id;
                    return (
                      <div
                        key={m.id || index}
                        className={`flex ${isSelf ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-xs ${
                            isSelf
                              ? 'bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white rounded-tr-sm ml-auto'
                              : 'bg-white text-slate-800 border border-[#DDD7F3] rounded-tl-sm mr-auto'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words font-medium">{m.content}</p>
                          <div
                            className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${
                              isSelf ? 'text-violet-100' : 'text-slate-400'
                            }`}
                          >
                            <span>
                              {m.sentAt
                                ? new Date(m.sentAt).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : 'Just now'}
                            </span>
                            {isSelf && <CheckCheck className="w-3.5 h-3.5 text-violet-200" />}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Composer Form */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-3 sm:p-4 bg-white border-t border-[#DDD7F3] flex items-center gap-2.5 shrink-0"
                >
                  <input
                    type="text"
                    placeholder={`Message ${activePartner.name}...`}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    className="flex-1 bg-[#F8FAFC] focus:bg-white border border-[#DDD7F3] rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED] transition-all"
                  />
                  <button
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#5B21B6] hover:from-[#6D28D9] hover:to-[#4C1D95] disabled:opacity-45 text-white font-bold text-xs sm:text-sm shadow-sm transition-all cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </form>
              </>
            ) : (
              /* Clean Light ERP Placeholder */
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#EDE9FE] to-[#DDD6FE] border border-[#C4B5FD] text-[#5B21B6] flex items-center justify-center shadow-sm">
                  <MessageSquare className="w-10 h-10" />
                </div>
                <div className="max-w-md space-y-1.5">
                  <h3 className="text-xl font-extrabold text-slate-800">
                    {SCHOOL_SHORT_NAME} Instant Messenger
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Select any conversation on the left or start a new chat to communicate securely with teachers, parents, staff, and administration.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewChatModal(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#5B21B6] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Start New Conversation</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* NEW CHAT CONTACTS MODAL */}
      {showNewChatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1065]/35 backdrop-blur-sm p-4">
          <div className="bg-white border border-[#DDD7F3] w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-[#5B21B6] via-[#6D38EA] to-[#7C3AED] text-white flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5" />
                <h3 className="text-base font-bold">Start New Conversation</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewChatModal(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search staff, teachers, students..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-[#F8FAFC] border border-[#DDD7F3] rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED]"
                />
              </div>

              <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                {usersList.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleStartChat(u)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl border border-[#EDE9FE] hover:bg-[#F5F3FF] hover:border-[#C4B5FD] text-left transition-all cursor-pointer"
                  >
                    <div className="relative shrink-0">
                      <Avatar name={u.name} src={getPhotoUrl(u.photoUrl)} size="sm" />
                      <span
                        className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${
                          u.isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-sm text-slate-800 truncate">{u.name}</h4>
                      <span className="inline-block px-2 py-0.5 rounded-md bg-[#EDE9FE] text-[#5B21B6] text-[10px] font-bold uppercase tracking-wider mt-0.5">
                        {u.role}
                      </span>
                    </div>
                  </button>
                ))}
                {usersList.length === 0 && (
                  <p className="text-center py-8 text-xs font-medium text-slate-400">
                    No matching contacts found.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MessagesPage;
