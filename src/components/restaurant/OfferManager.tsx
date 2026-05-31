import React, { useState, useEffect } from 'react';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  onSnapshot, 
  query, 
  Timestamp,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Plus, Trash2, Edit2, Check, X, Clock, Target, CreditCard, Gift, Flame, Package } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FirestoreOffer } from '../../hooks/useOffers';
import { Product } from '../../types';
import { safeText } from '../../lib/render';

interface OfferManagerProps {
  restaurantId: string;
}

export default function OfferManager({ restaurantId }: OfferManagerProps) {
  const [offers, setOffers] = useState<FirestoreOffer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Form State
  const [formData, setFormData] = useState<Partial<FirestoreOffer>>({
    title: '',
    message: '',
    type: 'percentage',
    value: 10,
    trigger: 'returning',
    active: true,
    priority: 1,
    targetItem: '',
    productId: ''
  });

  useEffect(() => {
    const q = query(collection(db, 'restaurants', restaurantId, 'offers'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FirestoreOffer));
      setOffers(data.sort((a, b) => (b.priority || 0) - (a.priority || 0)));
      setLoading(false);
    });

    const qProducts = query(collection(db, 'restaurants', restaurantId, 'products'));
    const unsubProducts = onSnapshot(qProducts, (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
    });

    return () => {
      unsubscribe();
      unsubProducts();
    };
  }, [restaurantId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (formData.trigger === 'product' && !formData.productId) {
      alert('Please select a product');
      return;
    }
    if (formData.type === 'percentage' && (formData.value || 0) > 100) {
      alert('Percentage discount cannot exceed 100%');
      return;
    }

    try {
      if (editingId) {
        await updateDoc(doc(db, 'restaurants', restaurantId, 'offers', editingId), {
            ...formData,
            updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'restaurants', restaurantId, 'offers'), {
          ...formData,
          createdAt: serverTimestamp()
        });
      }
      setIsAdding(false);
      setEditingId(null);
      setFormData({
        title: '',
        message: '',
        type: 'percentage',
        value: 10,
        trigger: 'returning',
        active: true,
        priority: 1,
        targetItem: '',
        productId: ''
      });
    } catch (err) {
      console.error("Error saving offer:", err);
    }
  };

  const handleEdit = (offer: FirestoreOffer) => {
    setFormData(offer);
    setEditingId(offer.id);
    setIsAdding(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this offer?')) return;
    try {
      await deleteDoc(doc(db, 'restaurants', restaurantId, 'offers', id));
    } catch (err) {
      console.error("Error deleting offer:", err);
    }
  };

  const toggleActive = async (offer: FirestoreOffer) => {
    try {
      await updateDoc(doc(db, 'restaurants', restaurantId, 'offers', offer.id), {
        active: !offer.active
      });
    } catch (err) {
      console.error("Error toggling active status:", err);
    }
  };

  if (loading) return <div className="p-8 text-center text-neutral-400 font-bold uppercase tracking-widest text-[10px]">Loading offers...</div>;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black tracking-tight">Offer Management</h2>
          <p className="text-xs text-neutral-400 font-bold uppercase tracking-widest mt-1">Boost repeat orders with dynamic deals</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-neutral-900 text-white px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] flex items-center gap-2 shadow-xl hover:scale-105 transition-transform"
        >
          <Plus size={16} /> New Offer
        </button>
      </div>

      {/* Offer List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {offers.map(offer => (
          <motion.div 
            layout
            key={offer.id} 
            className={`bg-white border-2 rounded-3xl p-6 shadow-sm relative overflow-hidden transition-all ${offer.active ? 'border-emerald-500/20' : 'border-neutral-100 opacity-60'}`}
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-2xl ${
                offer.type === 'percentage' || offer.type === 'fixed' ? 'bg-blue-50 text-blue-600' : 
                offer.trigger === 'product' ? 'bg-indigo-50 text-indigo-600' :
                offer.type === 'free_item' ? 'bg-amber-50 text-amber-600' : 'bg-purple-50 text-purple-600'
              }`}>
                {offer.trigger === 'product' ? <Package size={20} /> :
                 offer.type === 'percentage' || offer.type === 'fixed' ? <CreditCard size={20} /> : 
                 offer.type === 'free_item' ? <Gift size={20} /> : <Flame size={20} />}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleEdit(offer)} className="p-2 hover:bg-neutral-100 rounded-xl transition-colors text-neutral-400"><Edit2 size={16}/></button>
                <button onClick={() => handleDelete(offer.id)} className="p-2 hover:bg-red-50 rounded-xl transition-colors text-red-400"><Trash2 size={16}/></button>
              </div>
            </div>

            <h3 className="font-black text-lg mb-1">{safeText(offer.title)}</h3>
            <p className="text-sm text-neutral-500 font-medium leading-relaxed mb-4">{safeText(offer.message)}</p>

            <div className="space-y-2 mb-6">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-neutral-400">
                <Target size={12} /> Trigger: <span className="text-neutral-900">{safeText(offer.trigger).replace('_', ' ')}</span>
              </div>
              {offer.trigger === 'product' && (
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-neutral-400">
                  <Package size={12} /> Product: <span className="text-neutral-900">{safeText(products.find(p => p.id === offer.productId)?.name) || 'Deleted Product'}</span>
                </div>
              )}
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-neutral-400">
                <Clock size={12} /> Priority: <span className="text-neutral-900">{safeText(offer.priority)}</span>
              </div>
            </div>

            <button 
              onClick={() => toggleActive(offer)}
              className={`w-full py-3 rounded-xl font-black uppercase tracking-widest text-[10px] transition-all flex items-center justify-center gap-2 ${
                offer.active ? 'bg-emerald-500 text-white shadow-lg' : 'bg-neutral-100 text-neutral-400'
              }`}
            >
              {offer.active ? <Check size={14}/> : <X size={14}/>}
              {offer.active ? 'Active' : 'Paused'}
            </button>
          </motion.div>
        ))}
      </div>

      {/* Form Dialog */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-neutral-900/40 backdrop-blur-md">
            <motion.div 
               initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
               className="absolute inset-0" 
               onClick={() => setIsAdding(false)}
            />
            <motion.div 
               initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
               className="relative w-full max-w-xl bg-white rounded-[2.5rem] p-10 shadow-2xl overflow-y-auto max-h-[90vh]"
            >
               <h2 className="text-2xl font-black tracking-tight mb-8">
                  {editingId ? 'Edit Offer' : 'Create New Offer'}
               </h2>

               <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="col-span-2">
                       <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">Offer Title (WhatsApp Note)</label>
                       <input 
                          required
                          className="w-full h-14 bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-5 font-bold focus:outline-none focus:border-neutral-900 transition-all"
                          placeholder="e.g. 10% Discount"
                          value={formData.title}
                          onChange={e => setFormData({...formData, title: e.target.value})}
                       />
                    </div>
                    <div className="col-span-2">
                       <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">Display Message (Banner/Tooltip)</label>
                       <textarea 
                          required
                          className="w-full min-h-24 bg-neutral-50 border-2 border-neutral-100 rounded-2xl p-5 font-bold focus:outline-none focus:border-neutral-900 transition-all resize-none"
                          placeholder="e.g. Special offer for you! 10% off"
                          value={formData.message}
                          onChange={e => setFormData({...formData, message: e.target.value})}
                       />
                    </div>
                    <div>
                       <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">Trigger Type</label>
                       <select 
                          className="w-full h-14 bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-5 font-black uppercase tracking-widest text-[10px] focus:outline-none"
                          value={formData.trigger}
                          onChange={e => setFormData({...formData, trigger: e.target.value as any})}
                       >
                          <option value="manual">Always Show (Manual)</option>
                          <option value="product">Specific Product Offer</option>
                          <option value="first_time">First Time Users</option>
                          <option value="returning">Returning Users (&gt;6h)</option>
                          <option value="favorite_item">Based on Previous Items</option>
                       </select>
                    </div>
                    <div>
                       <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">Offer Mode</label>
                       <select 
                          className="w-full h-14 bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-5 font-black uppercase tracking-widest text-[10px] focus:outline-none"
                          value={formData.type}
                          onChange={e => setFormData({...formData, type: e.target.value as any})}
                       >
                          <option value="percentage">Percentage Discount (%)</option>
                          <option value="fixed">Fixed Amount (EGP)</option>
                          <option value="free_item">Free Item/Gift</option>
                          <option value="custom">Custom Deal</option>
                       </select>
                    </div>
                    
                    {formData.trigger === 'product' && (
                       <div className="col-span-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">Select Product</label>
                          <select 
                             required
                             className="w-full h-14 bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-5 font-bold focus:outline-none focus:border-neutral-900 transition-all"
                             value={formData.productId}
                             onChange={e => setFormData({...formData, productId: e.target.value})}
                          >
                             <option value="">Choose a product...</option>
                             {products.map(p => (
                               <option key={p.id} value={p.id}>{safeText(p.nameEn || p.name)} ({safeText(p.price)} EGP)</option>
                             ))}
                          </select>
                       </div>
                    )}

                    {formData.trigger === 'favorite_item' && (
                       <div className="col-span-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">Target Keyword (e.g. Burger)</label>
                          <input 
                             className="w-full h-14 bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-5 font-bold focus:outline-none focus:border-neutral-900 transition-all"
                             placeholder="Which item triggers this?"
                             value={formData.targetItem}
                             onChange={e => setFormData({...formData, targetItem: e.target.value})}
                          />
                       </div>
                    )}

                    <div>
                       <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">Priority (Higher First)</label>
                       <input 
                          type="number"
                          className="w-full h-14 bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-5 font-bold focus:outline-none focus:border-neutral-900 transition-all"
                          value={formData.priority}
                          onChange={e => setFormData({...formData, priority: parseInt(e.target.value)})}
                       />
                    </div>
                    <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">Discount Value</label>
                        <input 
                          type="number"
                          className="w-full h-14 bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-5 font-bold focus:outline-none focus:border-neutral-900 transition-all"
                          value={formData.value}
                          onChange={e => setFormData({...formData, value: parseInt(e.target.value)})}
                       />
                    </div>
                  </div>

                  <div className="pt-8 flex gap-4">
                     <button 
                        type="button"
                        onClick={() => setIsAdding(false)}
                        className="flex-1 h-16 border-2 border-neutral-100 rounded-[1.5rem] font-black uppercase tracking-widest text-[10px] hover:bg-neutral-50 transition-colors"
                     >
                        Cancel
                     </button>
                     <button 
                        type="submit"
                        className="flex-[2] h-16 bg-neutral-900 text-white rounded-[1.5rem] font-black uppercase tracking-widest text-[10px] shadow-2xl shadow-neutral-900/20 hover:scale-105 active:scale-95 transition-all"
                     >
                        {editingId ? 'Save Changes' : 'Launch Offer'}
                     </button>
                  </div>
               </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
