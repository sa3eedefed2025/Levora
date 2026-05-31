import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  ShoppingBag, TrendingDown, Package, Clock, CheckCircle2, 
  Trash2, Pencil, Plus, UserPlus, X, Settings as SettingsIcon, Sparkles,
  Users as StaffIcon, RefreshCw, Monitor, User, Phone, Briefcase, CalendarX, DollarSign, Percent, FileText,
  Eye, EyeOff, Palette, Grid, List, AlertTriangle, Check, HelpCircle
} from 'lucide-react';
import { 
  collection, query, onSnapshot, doc, getDoc, updateDoc, 
  getDocs, getDocFromCache, getDocsFromCache,
  setDoc, deleteDoc, orderBy, limit, where 
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import Sidebar from '../../components/Sidebar';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { useLocation } from 'react-router-dom';
import { safeStorageGet } from '../../lib/storage';
import { Suspense, lazy } from 'react';
import { safeText } from '../../lib/render';
import { 
  Restaurant, 
  Order, 
  Product, 
  Category, 
  Staff 
} from '../../types';

// Heavy Components Lazy Loading
const TableQRGenerator = lazy(() => import('../../components/restaurant/TableQRGenerator'));
const OfferManager = lazy(() => import('../../components/restaurant/OfferManager'));
const MenuBuilder = lazy(() => import('../../components/menu-builder/MenuBuilder'));
const POSSystem = lazy(() => import('../../components/restaurant/POSSystem'));
const CustomerChatHub = lazy(() => import('../../components/restaurant/CustomerChatHub'));
const AIAssistantChat = lazy(() => import('../../components/restaurant/AIAssistantChat'));
const NetworkCenter = lazy(() => import('../../components/restaurant/NetworkCenter'));
const InventorySystem = lazy(() => import('../../components/restaurant/inventory/InventorySystem'));
const FinancialSystem = lazy(() => import('../../components/restaurant/financials/FinancialSystem'));
const StaffSystem = lazy(() => import('../../components/restaurant/staff/StaffSystem'));

// Mock data (replace with actual logic if needed)
const data = [
  { name: 'Mon', revenue: 4000 },
  { name: 'Tue', revenue: 3000 },
  { name: 'Wed', revenue: 2000 },
  { name: 'Thu', revenue: 2780 },
  { name: 'Fri', revenue: 1890 },
  { name: 'Sat', revenue: 2390 },
  { name: 'Sun', revenue: 3490 },
];

const SafeChartWrapper = ({ children, height }: { children: React.ReactNode, height: number }) => {
  return <div style={{ height }}>{children}</div>;
};

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(_: Error): ErrorBoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="p-10 text-center text-red-500 font-bold bg-white rounded-3xl shadow-sm border border-red-100 m-8">
          💥 حصل خطأ في هذا الجزء من الصفحة
          <button 
            onClick={() => window.location.reload()}
            className="mt-4 block mx-auto px-4 py-2 bg-red-50 text-red-600 rounded-xl text-xs"
          >
            إعادة تحميل
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function RestoDashboard() {
  const { t, i18n } = useTranslation();
  const { profile, logout } = useAuth();
  const location = useLocation();
  const restaurantId = typeof profile?.restaurantId === 'string' ? profile.restaurantId : null;

  const [restaurant, setRestaurant] = useState<any>(() => safeStorageGet(`resto_${restaurantId}`, null));
  const [orders, setOrders] = useState<Order[]>(() => safeStorageGet(`orders_${restaurantId}`, [], Array.isArray));
  const [posOrders, setPosOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>(() => safeStorageGet(`products_${restaurantId}`, [], Array.isArray));
  const [categories, setCategories] = useState<Category[]>(() => safeStorageGet(`categories_${restaurantId}`, [], Array.isArray));
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: '',
    category: '',
    image: ''
  });
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);

  useEffect(() => {
    if (!restaurantId) return;

    const qSub = query(collection(db, 'subscriptions'), where('restaurantId', '==', restaurantId));
    const unsubSub = onSnapshot(qSub, (snap) => {
      let expired = false;
      const now = new Date();
      snap.forEach((docSnap) => {
        const subData = docSnap.data();
        if (subData.status === 'Expired') {
          expired = true;
        } else if (subData.expiryDate) {
          const expiryDate = subData.expiryDate.toDate?.() || new Date(subData.expiryDate.seconds * 1000);
          if (expiryDate < now) {
            expired = true;
          }
        }
      });
      setIsBlocked(expired);
    }, (err) => {
      console.warn("Error listening to subscription status:", err);
    });

    return () => {
      unsubSub();
    };
  }, [restaurantId]);
  
  const [loadingStates, setLoadingStates] = useState({
    resto: true,
    orders: true,
    products: true,
    categories: true,
    logout: false
  });
  
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  // Cache updates helper
  const updateCache = (key: string, data: any) => {
    if (restaurantId && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(`${key}_${restaurantId}`, JSON.stringify(data));
      } catch (e) {
        console.warn(`Failed to update cache for ${key}:`, e);
      }
    }
  };

  const clearCache = () => {
    if (typeof localStorage !== 'undefined' && restaurantId) {
      const keys = [`products_${restaurantId}`, `categories_${restaurantId}`, `resto_${restaurantId}`, `orders_${restaurantId}`, 'cached_profile'];
      keys.forEach(k => localStorage.removeItem(k));
      window.location.reload();
    }
  };

  // Monitor Offline Status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Form State for Adding/Editing Staff
  const [newStaff, setNewStaff] = useState<Partial<Staff>>({
    name: '',
    phone: '',
    role: '',
    latenessEntries: [],
    absencesEntries: [],
    deductionsEntries: [],
    loansEntries: []
  });

  // Ledger and Report states
  const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);

  // States to add entries in ledger modal
  const [activeLedgerTab, setActiveLedgerTab] = useState<'absence' | 'lateness' | 'deduction' | 'loan'>('absence');
  const [ledgerDate, setLedgerDate] = useState<string>(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });
  const [absenceDays, setAbsenceDays] = useState<number>(1);
  const [absenceReason, setAbsenceReason] = useState<string>('');
  const [deductionAmount, setDeductionAmount] = useState<number>(0);
  const [deductionReason, setDeductionReason] = useState<string>('');
  const [loanAmount, setLoanAmount] = useState<number>(0);
  const [loanReason, setLoanReason] = useState<string>('');
  const [ledgerLateHours, setLedgerLateHours] = useState<number>(0);
  const [ledgerLateMinutes, setLedgerLateMinutes] = useState<number>(30);

  // Selected report month (e.g. 2026-05)
  const [reportMonth, setReportMonth] = useState<string>(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  });

  // Get list of previous months available since creation or present in entries
  const getPastMonths = (staff: Staff) => {
    const currentYm = new Date().toISOString().substring(0, 7);
    const creationDate = staff.createdAt?.seconds ? new Date(staff.createdAt.seconds * 1000) : new Date();
    
    const months: string[] = [];
    const iterDate = new Date(creationDate.getFullYear(), creationDate.getMonth(), 1);
    const currentDate = new Date();
    const currentMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);

    // Limit infinite loops by checking sanity of creationDate
    if (currentMonthStart > iterDate && (currentMonthStart.getTime() - iterDate.getTime()) < 315360000000) { // max 10 years
      while (iterDate < currentMonthStart) {
        const ym = `${iterDate.getFullYear()}-${String(iterDate.getMonth() + 1).padStart(2, '0')}`;
        if (!months.includes(ym)) {
          months.push(ym);
        }
        iterDate.setMonth(iterDate.getMonth() + 1);
      }
    }

    const recordMonths: string[] = [];
    const addMonth = (dateStr: string) => {
      if (dateStr && dateStr.length >= 7) {
        const ym = dateStr.substring(0, 7);
        if (ym < currentYm && !months.includes(ym) && !recordMonths.includes(ym)) {
          recordMonths.push(ym);
        }
      }
    };

    if (staff.absencesEntries) staff.absencesEntries.forEach(e => addMonth(e.date));
    if (staff.latenessEntries) staff.latenessEntries.forEach(e => addMonth(e.date));
    if (staff.deductionsEntries) staff.deductionsEntries.forEach(e => addMonth(e.date));
    if (staff.loansEntries) staff.loansEntries.forEach(e => addMonth(e.date));

    // Combine them, sort from newest (most recent) to oldest
    return [...months, ...recordMonths].sort((a, b) => b.localeCompare(a));
  };

  // Calculate stats for a given month dynamically
  const getMonthlyStatsForStaff = (staff: Staff, targetYm: string) => {
    let absences = 0;
    if (staff.absencesEntries && staff.absencesEntries.length > 0) {
      absences = staff.absencesEntries
        .filter(e => e.date && e.date.startsWith(targetYm))
        .reduce((sum, e) => sum + (Number(e.days) || 0), 0);
    } else {
      const creationDate = staff.createdAt?.seconds ? new Date(staff.createdAt.seconds * 1000) : new Date();
      const creationYm = `${creationDate.getFullYear()}-${String(creationDate.getMonth() + 1).padStart(2, '0')}`;
      if (creationYm === targetYm) {
        absences = staff.absences || 0;
      }
    }

    let latenessMins = 0;
    let latenessDays = 0;
    if (staff.latenessEntries && staff.latenessEntries.length > 0) {
      const filtered = staff.latenessEntries.filter(e => e.date && e.date.startsWith(targetYm));
      latenessDays = filtered.length;
      latenessMins = filtered.reduce((sum, e) => sum + ((Number(e.hours) || 0) * 60 + (Number(e.minutes) || 0)), 0);
    } else {
      const creationDate = staff.createdAt?.seconds ? new Date(staff.createdAt.seconds * 1000) : new Date();
      const creationYm = `${creationDate.getFullYear()}-${String(creationDate.getMonth() + 1).padStart(2, '0')}`;
      if (creationYm === targetYm) {
        latenessMins = (staff.lateness || 0) * 60;
        latenessDays = staff.lateness && staff.lateness > 0 ? 1 : 0;
      }
    }

    let deductions = 0;
    if (staff.deductionsEntries && staff.deductionsEntries.length > 0) {
      deductions = staff.deductionsEntries
        .filter(e => e.date && e.date.startsWith(targetYm))
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    } else {
      const creationDate = staff.createdAt?.seconds ? new Date(staff.createdAt.seconds * 1000) : new Date();
      const creationYm = `${creationDate.getFullYear()}-${String(creationDate.getMonth() + 1).padStart(2, '0')}`;
      if (creationYm === targetYm) {
        deductions = staff.deductions || 0;
      }
    }

    let loans = 0;
    if (staff.loansEntries && staff.loansEntries.length > 0) {
      loans = staff.loansEntries
        .filter(e => e.date && e.date.startsWith(targetYm))
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    } else {
      const creationDate = staff.createdAt?.seconds ? new Date(staff.createdAt.seconds * 1000) : new Date();
      const creationYm = `${creationDate.getFullYear()}-${String(creationDate.getMonth() + 1).padStart(2, '0')}`;
      if (creationYm === targetYm) {
        loans = staff.loans || 0;
      }
    }

    return { absences, latenessMins, latenessDays, deductions, loans };
  };

  // Temporary state for adding lateness records
  const [tempLateDate, setTempLateDate] = useState<string>(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });
  const [tempLateHours, setTempLateHours] = useState<number>(0);
  const [tempLateMinutes, setTempLateMinutes] = useState<number>(15);

  // Derive active tab from URL path
  const path = location.pathname.split('/').pop();
  const activeTab = (!path || path === 'dashboard') ? 'overview' : path;

  // Memoized Chart Data
  const chartData = useMemo(() => data, []);

  // Real-time Static Data Loading
  useEffect(() => {
    if (!restaurantId) return;

    // 1. Products Listener
    const qProducts = query(collection(db, 'restaurants', restaurantId, 'products'), where('isDeleted', '==', false));
    const unsubProducts = onSnapshot(qProducts, (snap) => {
      const prodData = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));
      setProducts(prodData);
      updateCache('products', prodData);
      setLoadingStates(prev => ({ ...prev, products: false }));
    });

    // 2. Categories Listener
    const qCategories = query(collection(db, 'restaurants', restaurantId, 'categories'), where('isDeleted', '==', false));
    const unsubCategories = onSnapshot(qCategories, (snap) => {
      const catData = snap.docs.map(d => {
        const data = d.data();
        return { id: d.id, ...data, nameAr: data.nameAr || data.name, nameEn: data.nameEn || data.name } as Category;
      });
      setCategories(catData);
      updateCache('categories', catData);
      setLoadingStates(prev => ({ ...prev, categories: false }));
    });

    // 3. Staff Listener
    const qStaff = query(collection(db, 'restaurants', restaurantId, 'staff'));
    const unsubStaff = onSnapshot(qStaff, (snap) => {
      const staffData = snap.docs.map(d => ({ id: d.id, ...d.data() } as Staff));
      setStaffList(staffData);
    });

    return () => {
      unsubProducts();
      unsubCategories();
      unsubStaff();
    };
  }, [restaurantId]);

  const loadRestaurantData = async () => {
    if (!restaurantId) return;
    console.time("⏱️ Restaurant Info Load");
    try {
      const restoRef = doc(db, 'restaurants', restaurantId);
      
      // Try cache first
      try {
        const cachedRaw = localStorage.getItem(`resto_${restaurantId}`);
        if (cachedRaw) {
          const data = JSON.parse(cachedRaw);
          setRestaurant(data);
          setLoadingStates(prev => ({ ...prev, resto: false }));
        }
      } catch (e) { /* Cache miss */ }

      // Start real-time listener
      return onSnapshot(restoRef, (snapshot) => {
        console.timeEnd("⏱️ Restaurant Info Load");
        if (snapshot.exists()) {
          const data = { id: snapshot.id, ...snapshot.data() };
          const sanitizedData = JSON.parse(JSON.stringify(data));
          setRestaurant(sanitizedData);
          updateCache('resto', sanitizedData);
        }
        setLoadingStates(prev => ({ ...prev, resto: false }));
      }, (err) => {
        console.error("🔥 Firestore Restaurant Error:", err);
        setLoadingStates(prev => ({ ...prev, resto: false }));
      });
    } catch (err) {
      console.error(err);
      setLoadingStates(prev => ({ ...prev, resto: false }));
    }
  };

  const loadOrdersData = () => {
    if (!restaurantId) return;
    console.time("⏱️ Orders Load");
    try {
      const qOrders = query(
        collection(db, 'restaurants', restaurantId, 'orders'), 
        orderBy('createdAt', 'desc'),
        limit(20)
      );

      return onSnapshot(qOrders, (snapshot) => {
        console.timeEnd("⏱️ Orders Load");
        const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Order));
        setOrders(data);
        updateCache('orders', data);
        setLoadingStates(prev => ({ ...prev, orders: false }));
      }, (err) => {
        console.error("🔥 Firestore Orders Error:", err);
        setLoadingStates(prev => ({ ...prev, orders: false }));
      });
    } catch (err) {
      console.error(err);
      setLoadingStates(prev => ({ ...prev, orders: false }));
    }
  };

  // Main Snapshots Effect
  useEffect(() => {
    if (!restaurantId) return;

    const cachedProducts = localStorage.getItem(`products_${restaurantId}`);
    if (cachedProducts) {
      try {
        const data = JSON.parse(cachedProducts);
        if (Array.isArray(data)) {
          setProducts(data);
          setLoadingStates(prev => ({ ...prev, products: false }));
        }
      } catch (e) {}
    }

    const cachedCategories = localStorage.getItem(`categories_${restaurantId}`);
    if (cachedCategories) {
      try {
        const data = JSON.parse(cachedCategories);
        if (Array.isArray(data)) {
          setCategories(data);
          setLoadingStates(prev => ({ ...prev, categories: false }));
        }
      } catch (e) {}
    }

    const init = async () => {
      const unsubResto = await loadRestaurantData();
      const unsubOrders = await loadOrdersData();
      const qPOS = query(collection(db, 'pos_orders'), where('restaurantId', '==', restaurantId), where('status', '==', 'open'));
      const unsubPOS = onSnapshot(qPOS, (snap) => {
        const orders = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        // Filter out truly empty orders that might be "stuck" (0 items, 0 sessions, 0 total)
        setPosOrders(orders.filter((o: any) => 
          (Number(o.total) > 0) || 
          (o.items && o.items.length > 0) || 
          (o.sessions && o.sessions.length > 0 && o.sessions.some((s: any) => s.status === 'running' || (s.total || 0) > 0))
        ));
      });

      return () => {
        if (typeof unsubResto === 'function') (unsubResto as any)();
        if (typeof unsubOrders === 'function') (unsubOrders as any)();
        if (typeof unsubPOS === 'function') (unsubPOS as any)();
      };
    };

    const cleanupPromise = init();
    return () => {
      cleanupPromise.then(cleanup => cleanup && cleanup());
    };
  }, [restaurantId]);

  const updateOrderStatus = async (orderId: string, status: string, orderData?: any) => {
    if (!restaurantId) return;
    try {
      await updateDoc(doc(db, 'restaurants', restaurantId, 'orders', orderId), { status });
      
      if (status === 'delivered' && orderData) {
        // Register payment in the Treasury / Cashbox System automatically
        try {
          const financialTx = {
            id: Math.random().toString(36).substr(2, 9),
            restaurantId: restaurantId || '',
            type: 'revenue' as const,
            amount: Number(orderData.total) || 0,
            category: 'مبيعات',
            paymentMethod: 'كاش',
            source: 'تطبيق أونلاين',
            notes: `طلب أونلاين رقم #${orderId.slice(-4)}` + (orderData.customerInfo?.name ? ` - للزبون ${orderData.customerInfo.name}` : ''),
            date: new Date().toISOString(),
            createdBy: 'الطلبات المباشرة (تلقائي)',
            branch: 'الفرع الرئيسي'
          };

          const savedTxs = localStorage.getItem('restoflow_financial_transactions');
          const currentTxs = savedTxs ? JSON.parse(savedTxs) : [];
          localStorage.setItem('restoflow_financial_transactions', JSON.stringify([...currentTxs, financialTx]));
          window.dispatchEvent(new CustomEvent('financial-transactions-updated'));
        } catch (e) {
          console.error("Failed to sync Online order financial transaction:", e);
        }
      }
    } catch (err) {
      console.error('Error updating order:', err);
    }
  };

  const toggleProductStatus = async (product: Product) => {
    if (!restaurantId) return;
    try {
      const response = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-admin-key': import.meta.env.VITE_ADMIN_API_KEY
        },
        body: JSON.stringify({
          restaurantId,
          product: {
            ...product,
            isAvailable: !product.isAvailable
          }
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update product status');
      }
    } catch (err: any) {
      console.error('Error toggling product status:', err);
      alert(err.message);
    }
  };

  const handleEditClick = (staff: Staff) => {
    const latenessEntries = staff.latenessEntries || (staff.lateness && staff.lateness > 0 ? [
      { id: 'legacy', date: 'سجل سابق', hours: staff.lateness, minutes: 0 }
    ] : []);
    setNewStaff({
      ...staff,
      latenessEntries
    });
    setEditingStaffId(staff.id);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setNewStaff({ name: '', phone: '', role: '', absences: 0, lateness: 0, deductions: 0, loans: 0, latenessEntries: [] });
    setEditingStaffId(null);
    // Reset temp values
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    setTempLateDate(`${yyyy}-${mm}-${dd}`);
    setTempLateHours(0);
    setTempLateMinutes(15);
  };

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restaurantId) return;
    setLoading(true);
    try {
      if (editingStaffId) {
        await updateDoc(doc(db, 'restaurants', restaurantId, 'staff', editingStaffId), newStaff);
      } else {
        const staffRef = doc(collection(db, 'restaurants', restaurantId, 'staff'));
        await setDoc(staffRef, {
          ...newStaff,
          id: staffRef.id,
          status: 'active',
          createdAt: new Date()
        });
      }
      handleCloseModal();
    } catch (err) {
      console.error('Error saving staff:', err);
    }
    setLoading(false);
  };

  const handleAddLatenessEntry = () => {
    if (tempLateHours === 0 && tempLateMinutes === 0) return;
    
    const entries = newStaff.latenessEntries || [];
    const newEntry = {
      id: Date.now().toString(),
      date: tempLateDate || new Date().toISOString().split('T')[0],
      hours: Number(tempLateHours) || 0,
      minutes: Number(tempLateMinutes) || 0
    };
    
    const updatedEntries = [...entries, newEntry];
    
    let totalMins = 0;
    updatedEntries.forEach(e => {
      totalMins += (e.hours || 0) * 60 + (e.minutes || 0);
    });
    const totalHoursComputed = Math.round((totalMins / 60) * 100) / 100;
    
    setNewStaff({
      ...newStaff,
      latenessEntries: updatedEntries,
      lateness: totalHoursComputed
    });
    
    setTempLateHours(0);
    setTempLateMinutes(15);
  };

  const handleRemoveLatenessEntry = (entryId: string) => {
    const entries = newStaff.latenessEntries || [];
    const updatedEntries = entries.filter(e => e.id !== entryId);
    
    let totalMins = 0;
    updatedEntries.forEach(e => {
      totalMins += (e.hours || 0) * 60 + (e.minutes || 0);
    });
    const totalHoursComputed = Math.round((totalMins / 60) * 100) / 100;
    
    setNewStaff({
      ...newStaff,
      latenessEntries: updatedEntries,
      lateness: totalHoursComputed
    });
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restaurantId) return;
    setLoading(true);
    try {
      const response = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-admin-key': import.meta.env.VITE_ADMIN_API_KEY
        },
        body: JSON.stringify({
          restaurantId,
          product: {
            name: newProduct.name,
            price: Number(newProduct.price),
            categoryId: newProduct.category, // Category state now holds ID
            image: newProduct.image
          }
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to add product');
      }

      setIsProductModalOpen(false);
      setNewProduct({ name: '', price: '', category: '', image: '' });
    } catch (err: any) {
      console.error('Error adding product:', err);
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStaff = async (staffId: string) => {
    if (!restaurantId) return;
    if (!window.confirm("هل أنت متأكد من رغبتك في حذف هذا الموظف نهائياً؟")) return;
    try {
      await deleteDoc(doc(db, 'restaurants', restaurantId, 'staff', staffId));
    } catch (err) {
      console.error('Error deleting staff:', err);
    }
  };

  // --- LEDGER ENTRIES ADD / REMOVE TRANSACTIONS ---
  // --- Absences ---
  const handleAddAbsence = async () => {
    if (!restaurantId || !selectedStaff) return;
    const days = Number(absenceDays) || 1;
    const entry = {
      id: Date.now().toString(),
      date: ledgerDate,
      days,
      reason: absenceReason.trim() || 'بدون سبب'
    };
    const currentEntries = selectedStaff.absencesEntries || [];
    const updatedEntries = [...currentEntries, entry];
    const totalAbsences = updatedEntries.reduce((sum, e) => sum + (e.days || 0), 0);
    
    try {
      const staffDocRef = doc(db, 'restaurants', restaurantId, 'staff', selectedStaff.id);
      await updateDoc(staffDocRef, {
        absencesEntries: updatedEntries,
        absences: totalAbsences
      });
      
      setSelectedStaff({
        ...selectedStaff,
        absencesEntries: updatedEntries,
        absences: totalAbsences
      });
      
      setAbsenceDays(1);
      setAbsenceReason('');
    } catch (err) {
      console.error('Error adding absence:', err);
    }
  };

  const handleRemoveAbsence = async (id: string) => {
    if (!restaurantId || !selectedStaff) return;
    const currentEntries = selectedStaff.absencesEntries || [];
    const updatedEntries = currentEntries.filter(e => e.id !== id);
    const totalAbsences = updatedEntries.reduce((sum, e) => sum + (e.days || 0), 0);
    
    try {
      const staffDocRef = doc(db, 'restaurants', restaurantId, 'staff', selectedStaff.id);
      await updateDoc(staffDocRef, {
        absencesEntries: updatedEntries,
        absences: totalAbsences
      });
      
      setSelectedStaff({
        ...selectedStaff,
        absencesEntries: updatedEntries,
        absences: totalAbsences
      });
    } catch (err) {
      console.error('Error removing absence:', err);
    }
  };

  // --- Lateness ---
  const handleAddLateness = async () => {
    if (!restaurantId || !selectedStaff) return;
    if (ledgerLateHours === 0 && ledgerLateMinutes === 0) return;
    const entry = {
      id: Date.now().toString(),
      date: ledgerDate,
      hours: Number(ledgerLateHours) || 0,
      minutes: Number(ledgerLateMinutes) || 0
    };
    const currentEntries = selectedStaff.latenessEntries || [];
    const updatedEntries = [...currentEntries, entry];
    
    let totalMins = 0;
    updatedEntries.forEach(e => {
      totalMins += (e.hours || 0) * 60 + (e.minutes || 0);
    });
    const totalHoursComputed = Math.round((totalMins / 60) * 100) / 100;

    try {
      const staffDocRef = doc(db, 'restaurants', restaurantId, 'staff', selectedStaff.id);
      await updateDoc(staffDocRef, {
        latenessEntries: updatedEntries,
        lateness: totalHoursComputed
      });
      
      setSelectedStaff({
        ...selectedStaff,
        latenessEntries: updatedEntries,
        lateness: totalHoursComputed
      });
      
      setLedgerLateHours(0);
      setLedgerLateMinutes(30);
    } catch (err) {
      console.error('Error adding lateness:', err);
    }
  };

  const handleRemoveLateness = async (id: string) => {
    if (!restaurantId || !selectedStaff) return;
    const currentEntries = selectedStaff.latenessEntries || [];
    const updatedEntries = currentEntries.filter(e => e.id !== id);
    
    let totalMins = 0;
    updatedEntries.forEach(e => {
      totalMins += (e.hours || 0) * 60 + (e.minutes || 0);
    });
    const totalHoursComputed = Math.round((totalMins / 60) * 100) / 100;
    
    try {
      const staffDocRef = doc(db, 'restaurants', restaurantId, 'staff', selectedStaff.id);
      await updateDoc(staffDocRef, {
        latenessEntries: updatedEntries,
        lateness: totalHoursComputed
      });
      
      setSelectedStaff({
        ...selectedStaff,
        latenessEntries: updatedEntries,
        lateness: totalHoursComputed
      });
    } catch (err) {
      console.error('Error removing lateness:', err);
    }
  };

  // --- Deductions ---
  const handleAddDeduction = async () => {
    if (!restaurantId || !selectedStaff) return;
    const amount = Number(deductionAmount) || 0;
    if (amount <= 0) return;
    const entry = {
      id: Date.now().toString(),
      date: ledgerDate,
      amount,
      reason: deductionReason.trim() || 'خصم إداري'
    };
    const currentEntries = selectedStaff.deductionsEntries || [];
    const updatedEntries = [...currentEntries, entry];
    const totalDeductions = updatedEntries.reduce((sum, e) => sum + (e.amount || 0), 0);
    
    try {
      const staffDocRef = doc(db, 'restaurants', restaurantId, 'staff', selectedStaff.id);
      await updateDoc(staffDocRef, {
        deductionsEntries: updatedEntries,
        deductions: totalDeductions
      });
      
      setSelectedStaff({
        ...selectedStaff,
        deductionsEntries: updatedEntries,
        deductions: totalDeductions
      });
      
      setDeductionAmount(0);
      setDeductionReason('');
    } catch (err) {
      console.error('Error adding deduction:', err);
    }
  };

  const handleRemoveDeduction = async (id: string) => {
    if (!restaurantId || !selectedStaff) return;
    const currentEntries = selectedStaff.deductionsEntries || [];
    const updatedEntries = currentEntries.filter(e => e.id !== id);
    const totalDeductions = updatedEntries.reduce((sum, e) => sum + (e.amount || 0), 0);
    
    try {
      const staffDocRef = doc(db, 'restaurants', restaurantId, 'staff', selectedStaff.id);
      await updateDoc(staffDocRef, {
        deductionsEntries: updatedEntries,
        deductions: totalDeductions
      });
      
      setSelectedStaff({
        ...selectedStaff,
        deductionsEntries: updatedEntries,
        deductions: totalDeductions
      });
    } catch (err) {
      console.error('Error removing deduction:', err);
    }
  };

  // --- Loans ---
  const handleAddLoan = async () => {
    if (!restaurantId || !selectedStaff) return;
    const amount = Number(loanAmount) || 0;
    if (amount <= 0) return;
    const entry = {
      id: Date.now().toString(),
      date: ledgerDate,
      amount,
      reason: loanReason.trim() || 'سلفة مالية'
    };
    const currentEntries = selectedStaff.loansEntries || [];
    const updatedEntries = [...currentEntries, entry];
    const totalLoans = updatedEntries.reduce((sum, e) => sum + (e.amount || 0), 0);
    
    try {
      const staffDocRef = doc(db, 'restaurants', restaurantId, 'staff', selectedStaff.id);
      await updateDoc(staffDocRef, {
        loansEntries: updatedEntries,
        loans: totalLoans
      });
      
      setSelectedStaff({
        ...selectedStaff,
        loansEntries: updatedEntries,
        loans: totalLoans
      });
      
      setLoanAmount(0);
      setLoanReason('');
    } catch (err) {
      console.error('Error adding loan:', err);
    }
  };

  const handleRemoveLoan = async (id: string) => {
    if (!restaurantId || !selectedStaff) return;
    const currentEntries = selectedStaff.loansEntries || [];
    const updatedEntries = currentEntries.filter(e => e.id !== id);
    const totalLoans = updatedEntries.reduce((sum, e) => sum + (e.amount || 0), 0);
    
    try {
      const staffDocRef = doc(db, 'restaurants', restaurantId, 'staff', selectedStaff.id);
      await updateDoc(staffDocRef, {
        loansEntries: updatedEntries,
        loans: totalLoans
      });
      
      setSelectedStaff({
        ...selectedStaff,
        loansEntries: updatedEntries,
        loans: totalLoans
      });
    } catch (err) {
      console.error('Error removing loan:', err);
    }
  };

  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0));
  }, [products]);

  if (!restaurantId) {
    return (
      <div className="flex h-screen bg-brand-gray overflow-hidden">
        <Sidebar type="owner" />
        <main className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <div className="w-20 h-20 bg-red-100 rounded-2xl flex items-center justify-center mb-6">
            <X className="text-red-600 w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-text-main mb-2">حساب غير مرتبط بمطعم</h2>
          <p className="text-text-muted max-w-md mb-8">
            عذراً، هذا الحساب لم يتم ربطه بمطعم بعد. يرجى التواصل مع الإدارة لتفعيل حسابك وربطه بالمطعم الصحيح.
          </p>
          <button 
            onClick={() => window.location.href = '/login'}
            className="bg-brand-orange text-white px-8 py-3 rounded-xl font-bold hover:bg-brand-orange/90 transition-all shadow-md shadow-brand-orange/20"
          >
            تسجيل الخروج
          </button>
        </main>
      </div>
    );
  }

  if (restaurant && (restaurant.status === 'Suspended' || restaurant.status === 'Expired' || isBlocked)) {
    return (
      <div className="flex h-screen bg-brand-gray overflow-hidden">
        <main className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-brand-gray">
          <div className="w-20 h-20 bg-amber-100 rounded-2xl flex items-center justify-center mb-6">
            <AlertTriangle className="text-amber-600 w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-text-main mb-2">هذا الحساب أو الفرع موقوف حالياً بنظام ريستوفلو 🔒</h2>
          <p className="text-text-muted max-w-md mb-8 leading-relaxed">
            عذراً، لقد تم إيقاف هذا الفرع/المطعم لتجاوز شروط الخدمة أو عدم تسوية الفواتير المعلقة أو لانتهاء فترة الاشتراك المفعلة. يرجى مراجعة الإدارة.
          </p>
          <button 
            onClick={async () => {
              await auth.signOut();
              window.location.href = '/login';
            }}
            className="bg-brand-orange text-white px-8 py-3 rounded-xl font-bold hover:bg-brand-orange/90 transition-all shadow-md shadow-brand-orange/20 cursor-pointer"
          >
            تسجيل الخروج والعودة
          </button>
        </main>
      </div>
    );
  }

  const isInitialLoading = !restaurant && loadingStates.resto;

  return (
    <ErrorBoundary>
      {/* Dynamic Style overrides for branding colors & system background customizer */}
      <style>{`
        :root {
          --color-brand-orange: ${restaurant?.themeColor || '#FF5A1F'} !important;
          --brand-orange: ${restaurant?.themeColor || '#FF5A1F'} !important;
          --color-primary: ${restaurant?.themeColor || '#FF5A1F'} !important;
        }
        
        /* System Background Customizer Core Overrides - Only active on standard management pages */
        ${(restaurant?.systemBg && activeTab !== 'menu-builder' && activeTab !== 'pos') ? `
          .bg-brand-gray {
            background-color: ${
              restaurant.systemBg === 'dark' ? '#0F0F16' : 
              restaurant.systemBg === 'cream' ? '#F7F4EB' :
              restaurant.systemBg === 'mint' ? '#F2F6F3' :
              restaurant.systemBg === 'lavender' ? '#F3F2F9' : '#F5F5F5'
            } !important;
          }
          
          .bg-white {
            background-color: ${
              restaurant.systemBg === 'dark' ? '#171721' : 
              restaurant.systemBg === 'cream' ? '#FCFAF5' :
              restaurant.systemBg === 'mint' ? '#FBFFFD' :
              restaurant.systemBg === 'lavender' ? '#FCFBFF' : '#FFFFFF'
            } !important;
          }
          
          /* Handle theme specific adaptations (Dark Mode / Warm Palette adaptation) */
          ${restaurant.systemBg === 'dark' ? `
            .text-neutral-800, .text-neutral-850, .text-neutral-900, .text-text-main {
              color: #E2E8F0 !important;
            }
            .text-neutral-500, .text-text-muted, .text-neutral-400 {
              color: #94A3B8 !important;
            }
            .border-neutral-100, .border-neutral-150, .border-border-main, .border-neutral-200 {
              border-color: #2D2D3B !important;
            }
            .divide-y > * + * {
              border-color: #2D2D3B !important;
            }
            input, select, textarea {
              background-color: #1E1E2C !important;
              color: #E2E8F0 !important;
              border-color: #2D2D3B !important;
            }
            aside {
              background-color: #101017 !important;
              border-left: 1px solid #1E1E28 !important;
            }
            .bg-neutral-50, .bg-neutral-50\\/30, .bg-neutral-50\\/80, .bg-slate-50, .bg-[#F9FAFB] {
              background-color: #1E1E2B !important;
            }
            th {
              background-color: #1B1B26 !important;
              color: #94A3B8 !important;
            }
          ` : ''}
        ` : ''}
      `}</style>
      <div className="flex h-screen bg-brand-gray overflow-hidden relative">
        {activeTab !== 'pos' && <Sidebar type="owner" />}
        {!isOnline && (
          <div className="absolute top-0 left-0 right-0 bg-red-600 text-white text-[10px] uppercase font-black tracking-widest text-center py-1 z-[100] animate-pulse">
            Offline Mode - Orders will sync once back online
          </div>
        )}
        
        <main className={`flex-1 ${activeTab === 'pos' ? 'overflow-hidden h-full flex flex-col' : 'overflow-y-auto'} ${activeTab === 'pos' ? 'p-0 pt-0 lg:pt-0' : 'p-4 md:p-8 pt-20 lg:pt-8'} text-right`} dir="rtl">
          {activeTab !== 'pos' && (
            <header className="flex justify-between items-center mb-6 md:mb-10">
            <div>
              {restaurant?.isDemo && (
                <div className="mb-4 bg-[#14141b] text-white px-5 py-3.5 rounded-2xl flex items-center justify-between shadow-2xl border border-white/5 ring-1 ring-white/10">
                  <div className="flex items-center gap-4">
                    <div className="bg-emerald-500/20 p-2 rounded-xl border border-emerald-500/20">
                      <Sparkles size={20} className="text-emerald-400 animate-pulse" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-white">أنت في وضع الديمو التفاعلي ✨</h4>
                      <p className="text-[10px] text-slate-400 font-bold">هذه تجربة مؤقتة، سيتم حذف جميع البيانات عند الخروج.</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      // Move this to a try-catch and avoid window.confirm if it's being blocked
                      try {
                        // Selective clear to keep landing cache but remove everything else
                        const landingCache = localStorage.getItem('landing_data_cache');
                        localStorage.clear();
                        sessionStorage.clear();
                        if (landingCache) localStorage.setItem('landing_data_cache', landingCache);
                        
                        // Call logout background
                        logout().catch(() => {});
                        // Direct hard redirect to home with a unique version to force fresh load
                        window.location.href = '/?refresh=' + Date.now();
                      } catch (e) {
                        window.location.href = '/';
                      }
                    }}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black px-5 py-2.5 rounded-xl border border-emerald-400/30 transition-all shadow-lg shadow-emerald-900/20 active:scale-95"
                  >
                    إلغاء التجربة
                  </button>
                </div>
              )}
              <h1 className="text-2xl md:text-3xl font-black text-text-main tracking-tight">
                {activeTab === 'overview' && t('welcome_manager', 'أهلاً بك مجدداً! 👋')}
                {activeTab === 'menu' && t('menu_management', 'إدارة المنيو')}
                {activeTab === 'menu-builder' && 'تخصيص المنيو 🎨'}
                {activeTab === 'orders' && t('live_orders', 'الطلبات المباشرة 🟢')}
                {activeTab === 'insights' && t('ai_insights', 'تحليلات ذكية ✨')}
                {activeTab === 'staff' && t('staff_management', 'إدارة الفريق')}
                {activeTab === 'offers' && t('offers_management', 'إدارة العروض 🎁')}
                {activeTab === 'settings' && t('restaurant_settings', 'الإعدادات')}
                {activeTab === 'qr-tables' && 'QR الطاولات'}
                {activeTab === 'chats' && 'محادثات الزبائن 💬'}
                {activeTab === 'pos' && 'نظام الكاشير 🛎️'}
                {activeTab === 'inventory' && 'إدارة المخزون 📦'}
                {activeTab === 'financials' && 'المالية والمحاسبة 💰'}
              </h1>
              <p className="text-text-muted mt-1 font-bold">
                {isInitialLoading ? (
                  <span className="inline-block w-48 h-4 bg-brand-gray animate-pulse rounded-md" />
                ) : (
                  `${t('managing', 'تُدير مطعم')}: ${safeText(restaurant?.name)}`
                )}
              </p>
            </div>
            <div className="flex items-center gap-3">
            </div>
          </header>
        )}

        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div 
               key="overview"
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0, y: -10 }}
               transition={{ duration: 0.1 }}
               className="space-y-8"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                <div className="bg-white p-6 rounded-xl shadow-soft border border-border-main flex items-center gap-4">
                   <div className="w-12 h-12 bg-brand-orange/10 rounded-xl flex items-center justify-center shrink-0">
                     <ShoppingBag className="w-6 h-6 text-brand-orange" />
                   </div>
                    <div className="text-right flex-1">
                      <p className="text-text-muted text-[10px] font-black uppercase tracking-widest">{t('active_orders', 'الطلبات النشطة الآن')}</p>
                      {loadingStates.orders && orders.length === 0 ? (
                        <div className="h-8 bg-brand-gray animate-pulse rounded-md mt-1 w-16" />
                      ) : (
                        <p className="text-2xl font-black text-brand-orange">
                          {orders.filter(o => o.status === 'pending' || o.status === 'preparing').length + posOrders.length}
                        </p>
                      )}
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-soft border border-border-main flex items-center gap-4">
                   <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center shrink-0">
                     <TrendingDown className="w-6 h-6 text-emerald-600 rotate-180" />
                   </div>
                    <div className="text-right flex-1">
                      <p className="text-text-muted text-[10px] font-black uppercase tracking-widest">{t('daily_revenue', 'إيرادات اليوم')}</p>
                      {loadingStates.orders && orders.length === 0 ? (
                        <div className="h-8 bg-brand-gray animate-pulse rounded-md mt-1 w-24" />
                      ) : (
                        <p className="text-2xl font-black text-text-main">
                          {orders.reduce((acc, o) => acc + (Number(o.total) || 0), 0).toFixed(2)} {safeText(restaurant?.settings?.currency) || 'جنيه'}
                        </p>
                      )}
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-soft border border-border-main flex items-center gap-4">
                   <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center shrink-0">
                     <Package className="w-6 h-6 text-blue-600" />
                   </div>
                    <div className="text-right flex-1">
                      <p className="text-text-muted text-[10px] font-black uppercase tracking-widest">{t('active_products', 'الأصناف')}</p>
                      {loadingStates.products && products.length === 0 ? (
                        <div className="h-8 bg-brand-gray animate-pulse rounded-md mt-1 w-16" />
                      ) : (
                        <p className="text-2xl font-black text-text-main">{products.length}</p>
                      )}
                    </div>
                </div>
              </div>

              <div className="bg-white p-4 md:p-8 rounded-xl shadow-soft border border-border-main min-h-[400px]">
                <h2 className="text-lg md:text-xl font-bold mb-4 md:mb-6">{t('weekly_sales', 'Weekly Sales')}</h2>
                <div className="w-full relative">
                  {chartData && chartData.length > 0 ? (
                    <SafeChartWrapper height={320}>
                      <ResponsiveContainer width="100%" height={320}>
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E5E5" />
                          <XAxis 
                            dataKey="name" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{fill: '#777777', fontSize: 12}} 
                            dy={10} 
                          />
                          <YAxis 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{fill: '#777777', fontSize: 12}} 
                            dx={-10} 
                          />
                          <Tooltip 
                            contentStyle={{ 
                              borderRadius: '12px', 
                              border: 'none', 
                              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                              backgroundColor: '#FFFFFF'
                            }}
                          />
                          <Bar dataKey="revenue" fill="#000000" radius={[6, 6, 0, 0]} barSize={40} />
                        </BarChart>
                      </ResponsiveContainer>
                    </SafeChartWrapper>
                  ) : (
                    <div className="w-full h-80 flex flex-col items-center justify-center text-text-muted gap-2">
                      <TrendingDown size={32} className="opacity-20" />
                      <span className="text-xs font-bold uppercase tracking-widest">{t('no_data_yet', 'No data yet')}</span>
                    </div>
                  )}
                </div>
              </div>

              <Suspense fallback={
                <div className="bg-white rounded-3xl p-8 border border-neutral-100 shadow-xl animate-pulse flex items-center justify-center font-bold text-neutral-400">
                  لوحة الأمان والتشغيل بدون إنترنت...
                </div>
              }>
                <NetworkCenter restaurantId={restaurantId || ''} restaurantName={restaurant?.name} />
              </Suspense>
            </motion.div>
          )}

          {activeTab === 'menu-builder' && (
            <motion.div 
               key="menu-builder"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               transition={{ duration: 0.1 }}
            >
               <Suspense fallback={<div className="h-96 bg-white rounded-3xl animate-pulse flex items-center justify-center font-bold text-neutral-400">Loading Menu Builder...</div>}>
                 <MenuBuilder restaurant={restaurant} />
               </Suspense>
            </motion.div>
          )}

          {activeTab === 'pos' && (
            <motion.div 
               key="pos"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               transition={{ duration: 0.1 }}
               className="h-full w-full flex flex-col overflow-hidden"
            >
               <Suspense fallback={<div className="h-96 bg-white rounded-3xl animate-pulse flex items-center justify-center font-bold text-neutral-400">تحميل نظام الكاشير...</div>}>
                 <POSSystem restaurantId={restaurantId} products={products} categories={categories} />
               </Suspense>
            </motion.div>
          )}

          {activeTab === 'inventory' && (
            <motion.div 
               key="inventory"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               transition={{ duration: 0.1 }}
               className="h-full w-full flex flex-col overflow-hidden"
            >
               <Suspense fallback={<div className="h-96 bg-white rounded-3xl animate-pulse flex items-center justify-center font-bold text-neutral-400">تحميل نظام المخزون...</div>}>
                 <InventorySystem restaurantId={restaurantId || ''} products={products as any} />
               </Suspense>
            </motion.div>
          )}

          {activeTab === 'financials' && (
            <motion.div 
               key="financials"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               transition={{ duration: 0.1 }}
               className="h-full w-full flex flex-col overflow-hidden"
            >
               <Suspense fallback={<div className="h-96 bg-white rounded-3xl animate-pulse flex items-center justify-center font-bold text-neutral-400">جاري تحميل النظام المالي...</div>}>
                 <FinancialSystem restaurantId={restaurantId || ''} />
               </Suspense>
            </motion.div>
          )}

          {activeTab === 'orders' && (
            <motion.div 
               key="orders"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               transition={{ duration: 0.1 }}
               className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {loadingStates.orders && orders.length === 0 ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-xl shadow-soft border border-border-main p-6 space-y-4 animate-pulse">
                    <div className="flex justify-between">
                      <div className="w-20 h-4 bg-brand-gray rounded" />
                      <div className="w-16 h-6 bg-brand-gray rounded-full" />
                    </div>
                    <div className="w-1/2 h-6 bg-brand-gray rounded" />
                    <div className="space-y-2">
                       <div className="w-full h-4 bg-brand-gray rounded" />
                       <div className="w-full h-4 bg-brand-gray rounded" />
                    </div>
                  </div>
                ))
              ) : (
                <>
                  {[
                    ...((orders || []).filter(o => o.status === 'pending' || o.status === 'preparing') as any[]).map(o => ({ ...o, type: 'web' })),
                    ...(posOrders.map(o => ({ ...o, type: 'pos', status: 'preparing' })) as any[])
                  ].map((order) => (
                    <div key={order.id} className={`bg-white rounded-xl shadow-soft border ${order.type === 'pos' ? 'border-brand-orange/30' : 'border-border-main'} p-6 flex flex-col group hover:shadow-md transition-all`}>
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase text-text-muted">
                           {order.type === 'pos' ? <Monitor size={14} className="text-brand-orange" /> : <ShoppingBag size={14} />}
                           {order.type === 'pos' ? 'POS ORDER' : 'LIVE ORDER'}
                           {order.type === 'web' && (() => {
                            try {
                              if (!order.createdAt) return '...';
                              const date = order.createdAt.seconds 
                                ? new Date(order.createdAt.seconds * 1000) 
                                : new Date(order.createdAt);
                              return isNaN(date.getTime()) ? '...' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                            } catch (e) { return '...'; }
                          })()}
                        </div>
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                           order.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                           order.status === 'preparing' ? 'bg-blue-100 text-blue-700' :
                           order.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' : 'bg-brand-gray text-text-muted'
                        }`}>
                          {order.type === 'pos' ? 'نشط' : t(order.status)}
                        </span>
                      </div>
                      
                      <div className="mb-4">
                        <h3 className="font-bold text-text-main">{order.type === 'pos' ? (order.tableNumber || 'Table') : (safeText(order.customerName) || 'Anonymous')}</h3>
                        {order.type === 'pos' && <p className="text-[10px] font-black text-brand-orange uppercase mb-1">طاولة POS</p>}
                        {order.type === 'web' && <p className="text-xs text-text-muted">{t('table')} {safeText(order.tableNumber)}</p>}
                      </div>

                      <div className="flex-1 space-y-2 mb-6">
                        {(order.items || []).map((item: any, i: number) => (
                          <div key={i} className="flex justify-between text-sm py-1 border-b border-border-main last:border-0">
                            <span className="text-text-muted">
                              <span className="font-bold text-text-main mr-2">{Number(item.quantity) || 0}x</span>
                              {safeText(item.name)}
                            </span>
                            <span className="font-medium text-text-muted">${((Number(item.price) || 0) * (Number(item.quantity) || 0)).toFixed(2)}</span>
                          </div>
                        ))}
                        {order.type === 'pos' && (order.sessions || []).map((s: any, i: number) => (
                          <div key={`s-${i}`} className="flex justify-between text-xs py-1 border-b border-border-main last:border-0 italic">
                             <span className="text-text-muted">{s.name} ({s.durationMinutes || 0}m)</span>
                             <span className="font-bold">{(s.total || 0).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-between items-center pt-4 border-t border-border-main">
                        <div>
                          <p className="text-[10px] text-text-muted uppercase font-bold tracking-widest">{t('total')}</p>
                          <p className="text-xl font-bold text-brand-orange">${(Number(order.total) || 0).toFixed(2)}</p>
                        </div>
                        <div className="flex gap-2">
                          {order.type === 'web' && order.status === 'pending' && (
                            <button 
                              onClick={() => updateOrderStatus(order.id, 'preparing')}
                              className="p-3 bg-brand-orange text-white rounded-xl hover:bg-brand-orange/90 transition-all shadow-sm"
                            >
                              <Package size={18} />
                            </button>
                          )}
                          {order.type === 'web' && order.status === 'preparing' && (
                            <button 
                              onClick={() => updateOrderStatus(order.id, 'delivered', order)}
                              className="p-3 bg-brand-orange text-white rounded-xl hover:bg-brand-orange/90 transition-all shadow-sm"
                            >
                              <CheckCircle2 size={18} />
                            </button>
                          )}
                          {order.type === 'pos' && (
                             <button 
                               onClick={() => {
                                 // Logic to view bill might be complex here, so we just show a hint
                                 alert("يرجى إتمام الحساب من نظام الكاشير");
                               }}
                               className="p-3 bg-brand-gray text-text-muted rounded-xl hover:text-brand-orange transition-all"
                             >
                                <Clock size={18} />
                             </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  {orders.length === 0 && posOrders.length === 0 && !loadingStates.orders && (
                    <div className="col-span-full py-20 bg-white rounded-xl border-2 border-dashed border-border-main flex flex-col items-center justify-center italic text-text-muted">
                      <ShoppingBag size={48} className="mb-4 opacity-10" />
                      {t('no_orders_yet', 'Waiting for new orders...')}
                    </div>
                  )}
                </>
              )}
            </motion.div>
          )}

          {activeTab === 'menu' && (
            <motion.div 
               key="menu"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               transition={{ duration: 0.1 }}
               className="space-y-6"
            >
               <div className="flex justify-between items-center">
                  <h2 className="text-xl font-bold">{t('all_products', 'All Products')}</h2>
                  <button 
                    onClick={() => setIsProductModalOpen(true)}
                    className="bg-neutral-900 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 hover:bg-neutral-800 transition-all shadow-md"
                  >
                    <Plus size={18} />
                    {t('add_product', 'Add New Item')}
                  </button>
               </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {loadingStates.products ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="bg-white rounded-xl shadow-soft border border-border-main overflow-hidden animate-pulse">
                          <div className="h-48 bg-brand-gray" />
                          <div className="p-6 space-y-4">
                             <div className="w-1/2 h-6 bg-brand-gray rounded" />
                             <div className="w-full h-4 bg-brand-gray rounded" />
                          </div>
                        </div>
                      ))
                    ) : products.length > 0 ? (
                      <>
                        {(sortedProducts || []).map((product) => {
                          const isSoldOut = product.isAvailable === false || product.status === 'sold_out';
                          const isAvailable = !isSoldOut;

                          return (
                            <div key={product.id} className="bg-white rounded-xl shadow-soft border border-border-main overflow-hidden group hover:shadow-md transition-all">
                              <div className="relative h-48 bg-brand-gray overflow-hidden">
                                <img 
                                  src={product.image || 'https://picsum.photos/seed/food/400/400'} 
                                  alt={safeText(product.name)} 
                                  loading="lazy"
                                  decoding="async"
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                                {isSoldOut && (
                                  <div className="absolute inset-0 bg-text-main/60 backdrop-blur-[2px] flex items-center justify-center">
                                    <span className="bg-white text-text-main text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-full">
                                      {t('sold_out')}
                                    </span>
                                  </div>
                                )}
                              </div>
                              <div className="p-6 text-right">
                                <div className="flex justify-between items-start mb-2 flex-row-reverse">
                                  <h3 className="font-bold text-text-main line-clamp-1">{
                                    safeText(product.name)
                                  }</h3>
                                  <span className="font-black text-brand-orange">${(Number(product.price) || 0).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between items-center pt-2 flex-row-reverse">
                                  <button 
                                    className="text-[10px] font-black uppercase tracking-widest text-text-muted hover:text-text-main transition-colors flex items-center gap-1"
                                  >
                                    <Pencil size={12} /> {t('edit')}
                                  </button>
                                  <button 
                                    onClick={() => toggleProductStatus(product)}
                                    className={`text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-lg transition-all ${
                                       isAvailable ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                                    }`}
                                  >
                                    {isAvailable ? t('mark_sold_out', 'Mark Sold Out') : t('mark_available', 'Mark Available')}
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </>
                    ) : (
                      <div className="col-span-full py-20 bg-white rounded-xl border-2 border-dashed border-border-main flex flex-col items-center justify-center italic text-text-muted">
                        <Package size={48} className="mb-4 opacity-10 text-text-muted" />
                        <p className="text-text-muted font-bold uppercase tracking-widest text-xs">ابدأ بإضافة أول منتج للمنيو الخاص بك</p>
                      </div>
                    )}
                </div>
             </motion.div>
          )}

          {activeTab === 'insights' && (
            <motion.div 
               key="insights"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               transition={{ duration: 0.1 }}
               className="max-w-4xl mx-auto"
            >
              <AIAssistantChat restaurantId={restaurantId || ''} apiKey={restaurant?.aiApiKey || ''} products={products as any} orders={orders as any} staffList={staffList as any} />
            </motion.div>
          )}

          {activeTab === 'staff' && (
            <motion.div 
               key="staff"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               transition={{ duration: 0.1 }}
               className="space-y-6"
            >
               <Suspense fallback={
                 <div className="min-h-[300px] flex flex-col items-center justify-center text-text-muted">
                   <Clock className="animate-spin text-brand-orange mb-3" size={32} />
                   <p className="font-bold text-sm">جاري تحميل نظام الموارد البشرية والورديات...</p>
                 </div>
               }>
                 <StaffSystem restaurantId={restaurantId || ''} />
               </Suspense>
            </motion.div>
          )}

          {activeTab === 'legacy_staff' && (
            <motion.div 
               key="staff"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               transition={{ duration: 0.1 }}
               className="space-y-6"
            >
               <div className="bg-white rounded-xl border border-border-main shadow-soft overflow-hidden text-right" dir="rtl">
                 <div className="overflow-x-auto">
                   <table className="w-full text-right border-collapse">
                     <thead>
                       <tr className="bg-brand-gray text-text-muted text-[10px] font-bold uppercase tracking-widest">
                         <th className="px-8 py-5">{t('staff_name')}</th>
                         <th className="px-8 py-5">{t('staff_phone')}</th>
                         <th className="px-8 py-5">{t('staff_role')}</th>
                         <th className="px-8 py-5">الغياب (الشهر الحالي)</th>
                         <th className="px-8 py-5">التاخير (الشهر الحالي)</th>
                         <th className="px-8 py-5">الخصومات (الشهر الحالي)</th>
                         <th className="px-8 py-5">السلف (الشهر الحالي)</th>
                         <th className="px-8 py-5">{t('status')}</th>
                         <th className="px-8 py-5 text-left">العمليات</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-border-main">
                       {(staffList || []).map((staff) => {
                         const currentYmStr = new Date().toISOString().slice(0, 7);
                         const stats = getMonthlyStatsForStaff(staff, currentYmStr);

                         const hours = Math.floor(stats.latenessMins / 60);
                         const mins = stats.latenessMins % 60;
                         let latenessText = '';
                         if (hours > 0 && mins > 0) {
                           latenessText = `${hours} س و ${mins} د`;
                         } else if (hours > 0) {
                           latenessText = `${hours} س`;
                         } else if (mins > 0) {
                           latenessText = `${mins} د`;
                         }

                         return (
                         <tr key={staff.id} className="hover:bg-brand-gray/50 transition-colors group text-right">
                           <td className="px-8 py-5">
                             <div className="flex items-center gap-3 justify-start">
                               <div className="w-10 h-10 rounded-xl bg-brand-orange flex items-center justify-center text-white font-bold text-sm">
                                 {safeText(staff.name).charAt(0)}
                               </div>
                               <span className="font-bold text-text-main">{safeText(staff.name)}</span>
                             </div>
                           </td>
                           <td className="px-8 py-5 text-sm text-text-muted direction-ltr text-right">{safeText(staff.phone)}</td>
                           <td className="px-8 py-5">
                             <span className="text-xs font-bold text-text-muted uppercase tracking-wider bg-brand-gray px-3 py-1 rounded-lg">
                               {safeText(t(`role_${staff.role}`, staff.role))}
                             </span>
                           </td>
                           <td className="px-8 py-5 text-sm text-center">
                             {stats.absences > 0 ? (
                               <span className="inline-flex items-center justify-center bg-red-50 text-red-600 px-3 py-1 rounded-full text-xs font-extrabold border border-red-100/30">
                                 {stats.absences} يوم
                               </span>
                             ) : (
                               <span className="text-neutral-300 font-medium">-</span>
                             )}
                           </td>
                           <td className="px-8 py-5 text-sm text-center">
                             {stats.latenessMins > 0 ? (
                               <span className="inline-flex items-center justify-center bg-amber-50 text-amber-600 px-3 py-1 rounded-full text-xs font-bold border border-amber-150/50">
                                 {latenessText} ({stats.latenessDays} يوم)
                               </span>
                             ) : (
                               <span className="text-neutral-300 font-medium">-</span>
                             )}
                           </td>
                           <td className="px-8 py-5 text-sm text-center">
                             {stats.deductions > 0 ? (
                               <span className="inline-flex items-center justify-center bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-xs font-extrabold border border-indigo-100/30">
                                 {stats.deductions} ج.م
                               </span>
                             ) : (
                               <span className="text-neutral-300 font-medium">-</span>
                             )}
                           </td>
                           <td className="px-8 py-5 text-sm text-center">
                             {stats.loans > 0 ? (
                               <span className="inline-flex items-center justify-center bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-xs font-extrabold border border-emerald-100/30">
                                 {stats.loans} ج.م
                               </span>
                             ) : (
                               <span className="text-neutral-300 font-medium">-</span>
                             )}
                           </td>
                           <td className="px-8 py-5">
                             <div className="flex items-center gap-2 justify-start">
                               <div className={`w-2 h-2 rounded-full ${staff.status === 'active' ? 'bg-emerald-500' : 'bg-red-400'}`} />
                               <span className="text-sm font-medium text-text-muted">{safeText(t(staff.status))}</span>
                             </div>
                           </td>
                           <td className="px-8 py-5 text-left">
                             <div className="flex justify-end items-center gap-1.5 whitespace-nowrap">
                               {/* 1 - حضور وماليات */}
                               <button 
                                 onClick={() => {
                                   setSelectedStaff(staff);
                                   setIsLedgerModalOpen(true);
                                 }}
                                 className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-600 hover:text-white rounded-xl text-xs font-bold border border-amber-200/50 transition-all shadow-sm cursor-pointer"
                                 title="تسجيل سلف، تأخير، غياب، خصومات"
                               >
                                 <Clock size={12} />
                                 <span>حضور وماليات</span>
                               </button>

                               {/* 2 - تعديل */}
                               <button 
                                 onClick={() => {
                                   setNewStaff({
                                     name: staff.name,
                                     phone: staff.phone,
                                     role: staff.role,
                                     status: staff.status,
                                     absences: staff.absences || 0,
                                     lateness: staff.lateness || 0,
                                     deductions: staff.deductions || 0,
                                     loans: staff.loans || 0,
                                     latenessEntries: staff.latenessEntries || [],
                                     absencesEntries: staff.absencesEntries || [],
                                     deductionsEntries: staff.deductionsEntries || [],
                                     loansEntries: staff.loansEntries || []
                                   });
                                   setEditingStaffId(staff.id);
                                   setIsModalOpen(true);
                                 }}
                                 className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-xl text-xs font-bold border border-blue-200/50 transition-all shadow-sm cursor-pointer"
                                 title="تعديل بيانات الموظف الأساسية"
                                >
                                 <Pencil size={12} />
                                 <span>تعديل</span>
                               </button>

                               {/* 3 - التقرير الشهري */}
                               <button 
                                 onClick={() => {
                                   setSelectedStaff(staff);
                                   setIsReportModalOpen(true);
                                 }}
                                 className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 text-purple-700 hover:bg-purple-600 hover:text-white rounded-xl text-xs font-bold border border-purple-200/50 transition-all shadow-sm cursor-pointer"
                                 title="عرض التقرير وإجمالي الشهر"
                               >
                                 <FileText size={12} />
                                 <span>التقرير الشهري</span>
                               </button>

                               {/* 4 - حذف */}
                               <button 
                                 onClick={() => handleDeleteStaff(staff.id)}
                                 className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-xl text-xs font-bold border border-red-200/50 transition-all shadow-sm cursor-pointer"
                                 title="حذف الموظف نهائياً"
                               >
                                 <Trash2 size={12} />
                                 <span>حذف</span>
                               </button>
                             </div>
                           </td>
                         </tr>
                         );
                       })}
                       {staffList.length === 0 && (
                         <tr>
                            <td colSpan={5} className="px-8 py-20 text-center">
                               <div className="flex flex-col items-center">
                                 <div className="w-16 h-16 bg-brand-gray rounded-2xl flex items-center justify-center mb-4">
                                    <StaffIcon className="text-text-muted/30" size={32} />
                                 </div>
                                 <p className="text-text-muted font-medium italic">{t('no_staff_yet')}</p>
                               </div>
                            </td>
                         </tr>
                       )}
                     </tbody>
                   </table>
                 </div>
               </div>

               {/* Add Staff Modal */}
               <AnimatePresence>
                 {isModalOpen && (
                   <div className="fixed inset-0 z-50 flex items-center justify-center px-4 overflow-hidden">
                     <motion.div 
                       initial={{ opacity: 0 }}
                       animate={{ opacity: 1 }}
                       exit={{ opacity: 0 }}
                       onClick={handleCloseModal}
                       className="absolute inset-0 bg-text-main/60 backdrop-blur-md"
                     />
                     <motion.div 
                       initial={{ opacity: 0, scale: 0.95, y: 20 }}
                       animate={{ opacity: 1, scale: 1, y: 0 }}
                       exit={{ opacity: 0, scale: 0.95, y: 20 }}
                       className="bg-white w-full max-w-lg rounded-2xl shadow-xl relative z-10 p-8 overflow-hidden text-right"
                       dir="rtl"
                     >
                       <div className="absolute top-0 right-0 w-32 h-32 bg-brand-orange/5 rounded-full blur-3xl -mr-16 -mt-16" />
                       
                       <div className="flex justify-between items-center mb-6 pb-4 border-b border-neutral-100 relative">
                         <div className="flex items-center gap-2.5">
                           <div className="w-10 h-10 bg-brand-orange/10 rounded-xl flex items-center justify-center text-brand-orange">
                             <StaffIcon size={20} />
                           </div>
                           <h2 className="text-xl font-extrabold text-neutral-900">
                             {editingStaffId ? t('edit_staff') : t('add_staff')}
                           </h2>
                         </div>
                         <button onClick={handleCloseModal} className="p-2 hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 rounded-full transition-all">
                           <X size={20} />
                         </button>
                       </div>

                       <form onSubmit={handleStaffSubmit} className="space-y-4 relative">
                         {/* Name Input */}
                         <div>
                           <label className="text-xs font-bold text-neutral-500 mb-1.5 flex items-center gap-1.5 justify-start">
                             <User size={14} className="text-neutral-400" />
                             <span>{t('staff_name')}</span>
                           </label>
                           <input 
                             required
                             type="text" 
                             className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-150 focus:bg-white focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange outline-none transition-all font-medium text-right text-sm text-neutral-800"
                             placeholder="مثال: أحمد محمد"
                             value={newStaff.name ?? ""}
                             onChange={e => setNewStaff({ ...newStaff, name: e.target.value })}
                           />
                         </div>

                         {/* Phone & Role Grid */}
                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                           <div>
                             <label className="text-xs font-bold text-neutral-500 mb-1.5 flex items-center gap-1.5 justify-start">
                               <Phone size={14} className="text-neutral-400" />
                               <span>{t('staff_phone')}</span>
                             </label>
                             <input 
                               required
                               type="tel" 
                               className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-150 focus:bg-white focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange outline-none transition-all font-medium text-right text-sm text-neutral-800"
                               placeholder="+20 100 000 0000"
                               value={newStaff.phone ?? ""}
                               onChange={e => setNewStaff({ ...newStaff, phone: e.target.value })}
                             />
                           </div>

                           <div>
                             <label className="text-xs font-bold text-neutral-500 mb-1.5 flex items-center gap-1.5 justify-start">
                               <Briefcase size={14} className="text-neutral-400" />
                               <span>{t('staff_role')}</span>
                             </label>
                             <input 
                               required
                               type="text" 
                               className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-150 focus:bg-white focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange outline-none transition-all font-medium text-right text-sm text-neutral-800"
                               placeholder="مثال: شيف، ويتر، كابتن، محاسب"
                               value={newStaff.role ?? ""}
                               onChange={e => setNewStaff({ ...newStaff, role: e.target.value })}
                             />
                           </div>
                         </div>
                         
                         {/* Status Field */}
                         <div>
                           <label className="text-xs font-bold text-neutral-500 mb-1.5 flex items-center gap-1.5 justify-start">
                             <CheckCircle2 size={14} className="text-neutral-400" />
                             <span>حالة الموظف</span>
                           </label>
                           <select
                             required
                             className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-150 focus:bg-white focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange outline-none transition-all font-bold text-right text-sm text-neutral-800"
                             value={newStaff.status ?? "active"}
                             onChange={e => setNewStaff({ ...newStaff, status: e.target.value as 'active' | 'suspended' })}
                           >
                             <option value="active">نشط / على رأس العمل</option>
                             <option value="suspended">معطل / خارج الخدمة</option>
                           </select>
                         </div>

                         {/* Hidden Legacy Panel */}
                         <div className="hidden border-t border-neutral-100 pt-5 mt-4">
                           <h3 className="text-xs font-black text-neutral-400 mb-3 tracking-wider flex items-center gap-1.5 justify-start">
                             <Sparkles size={14} className="text-brand-orange animate-pulse" />
                             <span>دفتر تقييم الموظف والمستحقات والخصومات</span>
                           </h3>
                           
                           <div className="grid grid-cols-2 gap-3 bg-neutral-50 p-4 rounded-2xl border border-neutral-150">
                             <div>
                               <label className="text-xs font-semibold text-neutral-500 mb-1 flex items-center gap-1 justify-start">
                                 <CalendarX size={13} className="text-red-400" />
                                 <span>{t('staff_absences', 'الغياب')}</span>
                               </label>
                               <div className="relative flex items-center">
                                 <input 
                                   type="number" 
                                   min="0"
                                   className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-white border border-neutral-150 focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange outline-none transition-all text-right text-sm text-neutral-800 font-bold"
                                   placeholder="0"
                                   value={newStaff.absences ?? ""}
                                   onChange={e => setNewStaff({ ...newStaff, absences: Number(e.target.value) })}
                                 />
                                 <span className="absolute left-3 text-[10px] text-neutral-400 font-bold pointer-events-none">أيام</span>
                               </div>
                             </div>

                              <div>
                                <label className="text-xs font-semibold text-neutral-500 mb-1 flex items-center gap-1 justify-start">
                                  <Clock size={13} className="text-amber-500" />
                                  <span>{t('staff_lateness', 'التاخير (إجمالي)')}</span>
                                </label>
                                <div className="relative flex items-center h-[42px] px-3 rounded-lg bg-neutral-100 border border-neutral-150 text-right text-xs text-neutral-600 font-bold justify-between">
                                  <span className="text-neutral-400 text-[9px] font-medium selection:bg-transparent">محسوب بدقة</span>
                                  <span>
                                    {(() => {
                                      let totalMins = 0;
                                      (newStaff.latenessEntries || []).forEach(e => {
                                        totalMins += (e.hours || 0) * 60 + (e.minutes || 0);
                                      });
                                      const hours = Math.floor(totalMins / 60);
                                      const mins = totalMins % 60;
                                      let parts = [];
                                      if (hours > 0) parts.push(`${hours} ساعة`);
                                      if (mins > 0) parts.push(`${mins} دقيقة`);
                                      return parts.length > 0 ? parts.join(' و ') : 'لا يوجد تأخير';
                                    })()}
                                  </span>
                                </div>
                              </div>

                             <div>
                               <label className="text-xs font-semibold text-neutral-500 mb-1 flex items-center gap-1 justify-start">
                                 <Percent size={13} className="text-indigo-500" />
                                 <span>{t('staff_deductions', 'الخصومات')}</span>
                               </label>
                               <div className="relative flex items-center">
                                 <input 
                                   type="number" 
                                   min="0"
                                   step="0.01"
                                   className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-white border border-neutral-150 focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange outline-none transition-all text-right text-sm text-neutral-800 font-bold"
                                   placeholder="0.00"
                                   value={newStaff.deductions ?? ""}
                                   onChange={e => setNewStaff({ ...newStaff, deductions: Number(e.target.value) })}
                                 />
                                 <span className="absolute left-2.5 text-[10px] text-neutral-400 font-bold pointer-events-none">ج.م</span>
                               </div>
                             </div>

                             <div>
                               <label className="text-xs font-semibold text-neutral-500 mb-1 flex items-center gap-1 justify-start">
                                 <DollarSign size={13} className="text-emerald-500" />
                                 <span>{t('staff_loans', 'السلف')}</span>
                               </label>
                               <div className="relative flex items-center">
                                 <input 
                                   type="number" 
                                   min="0"
                                   step="0.01"
                                   className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-white border border-neutral-150 focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange outline-none transition-all text-right text-sm text-neutral-800 font-bold"
                                   placeholder="0.00"
                                   value={newStaff.loans ?? ""}
                                   onChange={e => setNewStaff({ ...newStaff, loans: Number(e.target.value) })}
                                 />
                                 <span className="absolute left-2.5 text-[10px] text-neutral-400 font-bold pointer-events-none">ج.م</span>
                               </div>
                             </div>

                            {/* سجل التأخيرات التفصيلي باليوم والدقائق */}
                            <div className="mt-4 bg-amber-50/40 border border-amber-100/50 p-4 rounded-2xl relative text-right">
                              <h4 className="text-xs font-bold text-amber-800 mb-3 flex items-center justify-start gap-1.5">
                                <Clock size={13} className="text-amber-500 animate-pulse" />
                                <span>دفتر تسجيل التأخير اليومي للموظف</span>
                              </h4>
                              
                              {/* Add Delay Record form */}
                              <div className="bg-white/80 p-3 rounded-xl border border-amber-100/40 mb-3">
                                <span className="block text-[10px] font-bold text-neutral-400 mb-2">إضافة سجل تأخير جديد:</span>
                                
                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                                  {/* Date Picker */}
                                  <div className="sm:col-span-2 text-right">
                                    <label className="block text-[9px] font-black text-neutral-500 mb-1">تاريخ اليوم:</label>
                                    <input 
                                      type="date" 
                                      className="w-full px-2 py-1.5 border border-neutral-200 rounded-lg text-xs outline-none focus:border-amber-400 text-right bg-white"
                                      value={tempLateDate}
                                      onChange={e => setTempLateDate(e.target.value)}
                                    />
                                  </div>
                                  
                                  {/* Hours Input */}
                                  <div className="text-right">
                                    <label className="block text-[9px] font-black text-neutral-500 mb-1">ساعات:</label>
                                    <input 
                                      type="number" 
                                      min="0"
                                      placeholder="0"
                                      className="w-full px-2 py-1.5 border border-neutral-200 rounded-lg text-xs outline-none focus:border-amber-400 text-center bg-white font-bold"
                                      value={tempLateHours || ''}
                                      onChange={e => setTempLateHours(Math.max(0, parseInt(e.target.value) || 0))}
                                    />
                                  </div>
                                  
                                  {/* Minutes Input */}
                                  <div className="text-right">
                                    <label className="block text-[9px] font-black text-neutral-500 mb-1">دقائق:</label>
                                    <input 
                                      type="number" 
                                      min="0"
                                      max="59"
                                      placeholder="15"
                                      className="w-full px-2 py-1.5 border border-neutral-200 rounded-lg text-xs outline-none focus:border-amber-400 text-center bg-white font-bold"
                                      value={tempLateMinutes || ''}
                                      onChange={e => setTempLateMinutes(Math.max(0, parseInt(e.target.value) || 0))}
                                    />
                                  </div>
                                </div>
                                
                                <div className="mt-2.5 flex justify-end">
                                  <button
                                    type="button"
                                    onClick={handleAddLatenessEntry}
                                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition-all cursor-pointer"
                                  >
                                    <Plus size={12} />
                                    <span>تسجيل التأخير</span>
                                  </button>
                                </div>
                              </div>
                              
                              {/* List of delays */}
                              <div>
                                <span className="block text-[10px] font-bold text-amber-800 mb-1.5">أيام التأخير المسجلة حالياً:</span>
                                {(!newStaff.latenessEntries || newStaff.latenessEntries.length === 0) ? (
                                  <div className="text-center py-4 text-xs text-neutral-400 italic bg-white/40 rounded-xl border border-dashed border-neutral-200">
                                    لا يوجد أيام تأخير مسجلة للموظف بعد.
                                  </div>
                                ) : (
                                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-0.5" dir="rtl">
                                    {newStaff.latenessEntries.map((entry) => (
                                      <div key={entry.id} className="flex items-center justify-between p-2 rounded-xl bg-white border border-neutral-150 text-xs">
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveLatenessEntry(entry.id)}
                                          className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 rounded-lg transition-all cursor-pointer"
                                          title="حذف"
                                        >
                                          <Trash2 size={13} />
                                        </button>
                                        <div className="flex items-center gap-2 font-bold text-neutral-700">
                                          <span className="bg-amber-100 text-amber-800 text-[10px] px-1.5 py-0.5 rounded-lg border border-amber-200">
                                            {entry.hours > 0 ? `${entry.hours} ساعة ` : ''}
                                            {entry.minutes > 0 ? `${entry.minutes} دقيقة` : entry.hours === 0 ? '0 دقيقة' : ''}
                                          </span>
                                          <span className="text-neutral-400 font-medium font-mono text-[10px]">(${entry.date})</span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
    
                           </div>
                         </div>

                         {/* Submit Button */}
                         <div className="pt-3">
                           <button 
                             disabled={loading}
                             type="submit"
                             className="w-full bg-brand-orange text-white font-extrabold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:bg-brand-orange/90 transition-all shadow-lg shadow-brand-orange/15 disabled:opacity-50 cursor-pointer text-sm"
                           >
                             {loading ? <Clock className="animate-spin" size={18} /> : (editingStaffId ? <CheckCircle2 size={18} /> : <Plus size={18} />)}
                             <span>{editingStaffId ? 'حفظ التحديثات والتقييم' : 'إضافة الموظف للفريق'}</span>
                           </button>
                         </div>
                       </form>
                     </motion.div>
                   </div>
                 )}
                  {isProductModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 overflow-hidden text-right" dir="rtl">
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setIsProductModalOpen(false)}
                        className="absolute inset-0 bg-text-main/40 backdrop-blur-sm"
                      />
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="bg-white w-full max-w-md rounded-2xl shadow-soft relative z-10 p-10 overflow-hidden"
                      >
                        <div className="flex justify-between items-center mb-8">
                          <h2 className="text-2xl font-bold text-text-main">إضافة منتج جديد</h2>
                          <button onClick={() => setIsProductModalOpen(false)} className="p-2 hover:bg-brand-gray rounded-full transition-all">
                            <X size={20} />
                          </button>
                        </div>
                        <form onSubmit={handleProductSubmit} className="space-y-4">
                          <div><label className="text-xs font-bold text-text-muted mb-2 block">الاسم</label><input required className="w-full px-5 py-4 rounded-xl bg-brand-gray border border-border-main text-text-main" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} /></div>
                          <div><label className="text-xs font-bold text-text-muted mb-2 block">السعر</label><input required type="number" className="w-full px-5 py-4 rounded-xl bg-brand-gray border border-border-main text-text-main" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} /></div>
                          <div><label className="text-xs font-bold text-text-muted mb-2 block">القسم</label><select required className="w-full px-5 py-4 rounded-xl bg-brand-gray border border-border-main appearance-none outline-none text-text-main" value={newProduct.category} onChange={e => setNewProduct({...newProduct, category: e.target.value})}>
                            <option value="">اختر القسم</option>
                            {categories.map(c => <option key={c.id} value={c.id}>{c.nameAr || c.nameEn}</option>)}
                          </select></div>
                          <button disabled={loading} type="submit" className="w-full bg-brand-orange text-white font-black py-5 rounded-xl shadow-md shadow-brand-orange/20 mt-4 disabled:opacity-50">{loading ? 'جاري الحفظ...' : 'إضافة المنتج'}</button>
                        </form>
                      </motion.div>
                    </div>
                  )}

                  {isLedgerModalOpen && selectedStaff && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 overflow-hidden text-right animate-fade-in" dir="rtl">
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => {
                          setIsLedgerModalOpen(false);
                          setSelectedStaff(null);
                        }}
                        className="absolute inset-0 bg-neutral-900/60 backdrop-blur-sm"
                      />
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="bg-white w-full max-w-2xl rounded-3xl shadow-soft relative z-10 overflow-hidden flex flex-col max-h-[90vh]"
                      >
                        {/* Header */}
                        <div className="p-6 bg-gradient-to-r from-neutral-50 to-amber-50/25 border-b border-neutral-100 flex justify-between items-center shrink-0">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-brand-orange text-white font-black text-lg flex items-center justify-center shadow-md">
                              {safeText(selectedStaff.name).charAt(0)}
                            </div>
                            <div>
                              <h2 className="text-xl font-extrabold text-neutral-800">حضور وماليات الموظف</h2>
                              <p className="text-xs font-semibold text-neutral-500 mt-0.5">{selectedStaff.name} • {t(`role_${selectedStaff.role}`, selectedStaff.role)}</p>
                            </div>
                          </div>
                          <button 
                            type="button"
                            onClick={() => {
                              setIsLedgerModalOpen(false);
                              setSelectedStaff(null);
                            }} 
                            className="p-2.5 hover:bg-neutral-100 rounded-full transition-all cursor-pointer text-neutral-400 hover:text-neutral-700"
                          >
                            <X size={20} />
                          </button>
                        </div>

                        {/* Tabs list inside modal */}
                        <div className="px-6 py-3 bg-neutral-50 border-b border-neutral-150 shrink-0">
                          <div className="flex gap-2 p-1 bg-neutral-100 rounded-2xl">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveLedgerTab('absence');
                                setAbsenceDays(1);
                                setAbsenceReason("");
                              }}
                              className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all cursor-pointer text-center ${activeLedgerTab === 'absence' ? 'bg-white text-neutral-850 shadow-sm border border-neutral-150' : 'text-neutral-500 hover:text-neutral-800'}`}
                            >
                              تسجيل غياب
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveLedgerTab('lateness');
                                setLedgerLateHours(1);
                                setLedgerLateMinutes(0);
                              }}
                              className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all cursor-pointer text-center ${activeLedgerTab === 'lateness' ? 'bg-white text-neutral-805 shadow-sm border border-neutral-155' : 'text-neutral-500 hover:text-neutral-800'}`}
                            >
                              تسجيل تأخير
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveLedgerTab('deduction');
                                setDeductionAmount(100);
                                setDeductionReason("");
                              }}
                              className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all cursor-pointer text-center ${activeLedgerTab === 'deduction' ? 'bg-white text-neutral-805 shadow-sm border border-neutral-155' : 'text-neutral-500 hover:text-neutral-800'}`}
                            >
                              خصومات مالية
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveLedgerTab('loan');
                                setLoanAmount(200);
                                setLoanReason("");
                              }}
                              className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all cursor-pointer text-center ${activeLedgerTab === 'loan' ? 'bg-white text-neutral-805 shadow-sm border border-neutral-155' : 'text-neutral-500 hover:text-neutral-800'}`}
                            >
                              صرف سلفة
                            </button>
                          </div>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 overflow-y-auto space-y-4 flex-1">
                          {/* Common Date Input */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end bg-neutral-50/50 p-4 rounded-2xl border border-neutral-100">
                            <div>
                              <label className="block text-xs font-bold text-neutral-500 mb-1.5">تاريخ الإجراء والمستند:</label>
                              <input 
                                type="date"
                                className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 outline-none focus:border-brand-orange text-sm font-semibold bg-white text-right font-mono text-neutral-800"
                                value={ledgerDate}
                                onChange={e => setLedgerDate(e.target.value)}
                              />
                            </div>
                            <div className="text-left py-1 text-[10px] text-neutral-400 font-bold leading-relaxed">
                              * سيتم تقييد هذا المستند المالي باسم الموظف للشهر التابع لهذا التاريخ المالي المحدد.
                            </div>
                          </div>

                          {/* Tab Contents: Absence */}
                          {activeLedgerTab === 'absence' && (
                            <div className="space-y-4">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="sm:col-span-1">
                                  <label className="block text-xs font-bold text-neutral-500 mb-1.5 flex items-center gap-1">
                                    <Clock size={13} className="text-red-500" />
                                    <span>عدد غيابات الأيام:</span>
                                  </label>
                                  <input 
                                    type="number"
                                    min="1"
                                    max="31"
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 outline-none focus:border-red-500 text-sm font-extrabold text-center bg-white"
                                    value={absenceDays}
                                    onChange={e => setAbsenceDays(Math.max(1, parseInt(e.target.value) || 1))}
                                  />
                                </div>
                                <div className="sm:col-span-2">
                                  <label className="block text-xs font-bold text-neutral-500 mb-1.5">سبب أو تفصيل الغياب:</label>
                                  <input 
                                    type="text"
                                    placeholder="بدون إذن مسبق / غياب مرضي..."
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 outline-none focus:border-red-500 text-sm font-semibold text-right bg-white"
                                    value={absenceReason}
                                    onChange={e => setAbsenceReason(e.target.value)}
                                  />
                                </div>
                              </div>
                              <div className="flex justify-end pt-2">
                                <button
                                  type="button"
                                  onClick={handleAddAbsence}
                                  className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-md shadow-red-200 cursor-pointer transition-all"
                                >
                                  <Plus size={14} />
                                  <span>تسجيل الغياب بالدفتر</span>
                                </button>
                              </div>

                              {/* Absence list history for selectedStaff */}
                              <div className="border border-neutral-150 rounded-2xl overflow-hidden mt-6">
                                <div className="px-4 py-3 bg-neutral-50/50 text-[11px] font-black text-neutral-500 border-b border-neutral-155 flex justify-between items-center">
                                  <span>سجل الغياب التاريخي للموظف</span>
                                  <span className="bg-red-50 text-red-650 px-2 py-0.5 rounded-lg border border-red-100 font-bold">{selectedStaff.absencesEntries?.length || 0} غياب مسجل</span>
                                </div>
                                <div className="max-h-48 overflow-y-auto divide-y divide-neutral-100">
                                  {(!selectedStaff.absencesEntries || selectedStaff.absencesEntries.length === 0) ? (
                                    <div className="text-center py-6 text-xs text-neutral-400 italic">لا يوجد غيابات مسجلة للموظف حالياً.</div>
                                  ) : (
                                    selectedStaff.absencesEntries.map(entry => (
                                      <div key={entry.id} className="p-3 bg-white flex items-center justify-between text-xs hover:bg-neutral-50">
                                        <button 
                                          type="button"
                                          onClick={() => handleRemoveAbsence(entry.id)}
                                          className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 transition-all cursor-pointer"
                                          title="حذف القيد المالي"
                                        >
                                          <Trash2 size={13} />
                                        </button>
                                        <div className="flex items-center gap-2 font-bold text-neutral-700">
                                          <span className="bg-red-50 text-red-700 font-black px-2 py-0.5 rounded border border-red-100 text-[10px]">{entry.days} يوم</span>
                                          {entry.reason && <span className="text-neutral-400 font-medium">({entry.reason})</span>}
                                          <span className="text-neutral-400 font-normal font-mono text-[10px] bg-neutral-100 px-1.5 py-0.5 rounded">{entry.date}</span>
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Tab Contents: Lateness */}
                          {activeLedgerTab === 'lateness' && (
                            <div className="space-y-4">
                              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end bg-amber-50/20 p-4 rounded-2xl border border-amber-100/35">
                                <div className="sm:col-span-1 text-right">
                                  <label className="block text-xs font-bold text-amber-800 mb-1.5">ساعات التأخير:</label>
                                  <input 
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 outline-none focus:border-amber-500 text-sm font-extrabold text-center bg-white text-neutral-800"
                                    value={ledgerLateHours || ""}
                                    onChange={e => setLedgerLateHours(Math.max(0, parseInt(e.target.value) || 0))}
                                  />
                                </div>
                                <div className="sm:col-span-1 text-right">
                                  <label className="block text-xs font-bold text-amber-800 mb-1.5">دقائق التأخير:</label>
                                  <input 
                                    type="number"
                                    min="0"
                                    max="59"
                                    placeholder="30"
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 outline-none focus:border-amber-500 text-sm font-extrabold text-center bg-white text-neutral-800"
                                    value={ledgerLateMinutes || ""}
                                    onChange={e => setLedgerLateMinutes(Math.max(0, parseInt(e.target.value) || 0))}
                                  />
                                </div>
                                <div className="sm:col-span-2 text-left">
                                  <button
                                    type="button"
                                    onClick={handleAddLateness}
                                    className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-amber-200 cursor-pointer transition-all"
                                  >
                                    <Plus size={14} />
                                    <span>تسجيل التأخير بالدفتر</span>
                                  </button>
                                </div>
                              </div>

                              {/* Lateness listing */}
                              <div className="border border-neutral-150 rounded-2xl overflow-hidden mt-6">
                                <div className="px-4 py-3 bg-neutral-50/50 text-[11px] font-black text-neutral-500 border-b border-neutral-150 flex justify-between items-center">
                                  <span>سجل تأخيرات الموظف</span>
                                  <span className="bg-amber-50 text-amber-850 px-2 py-0.5 rounded-lg border border-amber-100 font-bold">{selectedStaff.latenessEntries?.length || 0} تأخير مسجل</span>
                                </div>
                                <div className="max-h-48 overflow-y-auto divide-y divide-neutral-100">
                                  {(!selectedStaff.latenessEntries || selectedStaff.latenessEntries.length === 0) ? (
                                    <div className="text-center py-6 text-xs text-neutral-400 italic">لا يوجد تأخيرات مسجلة للموظف حالياً.</div>
                                  ) : (
                                    selectedStaff.latenessEntries.map(entry => (
                                      <div key={entry.id} className="p-3 bg-white flex items-center justify-between text-xs hover:bg-neutral-50">
                                        <button 
                                          type="button"
                                          onClick={() => handleRemoveLateness(entry.id)}
                                          className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 transition-all cursor-pointer"
                                          title="حذف القيد"
                                        >
                                          <Trash2 size={13} />
                                        </button>
                                        <div className="flex items-center gap-2 font-bold text-neutral-700">
                                          <span className="bg-amber-50 text-amber-800 font-black px-2 py-0.5 rounded border border-amber-200 text-[10px]">
                                            {entry.hours > 0 ? `${entry.hours} ساعة ` : ''}
                                            {entry.minutes > 0 ? `${entry.minutes} دقيقة` : entry.hours === 0 ? '0 دقيقة' : ''}
                                          </span>
                                          <span className="text-neutral-400 font-normal font-mono text-[10px] bg-neutral-100 px-1.5 py-0.5 rounded">{entry.date}</span>
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Tab Contents: Deductions */}
                          {activeLedgerTab === 'deduction' && (
                            <div className="space-y-4">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="sm:col-span-1">
                                  <label className="block text-xs font-bold text-neutral-500 mb-1.5 flex items-center gap-1">
                                    <Percent size={13} className="text-indigo-500" />
                                    <span>قيمة الخصم النقدي:</span>
                                  </label>
                                  <div className="relative flex items-center">
                                    <input 
                                      type="number"
                                      min="1"
                                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-200 outline-none focus:border-indigo-500 text-sm font-extrabold text-center bg-white text-indigo-700"
                                      value={deductionAmount}
                                      onChange={e => setDeductionAmount(Math.max(1, parseFloat(e.target.value) || 1))}
                                    />
                                    <span className="absolute left-3 text-[10px] text-neutral-400 font-bold">ج.م</span>
                                  </div>
                                </div>
                                <div className="sm:col-span-2">
                                  <label className="block text-xs font-bold text-neutral-500 mb-1.5">سبب أو تفاصيل الخصم:</label>
                                  <input 
                                    type="text"
                                    placeholder="إتلاف أدوات / مخالفة تعليمات..."
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 outline-none focus:border-indigo-500 text-sm font-semibold text-right bg-white"
                                    value={deductionReason}
                                    onChange={e => setDeductionReason(e.target.value)}
                                  />
                                </div>
                              </div>
                              <div className="flex justify-end pt-2">
                                <button
                                  type="button"
                                  onClick={handleAddDeduction}
                                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-md shadow-indigo-200 cursor-pointer transition-all"
                                >
                                  <Plus size={14} />
                                  <span>تقييد الخصم بالدفتر</span>
                                </button>
                              </div>

                              {/* Deductions listing */}
                              <div className="border border-neutral-150 rounded-2xl overflow-hidden mt-6">
                                <div className="px-4 py-3 bg-neutral-50/50 text-[11px] font-black text-neutral-500 border-b border-neutral-150 flex justify-between items-center">
                                  <span>سجل الخصومات الصادر</span>
                                  <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-lg border border-indigo-100 font-bold">{selectedStaff.deductionsEntries?.length || 0} خصم مسجل</span>
                                </div>
                                <div className="max-h-48 overflow-y-auto divide-y divide-neutral-100">
                                  {(!selectedStaff.deductionsEntries || selectedStaff.deductionsEntries.length === 0) ? (
                                    <div className="text-center py-6 text-xs text-neutral-400 italic">لا يوجد خصومات مسجلة للموظف حالياً.</div>
                                  ) : (
                                    selectedStaff.deductionsEntries.map(entry => (
                                      <div key={entry.id} className="p-3 bg-white flex items-center justify-between text-xs hover:bg-neutral-50">
                                        <button 
                                          type="button"
                                          onClick={() => handleRemoveDeduction(entry.id)}
                                          className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 transition-all cursor-pointer"
                                          title="حذف الخصم"
                                        >
                                          <Trash2 size={13} />
                                        </button>
                                        <div className="flex items-center gap-2 font-bold text-neutral-700">
                                          <span className="bg-indigo-50 text-indigo-700 font-black px-2 py-0.5 rounded border border-indigo-200 text-[10px]">{entry.amount} ج.م</span>
                                          {entry.reason && <span className="text-neutral-400 font-medium">({entry.reason})</span>}
                                          <span className="text-neutral-400 font-normal font-mono text-[10px] bg-neutral-100 px-1.5 py-0.5 rounded">{entry.date}</span>
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Tab Contents: Loans */}
                          {activeLedgerTab === 'loan' && (
                            <div className="space-y-4">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="sm:col-span-1">
                                  <label className="block text-xs font-bold text-neutral-500 mb-1.5 flex items-center gap-1">
                                    <DollarSign size={13} className="text-emerald-500" />
                                    <span>قيمة السلفة المدفوعة:</span>
                                  </label>
                                  <div className="relative flex items-center">
                                    <input 
                                      type="number"
                                      min="1"
                                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-200 outline-none focus:border-emerald-500 text-sm font-extrabold text-center bg-white text-emerald-700 font-mono"
                                      value={loanAmount}
                                      onChange={e => setLoanAmount(Math.max(1, parseFloat(e.target.value) || 1))}
                                    />
                                    <span className="absolute left-3 text-[10px] text-neutral-400 font-bold">ج.م</span>
                                  </div>
                                </div>
                                <div className="sm:col-span-2">
                                  <label className="block text-xs font-bold text-neutral-500 mb-1.5">بيان أو تفاصيل السلفة:</label>
                                  <input 
                                    type="text"
                                    placeholder="سلفة شخصية بطلب رسمي..."
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 outline-none focus:border-emerald-500 text-sm font-semibold text-right bg-white"
                                    value={loanReason}
                                    onChange={e => setLoanReason(e.target.value)}
                                  />
                                </div>
                              </div>
                              <div className="flex justify-end pt-2">
                                <button
                                  type="button"
                                  onClick={handleAddLoan}
                                  className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-200 cursor-pointer transition-all"
                                >
                                  <Plus size={14} />
                                  <span>تقييد السلفة بالدفتر</span>
                                </button>
                              </div>

                              {/* Loans history list */}
                              <div className="border border-neutral-150 rounded-2xl overflow-hidden mt-6">
                                <div className="px-4 py-3 bg-neutral-50/50 text-[11px] font-black text-neutral-500 border-b border-neutral-150 flex justify-between items-center">
                                  <span>سجل السلف المستحقة</span>
                                  <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-lg border border-emerald-100 font-bold">{selectedStaff.loansEntries?.length || 0} سلفة مسجلة</span>
                                </div>
                                <div className="max-h-48 overflow-y-auto divide-y divide-neutral-100">
                                  {(!selectedStaff.loansEntries || selectedStaff.loansEntries.length === 0) ? (
                                    <div className="text-center py-6 text-xs text-neutral-400 italic">لا يوجد سلف مسجلة للموظف حالياً.</div>
                                  ) : (
                                    selectedStaff.loansEntries.map(entry => (
                                      <div key={entry.id} className="p-3 bg-white flex items-center justify-between text-xs hover:bg-neutral-50">
                                        <button 
                                          type="button"
                                          onClick={() => handleRemoveLoan(entry.id)}
                                          className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 transition-all cursor-pointer"
                                          title="حذف السلفة"
                                        >
                                          <Trash2 size={13} />
                                        </button>
                                        <div className="flex items-center gap-2 font-bold text-neutral-700">
                                          <span className="bg-emerald-50 text-emerald-700 font-black px-2 py-0.5 rounded border border-emerald-200 text-[10px]">{entry.amount} ج.م</span>
                                          {entry.reason && <span className="text-neutral-400 font-medium">({entry.reason})</span>}
                                          <span className="text-neutral-400 font-normal font-mono text-[10px] bg-neutral-100 px-1.5 py-0.5 rounded">{entry.date}</span>
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Footer */}
                        <div className="p-5 bg-neutral-50 border-t border-neutral-150 flex justify-end shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setIsLedgerModalOpen(false);
                              setSelectedStaff(null);
                            }}
                            className="px-6 py-2.5 bg-neutral-200 hover:bg-neutral-300 text-neutral-800 font-extrabold text-xs rounded-xl cursor-pointer transition-all"
                          >
                            إغلاق النافذة
                          </button>
                        </div>
                      </motion.div>
                    </div>
                  )}

                  {isReportModalOpen && selectedStaff && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 overflow-hidden text-right animate-fade-in" dir="rtl">
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => {
                          setIsReportModalOpen(false);
                          setSelectedStaff(null);
                        }}
                        className="absolute inset-0 bg-neutral-900/60 backdrop-blur-sm"
                      />
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="bg-white w-full max-w-3xl rounded-3xl shadow-soft relative z-10 overflow-hidden flex flex-col max-h-[90vh]"
                      >
                        {/* Header */}
                        <div className="p-6 bg-gradient-to-r from-neutral-50 to-purple-50/20 border-b border-neutral-100 flex justify-between items-center shrink-0">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white font-black text-lg flex items-center justify-center shadow-md">
                              <FileText size={22} />
                            </div>
                            <div>
                              <h2 className="text-xl font-extrabold text-neutral-800">بيان التقرير الشهري التفصيلي</h2>
                              <p className="text-xs font-semibold text-neutral-500 mt-0.5">موظف: {selectedStaff.name} • {t(`role_${selectedStaff.role}`, selectedStaff.role)}</p>
                            </div>
                          </div>
                          <button 
                            type="button"
                            onClick={() => {
                              setIsReportModalOpen(false);
                              setSelectedStaff(null);
                            }} 
                            className="p-2.5 hover:bg-neutral-100 rounded-full transition-all cursor-pointer text-neutral-400 hover:text-neutral-700"
                          >
                            <X size={20} />
                          </button>
                        </div>

                        {/* Month Selector selector */}
                        <div className="px-6 py-4 bg-neutral-50 border-b border-neutral-100 flex flex-wrap gap-4 items-center justify-between gap-y-3 shrink-0" dir="rtl">
                          <div className="flex flex-wrap items-center gap-4">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-extrabold text-neutral-500">محدد الشهر المالي:</span>
                              <input 
                                type="month"
                                className="px-4 py-2 border border-neutral-200 focus:border-purple-500 rounded-xl text-xs font-black outline-none bg-white text-right font-mono text-neutral-700 shadow-sm cursor-pointer hover:bg-neutral-50 transition-colors"
                                value={reportMonth}
                                onChange={e => setReportMonth(e.target.value)}
                              />
                            </div>

                            {/* السجل (الشهور الماضية التي يتم تصفيرها) */}
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-extrabold text-neutral-500">السجل:</span>
                              <select
                                className="px-4 py-2 border border-neutral-200 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl text-xs font-black outline-none bg-white text-right text-neutral-700 shadow-sm cursor-pointer hover:bg-neutral-100 transition-colors"
                                value={reportMonth}
                                onChange={e => {
                                  if (e.target.value) {
                                    setReportMonth(e.target.value);
                                  }
                                }}
                              >
                                <option value="">--- اختر شهراً من السجل ---</option>
                                {(() => {
                                  const pastMonths = getPastMonths(selectedStaff);
                                  if (pastMonths.length === 0) {
                                    return <option value="" disabled>لا توجد شهور مؤرشفة سابقة</option>;
                                  }
                                  return pastMonths.map(ym => {
                                    const dateObj = new Date(parseInt(ym.split('-')[0]), parseInt(ym.split('-')[1]) - 1, 1);
                                    const formattedLabel = dateObj.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });
                                    const enLabel = dateObj.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
                                    return (
                                      <option key={ym} value={ym}>
                                        {formattedLabel} ({enLabel})
                                      </option>
                                    );
                                  });
                                })()}
                              </select>
                            </div>
                          </div>
                          <div className="text-[10px] text-neutral-400 font-bold bg-neutral-100 px-3 py-1.5 rounded-lg border border-neutral-200">
                            * يبدأ تقرير هذا الموظف ماليًا بالتصفر مطلع كل يوم 1 من الشهر الجديد تلقائياً.
                          </div>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 overflow-y-auto space-y-6 flex-1">
                          {/* Stats Grid */}
                          {(() => {
                            const stats = getMonthlyStatsForStaff(selectedStaff, reportMonth);
                            const totalMins = stats.latenessMins;
                            const hours = Math.floor(totalMins / 60);
                            const mins = totalMins % 60;
                            let lateString = "-";
                            if (totalMins > 0) {
                              lateString = hours > 0 && mins > 0 ? `${hours} س و ${mins} د` : hours > 0 ? `${hours} س` : `${mins} د`;
                            }

                            return (
                              <>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                  <div className="p-4 bg-red-50/50 border border-red-100 rounded-2xl text-right relative overflow-hidden shadow-sm">
                                    <span className="block text-[10px] font-black text-red-500 uppercase tracking-wider mb-1">الغياب والشهر</span>
                                    <span className="text-xl font-extrabold text-red-700">{stats.absences} يوم</span>
                                    <div className="absolute left-2.5 bottom-2.5 opacity-10 text-red-500"><CalendarX size={35} /></div>
                                  </div>

                                  <div className="p-4 bg-amber-50/50 border border-amber-100 rounded-2xl text-right relative overflow-hidden shadow-sm">
                                    <span className="block text-[10px] font-black text-amber-500 uppercase tracking-wider mb-1">التأخير المسجل</span>
                                    <span className="text-base font-extrabold text-amber-800 break-all">{lateString}</span>
                                    <div className="text-[9px] font-bold text-amber-500/80 mt-1">{stats.latenessDays} يوم تأخير</div>
                                    <div className="absolute left-2.5 bottom-2.5 opacity-10 text-amber-500"><Clock size={35} /></div>
                                  </div>

                                  <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl text-right relative overflow-hidden shadow-sm">
                                    <span className="block text-[10px] font-black text-indigo-500 uppercase tracking-wider mb-1">الخصومات الموقعة</span>
                                    <span className="text-xl font-extrabold text-indigo-700 font-mono">{stats.deductions} <span className="text-xs font-bold text-indigo-500">ج.م</span></span>
                                    <div className="absolute left-2.5 bottom-2.5 opacity-10 text-indigo-500"><Percent size={35} /></div>
                                  </div>

                                  <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-2xl text-right relative overflow-hidden shadow-sm">
                                    <span className="block text-[10px] font-black text-emerald-500 uppercase tracking-wider mb-1">إجمالي السلف</span>
                                    <span className="text-xl font-extrabold text-emerald-700 font-mono">{stats.loans} <span className="text-xs font-bold text-emerald-500">ج.م</span></span>
                                    <div className="absolute left-2.5 bottom-2.5 opacity-10 text-emerald-500"><DollarSign size={35} /></div>
                                  </div>
                                </div>

                                {/* Chronological Detailed Document Log of specified Month */}
                                <div className="space-y-3">
                                  <h3 className="text-xs font-extrabold text-neutral-800 flex items-center justify-start gap-1.5 border-b border-neutral-100 pb-2">
                                    <FileText size={14} className="text-purple-500" />
                                    <span>المستندات التفصيلية المسجلة لشهر ({reportMonth})</span>
                                  </h3>

                                  {/* Filter and display events chronologically */}
                                  {(() => {
                                    const monthAbs = (selectedStaff.absencesEntries || []).filter(e => e.date.startsWith(reportMonth));
                                    const monthLate = (selectedStaff.latenessEntries || []).filter(e => e.date.startsWith(reportMonth));
                                    const monthDeds = (selectedStaff.deductionsEntries || []).filter(e => e.date.startsWith(reportMonth));
                                    const monthLoans = (selectedStaff.loansEntries || []).filter(e => e.date.startsWith(reportMonth));

                                    const allEvents: Array<{ id: string, type: 'absence' | 'lateness' | 'deduction' | 'loan', date: string, desc: string, badge: string, color: string }> = [];

                                    monthAbs.forEach(e => {
                                      allEvents.push({
                                        id: e.id,
                                        type: 'absence',
                                        date: e.date,
                                        desc: e.reason ? `تم تقييد غياب: ${e.reason}` : 'تم تقييد غياب بدون بيان',
                                        badge: `غياب ${e.days} يوم`,
                                        color: 'red'
                                      });
                                    });

                                    monthLate.forEach(e => {
                                      const duration = `${e.hours > 0 ? `${e.hours} س ` : ''}${e.minutes > 0 ? `${e.minutes} د` : e.hours === 0 ? '0 د' : ''}`;
                                      allEvents.push({
                                        id: e.id,
                                        type: 'lateness',
                                        date: e.date,
                                        desc: `حالة تأخير مسجلة بالدقائق والساعات`,
                                        badge: `تأخير ${duration}`,
                                        color: 'amber'
                                      });
                                    });

                                    monthDeds.forEach(e => {
                                      allEvents.push({
                                        id: e.id,
                                        type: 'deduction',
                                        date: e.date,
                                        desc: e.reason ? `خصم مالي: ${e.reason}` : 'وقع خصم مالي على كشف المرتب',
                                        badge: `خصم ${e.amount} ج.م`,
                                        color: 'indigo'
                                      });
                                    });

                                    monthLoans.forEach(e => {
                                      allEvents.push({
                                        id: e.id,
                                        type: 'loan',
                                        date: e.date,
                                        desc: e.reason ? `صرف سلفة مستندة: ${e.reason}` : 'تم سحب سلفة مالية من الخزينة',
                                        badge: `سلفة ${e.amount} ج.م`,
                                        color: 'emerald'
                                      });
                                    });

                                    // Sort events by date descending
                                    allEvents.sort((a,b) => b.date.localeCompare(a.date));

                                    if (allEvents.length === 0) {
                                      return (
                                        <div className="text-center py-10 bg-neutral-50 rounded-2xl border border-dashed border-neutral-150 text-xs text-neutral-400 font-bold italic">
                                          لم تسجل أي مستندات مالية أو حضور أو غياب للموظف خلال شهر {reportMonth} ماليًا.
                                        </div>
                                      );
                                    }

                                    return (
                                      <div className="space-y-2 max-h-72 overflow-y-auto">
                                        {allEvents.map(ev => {
                                          let colorClasses = "bg-neutral-50 text-neutral-700 border-neutral-200";
                                          if (ev.color === 'red') colorClasses = "bg-red-50 text-red-700 border-red-150/40";
                                          if (ev.color === 'amber') colorClasses = "bg-amber-50 text-amber-800 border-amber-100";
                                          if (ev.color === 'indigo') colorClasses = "bg-indigo-50 text-indigo-700 border-indigo-150/40";
                                          if (ev.color === 'emerald') colorClasses = "bg-emerald-50 text-emerald-700 border-emerald-150/40";

                                          return (
                                            <div key={ev.id} className="p-3 bg-white border border-neutral-150 rounded-xl flex items-center justify-between hover:bg-neutral-50 text-xs">
                                              <span className="text-[10px] font-mono text-neutral-400 bg-neutral-100 px-2 py-0.5 rounded-lg border border-neutral-200">{ev.date}</span>
                                              <div className="flex items-center gap-3">
                                                <span className="text-neutral-600 font-bold">{ev.desc}</span>
                                                <span className={`px-2.5 py-1 text-[10px] font-black rounded-lg border ${colorClasses}`}>
                                                  {ev.badge}
                                                </span>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    );
                                  })()}
                                </div>
                              </>
                            );
                          })()}
                        </div>

                        {/* Footer */}
                        <div className="p-5 bg-neutral-50 border-t border-neutral-150 flex justify-between shrink-0">
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="px-5 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-extrabold text-xs border border-neutral-350 rounded-xl cursor-pointer transition-all flex items-center gap-1.5 shadow-sm"
                          >
                            <FileText size={13} />
                            <span>طباعة التقرير المالي</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsReportModalOpen(false);
                              setSelectedStaff(null);
                            }}
                            className="px-5 py-2.5 bg-neutral-800 hover:bg-neutral-900 text-white font-extrabold text-xs rounded-xl cursor-pointer transition-all shadow-md"
                          >
                            إغلاق النافذة
                          </button>
                        </div>
                      </motion.div>
                    </div>
                  )}
               </AnimatePresence>
            </motion.div>
          )}

          {activeTab === 'offers' && (
            <motion.div 
               key="offers"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
            >
               <Suspense fallback={<div className="h-96 bg-white rounded-3xl animate-pulse flex items-center justify-center font-bold text-neutral-400">Loading Offers...</div>}>
                 <OfferManager restaurantId={restaurantId || ''} />
               </Suspense>
            </motion.div>
          )}

          {activeTab === 'qr-tables' && (
             <motion.div 
                key="qr-tables"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
             >
                <Suspense fallback={<div className="h-96 bg-white rounded-3xl animate-pulse flex items-center justify-center font-bold text-neutral-400">Loading QR Generator...</div>}>
                  <TableQRGenerator restaurant={restaurant} />
                </Suspense>
             </motion.div>
          )}

          {activeTab === 'chats' && (
             <motion.div 
                key="chats"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
             >
                <Suspense fallback={<div className="h-96 bg-white rounded-3xl animate-pulse flex items-center justify-center font-bold text-neutral-400">Loading Chat Hub...</div>}>
                  <CustomerChatHub restaurantId={restaurantId!} />
                </Suspense>
             </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div 
               key="settings"
               initial={{ opacity: 0, y: 15 }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0, y: -15 }}
               transition={{ duration: 0.2 }}
               className="space-y-8 max-w-5xl mx-auto"
            >
              {/* Header Section */}
              <div className="bg-white p-8 rounded-3xl border border-neutral-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 text-right relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-brand-orange/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
                <div className="flex items-center gap-4 relative">
                  <div className="w-14 h-14 bg-brand-orange/10 rounded-2xl flex items-center justify-center shadow-lg shadow-brand-orange/5 shrink-0">
                    <SettingsIcon className="text-brand-orange w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-neutral-850">إعدادات الفرع والمنيو</h2>
                    <p className="text-neutral-500 font-bold text-sm mt-1">تخصيص الهوية البصرية، ربط المساعد الذكي وإدارة النظام بضغطة زر</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-4 py-2 rounded-2xl text-xs font-black relative shrink-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>النظام متصل وقابل للتحديث الفوري</span>
                </div>
              </div>

              {/* Bento Grid Settings */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-right">
                
                {/* 1. Visual Identiy Card (Primary color && Layout patterns) */}
                <div className="lg:col-span-12 bg-white rounded-3xl border border-neutral-100 shadow-sm overflow-hidden flex flex-col">
                  <div className="p-6 border-b border-neutral-50 bg-neutral-50/30 flex items-center gap-3">
                    <Palette className="text-brand-orange w-5 h-5" />
                    <h3 className="font-extrabold text-neutral-800 text-base">الهوية والتصميم والمظهر</h3>
                  </div>

                  <div className="p-8 md:p-10 grid grid-cols-1 xl:grid-cols-3 md:grid-cols-2 gap-10">
                    {/* Color choice */}
                    <div className="space-y-6">
                      <div>
                        <h4 className="font-extrabold text-neutral-800 text-sm">اللون الرئيسي للعلامة التجارية</h4>
                        <p className="text-xs text-neutral-400 font-medium mt-1">يتحكم هذا اللون في المظهر البصري والبرتقالي الافتراضي في لوحة التحكم وتصميم المنيو كلياً</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-5 xl:grid-cols-5 gap-3">
                        {[
                          { value: '#FF5A1F', label: 'البرتقالي الكلاسيكي (الافتراضي)', bg: 'bg-[#FF5A1F]' },
                          { value: '#000000', label: 'الأسود الفخم الأنيق', bg: 'bg-[#000000]' },
                          { value: '#2563EB', label: 'الأزرق التقني الحديث', bg: 'bg-[#2563EB]' },
                          { value: '#059669', label: 'الأخضر العضوي الصحي', bg: 'bg-[#059669]' },
                          { value: '#7C3AED', label: 'البنفسجي الإبداعي الملكي', bg: 'bg-[#7C3AED]' }
                        ].map(color => {
                          const isSelected = restaurant?.themeColor === color.value;
                          return (
                            <button 
                              key={color.value}
                              onClick={async () => {
                                try {
                                  setLoading(true);
                                  await updateDoc(doc(db, 'restaurants', restaurantId!), {
                                    themeColor: color.value
                                  });
                                  setRestaurant((prev: any) => ({ ...prev, themeColor: color.value }));
                                } catch (error) {
                                  console.error("Error updating theme color:", error);
                                } finally {
                                  setLoading(false);
                                }
                              }}
                              className={`flex flex-col items-center justify-center p-3.5 rounded-2xl border transition-all cursor-pointer relative group ${
                                isSelected 
                                  ? 'scale-102 ring-1 font-bold' 
                                  : 'bg-white border-neutral-150 hover:bg-neutral-50/50'
                              }`}
                              style={isSelected ? {
                                borderColor: color.value,
                                backgroundColor: `${color.value}0D`,
                                boxShadow: `0 4px 12px ${color.value}15`,
                                color: color.value
                              } : {}}
                              title={color.label}
                            >
                              <span 
                                className={`w-8 h-8 rounded-full shadow-md flex items-center justify-center ${color.bg}`}
                              >
                                {isSelected && (
                                  <Check size={14} className="text-white drop-shadow-md" />
                                )}
                              </span>
                              <span 
                                className="text-[10px] font-black mt-2 truncate max-w-full text-center group-hover:text-neutral-800 transition-colors"
                                style={isSelected ? { color: color.value } : { color: '#6B7280' }}
                              >
                                {color.label.split(' ')[0]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Menu Layout */}
                    <div className="space-y-6">
                      <div>
                        <h4 className="font-extrabold text-neutral-800 text-sm">طريقة عرض وترتيب المنتجات</h4>
                        <p className="text-xs text-neutral-400 font-medium mt-1">كيفية تنسيق الوجبات في الجوال أو صفحة الطلب المباشر</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        {/* Grid option */}
                        <button 
                          onClick={async () => {
                            try {
                              await updateDoc(doc(db, 'restaurants', restaurantId!), { menuLayout: 'grid' });
                              setRestaurant((prev: any) => ({ ...prev, menuLayout: 'grid' }));
                            } catch (error) {
                              console.error("Error setting menu layout:", error);
                            }
                          }}
                          className={`p-5 rounded-2xl border text-right transition-all cursor-pointer flex flex-col items-center gap-4 group ${
                            restaurant?.menuLayout === 'grid' || !restaurant?.menuLayout 
                              ? 'font-bold ring-1' 
                              : 'border-neutral-150 bg-white text-neutral-400 hover:bg-neutral-50/50'
                          }`}
                          style={(restaurant?.menuLayout === 'grid' || !restaurant?.menuLayout) ? {
                            borderColor: restaurant?.themeColor || '#FF5A1F',
                            backgroundColor: `${restaurant?.themeColor || '#FF5A1F'}0D`,
                            color: restaurant?.themeColor || '#FF5A1F'
                          } : {}}
                        >
                          <div className="w-full flex items-center justify-between">
                            <span className="text-xs font-black">تصنيف شبكي مدمج (Grid)</span>
                            <Grid size={16} style={{ color: (restaurant?.menuLayout === 'grid' || !restaurant?.menuLayout) ? (restaurant?.themeColor || '#FF5A1F') : '#9CA3AF' }} />
                          </div>
                          
                          {/* Grid visual representations */}
                          <div className="w-full grid grid-cols-3 gap-1.5 opacity-70 group-hover:opacity-100 transition-opacity">
                            <div className="aspect-square bg-slate-200/60 group-hover:bg-slate-300/40 rounded-md p-1 flex flex-col justify-end">
                              <div className="h-1 w-2/3 bg-neutral-400 rounded-xs" />
                            </div>
                            <div className="aspect-square bg-slate-200/60 group-hover:bg-slate-300/40 rounded-md p-1 flex flex-col justify-end">
                              <div className="h-1 w-2/3 bg-neutral-400 rounded-xs" />
                            </div>
                            <div className="aspect-square bg-slate-200/60 group-hover:bg-slate-300/40 rounded-md p-1 flex flex-col justify-end">
                              <div className="h-1 w-2/3 bg-neutral-400 rounded-xs" />
                            </div>
                          </div>
                        </button>

                        {/* List option */}
                        <button 
                          onClick={async () => {
                            try {
                              await updateDoc(doc(db, 'restaurants', restaurantId!), { menuLayout: 'list' });
                              setRestaurant((prev: any) => ({ ...prev, menuLayout: 'list' }));
                            } catch (error) {
                              console.error("Error setting menu layout:", error);
                            }
                          }}
                          className={`p-5 rounded-2xl border text-right transition-all cursor-pointer flex flex-col items-center gap-4 group ${
                            restaurant?.menuLayout === 'list' 
                              ? 'font-bold ring-1' 
                              : 'border-neutral-150 bg-white text-neutral-400 hover:bg-neutral-50/50'
                          }`}
                          style={restaurant?.menuLayout === 'list' ? {
                            borderColor: restaurant?.themeColor || '#FF5A1F',
                            backgroundColor: `${restaurant?.themeColor || '#FF5A1F'}0D`,
                            color: restaurant?.themeColor || '#FF5A1F'
                          } : {}}
                        >
                          <div className="w-full flex items-center justify-between">
                            <span className="text-xs font-black">قائمة أفقية تفصيلية (List)</span>
                            <List size={16} style={{ color: restaurant?.menuLayout === 'list' ? (restaurant?.themeColor || '#FF5A1F') : '#9CA3AF' }} />
                          </div>
                          
                          {/* List visual representations */}
                          <div className="w-full space-y-1.5 opacity-70 group-hover:opacity-100 transition-opacity">
                            <div className="h-4 bg-slate-200/60 group-hover:bg-slate-300/40 rounded-md p-1 flex items-center gap-1.5">
                              <div className="w-2.5 h-2.5 bg-neutral-400 rounded-full" />
                              <div className="h-1 w-1/2 bg-neutral-400 rounded-xs" />
                            </div>
                            <div className="h-4 bg-slate-200/60 group-hover:bg-slate-300/40 rounded-md p-1 flex items-center gap-1.5">
                              <div className="w-2.5 h-2.5 bg-neutral-400 rounded-full" />
                              <div className="h-1 w-1/3 bg-neutral-400 rounded-xs" />
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* System Background Customizer */}
                    <div className="space-y-6">
                      <div>
                        <h4 className="font-extrabold text-neutral-800 text-sm">ثيم وخلفية لوحة التحكم</h4>
                        <p className="text-xs text-neutral-400 font-medium mt-1">تخصيص لون الخلفية والبطاقات داخل لوحة تحكم مطعمك</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-1 gap-2.5">
                        {[
                          { id: 'white', name: 'أبيض ناصع (كلاسيك)', cardBg: 'bg-white border-neutral-200', text: 'text-neutral-800' },
                          { id: 'cream', name: 'بيج دافئ (كريمي)', cardBg: 'bg-[#FCFAF5] border-[#E8E4D5]', text: 'text-neutral-800' },
                          { id: 'mint', name: 'نعناعي هادئ (بارد)', cardBg: 'bg-[#FBFFFD] border-[#DCE4E0]', text: 'text-neutral-800' },
                          { id: 'lavender', name: 'سماوي (لافندر)', cardBg: 'bg-[#FCFBFF] border-[#E2E1EB]', text: 'text-neutral-800' },
                          { id: 'dark', name: 'داكن فخم (ليلي)', cardBg: 'bg-[#171721] border-[#2D2D3B]', text: 'text-white' }
                        ].map(bg => {
                          const isSelected = restaurant?.systemBg === bg.id || (!restaurant?.systemBg && bg.id === 'white');
                          return (
                            <button
                              key={bg.id}
                              onClick={async () => {
                                try {
                                  setLoading(true);
                                  await updateDoc(doc(db, 'restaurants', restaurantId!), {
                                    systemBg: bg.id
                                  });
                                  setRestaurant((prev: any) => ({ ...prev, systemBg: bg.id }));
                                } catch (error) {
                                  console.error("Error updating system background theme:", error);
                                } finally {
                                  setLoading(false);
                                }
                              }}
                              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-right transition-all cursor-pointer group ${
                                isSelected ? 'ring-2 font-bold' : 'hover:bg-neutral-50/50'
                              } ${bg.cardBg}`}
                              style={isSelected ? {
                                borderColor: restaurant?.themeColor || '#FF5A1F',
                                boxShadow: `0 4px 12px ${restaurant?.themeColor || '#FF5A1F'}15`
                              } : {}}
                            >
                              <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${isSelected ? 'border-transparent' : 'border-neutral-300'}`} style={isSelected ? { backgroundColor: restaurant?.themeColor || '#FF5A1F' } : {}}>
                                {isSelected && <Check size={10} className="text-white font-extrabold" />}
                              </div>
                              <span className={`text-[12px] font-bold ${bg.text}`}>{bg.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. AI Connection Integration Core Card */}
                <div className="lg:col-span-12 bg-white rounded-3xl border border-neutral-100 shadow-sm overflow-hidden flex flex-col">
                  <div className="p-6 border-b border-neutral-50 bg-neutral-50/30 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Sparkles className="text-brand-orange w-5 h-5 animate-pulse" />
                      <h3 className="font-extrabold text-neutral-800 text-base">بوابة الذكاء الاصطناعي والتحليلات الذكية</h3>
                    </div>
                    <span className="bg-orange-50 text-brand-orange text-[10px] font-black px-2.5 py-1 rounded-full">تكامل ذكي سريع 🚀</span>
                  </div>

                  <div className="p-8 md:p-10 text-right space-y-6">
                    <div>
                      <h4 className="font-extrabold text-neutral-850 text-sm">مفتاح اتصال المساعد الذكي (Gemini API Key)</h4>
                      <p className="text-xs text-neutral-400 font-medium mt-1">
                        يربط النظام بنموذج Google Gemini 2.5 لتشغيل لوحة تحليلات المبيعات الذكية، مساعد الكاشير، والدردشة المباشرة مع المدير لتحسين قائمة الطعام.
                      </p>
                    </div>

                    <div className="flex flex-col md:flex-row gap-4">
                      <div className="relative flex-1">
                        <input 
                          type={showApiKey ? "text" : "password"} 
                          placeholder="مثال: AIzaSyBgHwXyZb..." 
                          defaultValue={restaurant?.aiApiKey || ''}
                          className="w-full px-5 py-3.5 bg-neutral-50/80 hover:bg-neutral-50 border border-neutral-200 focus:bg-white focus:border-neutral-800 focus:ring-1 focus:ring-neutral-800 rounded-2xl text-sm font-bold outline-none text-left transition-all"
                          dir="ltr"
                          onBlur={async (e) => {
                            const val = e.target.value.trim();
                            if (val !== (restaurant?.aiApiKey || '')) {
                              try {
                                const { doc, updateDoc } = await import('firebase/firestore');
                                const { db } = await import('../../lib/firebase');
                                await updateDoc(doc(db, 'restaurants', restaurantId!), {
                                  aiApiKey: val
                                });
                                setRestaurant((prev: any) => ({ ...prev, aiApiKey: val }));
                              } catch (error) {
                                console.error("Error updating AI Key:", error);
                              }
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowApiKey(!showApiKey)}
                          className="absolute inset-y-0 right-4 flex items-center text-neutral-400 hover:text-neutral-700 transition-colors"
                        >
                          {showApiKey ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>

                      <div className="flex items-center gap-2 bg-neutral-50 border border-neutral-200 rounded-2xl p-4 md:w-80 shrink-0">
                        <HelpCircle className="text-neutral-400 w-5 h-5 shrink-0" />
                        <span className="text-xs font-bold text-neutral-500 leading-relaxed">
                          أدخل الرمز ثم اضغط في أي مكان خارج الحقل لحفظ الرمز بنجاح وتفعيل خدمات الذكاء الاصطناعي.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Advanced Settings - Danger Zone */}
                <div className="lg:col-span-12 bg-white rounded-3xl border border-red-50 shadow-sm overflow-hidden flex flex-col">
                  <div className="p-6 border-b border-red-50/60 bg-red-50/10 flex items-center gap-3">
                    <AlertTriangle className="text-red-500 w-5 h-5" />
                    <h3 className="font-extrabold text-red-950 text-base">خيارات متقدمة (منطقة الخطر)</h3>
                  </div>

                  <div className="p-8 md:p-10 text-right grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                    <div className="space-y-2">
                      <h4 className="font-extrabold text-neutral-850 text-sm">مسح ذاكرة الكاش بالكامل</h4>
                      <p className="text-xs text-neutral-400 font-medium leading-relaxed">
                        ⚠️ قم باستخدام هذا الخيار فقط إذا كانت لوحة التحكم تظهر لك مبيعات قديمة، أو جداول تحتوي على تناقضات برمجية، أو بيانات فارغة بشكل خاطئ. سيقوم هذا الإجراء بإعادة ضبط الذاكرة المؤقتة وتسجيل الدخول لتحديث البيانات بدقة متناهية من خوادم السحاب مجدداً.
                      </p>
                    </div>

                    <div className="flex flex-col gap-3 max-w-sm mr-auto w-full">
                      <button 
                        onClick={() => { localStorage.clear(); window.location.reload(); }}
                        className="w-full px-6 py-4 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl font-black text-sm transition-all flex items-center justify-center gap-2.5 cursor-pointer active:scale-95 border border-red-100"
                      >
                        <Trash2 size={16} />
                        <span>مسح ذاكرة التخزين المؤقت (Clear Cache)</span>
                      </button>
                      <div className="bg-amber-50/50 border border-amber-100 p-3.5 rounded-xl text-[10px] font-black text-amber-800 text-center leading-normal">
                        ملاحظة: سيتم إعادة توجيهك لصفحة تسجيل الدخول مباشرة بعد الضغط على الإجراء.
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  </ErrorBoundary>
  );
}
