import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Building2, TrendingUp, TrendingDown, Wallet,
  PieChart, FileText, Activity, AlertCircle, Plus, PlusCircle, MinusCircle, User, ArrowRightLeft, CreditCard
} from 'lucide-react';
import { FinancialTransaction, ExpenseCategory, TreasuryTransaction } from '../../../types';
import DashboardAnalytics from './DashboardAnalytics';
import RevenueManagement from './RevenueManagement';
import ExpenseManagement from './ExpenseManagement';
import CashboxTreasury from './CashboxTreasury';
import FinancialReports from './FinancialReports';

import DailyClosing from './DailyClosing';

interface FinancialSystemProps {
  restaurantId: string;
}

export default function FinancialSystem({ restaurantId }: FinancialSystemProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'revenue' | 'expenses' | 'treasury' | 'reports' | 'closing'>('dashboard');

  // Load state
  const [transactions, setTransactions] = useState<FinancialTransaction[]>(() => {
    const saved = localStorage.getItem('restoflow_financial_transactions');
    return saved ? JSON.parse(saved) : [];
  });

  const [categories, setCategories] = useState<ExpenseCategory[]>(() => {
    const saved = localStorage.getItem('restoflow_expense_categories');
    if (saved) return JSON.parse(saved);
    
    // Default categories
    return [
      { id: '1', restaurantId, name: 'الرواتب', color: '#3b82f6' },
      { id: '2', restaurantId, name: 'الإيجار', color: '#ec4899' },
      { id: '3', restaurantId, name: 'الكهرباء والمرافق', color: '#eab308' },
      { id: '4', restaurantId, name: 'المشتريات', color: '#22c55e' },
      { id: '5', restaurantId, name: 'الصيانة', color: '#f97316' },
      { id: '6', restaurantId, name: 'التسويق', color: '#8b5cf6' },
      { id: '7', restaurantId, name: 'النقليات', color: '#06b6d4' },
      { id: '8', restaurantId, name: 'أخرى', color: '#64748b' }
    ];
  });

  const [treasury, setTreasury] = useState<TreasuryTransaction[]>(() => {
    const saved = localStorage.getItem('restoflow_treasury_transactions');
    return saved ? JSON.parse(saved) : [];
  });

  // Save changes to local storage
  useEffect(() => {
    localStorage.setItem('restoflow_financial_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('restoflow_expense_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('restoflow_treasury_transactions', JSON.stringify(treasury));
  }, [treasury]);

  // Listen for real-time updates to financial transactions from checkout flows
  useEffect(() => {
    const handleUpdate = () => {
      const saved = localStorage.getItem('restoflow_financial_transactions');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setTransactions(parsed);
        } catch (e) {
          console.error("Failed to sync financial transactions:", e);
        }
      }
    };

    window.addEventListener('storage', handleUpdate);
    window.addEventListener('financial-transactions-updated', handleUpdate);
    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('financial-transactions-updated', handleUpdate);
    };
  }, []);


  return (
    <div className="flex flex-col h-full bg-brand-gray" dir="rtl">
      {/* Header Tabs */}
      <header className="bg-white p-6 border-b border-border-main flex gap-4 overflow-x-auto custom-scrollbar shadow-sm z-10 shrink-0">
        {[
          { id: 'dashboard', name: 'اللوحة المالية', icon: Activity },
          { id: 'revenue', name: 'الإيرادات', icon: TrendingUp },
          { id: 'expenses', name: 'المصروفات', icon: TrendingDown },
          { id: 'treasury', name: 'الخزينة (الصندوق)', icon: Wallet },
          { id: 'reports', name: 'التقارير المالية', icon: PieChart },
          { id: 'closing', name: 'تقفيل اليوم', icon: FileText },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold whitespace-nowrap transition-all ${
              activeTab === tab.id 
                ? 'bg-[#1e1b4b] text-white shadow-md shadow-indigo-900/20' 
                : 'bg-brand-gray text-text-muted hover:bg-brand-gray/80 hover:text-text-main'
            }`}
          >
            <tab.icon size={20} />
            {tab.name}
          </button>
        ))}
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 custom-scrollbar">
        <AnimatePresence mode="wait">
          
          {activeTab === 'dashboard' && (
            <DashboardAnalytics 
              key="dashboard"
              transactions={transactions} 
              categories={categories} 
              treasury={treasury}
            />
          )}

          {activeTab === 'revenue' && (
            <RevenueManagement 
              key="revenue"
              transactions={transactions} 
              setTransactions={setTransactions} 
              restaurantId={restaurantId}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpenseManagement 
              key="expenses"
              transactions={transactions} 
              setTransactions={setTransactions} 
              categories={categories} 
              setCategories={setCategories}
              restaurantId={restaurantId}
            />
          )}

          {activeTab === 'treasury' && (
            <CashboxTreasury 
              key="treasury"
              treasury={treasury} 
              setTreasury={setTreasury} 
              transactions={transactions}
              restaurantId={restaurantId}
            />
          )}

          {activeTab === 'reports' && (
            <FinancialReports 
              key="reports"
              transactions={transactions} 
              categories={categories} 
            />
          )}

          {activeTab === 'closing' && (
            <DailyClosing 
              key="closing"
              transactions={transactions} 
              treasury={treasury}
              restaurantId={restaurantId}
            />
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
