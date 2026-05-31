import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, TrendingUp, Search, Calendar, FileText, X } from 'lucide-react';
import { FinancialTransaction } from '../../../types';

interface RevenueManagementProps {
  transactions: FinancialTransaction[];
  setTransactions: (t: FinancialTransaction[]) => void;
  restaurantId: string;
}

export default function RevenueManagement({ transactions, setTransactions, restaurantId }: RevenueManagementProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newRevenue, setNewRevenue] = useState<Partial<FinancialTransaction>>({
    amount: 0,
    source: 'طلب مباشر',
    paymentMethod: 'كاش',
    notes: '',
    branch: 'الفرع الرئيسي',
    date: new Date().toISOString().slice(0, 16)
  });

  const revenues = transactions.filter(t => t.type === 'revenue').sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleAddRevenue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRevenue.amount || newRevenue.amount <= 0) {
      alert("يرجى إدخال مبلغ صحيح");
      return;
    }

    const transaction: FinancialTransaction = {
      id: Math.random().toString(36).substr(2, 9),
      restaurantId,
      type: 'revenue',
      amount: Number(newRevenue.amount),
      category: 'مبيعات', // Default revenue category
      source: newRevenue.source || 'أخرى',
      paymentMethod: newRevenue.paymentMethod || 'كاش',
      notes: newRevenue.notes || '',
      date: new Date(newRevenue.date || new Date()).toISOString(),
      createdBy: 'مدير النظام',
      branch: newRevenue.branch || 'الفرع الرئيسي'
    };

    setTransactions([...transactions, transaction]);
    setShowAddModal(false);
    setNewRevenue({
      amount: 0, source: 'طلب مباشر', paymentMethod: 'كاش', notes: '', branch: 'الفرع الرئيسي', date: new Date().toISOString().slice(0, 16)
    });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-text-main flex items-center gap-2">
            <TrendingUp className="text-emerald-500" /> إدارة الإيرادات والمبيعات
          </h2>
          <p className="text-text-muted mt-1 font-bold">تسجيل ومتابعة جميع مصادر الدخل</p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-md shadow-emerald-500/20 hover:bg-emerald-600 transition-all">
          <Plus size={20} /> تسجيل دخل جديد (يدوي)
        </button>
      </div>

      <div className="bg-white rounded-3xl shadow-soft border border-border-main overflow-hidden">
        <div className="p-6 border-b border-border-main flex flex-col md:flex-row gap-4 justify-between items-center bg-brand-gray/30">
          <div className="relative w-full md:w-96">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted" size={20} />
            <input type="text" placeholder="بحث في الإيرادات..." className="w-full bg-white border border-border-main pl-4 pr-12 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
        </div>
        <div className="overflow-x-auto custom-scrollbar">
           <table className="w-full text-right whitespace-nowrap">
              <thead>
                 <tr className="bg-brand-gray/50 text-text-muted text-sm border-b border-border-main">
                    <th className="p-4 font-bold">التاريخ والوقت</th>
                    <th className="p-4 font-bold">المصدر</th>
                    <th className="p-4 font-bold">طريقة الدفع</th>
                    <th className="p-4 font-bold">الفرع</th>
                    <th className="p-4 font-bold">ملاحظات</th>
                    <th className="p-4 font-bold">المبلغ</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-border-main">
                 {revenues.length === 0 ? (
                    <tr>
                       <td colSpan={6} className="p-8 text-center text-text-muted font-bold">لا توجد إيرادات مسجلة حتى الآن</td>
                    </tr>
                 ) : (
                    revenues.map(rev => (
                       <tr key={rev.id} className="hover:bg-brand-gray/30 transition-colors">
                          <td className="p-4 text-sm font-bold text-text-muted">{new Date(rev.date).toLocaleString('ar-EG')}</td>
                          <td className="p-4 font-black text-text-main">{rev.source}</td>
                          <td className="p-4">
                             <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                                rev.paymentMethod === 'كاش' ? 'bg-orange-50 text-brand-orange' : 'bg-blue-50 text-blue-600'
                             }`}>
                                {rev.paymentMethod}
                             </span>
                          </td>
                          <td className="p-4 text-sm font-bold text-text-muted">{rev.branch}</td>
                          <td className="p-4 text-sm text-text-muted truncate max-w-xs">{rev.notes || '-'}</td>
                          <td className="p-4 font-black text-emerald-600 text-lg">+{rev.amount.toLocaleString()} <span className="text-xs text-text-muted font-normal">ج.م</span></td>
                       </tr>
                    ))
                 )}
              </tbody>
           </table>
        </div>
      </div>

      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden relative z-10 flex flex-col max-h-[90vh]">
               <div className="p-6 border-b border-border-main flex justify-between items-center bg-brand-gray/30">
                  <h3 className="text-xl font-black text-text-main flex items-center gap-2"><TrendingUp className="text-emerald-500" /> إضافة دخل جديد</h3>
                  <button type="button" onClick={() => setShowAddModal(false)} className="p-2 bg-white rounded-lg hover:text-red-500 hover:bg-red-50 transition-all"><X size={20} /></button>
               </div>
               
               <form onSubmit={handleAddRevenue} className="p-6 space-y-6 overflow-y-auto custom-scrollbar">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">المبلغ (ج.م) <span className="text-red-500">*</span></label>
                        <input required value={newRevenue.amount} onChange={e => setNewRevenue({...newRevenue, amount: e.target.value as any})} type="number" min="0" step="0.01" className="w-full bg-brand-gray px-4 py-3 rounded-xl font-black text-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-emerald-600" />
                     </div>
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">تاريخ ووقت العملية <span className="text-red-500">*</span></label>
                        <input required value={newRevenue.date} onChange={e => setNewRevenue({...newRevenue, date: e.target.value})} type="datetime-local" className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500" dir="ltr" />
                     </div>
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">المصدر <span className="text-red-500">*</span></label>
                        <select required value={newRevenue.source} onChange={e => setNewRevenue({...newRevenue, source: e.target.value})} className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500">
                           <option value="طلب مباشر">طلب مباشر (كاشير)</option>
                           <option value="توصيل ديليفري">توصيل ديليفري</option>
                           <option value="تطبيق أونلاين">تطبيق أونلاين</option>
                           <option value="مبيعات خارجية">مبيعات خارجية</option>
                           <option value="أخرى">أخرى</option>
                        </select>
                     </div>
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">طريقة الدفع <span className="text-red-500">*</span></label>
                        <select required value={newRevenue.paymentMethod} onChange={e => setNewRevenue({...newRevenue, paymentMethod: e.target.value})} className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500">
                           <option value="كاش">كاشنقدي (خزينة)</option>
                           <option value="فيزا">بطاقة فيزا/ماستر</option>
                           <option value="تحويل بنكي">تحويل بنكي</option>
                           <option value="محفظة إلكترونية">محفظة إلكترونية</option>
                        </select>
                     </div>
                     <div className="space-y-2 text-right md:col-span-2">
                        <label className="text-sm font-bold text-text-muted">عن طريق (الفرع)</label>
                        <input value={newRevenue.branch} onChange={e => setNewRevenue({...newRevenue, branch: e.target.value})} type="text" className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500" />
                     </div>
                     <div className="space-y-2 text-right md:col-span-2">
                        <label className="text-sm font-bold text-text-muted">ملاحظات إضافية (اختياري)</label>
                        <textarea value={newRevenue.notes} onChange={e => setNewRevenue({...newRevenue, notes: e.target.value})} className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none h-24" placeholder="اكتب أي ملاحظات هنا..."></textarea>
                     </div>
                  </div>
                  <div className="border-t border-border-main pt-6 flex gap-3">
                     <button type="submit" className="flex-1 bg-emerald-500 text-white py-4 rounded-xl font-black text-lg shadow-md hover:bg-emerald-600 transition-all">حفظ وإضافة الدخل</button>
                     <button type="button" onClick={() => setShowAddModal(false)} className="px-6 py-4 rounded-xl font-bold bg-brand-gray text-text-muted hover:bg-gray-200 transition-all">إلغاء</button>
                  </div>
               </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
