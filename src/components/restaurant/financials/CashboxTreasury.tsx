import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Wallet, Plus, ArrowDownToLine, ArrowUpFromLine, Search, X, ArrowRightLeft } from 'lucide-react';
import { FinancialTransaction, TreasuryTransaction } from '../../../types';

interface CashboxTreasuryProps {
  treasury: TreasuryTransaction[];
  setTreasury: (t: TreasuryTransaction[]) => void;
  transactions: FinancialTransaction[];
  restaurantId: string;
}

export default function CashboxTreasury({ treasury, setTreasury, transactions, restaurantId }: CashboxTreasuryProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTx, setNewTx] = useState<Partial<TreasuryTransaction>>({
    amount: 0,
    type: 'cash_in',
    notes: '',
    date: new Date().toISOString().slice(0, 16)
  });

  const handleAddTx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTx.amount || newTx.amount <= 0) return;

    const transaction: TreasuryTransaction = {
      id: Math.random().toString(36).substr(2, 9),
      restaurantId,
      type: newTx.type as 'cash_in' | 'cash_out',
      amount: Number(newTx.amount),
      notes: newTx.notes || '',
      date: new Date(newTx.date || new Date()).toISOString(),
      createdBy: 'مدير النظام',
    };

    setTreasury([transaction, ...treasury]);
    setShowAddModal(false);
    setNewTx({ amount: 0, type: 'cash_in', notes: '', date: new Date().toISOString().slice(0, 16) });
  };

  // Calculate actual current balance
  // Treasury modifications + Net Cash Financial Transactions
  const cashTransactions = transactions.filter(t => t.paymentMethod === 'كاش' || t.paymentMethod === 'كاشنقدي (خزينة)' || t.paymentMethod === 'كاشنقدي (من الخزينة)');
  
  const cashRevenue = cashTransactions.filter(t => t.type === 'revenue').reduce((a,b) => a + b.amount, 0);
  const cashExpense = cashTransactions.filter(t => t.type === 'expense').reduce((a,b) => a + b.amount, 0);
  
  const treasuryIn = treasury.filter(t => t.type === 'cash_in').reduce((a,b) => a + b.amount, 0);
  const treasuryOut = treasury.filter(t => t.type === 'cash_out').reduce((a,b) => a + b.amount, 0);

  const currentBalance = (cashRevenue + treasuryIn) - (cashExpense + treasuryOut);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6 max-w-7xl mx-auto">
      
      {/* Top Balance Card */}
      <div className="bg-[#1e1b4b] text-white p-8 rounded-3xl shadow-xl border border-indigo-900 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-orange opacity-40 blur-[100px] rounded-full pointer-events-none"></div>
        <div className="relative z-10 text-center md:text-right">
           <p className="text-indigo-200 font-bold mb-2 flex items-center justify-center md:justify-start gap-2">
             <Wallet size={20} /> الرصيد الحالي (الخزينة النقدية)
           </p>
           <h1 className="text-5xl md:text-6xl font-black">{currentBalance.toLocaleString()} <span className="text-2xl font-normal text-indigo-300">ج.م</span></h1>
        </div>
        <div className="relative z-10 flex gap-4 w-full md:w-auto">
           <button onClick={() => { setNewTx({ ...newTx, type: 'cash_in' }); setShowAddModal(true); }} className="flex-1 md:flex-none bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-4 rounded-2xl font-black flex items-center justify-center gap-2 transition-all">
             <ArrowDownToLine size={20} /> إيداع نقدية
           </button>
           <button onClick={() => { setNewTx({ ...newTx, type: 'cash_out' }); setShowAddModal(true); }} className="flex-1 md:flex-none bg-white text-[#1e1b4b] hover:bg-indigo-50 px-6 py-4 rounded-2xl font-black flex items-center justify-center gap-2 transition-all">
             <ArrowUpFromLine size={20} /> سحب / تصفية
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         {/* Cash Stats */}
         <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100 flex items-center justify-between">
            <div>
               <p className="text-sm font-bold text-emerald-800 mb-1">إجمالي المقبوضات (كاش)</p>
               <p className="text-2xl font-black text-emerald-600">{cashRevenue.toLocaleString()} ج.م</p>
            </div>
         </div>
         <div className="bg-red-50 p-6 rounded-3xl border border-red-100 flex items-center justify-between">
            <div>
               <p className="text-sm font-bold text-red-800 mb-1">إجمالي المدفوعات (كاش)</p>
               <p className="text-2xl font-black text-red-600">{cashExpense.toLocaleString()} ج.م</p>
            </div>
         </div>
      </div>

      <div className="bg-white rounded-3xl shadow-soft border border-border-main overflow-hidden">
        <div className="p-6 border-b border-border-main bg-brand-gray/30">
          <h3 className="font-bold text-text-main flex items-center gap-2"><ArrowRightLeft size={20} className="text-brand-orange" /> حركة الخزينة (إيداع وسحب مباشر)</h3>
        </div>
        <div className="overflow-x-auto custom-scrollbar">
           <table className="w-full text-right whitespace-nowrap">
              <thead>
                 <tr className="bg-brand-gray/50 text-text-muted text-sm border-b border-border-main">
                    <th className="p-4 font-bold">التاريخ</th>
                    <th className="p-4 font-bold">نوع الحركة</th>
                    <th className="p-4 font-bold">ملاحظات والتفاصيل</th>
                    <th className="p-4 font-bold">القيمة</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-border-main">
                 {treasury.length === 0 ? (
                    <tr>
                       <td colSpan={4} className="p-8 text-center text-text-muted font-bold">لا توجد حركات مباشرة على الخزينة</td>
                    </tr>
                 ) : (
                    treasury.map(tx => (
                       <tr key={tx.id} className="hover:bg-brand-gray/30 transition-colors">
                          <td className="p-4 text-sm font-bold text-text-muted">{new Date(tx.date).toLocaleString('ar-EG')}</td>
                          <td className="p-4">
                             <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                                tx.type === 'cash_in' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                             }`}>
                                {tx.type === 'cash_in' ? 'إيداع نقدية' : 'سحب نقدية'}
                             </span>
                          </td>
                          <td className="p-4 text-sm text-text-muted">{tx.notes || '-'}</td>
                          <td className={`p-4 font-black ${tx.type === 'cash_in' ? 'text-emerald-600' : 'text-red-500'} text-lg`}>
                             {tx.type === 'cash_in' ? '+' : '-'}{tx.amount.toLocaleString()} <span className="text-xs text-text-muted font-normal">ج.م</span>
                          </td>
                       </tr>
                    ))
                 )}
              </tbody>
           </table>
        </div>
      </div>

      {/* Add Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden relative z-10">
               <div className="p-6 border-b border-border-main flex justify-between items-center bg-brand-gray/30">
                  <h3 className="text-xl font-black text-text-main flex items-center gap-2">
                    {newTx.type === 'cash_in' ? <ArrowDownToLine className="text-emerald-500" /> : <ArrowUpFromLine className="text-red-500" />}
                    {newTx.type === 'cash_in' ? 'إيداع نقدي للخزينة' : 'سحب نقدي من الخزينة'}
                  </h3>
                  <button type="button" onClick={() => setShowAddModal(false)} className="p-2 bg-white rounded-lg hover:text-red-500 hover:bg-red-50 transition-all"><X size={20} /></button>
               </div>
               
               <form onSubmit={handleAddTx} className="p-6 space-y-6">
                  <div className="space-y-2 text-right">
                     <label className="text-sm font-bold text-text-muted">المبلغ (ج.م) <span className="text-red-500">*</span></label>
                     <input required value={newTx.amount} onChange={e => setNewTx({...newTx, amount: e.target.value as any})} type="number" min="0" step="0.01" className={`w-full bg-brand-gray px-4 py-3 rounded-xl font-black text-lg focus:outline-none focus:ring-2 ${newTx.type === 'cash_in' ? 'focus:ring-emerald-500 text-emerald-600' : 'focus:ring-red-500 text-red-600'}`} />
                  </div>
                  <div className="space-y-2 text-right">
                     <label className="text-sm font-bold text-text-muted">التاريخ والوقت <span className="text-red-500">*</span></label>
                     <input required value={newTx.date} onChange={e => setNewTx({...newTx, date: e.target.value})} type="datetime-local" className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500" dir="ltr" />
                  </div>
                  <div className="space-y-2 text-right">
                     <label className="text-sm font-bold text-text-muted">السبب / الملاحظات <span className="text-red-500">*</span></label>
                     <textarea required value={newTx.notes} onChange={e => setNewTx({...newTx, notes: e.target.value})} className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none h-24" placeholder="مثال: رصيد افتتاحي، توريد للبنك..."></textarea>
                  </div>
                  
                  <button type="submit" className={`w-full text-white py-4 rounded-xl font-black text-lg shadow-md transition-all ${newTx.type === 'cash_in' ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-red-500 hover:bg-red-600'}`}>
                    سجل الحركة
                  </button>
               </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
