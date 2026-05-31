import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Calendar, Filter, PieChart as PieChartIcon, TrendingUp, HelpCircle } from 'lucide-react';
import { FinancialTransaction, ExpenseCategory } from '../../../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

interface FinancialReportsProps {
  transactions: FinancialTransaction[];
  categories: ExpenseCategory[];
}

export default function FinancialReports({ transactions, categories }: FinancialReportsProps) {
  const [reportType, setReportType] = useState<'profit_loss' | 'expense_breakdown' | 'revenue_sources'>('profit_loss');
  const [period, setPeriod] = useState<'today' | 'this_month' | 'last_month' | 'all'>('this_month');

  const filteredTransactions = useMemo(() => {
    const today = new Date();
    return transactions.filter(t => {
      const d = new Date(t.date);
      if (period === 'today') return d.toDateString() === today.toDateString();
      if (period === 'this_month') return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
      if (period === 'last_month') {
        const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        return d.getMonth() === lastMonth.getMonth() && d.getFullYear() === lastMonth.getFullYear();
      }
      return true;
    });
  }, [transactions, period]);

  const { totalRevenue, totalExpense, profit } = useMemo(() => {
    let rev = 0; let exp = 0;
    filteredTransactions.forEach(t => {
      if (t.type === 'revenue') rev += t.amount;
      else exp += t.amount;
    });
    return { totalRevenue: rev, totalExpense: exp, profit: rev - exp };
  }, [filteredTransactions]);

  const expenseBreakdownData = useMemo(() => {
    const data: Record<string, number> = {};
    filteredTransactions.filter(t => t.type === 'expense').forEach(t => {
      const categoryName = categories.find(c => c.id === t.category)?.name || t.category;
      data[categoryName] = (data[categoryName] || 0) + t.amount;
    });
    return Object.entries(data).map(([name, value]) => ({ name, value }));
  }, [filteredTransactions, categories]);

  const revenueSourceData = useMemo(() => {
    const data: Record<string, number> = {};
    filteredTransactions.filter(t => t.type === 'revenue').forEach(t => {
      data[t.source || 'صالة المطعم'] = (data[t.source || 'صالة المطعم'] || 0) + t.amount;
    });
    return Object.entries(data).map(([name, value]) => ({ name, value }));
  }, [filteredTransactions]);

  // Dynamic grouping for the chronological report
  const profitLossChartData = useMemo(() => {
    const groups: Record<string, { name: string; timestamp: number; الإيرادات: number; المصروفات: number }> = {};
    
    filteredTransactions.forEach(t => {
      if (!t.date) return;
      const d = new Date(t.date);
      let groupKey = '';
      let displayName = '';
      
      const monthNamesAr = [
        'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
        'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
      ];

      if (period === 'today') {
        const hour = d.getHours();
        groupKey = `${hour}:00`;
        displayName = `${hour}:00`;
      } else if (period === 'this_month' || period === 'last_month') {
        const day = d.getDate();
        groupKey = `${day}-${d.getMonth() + 1}`;
        displayName = `${day} ${monthNamesAr[d.getMonth()]}`;
      } else {
        groupKey = `${d.getFullYear()}-${d.getMonth()}`;
        displayName = `${monthNamesAr[d.getMonth()]} ${d.getFullYear()}`;
      }
      
      if (!groups[groupKey]) {
        groups[groupKey] = {
          name: displayName,
          timestamp: d.getTime(),
          الإيرادات: 0,
          المصروفات: 0
        };
      }
      
      if (t.type === 'revenue') {
        groups[groupKey].الإيرادات += t.amount;
      } else {
        groups[groupKey].المصروفات += t.amount;
      }
    });
    
    const sortedList = Object.values(groups).sort((a, b) => a.timestamp - b.timestamp);
    
    if (sortedList.length === 0) {
      return [{ name: 'الأداء المالي', timestamp: Date.now(), الإيرادات: totalRevenue, المصروفات: totalExpense }];
    }
    
    return sortedList;
  }, [filteredTransactions, period, totalRevenue, totalExpense]);

  const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#64748b'];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 shadow-2xl text-right max-w-sm backdrop-blur-md">
          <p className="text-xs font-black text-slate-400 mb-2.5 font-sans leading-none">{label}</p>
          <div className="space-y-2">
            {payload.map((item: any, index: number) => (
              <div key={index} className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.fill || item.color }} />
                  <span className="text-xs font-bold text-slate-200 font-sans">{item.name}</span>
                </div>
                <span className="text-sm font-black text-white font-mono">
                  {Number(item.value).toLocaleString()} ج.م
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6 max-w-7xl mx-auto">
      
      {/* Search & Filter Header card */}
      <div className="bg-white p-6 rounded-3xl shadow-soft border border-border-main flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-auto">
            <select 
              value={reportType} 
              onChange={e => setReportType(e.target.value as any)} 
              className="bg-brand-gray border border-border-main rounded-xl pl-10 pr-4 py-3 font-bold text-sm text-text-main focus:outline-none focus:ring-2 focus:ring-brand-orange w-full transition-all cursor-pointer appearance-none animate-none"
            >
              <option value="profit_loss">📈 ملخص الأرباح والخسائر والآداء</option>
              <option value="expense_breakdown">📊 تحليل وتوزيع المصروفات</option>
              <option value="revenue_sources">💳 تحليل مصادر الدخل والإيرادات</option>
            </select>
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted">
              <Filter size={16} />
            </div>
          </div>

          <div className="relative w-full sm:w-auto">
            <select 
              value={period} 
              onChange={e => setPeriod(e.target.value as any)} 
              className="bg-brand-gray border border-border-main rounded-xl pl-10 pr-4 py-3 font-bold text-sm text-text-main focus:outline-none focus:ring-2 focus:ring-brand-orange w-full transition-all cursor-pointer appearance-none animate-none"
            >
              <option value="today">🕒 اليوم</option>
              <option value="this_month">📅 الشهر الحالي</option>
              <option value="last_month">📅 الشهر الماضي</option>
              <option value="all">♾️ كل الأوقات</option>
            </select>
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted">
              <Calendar size={16} />
            </div>
          </div>
        </div>
        
        <button className="bg-orange-50 hover:bg-orange-100 text-brand-orange px-6 py-3.5 rounded-xl font-bold flex items-center gap-2.5 transition-all w-full md:w-auto justify-center active:scale-95 shadow-sm">
           <FileText size={18} /> <span className="text-sm">تنزيل التقرير المالي</span>
        </button>
      </div>

      {/* KPI Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-white p-6 rounded-3xl shadow-soft border border-border-main flex justify-between items-center relative overflow-hidden transition-all hover:scale-[1.01] hover:shadow-md">
            <div>
               <p className="text-xs font-bold text-text-muted mb-1.5 uppercase tracking-wider">إجمالي الإيرادات المبيعات</p>
               <p className="text-3xl font-black text-emerald-600 font-mono">{totalRevenue.toLocaleString()} <span className="text-xs font-bold">ج.م</span></p>
            </div>
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center font-black">
               <TrendingUp size={22} />
            </div>
         </div>
         
         <div className="bg-white p-6 rounded-3xl shadow-soft border border-border-main flex justify-between items-center relative overflow-hidden transition-all hover:scale-[1.01] hover:shadow-md">
            <div>
               <p className="text-xs font-bold text-text-muted mb-1.5 uppercase tracking-wider">إجمالي التكاليف والمصروفات</p>
               <p className="text-3xl font-black text-red-500 font-mono">{totalExpense.toLocaleString()} <span className="text-xs font-bold">ج.م</span></p>
            </div>
            <div className="w-12 h-12 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center font-black">
               <TrendingUp size={22} className="rotate-180" />
            </div>
         </div>
         
         <div className={`p-6 rounded-3xl shadow-soft border transition-all hover:scale-[1.01] hover:shadow-md flex justify-between items-center relative overflow-hidden ${profit >= 0 ? 'border-brand-orange/30 bg-orange-50/10' : 'border-red-200 bg-red-50/15'}`}>
            <div>
               <p className="text-xs font-bold text-text-muted mb-1.5 uppercase tracking-wider">صافي ربح الفترة المحدد</p>
               <p className={`text-3xl font-black font-mono ${profit >= 0 ? 'text-brand-orange' : 'text-red-600'}`}>
                  {profit >= 0 ? '+' : ''}{profit.toLocaleString()} <span className="text-xs font-bold">ج.م</span>
               </p>
            </div>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black ${profit >= 0 ? 'bg-orange-100/50 text-brand-orange' : 'bg-red-100 text-red-600'}`}>
               📈
            </div>
         </div>
      </div>

      {/* Main performance dynamic chart card */}
      <div className="bg-white p-8 rounded-3xl shadow-soft border border-border-main">
         <h3 className="text-md font-black text-text-main mb-8 flex items-center justify-between border-b border-border-main pb-4">
            <span className="flex items-center gap-2.5">
               <PieChartIcon size={20} className="text-brand-orange" />
               {reportType === 'profit_loss' && 'نظرة عامة على الأداء والمكاسب'}
               {reportType === 'expense_breakdown' && 'توزيع المصروفات والتكاليف الأساسية'}
               {reportType === 'revenue_sources' && 'توزيع مصادر الدخل والمبيعات'}
            </span>
            <span className="text-xs font-bold text-text-muted bg-brand-gray px-3 py-1 rounded-full">
              {period === 'today' ? 'تسلسل ساعي' : period === 'this_month' ? 'التحليل اليومي للشهر' : period === 'last_month' ? 'التحليل اليومي للشهر الفائت' : 'التحليل السنوي بدقة الشهور'}
            </span>
         </h3>

         <div className="h-80 w-full" dir="ltr">
            {reportType === 'expense_breakdown' && (
               expenseBreakdownData.length > 0 ? (
                 <ResponsiveContainer width="100%" height="100%">
                   <PieChart>
                     <Pie 
                       data={expenseBreakdownData} 
                       cx="50%" 
                       cy="50%" 
                       innerRadius={70} 
                       outerRadius={105} 
                       paddingAngle={4} 
                       dataKey="value"
                     >
                       {expenseBreakdownData.map((entry, index) => (
                         <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} className="focus:outline-none" />
                       ))}
                     </Pie>
                     <Tooltip content={<CustomTooltip />} />
                     <Legend 
                       verticalAlign="bottom" 
                       height={36} 
                       iconType="circle" 
                       formatter={(value) => <span className="text-xs font-bold text-slate-700 font-sans px-2">{value}</span>}
                     />
                   </PieChart>
                 </ResponsiveContainer>
               ) : (
                 <div className="h-full flex flex-col items-center justify-center text-center p-6">
                   <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mb-3">
                     <HelpCircle size={32} strokeWidth={1.5} />
                   </div>
                   <p className="text-sm font-extrabold text-neutral-800">لا توجد مصروفات مسجلة</p>
                   <p className="text-xs font-bold text-neutral-400 mt-1">البيانات الخاصة بالمصروفات خلال الفترة المحددة فارغة</p>
                 </div>
               )
            )}

            {reportType === 'revenue_sources' && (
               revenueSourceData.length > 0 ? (
                 <ResponsiveContainer width="100%" height="100%">
                   <PieChart>
                     <Pie 
                       data={revenueSourceData} 
                       cx="50%" 
                       cy="50%" 
                       innerRadius={70} 
                       outerRadius={105} 
                       paddingAngle={4} 
                       dataKey="value"
                     >
                       {revenueSourceData.map((entry, index) => (
                         <Cell key={`cell-${index}`} fill={['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899'][index % 5]} className="focus:outline-none" />
                       ))}
                     </Pie>
                     <Tooltip content={<CustomTooltip />} />
                     <Legend 
                       verticalAlign="bottom" 
                       height={36} 
                       iconType="circle" 
                       formatter={(value) => <span className="text-xs font-bold text-slate-700 font-sans px-2">{value}</span>}
                     />
                   </PieChart>
                 </ResponsiveContainer>
               ) : (
                 <div className="h-full flex flex-col items-center justify-center text-center p-6">
                   <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mb-3">
                     <HelpCircle size={32} strokeWidth={1.5} />
                   </div>
                   <p className="text-sm font-extrabold text-neutral-800">لا توجد إيرادات مسجلة</p>
                   <p className="text-xs font-bold text-neutral-400 mt-1">المبيعات ومصادر الدخل خلال الفترة المحددة فارغة تماماً</p>
                 </div>
               )
            )}

            {reportType === 'profit_loss' && (
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart 
                   data={profitLossChartData}
                   margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                 >
                   <defs>
                     <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                       <stop offset="5%" stopColor="#10b981" stopOpacity={0.95}/>
                       <stop offset="95%" stopColor="#059669" stopOpacity={0.8}/>
                     </linearGradient>
                     <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                       <stop offset="5%" stopColor="#ef4444" stopOpacity={0.95}/>
                       <stop offset="95%" stopColor="#dc2626" stopOpacity={0.8}/>
                     </linearGradient>
                   </defs>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                   <XAxis 
                     dataKey="name" 
                     tickLine={false} 
                     axisLine={false}
                     tick={{ fill: '#64748b', fontSize: 11, fontWeight: 'bold' }} 
                   />
                   <YAxis 
                     tickLine={false} 
                     axisLine={false} 
                     tickFormatter={(v) => `${v}`}
                     tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'medium' }}
                   />
                   <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(241, 245, 249, 0.5)' }} />
                   <Legend 
                     verticalAlign="bottom" 
                     height={36} 
                     iconType="circle"
                     formatter={(value) => <span className="text-xs font-extrabold text-slate-705 px-2">{value}</span>}
                   />
                   <Bar 
                     dataKey="الإيرادات" 
                     fill="url(#colorRevenue)" 
                     radius={[6, 6, 0, 0]} 
                     maxBarSize={45} 
                     className="transition-all"
                   />
                   <Bar 
                     dataKey="المصروفات" 
                     fill="url(#colorExpense)" 
                     radius={[6, 6, 0, 0]} 
                     maxBarSize={45} 
                     className="transition-all"
                   />
                 </BarChart>
               </ResponsiveContainer>
            )}
         </div>
      </div>
    </motion.div>
  );
}
