import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileDown, Calendar, AlertCircle, X, CheckCircle2 } from 'lucide-react';
import { FinancialTransaction, TreasuryTransaction } from '../../../types';

interface DailyClosingProps {
  transactions: FinancialTransaction[];
  treasury: TreasuryTransaction[];
  restaurantId: string;
}

export default function DailyClosing({ transactions, treasury, restaurantId }: DailyClosingProps) {
  const [closingDate, setClosingDate] = useState(new Date().toISOString().split('T')[0]);
  const [showConfirm, setShowConfirm] = useState(false);

  // Daily Stats Calculation
  const dailyTransactions = transactions.filter(t => t.date.startsWith(closingDate));
  
  const dailyRevenue = dailyTransactions.filter(t => t.type === 'revenue').reduce((a,b) => a + b.amount, 0);
  const dailyExpense = dailyTransactions.filter(t => t.type === 'expense').reduce((a,b) => a + b.amount, 0);
  const dailyProfit = dailyRevenue - dailyExpense;

  const handleCloseDay = () => {
    // In a real system, this would write to a daily_closing table and freeze edits for the day
    alert(`تم الإغلاق اليومي لتاريخ ${closingDate} بنجاح وحفظ التقرير.`);
    setShowConfirm(false);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6 max-w-4xl mx-auto">
      
      <div className="bg-white p-8 rounded-3xl shadow-soft border border-border-main text-center">
         <h2 className="text-2xl font-black text-text-main mb-2">إغلاق وتصفية اليوميات (تقفيل الشيفت/اليوم)</h2>
         <p className="text-text-muted font-bold mb-8">قم بمراجعة ملخص الحركات المالية قبل اعتماد الإغلاق</p>

         <div className="inline-flex items-center bg-brand-gray rounded-2xl p-2 mb-8 border border-border-main">
            <span className="px-4 font-bold text-text-muted">تاريخ التقفيل:</span>
            <input 
              type="date" 
              value={closingDate}
              onChange={(e) => setClosingDate(e.target.value)}
              className="bg-white px-4 py-2 rounded-xl font-bold border border-border-main focus:outline-none focus:ring-2 focus:ring-brand-orange"
            />
         </div>

         <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-right mb-8">
            <div className="bg-emerald-50 rounded-2xl p-6 border border-emerald-100">
               <p className="text-emerald-800 font-bold mb-2 text-sm">إجمالي إيرادات اليوم</p>
               <p className="text-3xl font-black text-emerald-600">{dailyRevenue.toLocaleString()} <span className="text-sm font-normal">ج.م</span></p>
            </div>
            <div className="bg-red-50 rounded-2xl p-6 border border-red-100">
               <p className="text-red-800 font-bold mb-2 text-sm">إجمالي مصروفات اليوم</p>
               <p className="text-3xl font-black text-red-600">{dailyExpense.toLocaleString()} <span className="text-sm font-normal">ج.م</span></p>
            </div>
            <div className={`rounded-2xl p-6 border ${dailyProfit >= 0 ? 'bg-indigo-50 border-indigo-100' : 'bg-orange-50 border-orange-100'}`}>
               <p className={`${dailyProfit >= 0 ? 'text-indigo-800' : 'text-orange-800'} font-bold mb-2 text-sm`}>صافي نتيجة اليوم</p>
               <p className={`text-3xl font-black ${dailyProfit >= 0 ? 'text-indigo-600' : 'text-orange-600'}`}>{dailyProfit.toLocaleString()} <span className="text-sm font-normal">ج.م</span></p>
            </div>
         </div>

         <div className="bg-brand-gray/30 rounded-2xl p-6 border border-border-main text-right mb-8">
            <h3 className="font-bold text-text-main mb-4 flex items-center gap-2"><AlertCircle size={18} className="text-brand-orange" /> ملاحظات هامة قبل الإغلاق:</h3>
            <ul className="list-disc list-inside space-y-2 text-sm text-text-muted font-bold">
               <li>تأكد من تسجيل جميع المصروفات النثرية لليوم.</li>
               <li>راجع مطابقة النقدية الفعلية (الكاش) في درج الكاشير مع صافي اليوم.</li>
               <li>بعد الاعتماد، سيتم ترحيل الأرصدة إلى اليوم التالي ولن تتمكن من تعديل فواتير هذا اليوم.</li>
            </ul>
         </div>

         <button onClick={() => setShowConfirm(true)} className="bg-[#1e1b4b] text-white px-12 py-4 rounded-xl font-black text-lg hover:bg-indigo-900 transition-all shadow-md">
            مراجعة واعتماد الإغلاق اليومي
         </button>
      </div>

      <AnimatePresence>
         {showConfirm && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
               <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowConfirm(false)} />
               <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md relative z-10 text-center">
                  <div className="w-20 h-20 bg-orange-100 text-brand-orange rounded-full flex items-center justify-center mx-auto mb-6">
                     <AlertCircle size={40} />
                  </div>
                  <h3 className="text-2xl font-black text-text-main mb-4">تأكيد الإغلاق</h3>
                  <p className="text-text-muted font-bold mb-8 leading-relaxed">
                     هل أنت متأكد من مراجعة نقدية اليوم وتطابقها؟
                     بمجرد الإغلاق سيتم تسجيل حركة الترحيل لليوم التالي.
                  </p>
                  <div className="flex gap-4">
                     <button onClick={handleCloseDay} className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-4 rounded-xl font-black flex justify-center items-center gap-2 transition-all">
                        <CheckCircle2 size={20} /> تأكيد الإغلاق
                     </button>
                     <button onClick={() => setShowConfirm(false)} className="flex-1 bg-brand-gray hover:bg-gray-200 text-text-muted py-4 rounded-xl font-bold transition-all">
                        الغاء
                     </button>
                  </div>
               </motion.div>
            </div>
         )}
      </AnimatePresence>
    </motion.div>
  );
}
