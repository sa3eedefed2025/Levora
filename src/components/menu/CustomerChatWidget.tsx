import React, { useState, useEffect, useRef } from 'react';
import { 
  collection, query, where, onSnapshot, doc, updateDoc, 
  setDoc, serverTimestamp, arrayUnion 
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { MessageSquare, X, Send, AlertCircle, Maximize2, Minimize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CustomerChatWidgetProps {
  restaurantId: string;
  tableNumber: string;
  themeColor: string;
}

export default function CustomerChatWidget({ restaurantId, tableNumber, themeColor }: CustomerChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [chatEnabled, setChatEnabled] = useState(true);
  const [maxMessages, setMaxMessages] = useState(15);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [roomId, setRoomId] = useState<string | null>(null);
  const [isResolved, setIsResolved] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  
  const [customerQuickReplies, setCustomerQuickReplies] = useState<string[]>([
    "أريد المنيو من فضلك 📋",
    "الحساب من فضلك 💳",
    "من فضلك أين طلبي؟ 🕒",
    "نحتاج إلى المساعدة 🙋‍♂️"
  ]);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 1. Fetch Chat Settings to see if chat is enabled
  useEffect(() => {
    if (!restaurantId) return;
    const settingsRef = doc(db, 'pos_chat_settings', restaurantId);
    
    const unsub = onSnapshot(settingsRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setChatEnabled(data.enabled !== false); // default true
        setMaxMessages(data.maxMessages || 15);
        if (data.customerQuickReplies) {
          setCustomerQuickReplies(data.customerQuickReplies);
        }
      }
    });

    return () => unsub();
  }, [restaurantId]);

  // 2. Fetch or Create Chat Room for this table
  useEffect(() => {
    if (!restaurantId || !tableNumber || !chatEnabled) return;

    // Look for active chat room for this table
    const q = query(
      collection(db, 'pos_chats'),
      where('restaurantId', '==', restaurantId),
      where('tableNumber', '==', tableNumber),
      where('status', '==', 'active')
    );

    const unsub = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const roomDoc = snapshot.docs[0];
        setRoomId(roomDoc.id);
        const data = roomDoc.data();
        const prevMessagesLength = messages.length;
        setMessages(data.messages || []);
        setIsResolved(false);
        
        // Unread logic
        if (data.unreadByCustomer && !isOpen) {
          // Calculate new unread
          const newMsgCount = data.messages.length - prevMessagesLength;
          if (newMsgCount > 0) {
             setUnreadCount(prev => prev + newMsgCount);
          }
        }
      } else {
        // Find if it was recently resolved, to show closed state (optional)
        // For now, if no active room, we just wait to create one when they send a message
        setRoomId(null);
        setMessages([]);
      }
    });

    return () => unsub();
  }, [restaurantId, tableNumber, chatEnabled]);

  // Mark as read when opened
  useEffect(() => {
    if (isOpen && roomId) {
      setUnreadCount(0);
      updateDoc(doc(db, 'pos_chats', roomId), {
        unreadByCustomer: false
      });
    }
  }, [isOpen, roomId]);

  // Scroll to bottom
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Handle sending message
  const handleSendMessage = async (textToSend: string | React.FormEvent) => {
    let rawStr = '';
    if (typeof textToSend === 'string') {
      rawStr = textToSend;
    } else {
      textToSend.preventDefault();
      rawStr = inputText;
    }

    if (!rawStr.trim() || !chatEnabled) return;

    // Check limits
    const customerMessageCount = messages.filter(m => m.sender === 'customer').length;
    if (customerMessageCount >= maxMessages) {
      alert(`عذراً، لقد استنفدت الحد الأقصى من الرسائل (${maxMessages}) في هذه الجلسة.`);
      return;
    }

    const newMsg = {
      id: Math.random().toString(36).substring(2, 9),
      sender: 'customer',
      text: rawStr.trim(),
      timestamp: new Date().toISOString()
    };

    if (typeof textToSend !== 'string') {
      setInputText('');
    }
    setUnreadCount(0); // optimistically clear

    try {
      if (roomId) {
        // Update existing active room
        const roomRef = doc(db, 'pos_chats', roomId);
        await updateDoc(roomRef, {
          messages: arrayUnion(newMsg),
          unreadByStaff: true,
          unreadByCustomer: false,
          updatedAt: serverTimestamp()
        });
      } else {
        // Create new room
        const newRoomRef = doc(collection(db, 'pos_chats'));
        await setDoc(newRoomRef, {
          restaurantId,
          tableNumber,
          status: 'active',
          messages: [newMsg],
          unreadByStaff: true,
          unreadByCustomer: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        setRoomId(newRoomRef.id);
      }
      
      // Auto open if not open
      if (!isOpen) setIsOpen(true);
    } catch (error) {
      console.error(error);
      alert('خطأ في إرسال الرسالة، يرجى المحاولة مرة أخرى.');
    }
  };

  // If chat is globally disabled by manager, we don't render the widget at all
  if (!chatEnabled) return null;

  return (
    <>
      {/* Floating Action Button */}
      <AnimatePresence>
        {!isOpen && !isFullscreen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 left-6 z-50 p-4 rounded-full shadow-xl shadow-black/10 flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
            style={{ backgroundColor: themeColor, color: '#fff' }}
          >
            <div className="relative flex items-center justify-center">
              <MessageSquare size={24} />
              {unreadCount > 0 && (
                <span className="absolute -top-3 -right-3 bg-red-500 text-white text-xs font-black w-6 h-6 flex items-center justify-center rounded-full animate-bounce shadow-md border-2 border-white">
                  {unreadCount}
                </span>
              )}
            </div>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className={`fixed z-50 bg-white flex flex-col shadow-2xl overflow-hidden ${
              isFullscreen 
                ? 'inset-0 w-full h-full rounded-none' 
                : 'bottom-6 left-6 w-[340px] h-[500px] sm:w-[380px] rounded-3xl border border-neutral-200'
            }`}
            dir="rtl"
          >
            {/* Header */}
            <div 
              className="px-5 py-4 flex items-center justify-between text-white"
              style={{ backgroundColor: themeColor }}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <MessageSquare size={20} />
                </div>
                <div>
                  <h3 className="font-black text-sm">مساعدة مباشرة</h3>
                  <p className="text-[10px] font-bold opacity-80">
                    {tableNumber.includes('روم') || tableNumber.includes('غرفة') ? 'الروم / الغرفة' : 'الطاولة'} {tableNumber}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => setIsFullscreen(!isFullscreen)} 
                  className="p-2 hover:bg-white/20 rounded-xl transition"
                >
                  {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                </button>
                <button 
                  onClick={() => setIsOpen(false)} 
                  className="p-2 hover:bg-white/20 rounded-xl transition"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 bg-neutral-50/50 space-y-4">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-neutral-400 gap-3 opacity-60">
                   <MessageSquare size={48} strokeWidth={1.5} />
                   <div>
                     <p className="font-black text-sm text-neutral-600">كيف يمكننا مساعدتك؟</p>
                     <p className="text-[10px] mt-1">أرسل رسالتك وسنرد عليك من الطاقم فوراً</p>
                   </div>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isCustomer = msg.sender === 'customer';
                  return (
                    <div 
                      key={msg.id || idx}
                      className={`flex flex-col max-w-[85%] ${isCustomer ? 'mr-auto items-end' : 'ml-auto items-start'}`}
                    >
                      <div 
                        className={`px-4 py-2.5 rounded-2xl text-sm font-bold shadow-sm break-words leading-relaxed ${
                          isCustomer 
                             ? 'text-white rounded-tl-sm' 
                             : 'bg-white border border-neutral-200 text-neutral-800 rounded-tr-sm'
                        }`}
                        style={{ backgroundColor: isCustomer ? themeColor : undefined }}
                      >
                        {msg.text}
                      </div>
                      <span className="text-[9px] font-bold text-neutral-400 mt-1 px-1">
                         {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                  );
                })
              )}
              {isResolved && (
                <div className="text-center py-2 text-xs font-bold text-neutral-500 bg-neutral-100 rounded-xl mx-4">
                  تم إنهاء المحادثة من قبل طاقم المطعم
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="bg-white border-t border-neutral-200 flex flex-col">
               {messages.filter(m => m.sender === 'customer').length >= maxMessages ? (
                 <div className="p-3 bg-red-50 text-red-600 border-b border-red-100 text-xs font-bold text-center flex items-center justify-center gap-2">
                   <AlertCircle size={14} />
                   تم استنفاد عدد الرسائل المسموحة لك مؤقتاً
                 </div>
               ) : (
                 <>
                   {customerQuickReplies && customerQuickReplies.length > 0 && (
                     <div className="px-3 py-2 border-b border-neutral-100 flex gap-2 overflow-x-auto scrollbar-none">
                       {customerQuickReplies.map((reply, index) => (
                         <button
                           key={index}
                           onClick={() => handleSendMessage(reply)}
                           className="px-3 py-1.5 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-neutral-700 text-xs rounded-xl font-bold transition whitespace-nowrap cursor-pointer shrink-0"
                         >
                           {reply}
                         </button>
                       ))}
                     </div>
                   )}
                   <div className="p-3">
                     <form onSubmit={handleSendMessage} className="flex gap-2">
                        <input
                          type="text"
                          className="flex-1 px-4 py-3 bg-neutral-100 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-brand-orange focus:ring-1 focus:ring-brand-orange transition-all"
                          placeholder="اكتب رسالتك هنا..."
                          value={inputText}
                          onChange={(e) => setInputText(e.target.value)}
                        />
                        <button
                          type="submit"
                          disabled={!inputText.trim()}
                          className="w-12 h-12 flex-shrink-0 flex items-center justify-center rounded-xl text-white shadow-md disabled:opacity-50 disabled:scale-100 transition-all active:scale-95 cursor-pointer"
                          style={{ backgroundColor: themeColor }}
                        >
                           <Send size={18} className="mr-1" />
                        </button>
                     </form>
                   </div>
                 </>
               )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
