import React, { useState } from 'react';
import { Plus, Trash2, Image as ImageIcon, Eye, EyeOff, Type, Megaphone, Flame } from 'lucide-react';
import { Offer } from '../../types';

interface OffersManagerProps {
  offers: Offer[];
  setOffers: (offers: Offer[]) => void;
}

export default function OffersManager({ offers, setOffers }: OffersManagerProps) {
  const [newOffer, setNewOffer] = useState<Partial<Offer>>({
    title: '',
    description: '',
    image: '',
    active: true,
    showText: true,
    type: 'offer'
  });

  const addOffer = () => {
    if (!newOffer.image) return;
    const offer: Offer = {
      id: Math.random().toString(36).substr(2, 9),
      title: newOffer.title || '',
      description: newOffer.description || '',
      image: newOffer.image || '',
      active: newOffer.active ?? true,
      showText: newOffer.showText ?? true,
      type: newOffer.type || 'offer'
    };
    setOffers([...offers, offer]);
    setNewOffer({ title: '', description: '', image: '', active: true, showText: true, type: 'offer' });
  };

  const deleteOffer = (id: string) => {
    setOffers(offers.filter(o => o.id !== id));
  };

  const toggleShowText = (id: string) => {
    setOffers(offers.map(o => o.id === id ? { ...o, showText: !o.showText } : o));
  };

  const toggleOffer = (id: string) => {
    setOffers(offers.map(o => o.id === id ? { ...o, active: !o.active } : o));
  };

  return (
    <div className="p-6 space-y-8 font-sans">
      <div className="bg-neutral-50 p-6 rounded-2xl border border-neutral-100">
        <h3 className="text-sm font-black text-neutral-900 uppercase tracking-widest mb-4">إضافة عنصر ترويجي جديد</h3>
        
        <div className="flex p-1 bg-white border border-neutral-100 rounded-xl mb-6 max-w-xs self-start">
            <button 
              onClick={() => setNewOffer({ ...newOffer, type: 'offer', showText: true })}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 text-[10px] font-black rounded-lg transition-all ${newOffer.type === 'offer' ? 'bg-neutral-900 text-white shadow-md' : 'text-neutral-400'}`}
            >
              <Flame size={14} /> عرض طعام
            </button>
            <button 
              onClick={() => setNewOffer({ ...newOffer, type: 'ad', showText: false })}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 text-[10px] font-black rounded-lg transition-all ${newOffer.type === 'ad' ? 'bg-neutral-900 text-white shadow-md' : 'text-neutral-400'}`}
            >
              <Megaphone size={14} /> إعلان/حدث
            </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-[10px] font-black text-neutral-400 uppercase tracking-wider block mb-1">اسم العرض</label>
            <input 
              type="text"
              value={newOffer.title}
              onChange={e => setNewOffer({ ...newOffer, title: e.target.value })}
              placeholder="مثال: خصم 50% على البيتزا"
              className="w-full text-sm p-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-neutral-900/5 transition-all"
            />
          </div>
          <div>
            <label className="text-[10px] font-black text-neutral-400 uppercase tracking-wider block mb-1">رابط صورة العرض</label>
            <input 
              type="text"
              value={newOffer.image}
              onChange={e => setNewOffer({ ...newOffer, image: e.target.value })}
              placeholder="URL للصورة"
              className="w-full text-sm p-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-neutral-900/5 transition-all"
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-[10px] font-black text-neutral-400 uppercase tracking-wider block mb-1">وصف العرض</label>
            <textarea 
              value={newOffer.description}
              onChange={e => setNewOffer({ ...newOffer, description: e.target.value })}
              placeholder="مثال: يسري العرض كل يوم ثلاثاء"
              className="w-full text-sm p-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-neutral-900/5 transition-all h-20 resize-none"
            />
          </div>
          <div className="md:col-span-2 flex items-center gap-3 p-4 bg-white rounded-xl border border-neutral-200">
            <div className="flex-1">
              <h4 className="text-xs font-black text-neutral-900">إظهار النصوص فوق الصورة</h4>
              <p className="text-[10px] text-neutral-400 font-bold">قم بتعطيل هذا الخيار إذا كانت الصورة تحتوي على الإعلان بالفعل (Ads Mode)</p>
            </div>
            <button 
              onClick={() => setNewOffer({ ...newOffer, showText: !newOffer.showText })}
              className={`p-2 rounded-lg transition-all ${newOffer.showText ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-400'}`}
            >
              <Type size={18} />
            </button>
          </div>
        </div>
        <button 
          onClick={addOffer}
          className="mt-4 w-full bg-neutral-900 text-white rounded-xl py-3 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-neutral-800 transition-all shadow-lg"
        >
          <Plus size={16} />
          إضافة العرض للمنيو
        </button>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-black text-neutral-900 uppercase tracking-widest px-1">العروض النشطة ({offers.length})</h3>
        {offers.length === 0 ? (
          <div className="text-center py-10 bg-neutral-50 rounded-2xl border border-dashed border-neutral-200">
             <ImageIcon className="mx-auto text-neutral-300 mb-2" size={32} />
             <p className="text-xs text-neutral-400 font-bold">لا يوجد عروض حالياً</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {offers.map((offer) => (
              <div key={offer.id} className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-neutral-100 shadow-sm hover:shadow-md transition-all group">
                <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 bg-neutral-100">
                  <img src={offer.image} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-neutral-900 truncate">{offer.title || (offer.type === 'ad' ? 'إعلان بدون عنوان' : 'عرض بدون عنوان')}</h4>
                    {offer.type === 'ad' && <span className="text-[9px] bg-blue-50 text-blue-500 px-1.5 py-0.5 rounded-full font-black uppercase flex items-center gap-1"><Megaphone size={8}/> إعلان</span>}
                    {!offer.active && <span className="text-[9px] bg-red-50 text-red-500 px-1.5 py-0.5 rounded-full font-black uppercase">معطل</span>}
                  </div>
                  <p className="text-xs text-neutral-400 truncate">{offer.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => toggleShowText(offer.id)}
                    className={`p-2 rounded-lg transition-colors ${offer.showText !== false ? 'text-neutral-400 hover:text-neutral-900' : 'text-neutral-900 bg-neutral-100'}`}
                    title={offer.showText !== false ? 'إخفاء النصوص' : 'إظهار النصوص'}
                  >
                    <Type size={18} />
                  </button>
                  <button 
                    onClick={() => toggleOffer(offer.id)}
                    className={`p-2 rounded-lg transition-colors ${offer.active ? 'text-neutral-400 hover:text-green-600' : 'text-red-400 hover:text-red-600'}`}
                  >
                    {offer.active ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                  <button 
                    onClick={() => deleteOffer(offer.id)}
                    className="p-2 text-neutral-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
