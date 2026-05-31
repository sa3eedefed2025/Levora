import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, TrendingDown, Search, X, Settings2 } from 'lucide-react';
import { FinancialTransaction, ExpenseCategory } from '../../../types';

interface ExpenseManagementProps {
  transactions: FinancialTransaction[];
  setTransactions: (t: FinancialTransaction[]) => void;
  categories: ExpenseCategory[];
  setCategories: (c: ExpenseCategory[]) => void;
  restaurantId: string;
}

export default function ExpenseManagement({ transactions, setTransactions, categories, setCategories, restaurantId }: ExpenseManagementProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newExpense, setNewExpense] = useState<Partial<FinancialTransaction>>({
    amount: 0,
    category: '',
    paymentMethod: 'كاش',
    notes: '',
    supplier: '',
    branch: 'الفرع الرئيسي',
    date: new Date().toISOString().slice(0, 16)
  });

  const expenses = transactions.filter(t => t.type === 'expense').sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpense.amount || newExpense.amount <= 0 || !newExpense.category) {
      alert("يرجى إكمال البيانات المطلوبة بشكل صحيح");
      return;
    }

    const transaction: FinancialTransaction = {
      id: Math.random().toString(36).substr(2, 9),
      restaurantId,
      type: 'expense',
      amount: Number(newExpense.amount),
      category: newExpense.category,
      supplier: newExpense.supplier || '',
      paymentMethod: newExpense.paymentMethod || 'كاش',
      notes: newExpense.notes || '',
      date: new Date(newExpense.date || new Date()).toISOString(),
      createdBy: 'مدير النظام',
      branch: newExpense.branch || 'الفرع الرئيسي'
    };

    setTransactions([...transactions, transaction]);
    setShowAddModal(false);
    setNewExpense({
      amount: 0, category: '', supplier: '', paymentMethod: 'كاش', notes: '', branch: 'الفرع الرئيسي', date: new Date().toISOString().slice(0, 16)
    });
  };

  const getCategoryColor = (catName: string) => categories.find(c => c.name === catName)?.color || '#64748b';

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-text-main flex items-center gap-2">
            <TrendingDown className="text-red-500" /> إدارة المصروفات
          </h2>
          <p className="text-text-muted mt-1 font-bold">تسجيل المصاريف، الفواتير والرواتب المشتريات</p>
        </div>
        <div className="flex gap-3">
           <button className="bg-white text-text-muted px-4 py-3 rounded-xl font-bold flex items-center gap-2 shadow-sm border border-border-main hover:bg-brand-gray transition-all">
             <Settings2 size={20} /> تصنيفات المصاريف
           </button>
           <button onClick={() => setShowAddModal(true)} className="bg-red-500 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-md shadow-red-500/20 hover:bg-red-600 transition-all">
             <Plus size={20} /> إضافة مصروف جديد
           </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-soft border border-border-main overflow-hidden">
        <div className="p-6 border-b border-border-main flex flex-col md:flex-row gap-4 justify-between items-center bg-brand-gray/30">
          <div className="relative w-full md:w-96">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted" size={20} />
            <input type="text" placeholder="بحث في المصروفات..." className="w-full bg-white border border-border-main pl-4 pr-12 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-red-500" />
          </div>
        </div>
        <div className="overflow-x-auto custom-scrollbar">
           <table className="w-full text-right whitespace-nowrap">
              <thead>
                 <tr className="bg-brand-gray/50 text-text-muted text-sm border-b border-border-main">
                    <th className="p-4 font-bold">التاريخ</th>
                    <th className="p-4 font-bold">التصنيف</th>
                    <th className="p-4 font-bold">المستفيد/المورد</th>
                    <th className="p-4 font-bold">طريقة الدفع</th>
                    <th className="p-4 font-bold">الفرع</th>
                    <th className="p-4 font-bold">ملاحظات</th>
                    <th className="p-4 font-bold">المبلغ</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-border-main">
                 {expenses.length === 0 ? (
                    <tr>
                       <td colSpan={7} className="p-8 text-center text-text-muted font-bold">لا توجد مصروفات مسجلة حتى الآن</td>
                    </tr>
                 ) : (
                    expenses.map(exp => (
                       <tr key={exp.id} className="hover:bg-brand-gray/30 transition-colors">
                          <td className="p-4 text-sm font-bold text-text-muted">{new Date(exp.date).toLocaleString('ar-EG')}</td>
                          <td className="p-4 font-black">
                             <span className="flex items-center gap-2">
                                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: getCategoryColor(exp.category) }}></span>
                                {exp.category}
                             </span>
                          </td>
                          <td className="p-4 text-sm font-bold text-text-main">{exp.supplier || '-'}</td>
                          <td className="p-4">
                             <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                                exp.paymentMethod === 'كاش' ? 'bg-orange-50 text-brand-orange' : 'bg-blue-50 text-blue-600'
                             }`}>
                                {exp.paymentMethod}
                             </span>
                          </td>
                          <td className="p-4 text-sm font-bold text-text-muted">{exp.branch}</td>
                          <td className="p-4 text-sm text-text-muted truncate max-w-xs">{exp.notes || '-'}</td>
                          <td className="p-4 font-black text-red-500 text-lg">-{exp.amount.toLocaleString()} <span className="text-xs text-text-muted font-normal">ج.م</span></td>
                       </tr>
                    ))
                 )}
              </tbody>
           </table>
        </div>
      </div>

      {/* Add Expense Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden relative z-10 flex flex-col max-h-[90vh]">
               <div className="p-6 border-b border-border-main flex justify-between items-center bg-brand-gray/30">
                  <h3 className="text-xl font-black text-text-main flex items-center gap-2"><TrendingDown className="text-red-500" /> تسجيل مصروف جديد</h3>
                  <button type="button" onClick={() => setShowAddModal(false)} className="p-2 bg-white rounded-lg hover:text-red-500 hover:bg-red-50 transition-all"><X size={20} /></button>
               </div>
               
               <form onSubmit={handleAddExpense} className="p-6 space-y-6 overflow-y-auto custom-scrollbar">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">المبلغ (ج.م) <span className="text-red-500">*</span></label>
                        <input required value={newExpense.amount} onChange={e => setNewExpense({...newExpense, amount: e.target.value as any})} type="number" min="0" step="0.01" className="w-full bg-brand-gray px-4 py-3 rounded-xl font-black text-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-red-600" />
                     </div>
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">تاريخ ووقت الفاتورة <span className="text-red-500">*</span></label>
                        <input required value={newExpense.date} onChange={e => setNewExpense({...newExpense, date: e.target.value})} type="datetime-local" className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-red-500" dir="ltr" />
                     </div>
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">تصنيف المصروف <span className="text-red-500">*</span></label>
                        <select required value={newExpense.category} onChange={e => setNewExpense({...newExpense, category: e.target.value})} className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-red-500">
                           <option value="">اختر التصنيف...</option>
                           {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                        </select>
                     </div>
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">المورد / المستفيد (اختياري)</label>
                        <input value={newExpense.supplier} onChange={e => setNewExpense({...newExpense, supplier: e.target.value})} type="text" placeholder="اسم الشركة أو الشخص..." className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-red-500" />
                     </div>
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">طريقة الدفع <span className="text-red-500">*</span></label>
                        <select required value={newExpense.paymentMethod} onChange={e => setNewExpense({...newExpense, paymentMethod: e.target.value})} className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-red-500">
                           <option value="كاش">كاشنقدي (من الخزينة)</option>
                           <option value="فيزا">بطاقة فيزا/ماستر</option>
                           <option value="تحويل بنكي">تحويل بنكي</option>
                        </select>
                     </div>
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">عن طريق (الفرع)</label>
                        <input value={newExpense.branch} onChange={e => setNewExpense({...newExpense, branch: e.target.value})} type="text" className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-red-500" />
                     </div>
                     <div className="space-y-2 text-right md:col-span-2">
                        <label className="text-sm font-bold text-text-muted">ملاحظات والتفاصيل</label>
                        <textarea value={newExpense.notes} onChange={e => setNewExpense({...newExpense, notes: e.target.value})} className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-red-500 resize-none h-24" placeholder="تفاصيل المصروف، رقم الفاتورة..."></textarea>
                     </div>
                  </div>
                  <div className="border-t border-border-main pt-6 flex gap-3">
                     <button type="submit" className="flex-1 bg-red-500 text-white py-4 rounded-xl font-black text-lg shadow-md hover:bg-red-600 transition-all">اعتماد المصروف</button>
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
