import React, { useState, useEffect } from 'react';
import QRCode from 'react-qr-code';
import { motion } from 'motion/react';
import { LayoutGrid, DoorOpen, Download, MessageSquare } from 'lucide-react';
import { getSafeSlug, buildMenuLink } from '../../lib/slug';
import { safeText } from '../../lib/render';

interface TableQRGeneratorProps {
  restaurant: any;
}

export default function TableQRGenerator({ restaurant }: TableQRGeneratorProps) {
  const [activeTab, setActiveTab] = useState<'tables' | 'rooms' | 'chats'>('tables');
  
  const rid = restaurant?.id || 'default';
  
  const [tableCount, setTableCount] = useState(() => {
    const saved = localStorage.getItem(`restoflow_qr_table_count_${rid}`);
    return saved ? Number(saved) : 10;
  });
  const [tablePrefix, setTablePrefix] = useState(() => {
    const saved = localStorage.getItem(`restoflow_qr_table_prefix_${rid}`);
    return saved || 'طاولة';
  });
  
  const [roomCount, setRoomCount] = useState(() => {
    const saved = localStorage.getItem(`restoflow_qr_room_count_${rid}`);
    return saved ? Number(saved) : 5;
  });
  const [roomPrefix, setRoomPrefix] = useState(() => {
    const saved = localStorage.getItem(`restoflow_qr_room_prefix_${rid}`);
    return saved || 'روم';
  });

  const [chatCount, setChatCount] = useState(() => {
    const saved = localStorage.getItem(`restoflow_qr_chat_count_${rid}`);
    return saved ? Number(saved) : 5;
  });
  const [chatPrefix, setChatPrefix] = useState(() => {
    const saved = localStorage.getItem(`restoflow_qr_chat_prefix_${rid}`);
    return saved || 'شات';
  });
  
  if (!restaurant || typeof restaurant !== "object") {
    return <div className="text-center p-4">جاري تحميل بيانات المطعم...</div>;
  }

  const baseUrl = window.location.origin;
  const slug = getSafeSlug(restaurant.slug);

  useEffect(() => {
    if (restaurant.id) {
       // Load custom configured values for this specific restaurant from localStorage
       const savedTableCount = localStorage.getItem(`restoflow_qr_table_count_${restaurant.id}`);
       if (savedTableCount) setTableCount(Number(savedTableCount));
       const savedTablePrefix = localStorage.getItem(`restoflow_qr_table_prefix_${restaurant.id}`);
       if (savedTablePrefix) setTablePrefix(savedTablePrefix);
       const savedRoomCount = localStorage.getItem(`restoflow_qr_room_count_${restaurant.id}`);
       if (savedRoomCount) setRoomCount(Number(savedRoomCount));
       const savedRoomPrefix = localStorage.getItem(`restoflow_qr_room_prefix_${restaurant.id}`);
       if (savedRoomPrefix) setRoomPrefix(savedRoomPrefix);
       const savedChatCount = localStorage.getItem(`restoflow_qr_chat_count_${restaurant.id}`);
       if (savedChatCount) setChatCount(Number(savedChatCount));
       const savedChatPrefix = localStorage.getItem(`restoflow_qr_chat_prefix_${restaurant.id}`);
       if (savedChatPrefix) setChatPrefix(savedChatPrefix);
    }
  }, [restaurant.id]);

  const downloadQR = (id: string, fileName: string) => {
    const svgElement = document.querySelector(`#${id} svg`) as SVGSVGElement | null;
    if (!svgElement) return;

    const canvas = document.createElement('canvas');
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgElement);
    const img = new Image();
    
    img.onload = () => {
      canvas.width = svgElement.viewBox.baseVal.width;
      canvas.height = svgElement.viewBox.baseVal.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const url = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = url;
        a.download = `${fileName}.png`;
        a.click();
      }
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
  };
     
  try {
    const rawItemsCount = activeTab === 'tables' ? tableCount : (activeTab === 'rooms' ? roomCount : chatCount);
    // 🛑 CRITICAL SAFEGARD: Limit max number of QR codes to 150 to prevent freezing the browser thread
    const itemsCount = Math.min(Math.max(0, Number(rawItemsCount) || 0), 150);
    
    const itemPrefix = activeTab === 'tables' ? tablePrefix : (activeTab === 'rooms' ? roomPrefix : chatPrefix);
    const items = Array.from({ length: itemsCount }, (_, i) => i + 1);

    return (
      <div className="p-6 text-right" dir="rtl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-black text-neutral-800">بيانات التقرير والـ QR للزبائن</h2>
            <p className="text-xs font-bold text-neutral-500 mt-1">توليد وطباعة الأكواد لتوجيه الزبائن إلى قائمة المنيو الخاصة بك تلقائياً</p>
          </div>
          
          {/* Tabs switch */}
          <div className="flex bg-neutral-100 p-1.5 rounded-2xl border border-neutral-200 shadow-sm w-full md:w-auto">
            <button
              onClick={() => setActiveTab('tables')}
              className={`flex-1 md:flex-initial flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTab === 'tables' 
                  ? 'bg-white text-brand-orange shadow-md' 
                  : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              <LayoutGrid size={16} />
              <span>QR الطاولات</span>
            </button>
            <button
              onClick={() => setActiveTab('rooms')}
              className={`flex-1 md:flex-initial flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTab === 'rooms' 
                  ? 'bg-white text-brand-orange shadow-md' 
                  : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              <DoorOpen size={16} />
              <span>QR الغرف / الرومات</span>
            </button>
            <button
              onClick={() => setActiveTab('chats')}
              className={`flex-1 md:flex-initial flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTab === 'chats' 
                  ? 'bg-white text-brand-orange shadow-md' 
                  : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              <MessageSquare size={16} />
              <span>QR الشات</span>
            </button>
          </div>
        </div>

        {/* Configuration settings banner */}
        <div className="bg-neutral-50 border border-neutral-200/60 rounded-3xl p-6 mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-center">
          <div>
            <label className="block text-xs font-black text-neutral-500 uppercase tracking-wider mb-2">
              {activeTab === 'tables' ? 'عدد الطاولات المراد توليدها:' : activeTab === 'rooms' ? 'عدد الغرف / الرومات المراد توليدها:' : 'عدد أكواد الشات المراد توليدها:'}
            </label>
            <input 
              type="number" 
              min={1}
              max={150}
              value={activeTab === 'tables' ? (tableCount || '') : activeTab === 'rooms' ? (roomCount || '') : (chatCount || '')} 
              onChange={(e) => {
                const valStr = e.target.value;
                const val = valStr === '' ? 0 : Number(valStr);
                if (activeTab === 'tables') {
                  setTableCount(val);
                  localStorage.setItem(`restoflow_qr_table_count_${restaurant.id || 'default'}`, String(val));
                } else if (activeTab === 'rooms') {
                  setRoomCount(val);
                  localStorage.setItem(`restoflow_qr_room_count_${restaurant.id || 'default'}`, String(val));
                } else {
                  setChatCount(val);
                  localStorage.setItem(`restoflow_qr_chat_count_${restaurant.id || 'default'}`, String(val));
                }
              }}
              className="w-full px-4 py-3 border border-neutral-200 rounded-xl text-sm font-black outline-none bg-white text-center text-neutral-700 shadow-inner focus:border-brand-orange focus:ring-1 focus:ring-brand-orange transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-black text-neutral-500 uppercase tracking-wider mb-2">اسم البادئة لبببل الكود (مثال: طاولة، روم، شات):</label>
            <input 
              type="text" 
              value={activeTab === 'tables' ? tablePrefix : activeTab === 'rooms' ? roomPrefix : chatPrefix} 
              onChange={(e) => {
                const val = e.target.value;
                if (activeTab === 'tables') {
                  setTablePrefix(val);
                  localStorage.setItem(`restoflow_qr_table_prefix_${restaurant.id || 'default'}`, val);
                } else if (activeTab === 'rooms') {
                  setRoomPrefix(val);
                  localStorage.setItem(`restoflow_qr_room_prefix_${restaurant.id || 'default'}`, val);
                } else {
                  setChatPrefix(val);
                  localStorage.setItem(`restoflow_qr_chat_prefix_${restaurant.id || 'default'}`, val);
                }
              }}
              className="w-full px-4 py-3 border border-neutral-200 rounded-xl text-sm font-black outline-none bg-white text-center text-neutral-700 shadow-inner focus:border-brand-orange focus:ring-1 focus:ring-brand-orange transition-all"
              placeholder="مثال: طاولة، روم، جناح"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-1 bg-white border border-neutral-200/50 p-4 rounded-2xl flex flex-col justify-center h-full text-right shadow-sm">
            <span className="text-[10px] uppercase font-black tracking-widest text-[#e11d48]">آلية تحديد الطاولات والغرف تلقائياً</span>
            <p className="text-xs font-bold text-neutral-600 mt-1 leading-relaxed">
              عند قيام الزبون بمسح الـ QR الخاص بطاولته أو غرفته، يتم فتح المنيو مع ربط رقمها تلقائياً بالطلب. وعند إرسال الطلب الذاتي أو عبر الواتساب، يصل للمطعم رقم الطاولة أو الروم مدمجاً بالطلب مباشرة دون الحاجة لإدخاله يدوياً من الزبون.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((number) => {
            const displayValue = `${itemPrefix} ${number}`;
            const link = buildMenuLink(baseUrl, slug, displayValue);
            const qrId = `qr-${activeTab}-${number}`;
            
            // 🛑 CRITICAL QR Safety
            if (typeof link !== "string" || link.includes("[object")) {
              return (
                <div key={number} className="bg-red-50 p-4 border border-red-200 rounded-xl text-center">
                  خطأ في توليد QR
                </div>
              );
            }

            return (
              <div 
                key={`${activeTab}-${number}`} 
                className="bg-white rounded-3xl border border-neutral-200 p-6 flex flex-col items-center shadow-soft hover:shadow-md transition-all relative group overflow-hidden"
              >
                {/* Decorative stripe on top */}
                <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-orange-400 to-amber-500" />

                <div id={qrId} className="bg-neutral-50 border border-neutral-100 p-4 rounded-2xl transition-transform duration-300 group-hover:scale-105 shadow-inner">
                  <QRCode value={link} size={150} />
                </div>
                
                <p className="font-black text-neutral-800 text-lg my-4 text-center">
                  {displayValue}
                </p>

                <button 
                  onClick={() => downloadQR(qrId, `${activeTab}-${number}`)}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black text-white shadow-md transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98] bg-brand-orange hover:bg-orange-600 shadow-brand-orange/10"
                >
                  <Download size={14} strokeWidth={2.5} />
                  <span>تحميل كود QR</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  } catch (e) {
    console.error("💥 QR CRASHED during render: ", e);
    return <div className="text-red-500 p-4">حدث خطأ أثناء عرض QR: {String(e)}</div>;
  }
}

