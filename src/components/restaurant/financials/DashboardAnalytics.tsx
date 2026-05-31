import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { TrendingUp, TrendingDown, Wallet, DollarSign, ArrowDownRight, ArrowUpRight, Activity } from 'lucide-react';
import { FinancialTransaction, ExpenseCategory, TreasuryTransaction } from '../../../types';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, Cell, PieChart, Pie } from 'recharts';

interface DashboardAnalyticsProps {
  transactions: FinancialTransaction[];
  categories: ExpenseCategory[];
  treasury: TreasuryTransaction[];
}

export default function DashboardAnalytics({ transactions, categories, treasury }: DashboardAnalyticsProps) {
  
  const today = new Date().toISOString().split('T')[0];
  
  const stats = useMemo(() => {
    let todayRev = 0;
    let todayExp = 0;
    let monthRev = 0;
    let monthExp = 0;

    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    transactions.forEach(t => {
      const tDate = new Date(t.date);
      const isToday = tDate.toISOString().split('T')[0] === today;
      const isThisMonth = tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear;

      if (t.type === 'revenue') {
        if (isToday) todayRev += t.amount;
        if (isThisMonth) monthRev += t.amount;
      } else {
        if (isToday) todayExp += t.amount;
        if (isThisMonth) monthExp += t.amount;
      }
    });

    const treasuryBalance = treasury.reduce((acc, curr) => curr.type === 'cash_in' ? acc + curr.amount : acc - curr.amount, 0);
    const netTransactions = transactions.reduce((acc, curr) => curr.type === 'revenue' ? acc + curr.amount : acc - curr.amount, 0);

    return {
      todayRev,
      todayExp,
      todayProfit: todayRev - todayExp,
      monthRev,
      monthExp,
      monthProfit: monthRev - monthExp,
      currentBalance: treasuryBalance + netTransactions
    };
  }, [transactions, treasury, today]);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6 max-w-7xl mx-auto">
      
      {/* Top Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-soft border border-border-main flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-500 flex items-center justify-center">
              <TrendingUp size={28} />
            </div>
            <span className="flex items-center gap-1 text-sm font-bold text-emerald-500 bg-emerald-50 px-2 py-1 rounded-lg">
              <ArrowUpRight size={16} /> اليوم
            </span>
          </div>
          <div>
            <p className="text-sm font-bold text-text-muted mb-1">إيرادات اليوم</p>
            <p className="text-3xl font-black text-text-main">{stats.todayRev.toLocaleString()} <span className="text-sm font-normal text-text-muted">ج.م</span></p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-soft border border-border-main flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-4">
            <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center">
              <TrendingDown size={28} />
            </div>
            <span className="flex items-center gap-1 text-sm font-bold text-red-500 bg-red-50 px-2 py-1 rounded-lg">
              <ArrowDownRight size={16} /> اليوم
            </span>
          </div>
          <div>
            <p className="text-sm font-bold text-text-muted mb-1">مصروفات اليوم</p>
            <p className="text-3xl font-black text-text-main">{stats.todayExp.toLocaleString()} <span className="text-sm font-normal text-text-muted">ج.م</span></p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-soft border border-border-main flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center">
              <Activity size={28} />
            </div>
            <span className="flex items-center gap-1 text-sm font-bold text-indigo-500 bg-indigo-50 px-2 py-1 rounded-lg">
              صافي اليوم
            </span>
          </div>
          <div>
            <p className="text-sm font-bold text-text-muted mb-1">أرباح اليوم</p>
            <p className={`text-3xl font-black ${stats.todayProfit >= 0 ? 'text-indigo-600' : 'text-red-500'}`}>
              {stats.todayProfit > 0 ? '+' : ''}{stats.todayProfit.toLocaleString()} <span className="text-sm font-normal text-text-muted">ج.م</span>
            </p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-soft border border-border-main flex flex-col justify-between border-b-4 border-b-brand-orange hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-4">
            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-brand-orange flex items-center justify-center">
              <Wallet size={28} />
            </div>
            <span className="flex items-center gap-1 text-sm font-bold text-text-muted bg-brand-gray px-2 py-1 rounded-lg">
              الكاش متاح
            </span>
          </div>
          <div>
             <p className="text-sm font-bold text-text-muted mb-1">سيولة الخزينة المتوقعة</p>
             <p className="text-3xl font-black text-text-main">{stats.currentBalance.toLocaleString()} <span className="text-sm font-normal text-text-muted">ج.م</span></p>
          </div>
        </div>
      </div>

    </motion.div>
  );
}
