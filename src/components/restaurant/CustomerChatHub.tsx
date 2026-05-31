import React, { useState, useEffect, useRef } from 'react';
import { 
  collection, query, where, onSnapshot, doc, updateDoc, 
  setDoc, deleteDoc, serverTimestamp, getDoc, arrayUnion 
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { 
  MessageSquare, Settings, ToggleLeft, ToggleRight, AlertCircle, 
  Send, ShieldCheck, CheckCheck, Trash2, Clock, Volume2, Sparkles,
  DoorOpen, LayoutGrid
} from 'lucide-react';
import { safeText } from '../../lib/render';
import { motion, AnimatePresence } from 'motion/react';

interface ChatMessage {
  id: string;
  sender: 'customer' | 'staff';
  text: string;
  timestamp: string; // ISO string
}

interface ChatRoom {
  id: string;
  restaurantId: string;
  tableNumber: string;
  status: 'active' | 'resolved';
  messages: ChatMessage[];
  unreadByStaff?: boolean;
  unreadByCustomer?: boolean;
  createdAt: any;
  updatedAt: any;
}

interface CustomerChatHubProps {
  restaurantId: string;
}

export default function CustomerChatHub({ restaurantId }: CustomerChatHubProps) {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  
  // Settings
  const [chatEnabled, setChatEnabled] = useState(true);
  const [maxMessages, setMaxMessages] = useState(15);
  const [customerQuickReplies, setCustomerQuickReplies] = useState<string[]>([
    "أريد المنيو من فضلك 📋",
    "الحساب من فضلك 💳",
    "من فضلك أين طلبي؟ 🕒",
    "نحتاج إلى المساعدة 🙋‍♂️"
  ]);
  const [newQuickReply, setNewQuickReply] = useState('');
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Sound Notification for incoming messages
  const playNotificationSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.15);
    } catch (e) {
      console.warn("Audio Context block by browser:", e);
    }
  };

  // 1. Fetch Chat Settings
  useEffect(() => {
    if (!restaurantId) return;
    const settingsRef = doc(db, 'pos_chat_settings', restaurantId);
    
    const unsub = onSnapshot(settingsRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setChatEnabled(data.enabled !== false);
        setMaxMessages(data.maxMessages || 15);
        if (data.customerQuickReplies) {
          setCustomerQuickReplies(data.customerQuickReplies);
        }
      } else {
        // Create initial settings if none exist
        const initialReplies = [
          "أريد المنيو من فضلك 📋",
          "الحساب من فضلك 💳",
          "من فضلك أين طلبي؟ 🕒",
          "نحتاج إلى المساعدة 🙋‍♂️"
        ];
        setDoc(settingsRef, {
          restaurantId,
          enabled: true,
          maxMessages: 15,
          customerQuickReplies: initialReplies,
          updatedAt: serverTimestamp()
        });
        setCustomerQuickReplies(initialReplies);
      }
    });

    return () => unsub();
  }, [restaurantId]);

  // 2. Real-time Listen For Active Chat Rooms
  useEffect(() => {
    if (!restaurantId) return;

    const q = query(
      collection(db, 'pos_chats'),
      where('restaurantId', '==', restaurantId),
      where('status', '==', 'active')
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const fetchedRooms = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      })) as ChatRoom[];

      // Sort by updatedAt desc
      fetchedRooms.sort((a, b) => {
        const tA = a.updatedAt?.toMillis?.() || 0;
        const tB = b.updatedAt?.toMillis?.() || 0;
        return tB - tA;
      });

      // Play alert if new customer message arrives and it was unread by staff
      const hasNewMessage = fetchedRooms.some(r => {
        const previous = rooms.find(prev => prev.id === r.id);
        const hasMoreMessages = previous ? r.messages.length > previous.messages.length : r.messages.length > 0;
        const lastIsCustomer = r.messages[r.messages.length - 1]?.sender === 'customer';
        return hasMoreMessages && lastIsCustomer;
      });

      if (hasNewMessage) {
        playNotificationSound();
      }

      setRooms(fetchedRooms);

      // Default active room if none selected
      if (fetchedRooms.length > 0 && !activeRoomId) {
        setActiveRoomId(fetchedRooms[0].id);
      }
    });

    return () => unsub();
  }, [restaurantId, rooms, activeRoomId]);

  // Scroll to bottom of chat on change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [rooms, activeRoomId]);

  const activeRoom = rooms.find(r => r.id === activeRoomId);

  // Mark room as read by staff when viewed
  useEffect(() => {
    if (activeRoom && activeRoom.unreadByStaff) {
      updateDoc(doc(db, 'pos_chats', activeRoom.id), {
        unreadByStaff: false
      });
    }
  }, [activeRoomId, activeRoom]);

  // Save Config Settings
  const saveSettings = async () => {
    if (!restaurantId) return;
    setIsSavingSettings(true);
    try {
      await setDoc(doc(db, 'pos_chat_settings', restaurantId), {
        restaurantId,
        enabled: chatEnabled,
        maxMessages: Number(maxMessages),
        customerQuickReplies,
        updatedAt: serverTimestamp()
      });
      setShowSettings(false);
    } catch (e) {
      console.error(e);
      alert('حدث خطأ أثناء حفظ الإعدادات');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleAddQuickReply = () => {
    if (newQuickReply.trim() && !customerQuickReplies.includes(newQuickReply.trim())) {
      setCustomerQuickReplies([...customerQuickReplies, newQuickReply.trim()]);
      setNewQuickReply('');
    }
  };

  const handleRemoveQuickReply = (index: number) => {
    setCustomerQuickReplies(customerQuickReplies.filter((_, i) => i !== index));
  };

  // Reply message
  const handleSendMessage = async (textToSend?: string) => {
    const rawMsg = textToSend || replyText;
    if (!rawMsg.trim() || !activeRoomId || !activeRoom) return;

    const messageId = Math.random().toString(36).substring(2, 9);
    const newMsg: ChatMessage = {
      id: messageId,
      sender: 'staff',
      text: rawMsg.trim(),
      timestamp: new Date().toISOString()
    };

    try {
      if (!textToSend) setReplyText('');
      
      const roomRef = doc(db, 'pos_chats', activeRoomId);
      await updateDoc(roomRef, {
        messages: arrayUnion(newMsg),
        unreadByCustomer: true,
        unreadByStaff: false,
        updatedAt: serverTimestamp()
      });
    } catch (e) {
      console.error(e);
      alert('خطأ في إرسال الرسالة');
    }
  };

  // Close / Resolve Chat room
  const handleResolveChat = async (roomId: string) => {
    if (!window.confirm('هل تريد إنهاء هذه المحادثة وحفظها كـ مجابة ومكتملة؟')) return;
    try {
      await updateDoc(doc(db, 'pos_chats', roomId), {
        status: 'resolved',
        updatedAt: serverTimestamp()
      });
      if (activeRoomId === roomId) {
        setActiveRoomId(null);
      }
    } catch (e) {
      console.error(e);
      alert('خطأ في إنهاء المحادثة');
    }
  };

  // Quick reply messages list
  const quickReplies = [
    "أهلاً بك يا فندم، جاري القدوم إليك فوراً لتلبية طلبك. 🏃‍♂️",
    "تم استلام طلبك ومتابعة تجهيزه مع المطبخ حالياً. 🍳",
    "تحت أمرك يا فندم، هل تحتاج إلى أي مساعدة أخرى؟ ✨",
    "ثواني ويكون طلبك على طاولتك بالهناء والشفاء! 🍽️"
  ];

  return (
    <div className="bg-neutral-50 rounded-3xl border border-neutral-200/60 p-6 shadow-sm min-h-[750px] flex flex-col text-right" dir="rtl">
      {/* Upper header with actions and state indicators */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 pb-6 border-b border-neutral-200">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-ping" />
            <h2 className="text-2xl font-black text-neutral-800 flex items-center gap-2">
              <MessageSquare className="text-brand-orange" size={24} />
              محادثات الزبائن المباشرة (الـ QR لايف)
            </h2>
          </div>
          <p className="text-xs font-bold text-neutral-500 mt-1">تواصل فوري ومباشر مع زبائن الطاولات والغرف لزيادة جودة الخدمة</p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          {/* Quick status display */}
          <div className={`px-4 py-2 rounded-2xl border text-xs font-black flex items-center gap-2 ${
            chatEnabled 
              ? 'bg-green-500/10 border-green-500/20 text-green-600' 
              : 'bg-red-500/10 border-red-500/20 text-red-600'
          }`}>
            <span>وضع الخدمة:</span>
            <span>{chatEnabled ? 'مفعّل ونشط 🟢' : 'متوقف مؤقتاً 🔴'}</span>
          </div>

          <button
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center gap-2 px-4 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-2xl border border-neutral-200 text-xs font-black transition-all cursor-pointer shadow-sm"
          >
            <Settings size={16} />
            <span>إعدادات الخدمة</span>
          </button>
        </div>
      </div>

      {/* Settings Modal overlay inside components */}
      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-amber-500/5 border border-amber-500/20 rounded-3xl p-6 mb-6 flex flex-col gap-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-center">
              <div>
                <span className="block text-xs font-black text-neutral-500 uppercase tracking-wider mb-2">تفعيل الخدمة أو إيقافها:</span>
                <button
                  type="button"
                  onClick={() => setChatEnabled(!chatEnabled)}
                  className="flex items-center gap-3 px-5 py-3 rounded-2xl border bg-white border-neutral-200 shadow-sm w-full font-black text-sm cursor-pointer hover:border-brand-orange text-neutral-700 transition"
                >
                  {chatEnabled ? (
                    <>
                      <ToggleRight size={24} className="text-green-500" />
                      <span>مفتوح ومستعد للرسائل</span>
                    </>
                  ) : (
                    <>
                      <ToggleLeft size={24} className="text-neutral-400" />
                      <span className="text-red-500">مغلق مؤقتاً (لعدم الضغط)</span>
                    </>
                  )}
                </button>
              </div>

              <div>
                <span className="block text-xs font-black text-neutral-500 uppercase tracking-wider mb-2">الحد الأقصى للرسائل للعميل بالجلوس الواحد:</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={maxMessages}
                  onChange={(e) => setMaxMessages(Number(e.target.value))}
                  className="w-full px-5 py-3 border border-neutral-200 rounded-2xl text-sm font-black outline-none bg-white text-center text-neutral-700 shadow-inner focus:border-brand-orange focus:ring-1 focus:ring-brand-orange transition-all"
                />
              </div>
            </div>

            <div className="border-t border-amber-500/20 pt-6">
              <span className="block text-xs font-black text-neutral-500 uppercase tracking-wider mb-3">الرسائل السريعة المتاحة للزبون:</span>
              <div className="flex flex-wrap gap-2 mb-3">
                {customerQuickReplies.map((reply, index) => (
                  <div key={index} className="flex items-center gap-2 bg-white border border-neutral-200 rounded-xl pl-2 pr-4 py-1.5 shadow-sm">
                    <span className="text-xs font-bold text-neutral-700">{reply}</span>
                    <button 
                      onClick={() => handleRemoveQuickReply(index)} 
                      className="p-1 hover:bg-red-50 text-neutral-400 hover:text-red-500 rounded-lg transition"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {customerQuickReplies.length === 0 && (
                  <span className="text-xs text-neutral-400">لا توجد رسائل سريعة مضافة</span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="أضف رسالة سريعة جديدة (مثال: هل يمكنني طلب الماء؟)..."
                  value={newQuickReply}
                  onChange={(e) => setNewQuickReply(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddQuickReply()}
                  className="flex-1 max-w-sm px-4 py-2 border border-neutral-200 rounded-xl text-xs font-bold outline-none bg-white text-neutral-700 focus:border-brand-orange transition-all"
                />
                <button
                  type="button"
                  onClick={handleAddQuickReply}
                  disabled={!newQuickReply.trim()}
                  className="px-4 py-2 bg-neutral-800 hover:bg-neutral-900 text-white rounded-xl text-xs font-black transition disabled:opacity-50"
                >
                  إضافة
                </button>
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-amber-500/20 justify-end">
              <button
                onClick={() => setShowSettings(false)}
                className="px-6 py-2 bg-neutral-200 hover:bg-neutral-300 text-neutral-700 rounded-xl text-xs font-black cursor-pointer text-center"
              >
                إلغاء
              </button>
              <button
                onClick={saveSettings}
                disabled={isSavingSettings}
                className="px-6 py-2 bg-brand-orange hover:bg-orange-600 text-white rounded-xl text-xs font-black shadow-sm cursor-pointer text-center"
              >
                {isSavingSettings ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main chat center pane */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        
        {/* RIGHT SIDE: Conversations thread list (RTL) */}
        <div className="lg:col-span-4 bg-white border border-neutral-200 rounded-3xl p-5 flex flex-col shadow-sm max-h-[600px] overflow-y-auto">
          <h3 className="text-sm font-black text-neutral-800 mb-4 pb-2 border-b border-neutral-100 flex items-center justify-between">
            <span>المحادثات النشطة حالياً</span>
            <span className="bg-brand-orange/10 text-brand-orange px-2.5 py-1 rounded-xl text-xs font-black">
              {rooms.length} محادثة
            </span>
          </h3>

          {rooms.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-neutral-400 gap-3">
              <div className="w-16 h-16 rounded-3xl bg-neutral-100 flex items-center justify-center text-neutral-400">
                <MessageSquare size={32} />
              </div>
              <div>
                <p className="font-black text-sm text-neutral-700">لا توجد محادثات نشطة</p>
                <p className="text-[10px] text-neutral-400 mt-1">عندما يرسل أي زبون من طاولته رسالة ستظهر هنا فوراً</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto pr-1">
              {rooms.map((room) => {
                const isSelected = room.id === activeRoomId;
                const lastMsg = room.messages[room.messages.length - 1];
                const isRoom = room.tableNumber.includes('روم') || room.tableNumber.includes('غرفة') || room.tableNumber.toLowerCase().includes('room');

                return (
                  <button
                    key={room.id}
                    onClick={() => setActiveRoomId(room.id)}
                    className={`w-full text-right p-4 rounded-2xl border transition-all relative flex flex-col gap-2 cursor-pointer ${
                      isSelected 
                        ? 'bg-neutral-900 border-neutral-950 text-white shadow-lg shadow-neutral-900/10' 
                        : 'bg-neutral-50/60 border-neutral-200 hover:bg-neutral-50 text-neutral-800'
                    }`}
                  >
                    {/* Unread badge indicator */}
                    {room.unreadByStaff && (
                      <span className="absolute top-4 left-4 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                    )}

                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        isSelected 
                          ? 'bg-white/10 text-brand-orange' 
                          : isRoom 
                            ? 'bg-purple-100 text-purple-600' 
                            : 'bg-orange-100 text-brand-orange'
                      }`}>
                        {isRoom ? <DoorOpen size={16} /> : <LayoutGrid size={16} />}
                      </div>

                      <div className="flex-1">
                        <div className="flex justify-between items-center">
                          <p className={`font-black text-sm ${isSelected ? 'text-white' : 'text-neutral-800'}`}>
                            {safeText(room.tableNumber)}
                          </p>
                          {room.updatedAt && (
                            <span className={`text-[10px] font-bold ${isSelected ? 'text-neutral-400' : 'text-neutral-400'}`}>
                              {new Date(room.updatedAt?.toMillis?.() || Date.now()).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Previews Message text snippet */}
                    {lastMsg && (
                      <p className={`text-xs font-bold line-clamp-1 break-all ${isSelected ? 'text-neutral-350' : 'text-neutral-500'}`}>
                        {lastMsg.sender === 'staff' ? '👨‍🍳 الرد: ' : '🙋‍♂️ الزبون: '}{lastMsg.text}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* LEFT SIDE: Chat room content & interaction (RTL) */}
        <div className="lg:col-span-8 bg-white border border-neutral-200 rounded-3xl flex flex-col shadow-sm max-h-[600px] relative overflow-hidden">
          {activeRoom ? (
            <div className="flex-1 flex flex-col h-full bg-neutral-50/20">
              
              {/* Chat room Header */}
              <div className="px-6 py-4 border-b border-neutral-200 bg-white flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-brand-orange/10 text-brand-orange rounded-xl flex items-center justify-center font-bold">
                    {activeRoom.tableNumber.includes('روم') || activeRoom.tableNumber.includes('غرفة') ? <DoorOpen size={20} /> : <LayoutGrid size={20} />}
                  </div>
                  <div>
                    <h4 className="font-black text-neutral-800">{safeText(activeRoom.tableNumber)}</h4>
                    <p className="text-[10px] font-bold text-neutral-400">مفتوحة وتدار لايف الآن</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleResolveChat(activeRoom.id)}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-green-500 hover:bg-green-600 text-white rounded-xl shadow-sm text-xs font-black cursor-pointer transition-all active:scale-95"
                  >
                    <CheckCheck size={14} />
                    <span>تم حل المشكلة وإنهاء الشات</span>
                  </button>
                </div>
              </div>

              {/* Chat message body list */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 max-h-[350px]">
                {activeRoom.messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center text-neutral-400 font-bold text-xs p-6">
                    لا توجد رسائل بعد في هذه الغرفة
                  </div>
                ) : (
                  activeRoom.messages.map((msg, index) => {
                    const isStaff = msg.sender === 'staff';
                    return (
                      <div 
                        key={msg.id || index} 
                        className={`flex flex-col max-w-[75%] ${isStaff ? 'mr-auto items-start' : 'ml-auto items-end'}`}
                      >
                        <div className={`p-4 rounded-3xl shadow-sm text-sm font-bold leading-relaxed ${
                          isStaff 
                            ? 'bg-neutral-900 text-white rounded-tr-none' 
                            : 'bg-white border border-neutral-200 text-neutral-800 rounded-tl-none'
                        }`}>
                          <p className="break-words font-medium">{msg.text}</p>
                        </div>
                        <span className="text-[9px] font-bold text-neutral-400 mt-1 px-1">
                          {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Replies Buttons Bar */}
              <div className="px-6 py-2 bg-neutral-100/50 border-t border-neutral-150 overflow-x-auto flex gap-2 scrollbar-none">
                <span className="text-[10px] font-black text-neutral-400 shrink-0 self-center">أجوبة سريعة:</span>
                {quickReplies.map((qr, index) => (
                  <button
                    key={index}
                    onClick={() => handleSendMessage(qr)}
                    className="px-3 py-1.5 bg-white hover:bg-neutral-100 border border-neutral-200 text-neutral-700 text-[10px] rounded-xl font-bold transition whitespace-nowrap cursor-pointer shadow-sm shrink-0"
                  >
                    {qr}
                  </button>
                ))}
              </div>

              {/* Chat Input message form */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="p-4 bg-white border-t border-neutral-200 flex gap-3"
              >
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="اكتب ردك للنادل هنا..."
                  className="flex-1 px-5 py-3.5 bg-neutral-50 border border-neutral-200 rounded-2xl text-sm font-bold outline-none focus:bg-white focus:border-brand-orange focus:ring-1 focus:ring-brand-orange transition-all"
                />

                <button
                  type="submit"
                  className="px-6 py-3.5 bg-brand-orange hover:bg-orange-600 text-white rounded-2xl text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer shadow-md shadow-brand-orange/10 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>إرسال</span>
                  <Send size={16} />
                </button>
              </form>

            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-12 text-neutral-400 gap-4">
              <div className="w-20 h-20 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400">
                <MessageSquare size={40} />
              </div>
              <div>
                <h4 className="font-black text-lg text-neutral-700">لم يتم اختيار أي محادثة</h4>
                <p className="text-xs text-neutral-500 mt-1 max-w-sm">
                  الرجاء تفعيل خدمة المحادثات واختيار أحد غرف الطاولات الزائرة من الجانب الأيمن للبدء في تلبية طلباتهم باحترافية وسرعة.
                </p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
