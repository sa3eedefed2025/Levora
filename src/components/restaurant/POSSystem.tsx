import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  monitorTables, 
  initializeTables, 
  addTable,
  updateTable,
  deleteTable,
  createOrder, 
  addItemToOrder, 
  removeItemFromOrder,
  updateItemQuantity,
  startServiceSession,
  stopServiceSession,
  closeOrder,
  monitorActiveOrder,
  resetOrder,
  transferOrder,
  deleteOrder,
  monitorHistory,
  monitorAllActiveOrders,
  monitorPrinterSettings,
  savePrinterSettings,
  createDeliveryOrder,
  getCustomerByPhone,
  monitorCustomers,
  sendWhatsAppOrderNotification,
  sendWhatsAppOnTheWayNotification,
  updateOrderStatus,
  logActivity,
  startWaiterShift,
  endWaiterShift
} from '../../services/posService';
import { useNavigate } from 'react-router-dom';
import { LevoraLogo } from '../LevoraLogo';
import { useAuth } from '../../contexts/AuthContext';
import { POSTable, POSOrder, Product, POSServiceSession, Category, ProductVariant, PrinterSettings, Customer, Staff } from '../../types';
import { 
  Plus, 
  Minus,
  Trash2, 
  Clock, 
  StopCircle, 
  CheckCircle2, 
  Search,
  Calendar,
  Filter,
  Monitor,
  Gamepad2,
  DoorOpen,
  Coffee,
  Zap,
  X,
  CreditCard,
  Utensils,
  ChevronLeft,
  Timer,
  LayoutGrid,
  ZapOff,
  History,
  RotateCcw,
  Pause,
  ChevronRight,
  Settings,
  Repeat,
  Printer,
  Grid,
  Layout,
  Box,
  Bell,
  Bike,
  Phone,
  User,
  Lock,
  MapPin,
  SearchCode,
  Users,
  Map,
  MessageSquare,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { safeText } from '../../lib/render';
import { useLiveDuration, formatDuration } from '../../hooks/useLivePOS';
import { db } from '../../lib/firebase';
import { collection, onSnapshot, query, where, getDocs, limit, doc, setDoc, updateDoc, getDoc } from 'firebase/firestore';

interface POSSystemProps {
  restaurantId: string;
  products: Product[];
  categories?: Category[];
}

// Sub-component for Live Session Row
const SessionRow = ({ session, onStop }: { session: POSServiceSession, onStop: (id: string) => void }) => {
  const isRunning = session.status === 'running';
  const liveSeconds = useLiveDuration(session.startTime, isRunning);
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-6 rounded-2xl border-2 transition-all ${isRunning ? 'border-brand-orange bg-brand-orange/5' : 'border-border-main bg-white'}`}
    >
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-3">
          <div className={`p-3 sm:p-4 rounded-xl ${isRunning ? 'bg-brand-orange text-white animate-pulse shadow-md shadow-brand-orange/20' : 'bg-brand-gray text-text-muted'}`}>
            <Clock size={16} className="sm:size-5" />
          </div>
          <div>
            <p className="text-lg sm:text-xl font-bold text-text-main">{session.name}</p>
            <p className="text-[9px] sm:text-[10px] text-text-muted font-bold uppercase tracking-widest">{session.pricePerHour} ج.م / ساعة</p>
          </div>
        </div>
        {isRunning && (
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onStop(session.id)}
            className="flex items-center gap-2 sm:gap-3 px-4 sm:px-6 py-2 sm:py-3 bg-red-500 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md hover:bg-red-600 transition-all shrink-0"
          >
            <StopCircle size={16} className="sm:size-4" />
            إيقاف
          </motion.button>
        )}
      </div>
      
      <div className="flex justify-between items-end mt-4 pt-4 border-t border-border-main">
        <div className="min-w-0 pr-2">
           <p className="text-[9px] sm:text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1">المدة</p>
           <div className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-lg font-bold text-text-main truncate">
             <Timer size={14} className={`shrink-0 ${isRunning ? 'text-brand-orange' : 'text-text-muted'}`} />
             <span className="truncate">
               {isRunning 
                 ? `${Math.floor(liveSeconds / 60)} د (${formatDuration(liveSeconds)})` 
                 : `${session.durationMinutes || 0} د`
               }
             </span>
           </div>
        </div>
        <div className="text-left shrink-0">
           <p className="text-[9px] sm:text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1">المبلغ</p>
           <p className="text-xl sm:text-3xl font-bold text-text-main">
              {isRunning ? '---' : `${session.total} ج`}
           </p>
        </div>
      </div>
    </motion.div>
  );
};

export default function POSSystem({ restaurantId, products, categories = [] }: POSSystemProps) {
  const navigate = useNavigate();
  const { logout } = useAuth();

  // ==========================================
  // STAFF, WAITER PIN WORKFLOW & SHIFT STATES
  // ==========================================
  const [currentStaff, setCurrentStaff] = useState<Staff | null>(() => {
    const saved = localStorage.getItem('restoflow_current_staff');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });
  
  const [activeShift, setActiveShift] = useState<any | null>(() => {
    const saved = localStorage.getItem('restoflow_active_shift');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [showPinOverlay, setShowPinOverlay] = useState(!localStorage.getItem('restoflow_current_staff'));
  const [pinTargetUser, setPinTargetUser] = useState<Staff | null>(null);
  const [pinBuffer, setPinBuffer] = useState('');
  const [pinError, setPinError] = useState('');

  // Manager override states
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideAction, setOverrideAction] = useState<{ name: string; exec: () => void } | null>(null);
  const [overridePin, setOverridePin] = useState('');
  const [overrideError, setOverrideError] = useState('');

  // Shifts and staff listener
  useEffect(() => {
    if (!restaurantId) return;
    
    // Listen to real-time staff list
    const qStaff = query(collection(db, 'restaurants', restaurantId, 'staff'));
    const unsubStaff = onSnapshot(qStaff, (snap) => {
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Staff));
      setStaffList(list);
    });

    return () => {
      unsubStaff();
    };
  }, [restaurantId]);

  // Sync currentStaff and activeShift to localStorage
  useEffect(() => {
    if (currentStaff) {
      localStorage.setItem('restoflow_current_staff', JSON.stringify(currentStaff));
    } else {
      localStorage.removeItem('restoflow_current_staff');
      localStorage.removeItem('restoflow_active_shift');
      setActiveShift(null);
    }
  }, [currentStaff]);

  useEffect(() => {
    if (activeShift) {
      localStorage.setItem('restoflow_active_shift', JSON.stringify(activeShift));
    } else {
      localStorage.removeItem('restoflow_active_shift');
    }
  }, [activeShift]);

  const [posView, setPosView] = useState<'tables' | 'history' | 'settings' | 'monitor' | 'printer_settings' | 'delivery' | 'customers'>('tables');
  const [view, setView] = useState<'tables' | 'billing'>('tables');
  const [tables, setTables] = useState<POSTable[]>([]);
  const [selectedTable, setSelectedTable] = useState<POSTable | null>(null);
  const [activeOrder, setActiveOrder] = useState<POSOrder | null>(null);
  const [activeTab, setActiveTab] = useState<'products' | 'services'>('products');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);
  const [dbStatus, setDbStatus] = useState<string>('loading');
  const [selectedProductRefinement, setSelectedProductRefinement] = useState<Product | null>(null);
  const [showCheckoutConfirm, setShowCheckoutConfirm] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showVariantsPopupId, setShowVariantsPopupId] = useState<string | null>(null);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [historyOrders, setHistoryOrders] = useState<POSOrder[]>([]);
  const [selectedHistoryOrder, setSelectedHistoryOrder] = useState<POSOrder | null>(null);
  const [activeOrders, setActiveOrders] = useState<POSOrder[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historyDateFilter, setHistoryDateFilter] = useState('');
  const [historyHourFilter, setHistoryHourFilter] = useState('');
  const [selectedMonitorOrder, setSelectedMonitorOrder] = useState<POSOrder | null>(null);
  const [printerSettings, setPrinterSettings] = useState<PrinterSettings | null>(null);
  const [isSavingPrinter, setIsSavingPrinter] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem('restoflow_notifications');
    if (saved) return JSON.parse(saved);
    return [
      { id: 1, title: 'ترحيب بالنظام الجديد', message: 'تم تحديث نظام Levora بنجاح لتتبع الطلبات لحظياً.', time: 'منذ قليل', type: 'info', deleted: false },
      { id: 2, title: 'تنبيه طاولات', message: 'هناك طاولات نشطة منذ أكثر من ساعتين بدون دفع.', time: 'منذ ساعة', type: 'warning', deleted: false },
      { id: 3, title: 'تحديثات مستقبلية', message: 'سيتم إضافة دعم الربط مع تطبيقات التوصيل قريباً.', time: 'اليوم', type: 'success', deleted: false }
    ];
  });
  const [deletedNotifications, setDeletedNotifications] = useState(() => {
    const saved = localStorage.getItem('restoflow_deleted_notifications');
    return saved ? JSON.parse(saved) : [];
  });
  const [showHistory, setShowHistory] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [showSecondaryPhone, setShowSecondaryPhone] = useState(false);
  const [showSecondaryAddress, setShowSecondaryAddress] = useState(false);
  const [deliveryForm, setDeliveryForm] = useState({ 
    name: '', 
    phone: '', 
    address: '',
    secondaryPhone: '',
    secondaryAddress: ''
  });
  const [isFindingCustomer, setIsFindingCustomer] = useState(false);
  const [selectedDeliveryOrderId, setSelectedDeliveryOrderId] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('restoflow_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('restoflow_deleted_notifications', JSON.stringify(deletedNotifications));
  }, [deletedNotifications]);

  const clearAllNotifications = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletedNotifications(prev => [...notifications, ...prev]);
    setNotifications([]);
  };

  const removeNotification = (id: number) => {
    const notif = notifications.find(n => n.id === id);
    if (notif) {
      setDeletedNotifications(prev => [notif, ...prev]);
      setNotifications(prev => prev.filter(n => n.id !== id));
    }
  };

  const restoreNotification = (id: number) => {
    const notif = deletedNotifications.find(n => n.id === id);
    if (notif) {
      setNotifications(prev => [notif, ...prev]);
      setDeletedNotifications(prev => prev.filter(n => n.id !== id));
    }
  };

  const permanentlyDeleteNotification = (id: number) => {
    setDeletedNotifications(prev => prev.filter(n => n.id !== id));
  };

  // ==========================================
  // STAFF PIN & OVERRIDE HANDLERS
  // ==========================================
  const handlePinDigitPress = async (digit: string) => {
    if (!pinTargetUser) return;
    setPinError('');
    const newBuffer = pinBuffer + digit;
    
    // Stop at 6 digits
    if (newBuffer.length > 6) return;
    setPinBuffer(newBuffer);

    // If buffer length reaches target user PIN length, verify automatically
    const targetPin = pinTargetUser.pin || '1234';
    if (newBuffer.length === targetPin.length) {
      if (newBuffer === targetPin) {
        // Success!
        setCurrentStaff(pinTargetUser);
        
        // Log activity
        await logActivity(restaurantId, {
          userId: pinTargetUser.id,
          userName: pinTargetUser.name,
          role: pinTargetUser.role,
          action: 'shift_login',
          details: `تسجيل الدخول لجهاز الكاشير بمسمى (${pinTargetUser.role})`
        });

        // Automatically load or create shift for waiters & cashiers
        if (pinTargetUser.role === 'waiter' || pinTargetUser.role === 'cashier') {
          try {
            const shiftId = await startWaiterShift(restaurantId, pinTargetUser.id, pinTargetUser.name, pinTargetUser.branch || 'الفرع الرئيسي');
            setActiveShift({
              id: shiftId,
              restaurantId,
              staffId: pinTargetUser.id,
              staffName: pinTargetUser.name,
              clockIn: new Date().toISOString(),
              status: 'active',
              ordersCount: 0,
              salesTotal: 0,
              branch: pinTargetUser.branch || 'الفرع الرئيسي'
            });
          } catch (e) {
            console.error("Failed to start shift:", e);
          }
        }

        // Hide overlay & reset buffers
        setShowPinOverlay(false);
        setPinTargetUser(null);
        setPinBuffer('');
      } else {
        // Invalid PIN
        setPinError('الكود السري المدخل غير صحيح يرجى المحاولة مجدداً!');
        setPinBuffer('');
      }
    }
  };

  const handlePinClear = () => {
    setPinBuffer('');
    setPinError('');
  };

  const handleLogoutStaff = async () => {
    if (!currentStaff) return;
    try {
      await logActivity(restaurantId, {
        userId: currentStaff.id,
        userName: currentStaff.name,
        role: currentStaff.role,
        action: 'shift_logout',
        details: 'تسجيل الخروج وقفل شاشة تابلت نقطة البيع'
      });
      
      // Clear session
      setCurrentStaff(null);
      setActiveShift(null);
      localStorage.removeItem('restoflow_current_staff');
      localStorage.removeItem('restoflow_active_shift');
      setShowPinOverlay(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleManagerOverrideSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setOverrideError('');
    
    // Find manager or owner with the entered PIN
    const supervisor = staffList.find(s => s.pin === overridePin && (s.role === 'owner' || s.role === 'manager'));
    if (supervisor) {
      if (overrideAction) {
        await logActivity(restaurantId, {
          userId: currentStaff?.id || 'unknown',
          userName: currentStaff?.name || 'مستعمل مجهول',
          role: currentStaff?.role || 'staff',
          action: 'order_edit',
          details: `إذن وتفويض من المشرف ${supervisor.name} للعملية: "${overrideAction.name}"`
        });
        overrideAction.exec();
      }
      setShowOverrideModal(false);
      setOverrideAction(null);
      setOverridePin('');
    } else {
      setOverrideError('الرمز السري غير صحيح أو لا ينتمي لمدير أو مالك مخوّل بالصلاحية!');
    }
  };
  
  const [psPricing, setPsPricing] = useState(() => {
    const saved = localStorage.getItem('restoflow_ps_pricing');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return [
      { id: 'ps4', name: 'بلايستيشن 4', single: 50, double: 70, type: 'ps' },
      { id: 'ps5', name: 'بلايستيشن 5', single: 80, double: 100, type: 'ps' },
      { id: 'match', name: 'مشاهدة مباريات', single: 30, double: 50, type: 'match' },
      { id: 'vip_room', name: 'غرفة VIP', single: 100, double: 150, type: 'room' }
    ];
  });

  useEffect(() => {
    localStorage.setItem('restoflow_ps_pricing', JSON.stringify(psPricing));
  }, [psPricing]);

  const [selectedServiceType, setSelectedServiceType] = useState<string | null>(null);

  // Load tables
  useEffect(() => {
    const unsub = monitorTables(restaurantId, (data) => {
      setTables(data);
      if (data.length === 0) initializeTables(restaurantId, 15);
      setLoading(false);
      setDbStatus('ready');
    });
    return unsub;
  }, [restaurantId]);

  // Load history
  useEffect(() => {
    if (!restaurantId) return;
    return monitorHistory(restaurantId, (data) => {
      setHistoryOrders(data);
    });
  }, [restaurantId]);

  // Sort history orders by table number first, then room
  const sortedHistoryOrders = useMemo(() => {
    return [...historyOrders].sort((a, b) => {
      const isARoom = (a.tableNumber || '').toLowerCase().includes('room') || (a.tableNumber || '').includes('روم');
      const isBRoom = (b.tableNumber || '').toLowerCase().includes('room') || (b.tableNumber || '').includes('روم');
      
      // If one is room and other is table, put table first
      if (isARoom && !isBRoom) return 1;
      if (!isARoom && isBRoom) return -1;
      
      // Otherwise sort by numeric value in tableNumber
      const numA = parseInt((a.tableNumber || '').replace(/\D/g, '')) || 0;
      const numB = parseInt((b.tableNumber || '').replace(/\D/g, '')) || 0;
      
      if (numA !== numB) return numA - numB;
      
      // Fallback to string comparison
      return (a.tableNumber || '').localeCompare(b.tableNumber || '', 'ar');
    });
  }, [historyOrders]);

  // Monitor all active orders for monitor view
  useEffect(() => {
    if (!restaurantId) return;
    const unsub = monitorAllActiveOrders(restaurantId, orders => {
      // Filter out empty orders to prevent "stuck" data appearing in monitor
      setActiveOrders(orders.filter((o: any) => 
        (Number(o.total) > 0) || 
        (o.items && o.items.length > 0) || 
        (o.sessions && o.sessions.length > 0 && o.sessions.some((s: any) => s.status === 'running' || (s.total || 0) > 0)) ||
        o.isDelivery
      ));
    });
    return () => unsub();
  }, [restaurantId]);

  // Monitor printer settings
  useEffect(() => {
    if (!restaurantId) return;
    const unsub = monitorPrinterSettings(restaurantId, settings => {
      setPrinterSettings(settings);
    });
    return () => unsub();
  }, [restaurantId]);

  const filteredHistoryOrders = useMemo(() => {
    return sortedHistoryOrders.filter(order => {
      // 1. Search Query (Table/Room)
      if (historySearchQuery) {
        const queryVal = historySearchQuery.toLowerCase();
        const tableVal = (order.tableNumber || '').toLowerCase();
        if (!tableVal.includes(queryVal)) return false;
      }

      // 2. Date Filter
      const completedAt = order.completedAt ? (order.completedAt as any).toDate() : null;
      if (historyDateFilter && completedAt) {
        const filterDate = new Date(historyDateFilter);
        if (
          completedAt.getFullYear() !== filterDate.getFullYear() ||
          completedAt.getMonth() !== filterDate.getMonth() ||
          completedAt.getDate() !== filterDate.getDate()
        ) {
          return false;
        }
      } else if (historyDateFilter && !completedAt) {
        return false;
      }

      // 3. Hour Filter
      if (historyHourFilter && completedAt) {
        const filterHour = parseInt(historyHourFilter);
        if (completedAt.getHours() !== filterHour) return false;
      } else if (historyHourFilter && !completedAt) {
        return false;
      }

      return true;
    });
  }, [sortedHistoryOrders, historySearchQuery, historyDateFilter, historyHourFilter]);

  // Load active order
  useEffect(() => {
    const orderIdToWatch = selectedTable?.activeOrderId || selectedDeliveryOrderId;
    if (orderIdToWatch) {
      return monitorActiveOrder(orderIdToWatch, (order) => {
        setActiveOrder(order);
      });
    } else {
      setActiveOrder(null);
    }
  }, [selectedTable, selectedDeliveryOrderId]);
  
  // Customer lookup logic when typing phone number
  useEffect(() => {
    if (!showDeliveryModal || !deliveryForm.phone || deliveryForm.phone.length < 8) return;

    const lookupCustomer = async () => {
      setIsFindingCustomer(true);
      try {
        const customer = await getCustomerByPhone(restaurantId, deliveryForm.phone);
        if (customer) {
          // Only update if current fields are empty or user hasn't typed much
          setDeliveryForm(prev => ({
            ...prev,
            name: prev.name || customer.name,
            address: prev.address || customer.address,
            secondaryPhone: prev.secondaryPhone || customer.secondaryPhone || '',
            secondaryAddress: prev.secondaryAddress || customer.secondaryAddress || ''
          }));
          
          if (customer.secondaryPhone) setShowSecondaryPhone(true);
          if (customer.secondaryAddress) setShowSecondaryAddress(true);
        }
      } catch (err) {
        console.error('Error finding customer:', err);
      } finally {
        setIsFindingCustomer(false);
      }
    };

    const timeoutId = setTimeout(lookupCustomer, 800); // 800ms debounce
    return () => clearTimeout(timeoutId);
  }, [deliveryForm.phone, showDeliveryModal, restaurantId]);

  // Load customers
  useEffect(() => {
    if (!restaurantId) return;
    return monitorCustomers(restaurantId, (data) => {
      setCustomers(data);
    });
  }, [restaurantId]);

  // ULTRA-FAST FILTERING
  const filteredProducts = useMemo(() => {
    if (products.length === 0) return [];
    
    const activeCatIds = new Set(categories.filter(c => c.isActive !== false).map(c => c.id));

    return products.filter(p => {
      if (p.isDeleted) return false;
      if (p.isAvailable === false) return false;

      if (p.categoryId && !activeCatIds.has(p.categoryId)) return false;

      const search = searchQuery.toLowerCase().trim();
      const matchesSearch = !search || 
        (p.nameAr || '').toLowerCase().includes(search) || 
        (p.nameEn || '').toLowerCase().includes(search);
      
      if (!matchesSearch) return false;
      
      if (!selectedCategory || selectedCategory === 'all') return true;

      return p.categoryId === selectedCategory;
    });
  }, [products, categories, searchQuery, selectedCategory]);

  const handleTableClick = (table: POSTable) => {
    setSelectedDeliveryOrderId(null);
    setSelectedTable(table);
    setView('billing');
  };

  const handleDeliveryClick = (order: POSOrder) => {
    setSelectedTable(null);
    setSelectedDeliveryOrderId(order.id);
    setView('billing');
  };

  const handleCreateDelivery = async () => {
    if (!deliveryForm.name || !deliveryForm.phone) {
      alert("يرجى إدخال الاسم ورقم الهاتف");
      return;
    }
    const waiterInfo = currentStaff ? { waiterId: currentStaff.id, waiterName: currentStaff.name } : {};
    const orderId = await createDeliveryOrder(restaurantId, deliveryForm, waiterInfo);
    if (orderId) {
      setSelectedTable(null);
      setSelectedDeliveryOrderId(orderId);
      setView('billing');
      setShowDeliveryModal(false);
      setShowSecondaryPhone(false);
      setShowSecondaryAddress(false);
      setDeliveryForm({ 
        name: '', 
        phone: '', 
        address: '', 
        secondaryPhone: '', 
        secondaryAddress: '' 
      });
    }
  };

  const handleOpenTable = async () => {
    if (!selectedTable) return;
    const waiterInfo = currentStaff ? { waiterId: currentStaff.id, waiterName: currentStaff.name } : {};
    const orderId = await createOrder(restaurantId, selectedTable.id, selectedTable.number, waiterInfo);
    setSelectedTable(prev => prev ? { ...prev, status: 'occupied', activeOrderId: orderId } : null);
  };

  const handleAddProduct = (p: Product) => {
    if (p.variants && p.variants.length > 0) {
      setSelectedProductRefinement(p);
    } else {
      handleAddDirect(p);
    }
  };

  const handleAddDirect = async (p: Product, variant?: ProductVariant) => {
    if (!activeOrder) return;
    setLastAddedId(p.id);
    setTimeout(() => setLastAddedId(null), 500);
    const variantName = variant ? (variant.nameAr || variant.nameEn || (variant as any).name || '') : '';
    const productName = p.nameAr || p.nameEn || p.name || 'Product';
    const displayName = variant ? `${productName} (${variantName})` : productName;

    await addItemToOrder(activeOrder.id, {
      productId: p.id,
      name: displayName,
      price: variant ? variant.price : p.price,
      quantity: 1
    });
    if (selectedProductRefinement) setSelectedProductRefinement(null);
  };

  const handleUpdateQty = async (itemId: string, delta: number) => {
    if (!activeOrder) return;
    await updateItemQuantity(activeOrder.id, itemId, delta);
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!activeOrder) return;
    
    // Waiters are restricted from deleting items without a supervisor bypass sign-off
    if (currentStaff?.role === 'waiter') {
      setOverrideAction({
        name: 'حذف صنف من الطلب النشط',
        exec: async () => {
          await removeItemFromOrder(activeOrder.id, itemId);
        }
      });
      setShowOverrideModal(true);
      return;
    }

    await removeItemFromOrder(activeOrder.id, itemId);
  };

  const handleToggleSession = async (type: string) => {
    if (!activeOrder) return;
    const running = activeOrder.sessions.find(s => s.type.startsWith(type) && s.status === 'running');
    if (running) {
      await stopServiceSession(activeOrder.id, running.id);
    } else {
      setSelectedServiceType(type);
    }
  };

   const handleTransferOrder = async (targetTableId: string) => {
    if (!activeOrder || !selectedTable) return;
    
    const targetTable = tables.find(t => t.id === targetTableId);
    if (!targetTable) return;

    try {
      await transferOrder(activeOrder.id, selectedTable.id, targetTableId, targetTable.number);
      // Change view back to tables or update selected table to the new one
      setView('tables');
      setSelectedTable(null);
      setShowTransferModal(false);
    } catch (error) {
      console.error("Error transferring order:", error);
    }
  };

  const handleStartSessionWithMode = async (type: string, mode: 'single' | 'double') => {
    if (!activeOrder) return;
    
    const service = psPricing.find(s => s.id === type);
    if (!service) return;
    
    const price = mode === 'single' ? service.single : service.double;
    const modeName = mode === 'single' ? 'فردي' : 'زوجي';

    await startServiceSession(activeOrder.id, {
      type: `${type}_${mode}`,
      name: `${service.name} - ${modeName}`,
      pricePerHour: price
    });
    setSelectedServiceType(null);
  };

  const handleStopSession = async (sessionId: string) => {
    if (!activeOrder) return;
    await stopServiceSession(activeOrder.id, sessionId);
  };

  const handleCheckout = async () => {
    if (!activeOrder) return;

    setIsClosing(true);
    try {
      
      // ==========================================
      // AUTOMATIC STOCK DEDUCTION (INVENTORY MVP)
      // ==========================================
      // 1. Fetch Recipes for activeOrder items
      // 2. For each item in order:
      //      const recipe = recipes.find(r => r.productId === item.productId);
      //      recipe?.items.forEach(req => {
      //         deductFromInventory(req.ingredientId, req.quantityUsed * item.quantity);
      //         logInventoryTransaction('sale', req.ingredientId, req.quantityUsed * item.quantity);
      //      });
      // ==========================================

      const staffInfo = currentStaff ? { id: currentStaff.id, name: currentStaff.name } : undefined;
      await closeOrder(activeOrder.id, selectedTable?.id, staffInfo);

      // Register payment in the Treasury / Cashbox System automatically
      try {
        const financialTx = {
          id: Math.random().toString(36).substr(2, 9),
          restaurantId: activeOrder.restaurantId || restaurantId || '',
          type: 'revenue' as const,
          amount: activeOrder.total,
          category: 'مبيعات',
          paymentMethod: 'كاش',
          source: activeOrder.isDelivery ? 'توصيل ديليفري' : 'طلب مباشر',
          notes: `فاتورة كاشير رقم #${activeOrder.id.slice(-4)}` + (selectedTable ? ` - طاولة ${selectedTable.number}` : ''),
          date: new Date().toISOString(),
          createdBy: 'نظام الكاشير (تلقائي)',
          branch: 'الفرع الرئيسي'
        };

        const savedTxs = localStorage.getItem('restoflow_financial_transactions');
        const currentTxs = savedTxs ? JSON.parse(savedTxs) : [];
        localStorage.setItem('restoflow_financial_transactions', JSON.stringify([...currentTxs, financialTx]));
        window.dispatchEvent(new CustomEvent('financial-transactions-updated'));
      } catch (e) {
        console.error("Failed to sync POS financial transaction:", e);
      }

      if (view === 'billing') {
        setView('tables');
        setSelectedTable(null);
        setSelectedDeliveryOrderId(null);
      }
      setShowCheckoutConfirm(false);
    } catch (error) {
      console.error("Checkout failed:", error);
    } finally {
      setIsClosing(false);
    }
  };

  const handleDeleteEmptyOrder = async () => {
    if (!activeOrder) return;
    if (activeOrder.total > 0 || activeOrder.items.length > 0 || activeOrder.sessions.length > 0) {
      alert("لا يمكن حذف طلب يحتوي على أصناف أو خدمات. يرجى إغلاق الحساب بدلاً من ذلك.");
      return;
    }

    if (!window.confirm("هل أنت متأكد من رغبتك في حذف هذا الطلب الفارغ؟")) return;

    try {
      await deleteOrder(activeOrder.id, selectedTable?.id);
      setView('tables');
      setSelectedTable(null);
      setSelectedDeliveryOrderId(null);
    } catch (error) {
      console.error("Delete failed:", error);
    }
  };

  const handleSendReceipt = async (order?: POSOrder) => {
    const targetOrder = order || activeOrder;
    if (!targetOrder) return;
    
    // 1. Send WhatsApp
    sendWhatsAppOrderNotification(targetOrder, printerSettings?.restaurantName || 'مطعمنا');
    
    // 2. Print
    window.print();
    
    // 3. Update status if it's delivery
    if (targetOrder.isDelivery && targetOrder.status === 'open') {
      try {
        await updateOrderStatus(targetOrder.id, 'preparing');
      } catch (err) {
        console.error("Failed to update status to preparing:", err);
      }
    }
  };

  const handleSetOnTheWay = async (order?: POSOrder) => {
    const targetOrder = order || activeOrder;
    if (!targetOrder) return;

    if (targetOrder.customerInfo?.phone || targetOrder.customerInfo?.secondaryPhone) {
        sendWhatsAppOnTheWayNotification(targetOrder, printerSettings?.restaurantName || 'مطعمنا');
    }

    if (targetOrder.isDelivery && targetOrder.status === 'preparing') {
      try {
        await updateOrderStatus(targetOrder.id, 'on_the_way');
      } catch (err) {
        console.error("Failed to update status to on the way:", err);
      }
    }
  };

  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    if (!restaurantId) return;
    getDoc(doc(db, 'restaurants', restaurantId)).then(snap => {
      if (snap.exists() && snap.data().isDemo) {
        setIsDemo(true);
      }
    });
  }, [restaurantId]);

  return (
    <div className="flex h-full w-full bg-brand-gray overflow-hidden" dir="rtl" onClick={() => showNotifications && setShowNotifications(false)}>
      
      {/* 1) LEFT SIDEBAR */}
      <div className="w-[70px] lg:w-[90px] h-full bg-white border-l border-border-main flex flex-col items-center py-4 lg:py-6 shadow-soft z-50 shrink-0 select-none">
        
        {/* LOGO (FIXED AT TOP) */}
        <div className="w-11 h-11 lg:w-14 lg:h-14 bg-brand-orange rounded-xl flex items-center justify-center text-white shadow-md shadow-brand-orange/20 mb-4 lg:mb-6 shrink-0">
           <Utensils size={22} className="lg:hidden" />
           <Utensils size={28} className="hidden lg:block" />
        </div>

        {/* NAVIGATION BUTTONS (SCROLLABLE IF HEIGHT IS TIGHT) */}
        <div className="flex-1 w-full flex flex-col items-center gap-2 lg:gap-4 overflow-y-auto custom-scrollbar py-2">
           {[
             { id: 'tables', icon: LayoutGrid },
             { id: 'delivery', icon: Bike },
             { id: 'customers', icon: Users },
             { id: 'history', icon: History },
             { id: 'monitor', icon: Monitor },
             { id: 'settings', icon: Settings }
           ].filter((item) => {
             if (currentStaff?.role === 'waiter') {
               return item.id !== 'settings' && item.id !== 'monitor';
             }
             return true;
           }).map((item) => (
             <button 
               key={item.id} 
               onClick={() => {
                 setPosView(item.id as any);
                 setView('tables');
                 if (item.id === 'delivery' && activeTab === 'services') {
                   setActiveTab('products');
                   setSelectedCategory(null);
                 }
               }}
               className={`p-2 lg:p-3 rounded-xl transition-all shrink-0 ${posView === item.id ? 'bg-brand-orange/10 text-brand-orange shadow-sm' : 'text-text-muted hover:text-text-main hover:bg-brand-gray'}`}
             >
                <item.icon size={18} className="lg:hidden" strokeWidth={2.5} />
                <item.icon size={22} className="hidden lg:block" strokeWidth={2.5} />
             </button>
           ))}
        </div>

        {/* LOGGED IN USER & LOCK SYSTEM */}
        {currentStaff && (
          <div className="flex flex-col items-center gap-2.5 w-full border-t border-border-main pt-3 mb-1 shrink-0">
            <div 
              className="w-10 h-10 lg:w-11 lg:h-11 rounded-xl bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center font-bold text-xs lg:text-sm cursor-pointer shadow-sm select-none"
              title={`${currentStaff.name} (${currentStaff.role})`}
              onClick={handleLogoutStaff}
            >
              {safeText(currentStaff.name).charAt(0)}
            </div>
            <button 
              onClick={handleLogoutStaff}
              className="p-1.5 lg:p-2 text-text-muted hover:text-brand-orange hover:bg-brand-gray rounded-xl transition-all"
              title="قفل التابلت / تغيير المستخدم"
            >
              <ZapOff size={16} className="lg:hidden" strokeWidth={2.5} />
              <ZapOff size={20} className="hidden lg:block" strokeWidth={2.5} />
            </button>
          </div>
        )}

        {/* EXIT BUTTON (FIXED AT BOTTOM) */}
        <button 
          onClick={() => navigate('/dashboard')}
          className="mt-auto p-2 lg:p-3 text-text-muted hover:text-red-500 hover:bg-red-50 rounded-xl transition-all shrink-0"
        >
           <X size={20} className="lg:hidden" strokeWidth={3} />
           <X size={24} className="hidden lg:block" strokeWidth={3} />
        </button>
      </div>

      <div className="flex-1 flex flex-col relative overflow-hidden">
        {isDemo && (
          <div className="absolute top-0 right-0 left-0 z-[100] bg-[#14141b]/95 backdrop-blur-md text-white px-6 py-2.5 flex items-center justify-between border-b border-white/5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-500/20 p-1.5 rounded-lg">
                <Sparkles size={16} className="text-emerald-400 animate-pulse" />
              </div>
              <div>
                <p className="text-[10px] font-black tracking-tight leading-tight">أنت في وضع الديمو التفاعلي: سيتم حذف جميع البيانات عند الخروج.</p>
              </div>
            </div>
            <button 
              onClick={() => { 
                try {
                  const landingCache = localStorage.getItem('landing_data_cache');
                  localStorage.clear();
                  sessionStorage.clear();
                  if (landingCache) localStorage.setItem('landing_data_cache', landingCache);
                  
                  logout().catch(() => {});
                  window.location.href = '/?refresh=' + Date.now();
                } catch (e) {
                  window.location.href = '/';
                }
              }}
              className="bg-emerald-600 hover:bg-emerald-500 text-[10px] font-black px-4 py-2 rounded-lg transition-all shadow-lg active:scale-95"
            >
              إلغاء التجربة
            </button>
          </div>
        )}
        <AnimatePresence mode="wait">
          {posView === 'tables' && view === 'tables' && (
            <motion.div 
              key="tables"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              className="h-full p-4 sm:p-6 lg:p-8 bg-brand-gray overflow-y-auto custom-scrollbar"
            >
               <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 lg:mb-12 px-2">
                  <div className="text-right">
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-text-main tracking-tight mb-1">إدارة الطاولات</h1>
                    <p className="text-xs sm:text-sm lg:text-base font-bold text-text-muted">اختر طاولة للبدء في تشغيل الطلبات والخدمات</p>
                  </div>
                  <div className="flex items-center gap-4 relative justify-end">
                     <div className="relative">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowNotifications(!showNotifications);
                          }}
                          className={`relative w-11 h-11 lg:w-14 lg:h-14 bg-white border ${showNotifications ? 'border-brand-orange ring-4 ring-brand-orange/10' : 'border-border-main'} rounded-xl shadow-soft flex items-center justify-center text-text-muted hover:text-brand-orange hover:border-brand-orange transition-all group/btn`}
                          title="الإشعارات"
                        >
                           <Bell size={20} className="lg:hidden" strokeWidth={2.5} />
                           <Bell size={24} className="hidden lg:block" strokeWidth={2.5} />
                           {notifications.length > 0 && (
                              <div className="absolute top-0.5 left-0.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white animate-pulse" />
                           )}
                        </button>

                        <AnimatePresence>
                           {showNotifications && (
                              <motion.div 
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                className="absolute top-16 left-0 w-80 bg-white border border-border-main rounded-2xl shadow-xl z-50 overflow-hidden text-right"
                                onClick={(e) => e.stopPropagation()}
                              >
                                 <div className="p-4 border-b border-border-main bg-brand-gray/30 flex justify-between items-center">
                                    <div className="flex items-center gap-2">
                                       <button 
                                          onClick={() => setShowHistory(!showHistory)}
                                          className={`p-1.5 rounded-lg transition-all ${showHistory ? 'bg-brand-orange text-white' : 'text-text-muted hover:bg-brand-gray'}`}
                                          title={showHistory ? "العودة للإشعارات" : "سجل المحذوفات"}
                                       >
                                          <History size={14} />
                                       </button>
                                       {!showHistory && (
                                          <button 
                                             onClick={clearAllNotifications}
                                             className="p-1.5 text-text-muted hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                             title="حذف الكل"
                                          >
                                             <Trash2 size={14} />
                                          </button>
                                       )}
                                       <span className="text-[10px] font-bold bg-brand-orange/10 text-brand-orange px-2 py-0.5 rounded-full">
                                          {showHistory ? deletedNotifications.length : notifications.length} {showHistory ? 'محذوف' : 'جديد'}
                                       </span>
                                    </div>
                                    <h3 className="font-black text-[10px] text-text-muted uppercase tracking-widest">
                                       {showHistory ? 'سجل الإشعارات المحذوفة' : 'الإشعارات والتنبيهات'}
                                    </h3>
                                 </div>
                                 <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
                                    {showHistory ? (
                                       deletedNotifications.length === 0 ? (
                                          <div className="py-12 text-center text-text-muted/40 font-bold italic text-xs">
                                             <p>سجل المحذوفات فارغ</p>
                                          </div>
                                       ) : (
                                          deletedNotifications.map((notif) => (
                                             <div key={`deleted-${notif.id}`} className="p-4 border-b border-border-main last:border-0 hover:bg-brand-gray/20 transition-all text-right relative group/item">
                                                <div className="flex justify-between items-start mb-1">
                                                   <h4 className="font-bold text-sm text-text-muted transition-colors">{notif.title}</h4>
                                                   <div className="flex items-center gap-2">
                                                      <span className="text-[10px] text-text-muted/60 font-medium">{notif.time}</span>
                                                      <div className="flex gap-1 opacity-0 group-hover/item:opacity-100 transition-opacity">
                                                         <button 
                                                            onClick={(e) => {
                                                               e.stopPropagation();
                                                               restoreNotification(notif.id);
                                                            }}
                                                            className="p-1 text-emerald-500 hover:bg-emerald-50 rounded transition-all"
                                                            title="استعادة"
                                                         >
                                                            <RotateCcw size={12} />
                                                         </button>
                                                         <button 
                                                            onClick={(e) => {
                                                               e.stopPropagation();
                                                               permanentlyDeleteNotification(notif.id);
                                                            }}
                                                            className="p-1 text-red-500 hover:bg-red-50 rounded transition-all"
                                                            title="حذف نهائي"
                                                         >
                                                            <X size={12} />
                                                         </button>
                                                      </div>
                                                   </div>
                                                </div>
                                                <p className="text-xs text-text-muted/60 leading-relaxed">{notif.message}</p>
                                             </div>
                                          ))
                                       )
                                    ) : (
                                       notifications.length === 0 ? (
                                          <div className="py-12 text-center text-text-muted/40 font-bold italic text-xs">
                                             <p>لا توجد إشعارات حالياً</p>
                                          </div>
                                       ) : (
                                          notifications.map((notif) => (
                                             <div key={notif.id} className="p-4 border-b border-border-main last:border-0 hover:bg-brand-gray/20 transition-all cursor-pointer group/item text-right relative">
                                                <div className="flex justify-between items-start mb-1">
                                                   <h4 className="font-bold text-sm text-text-main group-hover/item:text-brand-orange transition-colors">{notif.title}</h4>
                                                   <div className="flex items-center gap-2">
                                                      <span className="text-[10px] text-text-muted font-medium">{notif.time}</span>
                                                      <button 
                                                         onClick={(e) => {
                                                            e.stopPropagation();
                                                            removeNotification(notif.id);
                                                         }}
                                                         className="p-1 text-text-muted/50 hover:text-red-500 transition-all"
                                                         title="حذف"
                                                      >
                                                         <X size={12} />
                                                      </button>
                                                   </div>
                                                </div>
                                                <p className="text-xs text-text-muted leading-relaxed">{notif.message}</p>
                                             </div>
                                          ))
                                       )
                                    )}
                                 </div>
                                 <div className="p-3 bg-brand-gray/30 text-center border-t border-border-main">
                                    <button className="text-[10px] font-bold text-brand-orange uppercase tracking-widest hover:underline">مشاهدة الكل</button>
                                 </div>
                              </motion.div>
                           )}
                        </AnimatePresence>
                     </div>
                     <div className="px-4 py-2 sm:px-6 sm:py-2.5 bg-white rounded-xl shadow-soft border border-border-main flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-md shadow-emerald-200" />
                        <span className="text-xs sm:text-sm font-bold text-text-muted">متاحة ({tables.filter(t => t.status === 'available').length})</span>
                     </div>
                  </div>
               </div>

               <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6 lg:gap-8 max-w-[1600px] mx-auto">
                  {loading ? (
                    [...Array(12)].map((_, i) => <div key={i} className="h-32 sm:h-36 bg-white rounded-2xl animate-pulse shadow-soft" />)
                  ) : (
                    tables.map(table => (
                      <motion.button
                        key={table.id}
                        whileHover={{ y: -4, scale: 1.02 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleTableClick(table)}
                        className={`h-32 sm:h-36 lg:h-40 rounded-2xl border-4 transition-all flex flex-col items-center justify-center gap-2 lg:gap-3 bg-white shadow-soft ${
                          table.status === 'occupied' ? 'border-red-500 text-red-600' : 'border-transparent hover:border-brand-orange text-text-main'
                        }`}
                      >
                         <div className={`p-3 sm:p-4 rounded-xl ${table.status === 'occupied' ? 'bg-red-50' : 'bg-brand-gray'}`}>
                            {table.type === 'ps' ? <Gamepad2 size={24} className="lg:size-7" /> : table.type === 'room' ? <DoorOpen size={24} className="lg:size-7" /> : <LayoutGrid size={24} className="lg:size-7" />}
                         </div>
                         <h4 className="text-xl sm:text-2xl lg:text-3xl font-black">{table.number}</h4>
                      </motion.button>
                    ))
                  )}
               </div>
            </motion.div>
          )}

           {posView === 'delivery' && view === 'tables' && (
            <motion.div 
              key="delivery"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              className="h-full p-4 sm:p-6 lg:p-8 bg-brand-gray overflow-y-auto custom-scrollbar"
            >
               <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 lg:mb-12 px-2">
                  <div className="text-right">
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-text-main tracking-tight mb-1">طلبات التوصيل</h1>
                    <p className="text-xs sm:text-sm lg:text-base font-bold text-text-muted">إدارة ومتابعة طلبات التوصيل والطلبات الخارجية</p>
                  </div>
                  <button 
                    onClick={() => setShowDeliveryModal(true)}
                    className="flex items-center gap-2 px-6 py-3 sm:px-8 sm:py-4 bg-brand-orange text-white rounded-2xl font-black text-sm sm:text-base shadow-xl shadow-brand-orange/20 hover:scale-105 active:scale-95 transition-all self-start sm:self-auto"
                  >
                    <Plus size={20} className="sm:size-6" strokeWidth={3} />
                    <span>طلب توصيل جديد</span>
                  </button>
               </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-6 max-w-[1600px] mx-auto">
                  {activeOrders.filter(o => o.isDelivery).length === 0 ? (
                    <div className="col-span-full py-32 text-center bg-white rounded-3xl border-2 border-dashed border-border-main flex flex-col items-center justify-center">
                       <Bike size={80} className="text-text-muted/10 mb-8" />
                       <h3 className="text-2xl font-black text-text-muted">لا توجد طلبات توصيل نشطة</h3>
                       <p className="text-text-muted mt-2">اضغط على الزر أعلاه لإضافة طلب جديد</p>
                    </div>
                  ) : (
                    activeOrders.filter(o => o.isDelivery).map(order => (
                      <motion.div
                        key={order.id}
                        whileHover={{ y: -8, scale: 1.02 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleDeliveryClick(order)}
                        role="button"
                        tabIndex={0}
                        className="p-5 sm:p-6 rounded-2xl border-4 border-transparent bg-white shadow-soft transition-all text-right hover:border-brand-orange group cursor-pointer flex flex-col justify-between"
                      >
                         <div className="flex justify-between items-start mb-4">
                            <div className="flex gap-1.5">
                               <div className="p-2.5 bg-brand-orange/10 text-brand-orange rounded-xl group-hover:bg-brand-orange group-hover:text-white transition-all">
                                  <Bike size={20} />
                               </div>
                               {(order.customerInfo?.phone || order.customerInfo?.secondaryPhone) && order.status === 'open' && (
                                  <button 
                                     onClick={(e) => {
                                        e.stopPropagation();
                                        handleSendReceipt(order);
                                     }}
                                     className="p-2.5 rounded-xl transition-all shadow-sm border flex items-center justify-center bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-500 hover:text-white"
                                     title="ارسال الريسيت"
                                  >
                                     <Printer size={16} />
                                  </button>
                               )}
                               {(order.customerInfo?.phone || order.customerInfo?.secondaryPhone) && order.status === 'preparing' && (
                                  <button 
                                     onClick={(e) => {
                                        e.stopPropagation();
                                        handleSetOnTheWay(order);
                                     }}
                                     className="p-2.5 rounded-xl transition-all shadow-sm border flex items-center justify-center bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-500 hover:text-white"
                                     title="إشعار: الطلب في الطريق"
                                  >
                                     <Bike size={16} />
                                  </button>
                               )}
                            </div>
                            <div className="text-left">
                               <p className="text-[9px] font-black text-text-muted uppercase tracking-widest mb-0.5">المجموع</p>
                               <p className="text-lg font-black text-brand-orange">{safeText(order.total)} ج</p>
                            </div>
                         </div>
                         <h4 className="text-base font-black text-text-main mb-1 truncate">{order.customerInfo?.name || 'عميل مجهول'}</h4>
                         <div className="flex items-center gap-1.5 text-text-muted text-xs font-bold mb-3 justify-end">
                            {order.customerInfo?.phone || 'بدون رقم'}
                            <Phone size={12} />
                         </div>
                         <div className="pt-3 border-t border-border-main flex items-center justify-between text-[11px] font-bold text-text-muted">
                            <div className="flex items-center gap-1">
                               <Clock size={10} />
                               {order.createdAt ? new Date((order.createdAt as any).toDate ? (order.createdAt as any).toDate() : order.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : ''}
                            </div>
                            <div className="bg-brand-gray px-2.5 py-0.5 rounded-full">{order.items?.length || 0} أصناف</div>
                         </div>
                      </motion.div>
                    ))
                  )}
               </div>
            </motion.div>
          )}

          {posView === 'customers' && view === 'tables' && (
            <motion.div 
              key="customers" 
              initial={{ opacity: 0, x: 20 }} 
              animate={{ opacity: 1, x: 0 }}
              className="h-full flex flex-col bg-brand-gray"
            >
               <div className="p-8 border-b border-border-main bg-white text-right">
                  <h2 className="text-3xl font-black text-text-main mb-1">قاعدة بيانات العملاء</h2>
                  <p className="text-sm font-bold text-text-muted">العملاء الذين تم التسجيل لهم مسبقاً وسجل طلباتهم</p>
               </div>
               
               <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar">
                  {customers.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-20">
                       <Users size={80} className="text-text-muted/20 mb-8" />
                       <h3 className="text-2xl font-black text-text-muted">لا يوجد عملاء مسجلون</h3>
                       <p className="text-text-muted mt-2">عند إتمام طلبات التوصيل، سيتم حفظ بيانات العملاء هنا تلقائياً</p>
                    </div>
                  ) : (
                    <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
                       {customers.map((customer) => (
                          <motion.div
                            key={customer.id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-white p-5 rounded-3xl shadow-sm border border-border-main flex flex-col text-right group hover:border-brand-orange hover:shadow-md transition-all h-full"
                          >
                             <div className="flex items-start gap-4 mb-4">
                                <div className="flex-1 min-w-0">
                                   <h3 className="text-lg font-black text-text-main truncate group-hover:text-brand-orange transition-colors">{customer.name}</h3>
                                   <div className="flex flex-col gap-1 mt-1">
                                      <div className="flex items-center gap-1.5 text-text-muted">
                                         <Phone size={12} className="text-brand-orange" />
                                         <span className="text-xs font-bold font-sans tracking-wide">{customer.phone}</span>
                                      </div>
                                      {customer.secondaryPhone && (
                                         <div className="flex items-center gap-1.5 text-text-muted/60">
                                            <Phone size={10} />
                                            <span className="text-[10px] font-bold font-sans tracking-wide">{customer.secondaryPhone}</span>
                                         </div>
                                      )}
                                   </div>
                                </div>
                                <div className="w-12 h-12 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center shrink-0">
                                   <User size={24} />
                                </div>
                             </div>
                             
                             <div className="flex-1 mb-4">
                                <div className="flex gap-2 text-text-muted bg-brand-gray/80 p-3 rounded-2xl border border-border-main/50">
                                   <MapPin size={14} className="shrink-0 mt-0.5 text-brand-orange" />
                                   <p className="text-[11px] font-bold leading-relaxed line-clamp-2">{customer.address || 'لا يوجد عنوان مسجل'}</p>
                                </div>
                             </div>

                             <div className="pt-4 border-t border-dashed border-border-main flex items-center justify-between">
                                <div className="text-left">
                                   <p className="text-[10px] font-black text-text-muted uppercase mb-0.5">آخر طلب</p>
                                   <p className="text-[10px] font-black text-text-main font-sans">
                                      {customer.lastOrderAt ? (customer.lastOrderAt as any).toDate().toLocaleDateString('ar-EG') : 'غير محدد'}
                                   </p>
                                </div>
                                <div className="text-right">
                                   <p className="text-[9px] font-black text-text-muted uppercase mb-0.5 text-left">إجمالي الطلبات</p>
                                   <p className="text-lg font-black text-text-main">{customer.totalOrders || 1} <span className="text-xs font-bold text-text-muted">طلبات</span></p>
                                </div>
                             </div>
                          </motion.div>
                       ))}
                    </div>
                  )}
               </div>
            </motion.div>
          )}

          {posView === 'history' && view === 'tables' && (
            <motion.div 
              key="history" 
              initial={{ opacity: 0, scale: 0.98 }} 
              animate={{ opacity: 1, scale: 1 }} 
              className="h-full flex flex-col bg-brand-gray"
            >
               <div className="p-8 border-b border-border-main bg-white text-right space-y-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                      <h2 className="text-3xl font-black text-text-main mb-1">سجل الطلبات</h2>
                      <p className="text-sm font-bold text-text-muted">عرض الطلبات التي تم إغلاقها مسبقاً</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {/* Search Table/Room */}
                      <div className="relative">
                        <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
                        <input 
                          type="text" 
                          placeholder="رقم الطاولة أو الروم..."
                          value={historySearchQuery}
                          onChange={(e) => setHistorySearchQuery(e.target.value)}
                          className="pr-12 pl-4 py-3 bg-brand-gray border border-border-main rounded-xl text-sm font-bold focus:ring-2 focus:ring-brand-orange outline-none w-48"
                        />
                      </div>

                      {/* Date Filter */}
                      <div className="relative">
                        <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
                        <input 
                          type="date" 
                          value={historyDateFilter}
                          onChange={(e) => setHistoryDateFilter(e.target.value)}
                          className="pr-12 pl-4 py-3 bg-brand-gray border border-border-main rounded-xl text-sm font-bold focus:ring-2 focus:ring-brand-orange outline-none"
                        />
                      </div>

                      {/* Hour Filter */}
                      <div className="relative">
                        <Clock className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
                        <select 
                          value={historyHourFilter}
                          onChange={(e) => setHistoryHourFilter(e.target.value)}
                          className="pr-12 pl-4 py-3 bg-brand-gray border border-border-main rounded-xl text-sm font-bold focus:ring-2 focus:ring-brand-orange outline-none appearance-none w-32"
                        >
                          <option value="">كل الساعات</option>
                          {[...Array(24)].map((_, i) => (
                            <option key={i} value={i}>{i}:00 {i < 12 ? 'ص' : 'م'}</option>
                          ))}
                        </select>
                      </div>

                      {(historySearchQuery || historyDateFilter || historyHourFilter) && (
                        <button 
                          onClick={() => {
                            setHistorySearchQuery('');
                            setHistoryDateFilter('');
                            setHistoryHourFilter('');
                          }}
                          className="p-3 text-red-500 hover:bg-red-50 rounded-xl transition-all"
                          title="مسح الفلاتر"
                        >
                          <ZapOff size={18} />
                        </button>
                      )}
                    </div>
                  </div>
               </div>
               
               <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                  {filteredHistoryOrders.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-20">
                       <History size={80} className="text-text-muted/20 mb-8" />
                       <h3 className="text-2xl font-black text-text-muted">
                        { (historySearchQuery || historyDateFilter || historyHourFilter) ? 'لا توجد نتائج مطابقة لبحثك' : 'لا توجد طلبات مغلقة بعد' }
                       </h3>
                       {(historySearchQuery || historyDateFilter || historyHourFilter) && (
                         <button 
                          onClick={() => {
                            setHistorySearchQuery('');
                            setHistoryDateFilter('');
                            setHistoryHourFilter('');
                          }}
                          className="mt-4 text-brand-orange font-bold hover:underline"
                         >
                          مسح جميع الفلاتر
                         </button>
                       )}
                    </div>
                  ) : (
                    <div className="max-w-7xl mx-auto w-full grid grid-cols-1 md:grid-cols-2 gap-4">
                       {filteredHistoryOrders.map((order) => (
                          <motion.div
                            key={order.id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.99 }}
                            onClick={() => setSelectedHistoryOrder(order)}
                            className="bg-white p-6 rounded-3xl shadow-sm border border-border-main flex items-center justify-between group hover:border-brand-orange hover:shadow-md transition-all text-right cursor-pointer"
                          >
                             <div className="flex items-center gap-6">
                                <div className="w-16 h-16 bg-brand-gray rounded-2xl flex items-center justify-center text-text-main font-black text-2xl shadow-inner border border-border-main/50">
                                   {order.tableNumber}
                                </div>
                                <div>
                                   <p className="text-lg font-black text-text-main">
                                      {order.items?.length || 0} صنف | {order.sessions?.length || 0} جلسة
                                   </p>
                                   <div className="flex items-center gap-2 text-text-muted mt-1">
                                      <Clock size={12} />
                                      <p className="text-xs font-bold">
                                         {order.completedAt ? (order.completedAt as any).toDate().toLocaleString('ar-EG') : 'غير محدد'}
                                      </p>
                                   </div>
                                </div>
                             </div>
                             <div className="text-left">
                                <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1">المجموع الكلي</p>
                                <p className="text-3xl font-black text-brand-orange">{safeText(order.total)} ج.م</p>
                             </div>
                          </motion.div>
                       ))}
                    </div>
                  )}
               </div>
            </motion.div>
          )}

          {posView === 'monitor' && view === 'tables' && (
            <motion.div 
              key="monitor" 
              initial={{ opacity: 0, x: 20 }} 
              animate={{ opacity: 1, x: 0 }}
              className="h-full flex flex-col bg-brand-gray"
            >
               <div className="p-8 border-b border-border-main bg-white text-right">
                  <h2 className="text-3xl font-black text-text-main mb-1">مراقبة الطلبات</h2>
                  <p className="text-sm font-bold text-text-muted">عرض مباشر لجميع الطلبات النشطة حالياً في المطعم</p>
               </div>
               
               <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                  {activeOrders.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-20">
                       <Monitor size={80} className="text-text-muted/20 mb-8" />
                       <h3 className="text-2xl font-black text-text-muted">لا توجد طلبات نشطة حالياً</h3>
                       <p className="text-text-muted mt-2">عند بدء طلب على أي طاولة سيظهر هنا فوراً</p>
                    </div>
                  ) : (
                    <div className="max-w-7xl mx-auto w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                       {activeOrders
                         .sort((a, b) => (a.tableNumber || '').localeCompare(b.tableNumber || '', 'ar', { numeric: true }))
                         .map((order) => {
                          const table = tables.find(t => t.id === order.tableId);
                          return (
                            <motion.div
                              key={order.id}
                              layout
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              onClick={() => setSelectedMonitorOrder(order)}
                              className="bg-white rounded-[32px] p-6 shadow-sm border border-border-main hover:border-brand-orange/30 hover:shadow-md transition-all flex flex-col cursor-pointer group"
                            >
                               <div className="flex justify-between items-start mb-4">
                                  <div className="w-14 h-14 bg-brand-gray rounded-2xl flex items-center justify-center text-text-main font-black text-xl shadow-inner">
                                     {order.tableNumber}
                                  </div>
                                  <div className="text-right">
                                     <div className="flex items-center gap-2 text-brand-orange font-black">
                                        <span className="w-2 h-2 rounded-full bg-brand-orange animate-pulse" />
                                        نشط الآن
                                     </div>
                                     <p className="text-xs font-bold text-text-muted">
                                        {table?.type === 'room' ? 'روم' : 'طاولة'} {order.tableNumber}
                                     </p>
                                  </div>
                               </div>

                               <div className="space-y-4 flex-1">
                                  <div className="flex items-center justify-between p-4 bg-brand-gray/50 rounded-2xl">
                                     <div className="flex items-center gap-2">
                                        <Box size={16} className="text-text-muted" />
                                        <span className="text-xs font-bold text-text-main">الأصناف</span>
                                     </div>
                                     <span className="text-sm font-black text-text-main">{order.items?.length || 0} صنف</span>
                                  </div>
                                  <div className="flex items-center justify-between p-4 bg-brand-gray/50 rounded-2xl">
                                     <div className="flex items-center gap-2">
                                        <Gamepad2 size={16} className="text-text-muted" />
                                        <span className="text-xs font-bold text-text-main">الخدمات</span>
                                     </div>
                                     <span className="text-sm font-black text-text-main">
                                        {order.sessions?.filter(s => s.status === 'running').length || 0} نشطة
                                     </span>
                                  </div>
                               </div>

                               <div className="mt-6 pt-6 border-t border-border-main flex items-center justify-between">
                                  <div>
                                     <p className="text-[10px] font-black text-text-muted uppercase mb-1">المجموع الحالي</p>
                                     <p className="text-3xl font-black text-brand-orange">
                                        {safeText(order.total)} <span className="text-xs">ج.م</span>
                                     </p>
                                  </div>
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (table) {
                                        setSelectedTable(table);
                                        setView('billing');
                                        setPosView('tables');
                                      }
                                    }}
                                    className="px-6 py-3 bg-brand-orange text-white text-xs font-black rounded-xl hover:bg-brand-orange/90 transition-all shadow-lg shadow-brand-orange/20"
                                  >
                                     عرض الفاتورة
                                  </button>
                               </div>
                            </motion.div>
                          );
                       })}
                    </div>
                  )}
               </div>
            </motion.div>
          )}

          {posView === 'settings' && view === 'tables' && (
            <motion.div 
              key="settings" 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              className="h-full flex flex-col bg-brand-gray overflow-hidden"
            >
               <div className="p-8 border-b border-border-main bg-white text-right">
                  <h2 className="text-3xl font-black text-text-main mb-1">إعدادات النظام</h2>
                  <p className="text-sm font-bold text-text-muted">تخصيص وإدارة موارد المطعم والمقهى</p>
               </div>

               <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                  <div className="space-y-6 pb-20 text-right">
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        <motion.button
                           whileHover={{ y: -5, boxShadow: "0 20px 40px -12px rgba(0,0,0,0.1)" }}
                           whileTap={{ scale: 0.98 }}
                           onClick={() => setShowAddItemModal(true)}
                           className="bg-white p-8 rounded-[32px] shadow-soft border border-border-main text-right flex items-center gap-6 group transition-all hover:border-brand-orange"
                        >
                           <div className="w-14 h-14 bg-brand-orange/10 text-brand-orange rounded-2xl flex items-center justify-center group-hover:bg-brand-orange group-hover:text-white transition-all shrink-0">
                              <Plus size={28} strokeWidth={3} />
                           </div>
                           <div className="flex-1">
                              <h3 className="text-xl font-black text-text-main mb-1">إدارة العناصر</h3>
                              <p className="text-sm font-bold text-text-muted leading-relaxed">إضافة وحذف الطاولات والرومات</p>
                           </div>
                        </motion.button>

                        <motion.button
                           whileHover={{ y: -5, boxShadow: "0 20px 40px -12px rgba(0,0,0,0.1)" }}
                           whileTap={{ scale: 0.98 }}
                           onClick={() => setShowPricingModal(true)}
                           className="bg-white p-8 rounded-[32px] shadow-soft border border-border-main text-right flex items-center gap-6 group transition-all hover:border-brand-orange"
                        >
                           <div className="w-14 h-14 bg-brand-orange/10 text-brand-orange rounded-2xl flex items-center justify-center group-hover:bg-brand-orange group-hover:text-white transition-all shrink-0">
                              <CreditCard size={28} strokeWidth={3} />
                           </div>
                           <div className="flex-1">
                              <h3 className="text-xl font-black text-text-main mb-1">تسعير البلايستيشن</h3>
                              <p className="text-sm font-bold text-text-muted leading-relaxed">تعديل أسعار الساعة والخدمات</p>
                           </div>
                        </motion.button>

                        <motion.button
                           whileHover={{ y: -5, boxShadow: "0 20px 40px -12px rgba(0,0,0,0.1)" }}
                           whileTap={{ scale: 0.98 }}
                           onClick={() => setPosView('printer_settings')}
                           className="bg-white p-8 rounded-[32px] shadow-soft border border-border-main text-right flex items-center gap-6 group transition-all hover:border-brand-orange"
                        >
                           <div className="w-14 h-14 bg-brand-orange/10 text-brand-orange rounded-2xl flex items-center justify-center group-hover:bg-brand-orange group-hover:text-white transition-all shrink-0">
                              <Printer size={28} strokeWidth={3} />
                           </div>
                           <div className="flex-1">
                              <h3 className="text-xl font-black text-text-main mb-1">إعدادات الطباعة</h3>
                              <p className="text-sm font-bold text-text-muted leading-relaxed">تخصيص بيانات وهوية الفاتورة</p>
                           </div>
                        </motion.button>
                     </div>
                  </div>
               </div>
            </motion.div>
          )}

          {posView === 'printer_settings' && view === 'tables' && (
            <motion.div 
              key="printer_settings" 
              initial={{ opacity: 0, x: -20 }} 
              animate={{ opacity: 1, x: 0 }} 
              className="h-full flex flex-col bg-brand-gray overflow-hidden"
            >
               <div className="p-8 border-b border-border-main bg-white text-right flex items-center justify-between">
                  <button 
                    onClick={() => setPosView('settings')}
                    className="p-3 bg-brand-gray rounded-2xl text-text-muted hover:text-brand-orange transition-all"
                  >
                    <ChevronLeft size={24} />
                  </button>
                  <div>
                    <h2 className="text-3xl font-black text-text-main mb-1">إعدادات الطباعة</h2>
                    <p className="text-sm font-bold text-text-muted">تخصيص البيانات التي تظهر على الفاتورة</p>
                  </div>
               </div>

               <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                  <div className="max-w-3xl mx-auto space-y-8 pb-20">
                     <div className="bg-white p-6 md:p-8 lg:p-10 rounded-[20px] md:rounded-[40px] shadow-soft border border-border-main text-right space-y-6 md:space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                           <div className="space-y-3">
                              <label className="text-sm font-black text-text-main pr-2">اسم المطعم / الكافيه</label>
                              <input 
                                type="text"
                                value={printerSettings?.restaurantName || ''}
                                onChange={(e) => setPrinterSettings(prev => prev ? { ...prev, restaurantName: e.target.value } : { restaurantId, restaurantName: e.target.value, address: '', phone: '', footerMessage: '' })}
                                placeholder="مثال: مطعم ريستوفلو"
                                className="w-full px-6 py-4 bg-brand-gray border border-border-main rounded-2xl font-bold focus:ring-2 focus:ring-brand-orange outline-none transition-all"
                              />
                           </div>
                           <div className="space-y-3">
                              <label className="text-sm font-black text-text-main pr-2">عنوان المطعم</label>
                              <input 
                                type="text"
                                value={printerSettings?.address || ''}
                                onChange={(e) => setPrinterSettings(prev => prev ? { ...prev, address: e.target.value } : { restaurantId, restaurantName: '', address: e.target.value, phone: '', footerMessage: '' })}
                                placeholder="مثال: القاهرة، مدينة نصر"
                                className="w-full px-6 py-4 bg-brand-gray border border-border-main rounded-2xl font-bold focus:ring-2 focus:ring-brand-orange outline-none transition-all"
                              />
                           </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                           <div className="space-y-3">
                              <label className="text-sm font-black text-text-main pr-2">لوجو المطعم (رابط الصورة)</label>
                              <div className="flex gap-2">
                                 <input 
                                   type="text"
                                   value={printerSettings?.logo || ''}
                                   onChange={(e) => setPrinterSettings(prev => prev ? { ...prev, logo: e.target.value } : { restaurantId, restaurantName: '', address: '', phone: '', footerMessage: '', logo: e.target.value })}
                                   placeholder="مثال: https://example.com/logo.png"
                                   className="flex-1 px-6 py-4 bg-brand-gray border border-border-main rounded-2xl font-bold focus:ring-2 focus:ring-brand-orange outline-none transition-all"
                                 />
                                 {printerSettings?.logo && (
                                   <div className="w-14 h-14 bg-brand-gray rounded-2xl flex items-center justify-center overflow-hidden border border-border-main shrink-0">
                                      <img src={printerSettings.logo} alt="Logo" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                                   </div>
                                 )}
                              </div>
                           </div>
                           <div className="space-y-3">
                              <label className="text-sm font-black text-text-main pr-2">رقم الهاتف</label>
                              <input 
                                type="text"
                                value={printerSettings?.phone || ''}
                                onChange={(e) => setPrinterSettings(prev => prev ? { ...prev, phone: e.target.value } : { restaurantId, restaurantName: '', address: '', phone: e.target.value, footerMessage: '' })}
                                placeholder="مثال: 0123456789"
                                className="w-full px-6 py-4 bg-brand-gray border border-border-main rounded-2xl font-bold focus:ring-2 focus:ring-brand-orange outline-none transition-all text-left"
                              />
                           </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                           <div className="space-y-3">
                              <label className="text-sm font-black text-text-main pr-2">الطباعة التلقائية (قيد التطوير)</label>
                              <div className="flex items-center justify-end gap-3 px-6 py-4 bg-brand-gray rounded-2xl border border-border-main">
                                 <span className="text-sm font-bold text-text-muted">تفعيل الطباعة عند إغلاق الطلب</span>
                                 <button 
                                    onClick={() => setPrinterSettings(prev => prev ? { ...prev, autoPrint: !prev.autoPrint } : { restaurantId, restaurantName: '', address: '', phone: '', footerMessage: '', autoPrint: true })}
                                    className={`w-12 h-6 rounded-full transition-all relative ${printerSettings?.autoPrint ? 'bg-brand-orange' : 'bg-text-muted/20'}`}
                                 >
                                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${printerSettings?.autoPrint ? 'right-1' : 'right-7'}`} />
                                 </button>
                              </div>
                           </div>
                        </div>

                        <div className="space-y-3">
                           <label className="text-sm font-black text-text-main pr-2">رسالة تذييل الفاتورة</label>
                           <textarea 
                              value={printerSettings?.footerMessage || ''}
                              onChange={(e) => setPrinterSettings(prev => prev ? { ...prev, footerMessage: e.target.value } : { restaurantId, restaurantName: '', address: '', phone: '', footerMessage: e.target.value })}
                              placeholder="مثال: شكراً لزيارتكم، نتمنى رؤيتكم قريباً!"
                              className="w-full px-6 py-4 bg-brand-gray border border-border-main rounded-2xl font-bold focus:ring-2 focus:ring-brand-orange outline-none transition-all h-32 resize-none"
                           />
                        </div>

                        <div className="pt-6">
                           <button 
                              onClick={async () => {
                                 if (!printerSettings) return;
                                 setIsSavingPrinter(true);
                                 try {
                                    await savePrinterSettings(printerSettings);
                                 } finally {
                                    setIsSavingPrinter(false);
                                 }
                              }}
                              disabled={isSavingPrinter}
                              className="w-full py-5 bg-text-main text-white rounded-[24px] font-black text-xl hover:bg-black transition-all shadow-xl shadow-black/10 flex items-center justify-center gap-3 disabled:opacity-50"
                           >
                              {isSavingPrinter ? (
                                <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
                              ) : (
                                <CheckCircle2 size={24} />
                              )}
                              حفظ الإعدادات
                           </button>
                        </div>
                     </div>

                     {/* Preview section */}
                     <div className="space-y-4">
                        <div className="flex items-center justify-end gap-2 text-text-muted pr-2">
                           <span className="text-xs font-black">معاينة الفاتورة</span>
                           <Search size={14} />
                        </div>
                        <div className="bg-white p-6 rounded-[40px] shadow-soft border border-border-main max-w-sm mx-auto font-mono text-right">
                           {/* Header */}
                           <div className="text-center mb-4">
                              {printerSettings?.logo && (
                                 <img src={printerSettings.logo} alt="Logo" className="h-20 w-auto grayscale mx-auto mb-2" referrerPolicy="no-referrer" />
                              )}
                              {printerSettings?.restaurantName && (
                                 <h4 className="text-xl font-black uppercase tracking-wider">{printerSettings.restaurantName}</h4>
                              )}
                           </div>

                           {/* Transaction Info */}
                           <div className="border-t border-b border-dashed border-border-main py-3 mb-4 space-y-1">
                              <div className="flex justify-between text-[10px] font-bold">
                                 <span>TBL 9/1</span>
                                 <span>CHK 24</span>
                              </div>
                              <div className="flex justify-end text-[10px]">
                                 <span>{new Date().toLocaleDateString('en-GB')} {new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                           </div>

                           {/* Order Type Header */}
                           <div className="text-center mb-4">
                              <span className="px-6 py-1 border-y border-dashed border-border-main text-xs font-black uppercase tracking-[0.2em] inline-block">Dine In</span>
                           </div>

                           {/* Items */}
                           <div className="space-y-2 mb-6">
                              <div className="flex justify-between text-xs">
                                 <div className="flex gap-2">
                                    <span>2</span>
                                    <span>مياه معدنية @ 40.00</span>
                                 </div>
                                 <span className="font-bold">80.00</span>
                              </div>
                              <div className="flex justify-between text-xs">
                                 <div className="flex gap-2">
                                    <span>1</span>
                                    <span>بيتزا مارجريتا</span>
                                 </div>
                                 <span className="font-bold">250.00</span>
                              </div>
                              <div className="flex justify-between text-xs">
                                 <div className="flex gap-2">
                                    <span>-</span>
                                    <span>بلايستيشن 5 (60 دقيقة)</span>
                                 </div>
                                 <span className="font-bold">80.00</span>
                              </div>
                           </div>

                           {/* Totals Section */}
                           <div className="border-t border-dashed border-border-main pt-4 space-y-1">
                              <div className="flex justify-between text-xs">
                                 <span className="font-bold">515.00 EGP</span>
                                 <span>المجموع الفرعي</span>
                              </div>
                              <div className="flex justify-between text-xs text-text-muted">
                                 <span>61.80 EGP</span>
                                 <span>خدمة 12%</span>
                              </div>
                              <div className="flex justify-between text-xs text-text-muted">
                                 <span>72.10 EGP</span>
                                 <span>ضريبة 14%</span>
                              </div>
                              <div className="flex justify-between text-lg font-black pt-3 border-t border-dashed border-border-main mt-2">
                                 <span>648.90 EGP</span>
                                 <span>الإجمالي</span>
                              </div>
                           </div>

                           {/* Footer */}
                           <div className="mt-8 text-center space-y-4">
                              <p className="text-[10px] font-bold text-text-muted whitespace-pre-line leading-relaxed">
                                 {printerSettings?.footerMessage || 'شكراً لزيارتكم، نتمنى رؤيتكم قريباً!'}
                              </p>
                              <div className="text-[10px] text-text-muted font-bold space-y-1">
                                 {printerSettings?.address && <p>{printerSettings.address}</p>}
                                 <p>هاتف: {printerSettings?.phone || '0000000000'}</p>
                              </div>
                              <div className="pt-4 border-t border-dotted border-border-main text-[8px] font-black text-text-main uppercase tracking-widest leading-relaxed">
                                 تم تطوير نظام Levora بواسطة سعيد ابو زيد
                              </div>
                           </div>
                        </div>
                     </div>
                  </div>
               </div>
            </motion.div>
          )}

          {/* BILLING & PRODUCTS VIEW */}
          {view === 'billing' && (selectedTable || selectedDeliveryOrderId) && (
            <motion.div 
              key="billing"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="h-full flex flex-col-reverse md:flex-row"
            >
               {/* 1) BILL PANEL */}
               <div className="w-full md:w-[280px] lg:w-[320px] bg-white border-r border-border-main flex flex-col shadow-soft relative z-40 shrink-0">
                  <div className="p-5 border-b border-border-main flex items-center justify-between">
                     <div className="text-right">
                        <h2 className="text-lg sm:text-xl font-black text-text-main mb-0.5">الطلب الحالي</h2>
                        <p className="text-[9px] sm:text-[10px] font-bold text-text-muted">
                           {activeOrder?.isDelivery ? (
                               <span className="text-brand-orange font-black flex items-center gap-1.5 justify-end">
                                  <span className="truncate max-w-[120px]">{activeOrder.customerInfo?.name}</span>
                                  <Bike size={12} className="shrink-0" />
                               </span>
                           ) : (
                               <>طاولة رقم <span className="text-brand-orange font-black">{selectedTable?.number}</span></>
                           )}
                        </p>
                     </div>
                     <div className="flex gap-2">
                        {activeOrder && !activeOrder.isDelivery && (
                           <button 
                              onClick={() => setShowTransferModal(true)} 
                              className="p-2.5 bg-brand-gray rounded-lg text-text-muted hover:text-brand-orange hover:bg-brand-orange/10 transition-all"
                              title="نقل الطلب"
                           >
                              <Repeat size={18} strokeWidth={2.5} />
                           </button>
                        )}
                        <button onClick={() => {
                           setView('tables');
                           setSelectedTable(null);
                           setSelectedDeliveryOrderId(null);
                        }} className="p-2.5 bg-brand-gray rounded-lg text-text-muted hover:text-red-500 hover:bg-red-50 transition-all">
                           <ChevronLeft size={18} strokeWidth={2.5} />
                        </button>
                     </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-5 custom-scrollbar space-y-4">
                     {(!activeOrder?.isDelivery && selectedTable?.status === 'available') ? (
                        <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-border-main rounded-xl bg-brand-gray/30">
                           <Zap size={40} className="text-text-muted/20 mb-4" />
                           <h3 className="text-lg font-bold text-text-main mb-6">يجب فتح الطاولة أولاً</h3>
                           <button onClick={handleOpenTable} className="px-8 py-3 bg-brand-orange text-white rounded-lg font-bold text-base shadow-md shadow-brand-orange/20">فتح الطاولة</button>
                        </div>
                     ) : !activeOrder ? (
                        <div className="h-full flex items-center justify-center"><div className="w-8 h-8 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" /></div>
                     ) : (
                        <div className="space-y-3">
                           <AnimatePresence mode="popLayout">
                              {(() => {
                                 const renderedIds = new Set<string>();
                                 return activeOrder.items.map(item => {
                                    const variants = activeOrder.items.filter(i => i.productId === item.productId);
                                    const isGroup = variants.length > 1;
                                    
                                    if (isGroup) {
                                       if (renderedIds.has(item.productId)) return null;
                                       renderedIds.add(item.productId);
                                       
                                       const totalQty = variants.reduce((sum, v) => sum + v.quantity, 0);
                                       const totalPrice = variants.reduce((sum, v) => sum + (v.price * v.quantity), 0);
                                       const productName = item.name.split(' (')[0];

                                       return (
                                          <motion.div 
                                             layout 
                                             key={`group-${item.productId}`} 
                                             onClick={() => setShowVariantsPopupId(item.productId)}
                                             className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-soft border border-brand-orange/40 bg-brand-orange/[0.02] hover:bg-brand-orange/[0.05] cursor-pointer"
                                          >
                                             <div className="flex items-center gap-3">
                                                <div className="flex flex-col items-center bg-brand-orange/10 p-1.5 rounded-lg border border-brand-orange/20">
                                                   <span className="text-sm font-black text-brand-orange leading-none">{totalQty}</span>
                                                </div>
                                                <div className="flex-1 min-w-0 text-right">
                                                   <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                                      <div className="bg-brand-orange/10 text-brand-orange text-[8px] px-1.5 py-0.5 rounded-full font-black border border-brand-orange/20">أحجام متعددة</div>
                                                      <p className="font-bold text-text-main leading-tight text-xs break-words">{productName}</p>
                                                   </div>
                                                   <p className="text-[10px] font-medium text-text-muted">اضغط لتعديل الأحجام</p>
                                                </div>
                                             </div>
                                             <div className="flex items-center gap-2">
                                                <span className="text-sm font-bold text-text-main whitespace-nowrap">{totalPrice}ج</span>
                                                <ChevronLeft size={14} className="text-brand-orange" />
                                             </div>
                                          </motion.div>
                                       );
                                    }

                                    return (
                                      <motion.div 
                                        layout 
                                        key={item.id} 
                                        className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-soft border border-border-main hover:border-brand-orange/30 transition-all"
                                      >
                                         <div className="flex items-center gap-3">
                                            <div className="flex flex-col items-center bg-brand-gray p-1.5 rounded-lg border border-border-main">
                                               <button onClick={() => handleUpdateQty(item.id, 1)} className="p-0.5 hover:text-brand-orange"><Plus size={12} /></button>
                                               <span className="text-sm font-bold text-text-main leading-none">{item.quantity}</span>
                                               <button onClick={() => handleUpdateQty(item.id, -1)} className="p-0.5 hover:text-red-500"><Minus size={12} /></button>
                                            </div>
                                            <div className="flex-1 min-w-0 text-right">
                                               <p className="font-bold text-text-main leading-tight text-xs break-words">{item.name}</p>
                                               <p className="text-[10px] font-medium text-text-muted">{item.price} ج.م</p>
                                            </div>
                                         </div>
                                         <div className="flex items-center gap-2">
                                            <span className="text-sm font-bold text-text-main whitespace-nowrap">{item.price * item.quantity}ج</span>
                                            <button onClick={() => handleRemoveItem(item.id)} className="p-1 text-text-muted/30 hover:text-red-500"><Trash2 size={14} /></button>
                                         </div>
                                      </motion.div>
                                    );
                                 });
                              })()}
                              {!activeOrder.isDelivery && activeOrder.sessions.map(session => (
                                <SessionRow key={session.id} session={session} onStop={handleStopSession} />
                              ))}
                           </AnimatePresence>
                           
                           {activeOrder.items.length === 0 && (activeOrder.isDelivery || activeOrder.sessions.length === 0) && (
                              <div className="py-12 text-center text-text-muted/40 font-bold border border-dashed border-border-main rounded-xl italic text-xs">
                                 <p>لا يوجد طلبات بعد</p>
                              </div>
                           )}
                        </div>
                     )}
                  </div>

                  {activeOrder && (
                    <div className="p-6 bg-white border-t border-border-main shadow-soft">
                       <div className="flex justify-between items-end mb-6 px-1">
                          <div>
                             <p className="text-[9px] font-bold text-text-muted uppercase tracking-widest mb-1">المجموع الكلي</p>
                             <div className="text-[10px] font-bold text-text-muted/40 mb-1">تم تطوير نظام Levora بواسطة سعيد ابو زيد</div>
                             <h3 className="text-3xl sm:text-4xl font-black text-text-main tracking-tighter">{activeOrder.total} <span className="text-xs sm:text-sm font-bold text-text-muted mr-1">EGP</span></h3>
                          </div>
                       </div>

                       {activeOrder.total === 0 && activeOrder.items.length === 0 && (activeOrder.isDelivery || activeOrder.sessions.length === 0) && (
                         <button 
                            onClick={handleDeleteEmptyOrder}
                            className="w-full py-4 mb-3 bg-red-50 text-red-600 rounded-xl font-bold text-sm border-2 border-dashed border-red-200 flex items-center justify-center gap-2 hover:bg-red-100 transition-all"
                         >
                            <Trash2 size={18} /> حذف الطلب الفارغ
                         </button>
                       )}

                       {activeOrder.isDelivery && activeOrder.status === 'open' && (
                         <button 
                            onClick={() => handleSendReceipt()}
                            className="w-full py-4 mb-3 bg-emerald-50 text-emerald-600 rounded-xl font-bold text-sm border-2 border-emerald-100 flex items-center justify-center gap-2 hover:bg-emerald-100 transition-all font-sans"
                         >
                            <Printer size={18} /> ارسال الريسيت
                         </button>
                       )}

                       {activeOrder.isDelivery && activeOrder.status === 'preparing' && (
                         <button 
                            onClick={() => handleSetOnTheWay()}
                            className="w-full py-4 mb-3 bg-blue-50 text-blue-600 rounded-xl font-bold text-sm border-2 border-blue-100 flex items-center justify-center gap-2 hover:bg-blue-100 transition-all font-sans"
                         >
                            <Bike size={18} /> الطلب في الطريق
                         </button>
                       )}

                       <button 
                          onClick={() => setShowCheckoutConfirm(true)} 
                          className="w-full py-5 bg-brand-orange text-white rounded-xl font-bold text-lg shadow-md shadow-brand-orange/20 flex items-center justify-center gap-3 hover:bg-brand-orange/90 transition-all"
                       >
                          <CreditCard size={24} /> إغلاق الحساب
                       </button>
                    </div>
                  )}
               </div>

               {/* 2) PRODUCTS GRID */}
               <div className="flex-1 flex flex-col overflow-hidden bg-brand-gray">
                  <div className="p-4 sm:p-6 lg:p-8 bg-white/60 backdrop-blur-xl border-b border-border-main space-y-4 sm:space-y-6">
                     <div className="flex items-center justify-between">
                        <div className="relative w-full max-w-lg">
                           <Search size={22} className="absolute right-6 top-1/2 -translate-y-1/2 text-text-muted" />
                           <input 
                              type="text" 
                              placeholder="البحث في القائمة..." 
                              className="w-full pr-16 pl-8 py-6 bg-white border border-border-main rounded-xl text-base font-bold text-text-main outline-none focus:border-brand-orange transition-all shadow-soft"
                              value={searchQuery}
                              onChange={e => setSearchQuery(e.target.value)}
                           />
                        </div>
                     </div>

                     {/* INTEGRATED CATEGORY BAR */}
                     <div className="flex items-center gap-4 border-b border-border-main/50 pb-4">
                        {/* FIXED MAIN BUTTONS */}
                        <div className="flex items-center gap-3 shrink-0">
                           <button 
                             onClick={() => {
                               setActiveTab('products');
                               setSelectedCategory(null);
                             }} 
                             className={`px-8 py-3 rounded-xl font-bold text-sm whitespace-nowrap transition-all border shadow-sm ${activeTab === 'products' && !selectedCategory ? 'bg-brand-orange text-white border-brand-orange shadow-md shadow-brand-orange/10' : 'bg-white text-text-muted border-border-main hover:border-brand-orange/30'}`}
                           >
                                 الكل
                           </button>
                           {posView !== 'delivery' && (
                             <button 
                               onClick={() => setActiveTab('services')} 
                               className={`px-8 py-3 rounded-xl font-bold text-sm whitespace-nowrap transition-all border shadow-sm ${activeTab === 'services' ? 'bg-brand-orange text-white border-brand-orange shadow-md shadow-brand-orange/10' : 'bg-white text-text-muted border-border-main hover:border-brand-orange/30'}`}
                             >
                                الخدمات
                             </button>
                           )}
                        </div>

                        <div className="w-px h-8 bg-border-main shrink-0 mx-2" />

                        {/* SCROLLABLE CATEGORIES */}
                        <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
                           {categories.filter(c => c.isActive !== false).map(cat => (
                              <button 
                                key={cat.id} 
                                onClick={() => {
                                  setActiveTab('products');
                                  setSelectedCategory(cat.id);
                                }} 
                                className={`px-8 py-3 rounded-xl font-bold text-sm whitespace-nowrap transition-all border shadow-sm ${activeTab === 'products' && selectedCategory === cat.id ? 'bg-brand-orange text-white border-brand-orange shadow-md shadow-brand-orange/10' : 'bg-white text-text-muted border-border-main hover:border-brand-orange/30'}`}
                              >
                                 {cat.nameAr || cat.nameEn}
                              </button>
                           ))}
                        </div>
                     </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 custom-scrollbar text-right">
                     <AnimatePresence mode="wait">
                       {activeTab === 'products' ? (
                          <motion.div key="products" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                             {filteredProducts.length === 0 && dbStatus !== 'loading' ? (
                                 <div className="col-span-full py-32 text-center bg-white rounded-2xl border-2 border-dashed border-border-main italic text-text-muted">
                                    <ZapOff size={64} className="mx-auto text-text-muted/10 mb-6" />
                                    <h3 className="text-2xl font-bold text-text-main mb-2">لا يوجد منتجات</h3>
                                 </div>
                             ) : (
                                filteredProducts.map(p => (
                                  <motion.button key={p.id} whileHover={{ y: -6, scale: 1.02 }} whileTap={{ scale: 0.95 }} onClick={() => handleAddProduct(p)} disabled={!activeOrder} className="bg-white p-3 sm:p-4 pb-4 sm:pb-5 rounded-xl border border-border-main hover:border-brand-orange shadow-soft text-right group h-56 sm:h-64 flex flex-col justify-between transition-all disabled:opacity-20 relative overflow-hidden">
                                     <div className="w-full h-24 sm:h-32 bg-brand-gray rounded-lg mb-3 sm:mb-4 overflow-hidden relative shrink-0">
                                        <img src={p.image || `https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=300`} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                                        <div className={`absolute top-3 left-3 w-10 h-10 bg-brand-orange text-white rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all ${lastAddedId === p.id ? 'opacity-100 scale-125' : ''}`}><Plus size={24} strokeWidth={3} /></div>
                                     </div>
                                     <div className="px-2 w-full text-right">
                                        <p className="text-sm sm:text-base font-bold text-text-main leading-tight mb-2 sm:mb-3 break-words">{safeText(p.nameAr || p.nameEn || p.name || '')}</p>
                                        <span className="text-sm sm:text-base font-bold text-brand-orange bg-brand-orange/5 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full">{p.price} ج.م</span>
                                     </div>
                                  </motion.button>
                                ))
                             )}
                          </motion.div>
                       ) : (
                          <motion.div key="services" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 md:grid-cols-2 gap-8 text-right">
                              {psPricing.map(svc => {
                                 const isRunning = activeOrder?.sessions.some(s => s.type.startsWith(svc.id) && s.status === 'running');
                                 const Icon = svc.type === 'match' ? Monitor : svc.type === 'room' ? DoorOpen : svc.id === 'ps5' ? Zap : Gamepad2;
                                 const color = svc.type === 'match' ? 'text-emerald-500' : svc.type === 'room' ? 'text-purple-500' : svc.id === 'ps5' ? 'text-indigo-500' : 'text-blue-500';
                                 const bg = svc.type === 'match' ? 'bg-emerald-50' : svc.type === 'room' ? 'bg-purple-50' : svc.id === 'ps5' ? 'bg-indigo-50' : 'bg-blue-50';

                                 return (
                                    <motion.button key={svc.id} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => handleToggleSession(svc.id)} disabled={!activeOrder} className={`p-6 sm:p-8 lg:p-10 rounded-2xl border-2 transition-all text-right flex flex-col gap-6 sm:gap-10 justify-between bg-white shadow-soft ${isRunning ? 'border-red-500 ring-4 sm:ring-8 ring-red-50' : 'border-transparent hover:border-brand-orange'} disabled:opacity-20`}>
                                       <div className="flex justify-between items-start">
                                          <div className={`p-6 rounded-xl ${isRunning ? 'bg-red-50 text-red-500' : bg + ' ' + color} shadow-inner`}>
                                             <Icon size={48} strokeWidth={2.5} />
                                          </div>
                                          <span className={`px-8 py-3 rounded-xl font-bold text-xs uppercase tracking-widest shadow-md transition-all ${isRunning ? 'bg-red-500 text-white animate-pulse' : 'bg-brand-orange text-white'}`}>{isRunning ? 'إيقاف' : 'بدء'}</span>
                                       </div>
                                       <div>
                                          <h4 className="text-4xl font-bold text-text-main mb-2">{svc.name}</h4>
                                          <p className="text-xl font-medium text-text-muted">بدءاً من {svc.single} ج.م / ساعة</p>
                                       </div>
                                    </motion.button>
                                 );
                              })}
                           </motion.div>
                       )}
                     </AnimatePresence>
                  </div>
               </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* SERVICE MODE SELECTION MODAL */}
        <AnimatePresence>
          {selectedServiceType && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setSelectedServiceType(null)}
                className="absolute inset-0 bg-text-main/60 backdrop-blur-md"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-lg bg-white rounded-2xl shadow-soft overflow-hidden p-12 text-center"
              >
                <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-8 ${
                  selectedServiceType === 'match' ? 'bg-emerald-50 text-emerald-500' : psPricing.find(s => s.id === selectedServiceType)?.type === 'room' ? 'bg-purple-50 text-purple-500' : 'bg-brand-orange/10 text-brand-orange'
                }`}>
                  {selectedServiceType === 'match' ? <Monitor size={48} /> : psPricing.find(s => s.id === selectedServiceType)?.type === 'room' ? <DoorOpen size={48} /> : <Gamepad2 size={48} />}
                </div>
                <h2 className="text-4xl font-black text-text-main mb-4">
                  {selectedServiceType === 'match' ? 'إعداد المشاهدة' : psPricing.find(s => s.id === selectedServiceType)?.type === 'room' ? 'حجز الغرفة / الروم' : 'اختر نوع اللعب'}
                </h2>
                <p className="text-lg font-bold text-text-muted mb-10">
                  {psPricing.find(s => s.id === selectedServiceType)?.type === 'match' 
                    ? 'اختر نوع الجلسة (فردي للمشاهدة العادية، زوجي للمجموعات)' 
                    : psPricing.find(s => s.id === selectedServiceType)?.type === 'room' ? 'اختر نظام حجز الغرفة (فردي للأفراد أو زوجي للمجموعات) لتحديد سعر الساعة.' : 'اختر إذا كان اللعب فردي أو زوجي لتحديد السعر المناسب.'}
                </p>
                <div className="flex flex-col gap-4">
                  <button 
                    onClick={() => handleStartSessionWithMode(selectedServiceType, 'single')} 
                    className="w-full py-8 bg-white border-2 border-border-main hover:border-brand-orange rounded-xl font-bold text-2xl flex items-center justify-between px-10 transition-all group"
                  >
                    <div className="flex items-center gap-6">
                      <div className="p-4 bg-brand-gray rounded-xl group-hover:bg-brand-orange/10 group-hover:text-brand-orange">
                        <Plus size={24} />
                      </div>
                      <span>فردي</span>
                    </div>
                    <span className="text-brand-orange">
                      {psPricing.find(s => s.id === selectedServiceType)?.single} ج/س
                    </span>
                  </button>
                  <button 
                    onClick={() => handleStartSessionWithMode(selectedServiceType, 'double')} 
                    className="w-full py-8 bg-white border-2 border-border-main hover:border-brand-orange rounded-xl font-bold text-2xl flex items-center justify-between px-10 transition-all group"
                  >
                    <div className="flex items-center gap-6">
                      <div className="p-4 bg-brand-gray rounded-xl group-hover:bg-brand-orange/10 group-hover:text-brand-orange">
                        <Zap size={24} />
                      </div>
                      <span>زوجي</span>
                    </div>
                    <span className="text-brand-orange">
                      {psPricing.find(s => s.id === selectedServiceType)?.double} ج/س
                    </span>
                  </button>
                  <button onClick={() => setSelectedServiceType(null)} className="w-full py-6 mt-4 text-text-muted font-bold text-xl hover:text-red-500 transition-all">
                    إلغاء
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* TRANSFER ORDER MODAL */}
        <AnimatePresence>
          {showTransferModal && activeOrder && (
            <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 text-right">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setShowTransferModal(false)}
                className="absolute inset-0 bg-text-main/70 backdrop-blur-xl"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 50 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 50 }}
                className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
              >
                <div className="p-6 border-b border-border-main flex justify-between items-center bg-white">
                   <div className="text-right">
                      <h2 className="text-xl font-black text-text-main">نقل الفاتورة</h2>
                      <p className="text-sm font-bold text-text-muted mt-0.5">نقل الطلب من {activeOrder.tableNumber} إلى مكان آخر</p>
                   </div>
                   <button 
                     onClick={() => setShowTransferModal(false)}
                     className="p-2.5 bg-brand-gray rounded-xl text-text-muted hover:text-red-500 transition-all shadow-sm"
                   >
                      <X size={20} strokeWidth={3} />
                   </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                   <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {tables
                        .filter(t => t.id !== selectedTable.id)
                        .map((table) => (
                          <motion.button
                            key={table.id}
                            whileHover={{ y: -5, scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleTransferOrder(table.id)}
                            className={`bg-brand-gray/30 p-5 rounded-2xl border-2 hover:border-brand-orange hover:bg-white transition-all flex flex-col items-center gap-3 group relative ${table.status === 'occupied' ? 'border-red-100' : 'border-transparent'}`}
                          >
                            {table.status === 'occupied' && (
                              <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2 py-0.5 bg-red-500 text-white rounded-full text-[9px] font-black shadow-md">
                                <CheckCircle2 size={10} />
                                مشغولة (دمج)
                              </div>
                            )}
                            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-text-muted group-hover:text-brand-orange shadow-sm">
                               {table.type === 'room' ? <Layout size={24} /> : <Grid size={24} />}
                            </div>
                            <span className="text-base font-black text-text-main">{table.number}</span>
                          </motion.button>
                        ))}
                      
                      {tables.filter(t => t.id !== selectedTable.id).length === 0 && (
                        <div className="col-span-full py-12 text-center">
                           <p className="text-lg font-bold text-text-muted">لا توجد طاولات أو غرف أخرى متاحة حالياً</p>
                        </div>
                      )}
                   </div>
                </div>

                <div className="p-6 bg-brand-gray/20 border-t border-border-main text-center">
                   <p className="text-xs font-bold text-text-muted">سيتم نقل جميع المحتويات والخدمات والوقت المفعل للمكان الجديد فورياً.</p>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* HISTORY DETAIL MODAL */}
        <AnimatePresence>
          {selectedHistoryOrder && (
            <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 text-right">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setSelectedHistoryOrder(null)}
                className="absolute inset-0 bg-text-main/70 backdrop-blur-xl"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 50 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 50 }}
                className="relative w-full max-w-2xl bg-white rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
              >
                <div className="p-10 border-b border-border-main flex justify-between items-center bg-white">
                   <div className="text-right">
                      <div className="flex items-center gap-3 mb-1">
                         <span className="px-3 py-1 bg-brand-orange text-white text-[10px] font-black rounded-full uppercase tracking-widest">فاتورة مغلقة</span>
                         <h2 className="text-3xl font-black text-text-main">تفاصيل الطلب</h2>
                      </div>
                      <p className="text-lg font-bold text-text-muted">طاولة رقم {selectedHistoryOrder.tableNumber}</p>
                   </div>
                   <div className="flex items-center gap-3">
                      {selectedHistoryOrder.isDelivery && (
                         <button 
                            onClick={() => handleSendReceipt(selectedHistoryOrder)}
                            className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl hover:bg-emerald-100 transition-all shadow-sm border border-emerald-100 flex items-center gap-3 font-sans"
                         >
                            <Printer size={24} />
                            <span className="text-sm font-black text-emerald-600">ارسال الريسيت</span>
                         </button>
                      )}
                      <button 
                        onClick={() => setSelectedHistoryOrder(null)}
                        className="p-4 bg-brand-gray rounded-2xl text-text-muted hover:text-red-500 transition-all shadow-sm"
                      >
                         <X size={32} strokeWidth={3} />
                      </button>
                   </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-10 custom-scrollbar space-y-6 lg:space-y-10">
                   {/* TIME INFO */}
                   <div className="grid grid-cols-2 gap-6 bg-brand-gray/30 p-6 rounded-3xl">
                      <div>
                         <p className="text-[10px] font-black text-text-muted uppercase mb-1">تاريخ البدء</p>
                         <p className="text-sm font-bold text-text-main">
                            {new Date(selectedHistoryOrder.createdAt).toLocaleString('ar-EG')}
                         </p>
                      </div>
                      <div>
                         <p className="text-[10px] font-black text-text-muted uppercase mb-1">تاريخ الإغلاق</p>
                         <p className="text-sm font-bold text-text-main">
                            {selectedHistoryOrder.completedAt ? (selectedHistoryOrder.completedAt as any).toDate().toLocaleString('ar-EG') : '---'}
                         </p>
                      </div>
                   </div>

                   {/* ITEMS LIST */}
                   {selectedHistoryOrder.items && selectedHistoryOrder.items.length > 0 && (
                      <div className="space-y-6">
                         <h3 className="text-xl font-black text-text-main flex items-center gap-3">
                            <Box className="text-brand-orange" size={24} />
                            بداية الطلبات
                         </h3>
                         <div className="space-y-3">
                            {selectedHistoryOrder.items.map((item, idx) => (
                               <div key={idx} className="flex justify-between items-center p-5 bg-white border border-border-main rounded-2xl shadow-sm">
                                  <div className="flex items-center gap-4">
                                     <div className="w-10 h-10 bg-brand-gray rounded-xl flex items-center justify-center font-black text-brand-orange">
                                        {item.quantity}
                                     </div>
                                     <span className="text-lg font-bold text-text-main">{item.name}</span>
                                  </div>
                                  <span className="text-lg font-black text-text-main">{safeText(item.price * item.quantity)} ج.م</span>
                               </div>
                            ))}
                         </div>
                      </div>
                   )}

                   {/* SESSIONS LIST */}
                   {selectedHistoryOrder.sessions && selectedHistoryOrder.sessions.length > 0 && (
                      <div className="space-y-6">
                         <h3 className="text-xl font-black text-text-main flex items-center gap-3">
                            <Clock className="text-brand-orange" size={24} />
                            بداية الخدمات
                         </h3>
                         <div className="space-y-3">
                            {selectedHistoryOrder.sessions.map((session, idx) => (
                               <div key={idx} className="p-5 bg-white border border-border-main rounded-2xl shadow-sm space-y-3">
                                  <div className="flex justify-between items-center">
                                     <span className="px-3 py-1 bg-brand-gray rounded-lg text-xs font-black text-text-main">{session.name}</span>
                                     <span className="text-lg font-black text-brand-orange">{safeText(session.total || 0)} ج.م</span>
                                  </div>
                                  <div className="flex flex-wrap gap-y-2 gap-x-4 text-xs font-bold text-text-muted">
                                     <span className="flex items-center gap-1"><Clock size={10} /> من: {new Date(session.startTime).toLocaleTimeString('ar-EG')}</span>
                                     {session.endTime && <span className="flex items-center gap-1"><Clock size={10} /> إلى: {new Date(session.endTime).toLocaleTimeString('ar-EG')}</span>}
                                     <span className="px-2 py-0.5 bg-brand-orange/10 text-brand-orange rounded-md">
                                        المدة: {session.durationMinutes || (session.endTime ? Math.max(1, Math.ceil((new Date(session.endTime).getTime() - new Date(session.startTime).getTime()) / 60000)) : '---')} دقيقة
                                     </span>
                                  </div>
                               </div>
                            ))}
                         </div>
                      </div>
                   )}
                </div>

                <div className="p-4 sm:p-6 lg:p-10 bg-brand-gray/50 border-t border-border-main flex justify-between items-center">
                   <div className="text-right">
                      <p className="text-sm font-bold text-text-muted mb-1">المجموع الكلي للفاتورة</p>
                      <div className="text-[10px] font-bold text-text-muted/40 mb-2">تم تطوير نظام Levora بواسطة سعيد ابو زيد</div>
                      <p className="text-5xl font-black text-brand-orange leading-none">{safeText(selectedHistoryOrder.total)} <span className="text-xl">ج.م</span></p>
                   </div>
                   <button 
                     onClick={() => setSelectedHistoryOrder(null)}
                     className="px-10 py-5 bg-text-main text-white font-black rounded-2xl hover:bg-black transition-all shadow-lg"
                   >
                      إغلاق
                   </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* SETTINGS: PLAYSTATION PRICING MODAL */}
        <AnimatePresence>
          {showPricingModal && (
            <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 text-right">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setShowPricingModal(false)}
                className="absolute inset-0 bg-text-main/70 backdrop-blur-xl"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 50 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 50 }}
                className="relative w-full max-w-4xl bg-white rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="p-10 border-b border-border-main flex justify-between items-center bg-white">
                   <div className="text-right">
                      <h2 className="text-4xl font-black text-text-main">تسعير البلايستيشن</h2>
                      <p className="text-lg font-bold text-text-muted mt-1">تعديل أسعار الساعة لجميع الأنظمة</p>
                   </div>
                   <button 
                     onClick={() => setShowPricingModal(false)}
                     className="p-4 bg-brand-gray rounded-2xl text-text-muted hover:text-red-500 transition-all shadow-sm"
                   >
                      <X size={32} strokeWidth={3} />
                   </button>
                </div>

                <div className="flex-1 overflow-y-auto p-12 custom-scrollbar space-y-8">
                   {/* Add New Service Form */}
                   <div className="bg-brand-orange/5 p-8 rounded-3xl border-2 border-dashed border-brand-orange/20 mb-12">
                      <h3 className="text-xl font-black text-brand-orange mb-6 flex items-center gap-3">
                         <Plus size={24} strokeWidth={3} />
                         إضافة نظام تسعير جديد
                      </h3>
                      <form 
                        onSubmit={(e) => {
                          e.preventDefault();
                          const form = e.target as HTMLFormElement;
                          const formData = new FormData(form);
                          const name = formData.get('name') as string;
                          const single = Number(formData.get('single'));
                          const double = Number(formData.get('double'));
                          const type = formData.get('type') as any;
                          
                          if (name && single >= 0 && double >= 0) {
                            setPsPricing(prev => [...prev, {
                              id: `svc_${Date.now()}`,
                              name,
                              single,
                              double,
                              type
                            }]);
                            form.reset();
                          }
                        }}
                        className="grid grid-cols-1 md:grid-cols-4 gap-6"
                      >
                         <div className="md:col-span-1">
                            <label className="block text-xs font-black text-text-muted uppercase tracking-widest mb-3">اسم الخدمة</label>
                            <input name="name" required placeholder="مثال: PS5 Pro" className="w-full bg-white px-6 py-4 rounded-xl font-bold text-lg border-2 border-transparent focus:border-brand-orange outline-none text-right" />
                         </div>
                         <div>
                            <label className="block text-xs font-black text-text-muted uppercase tracking-widest mb-3">النوع</label>
                            <select name="type" className="w-full bg-white px-6 py-4 rounded-xl font-bold text-lg border-2 border-transparent focus:border-brand-orange outline-none text-right appearance-none">
                               <option value="ps">بلايستيشن</option>
                               <option value="match">مشاهدة مباريات</option>
                               <option value="room">غرفة / روم</option>
                            </select>
                         </div>
                         <div>
                            <label className="block text-xs font-black text-text-muted uppercase tracking-widest mb-3">سعر الفردي</label>
                            <input name="single" type="number" required defaultValue="50" className="w-full bg-white px-6 py-4 rounded-xl font-bold text-lg border-2 border-transparent focus:border-brand-orange outline-none text-right" />
                         </div>
                         <div>
                            <label className="block text-xs font-black text-text-muted uppercase tracking-widest mb-3">سعر الزوجي</label>
                            <input name="double" type="number" required defaultValue="70" className="w-full bg-white px-6 py-4 rounded-xl font-bold text-lg border-2 border-transparent focus:border-brand-orange outline-none text-right" />
                         </div>
                         <div className="flex items-end">
                            <button type="submit" className="w-full py-4 bg-brand-orange text-white rounded-xl font-black text-lg">إضافة</button>
                         </div>
                      </form>
                   </div>

                   {/* Existing Services List */}
                   <div className="space-y-10">
                      {psPricing.map((svc) => (
                        <div key={svc.id} className="flex flex-col lg:flex-row gap-8 lg:items-center p-6 bg-white rounded-3xl border border-border-main hover:border-brand-orange transition-all relative group">
                           <button 
                             onClick={() => setPsPricing(prev => prev.filter(s => s.id !== svc.id))}
                             className="absolute -top-3 -right-3 w-10 h-10 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-lg"
                           >
                              <Trash2 size={20} />
                           </button>
                           
                           <div className="flex items-center gap-6 min-w-[280px]">
                              <div className={`w-20 h-20 rounded-2xl flex items-center justify-center bg-brand-gray text-brand-orange shadow-sm shrink-0`}>
                                 {svc.type === 'match' ? <Monitor size={40} /> : svc.type === 'room' ? <DoorOpen size={40} /> : <Gamepad2 size={40} />}
                              </div>
                              <div className="flex-1">
                                 <input 
                                   className="text-2xl font-black text-text-main leading-tight bg-transparent border-b-2 border-transparent focus:border-brand-orange outline-none w-full"
                                   value={svc.name}
                                   onChange={(e) => setPsPricing(prev => prev.map(s => s.id === svc.id ? { ...s, name: e.target.value } : s))}
                                 />
                                 <p className="text-xs font-bold text-text-muted mt-1 uppercase">نظام {svc.type === 'match' ? 'مشاهدة' : svc.type === 'room' ? 'غرفة / روم' : 'لعب'}</p>
                              </div>
                           </div>
                           
                           <div className="flex-1 grid grid-cols-2 gap-6">
                              <div className="bg-brand-gray/30 p-6 rounded-2xl border border-border-main">
                                 <label className="block text-xs font-black text-text-muted uppercase tracking-widest mb-3 text-right">ساعة فردي (ج.م)</label>
                                 <input 
                                   type="number" 
                                   value={svc.single}
                                   onChange={(e) => setPsPricing(prev => prev.map(s => s.id === svc.id ? { ...s, single: Number(e.target.value) } : s))}
                                   className="w-full bg-white px-6 py-4 rounded-xl font-black text-2xl text-brand-orange border-2 border-transparent focus:border-brand-orange outline-none text-right"
                                 />
                              </div>
                              <div className="bg-brand-gray/30 p-6 rounded-2xl border border-border-main">
                                 <label className="block text-xs font-black text-text-muted uppercase tracking-widest mb-3 text-right">ساعة زوجي (ج.م)</label>
                                 <input 
                                   type="number" 
                                   value={svc.double}
                                   onChange={(e) => setPsPricing(prev => prev.map(s => s.id === svc.id ? { ...s, double: Number(e.target.value) } : s))}
                                   className="w-full bg-white px-6 py-4 rounded-xl font-black text-2xl text-brand-orange border-2 border-transparent focus:border-brand-orange outline-none text-right"
                                 />
                              </div>
                           </div>
                        </div>
                      ))}
                   </div>
                </div>

                <div className="p-10 bg-brand-gray/20 border-t border-border-main flex justify-center">
                   <button 
                     onClick={() => setShowPricingModal(false)}
                     className="px-16 py-5 bg-brand-orange text-white rounded-2xl font-black text-xl shadow-xl shadow-brand-orange/30 hover:scale-105 active:scale-95 transition-all"
                   >
                      حفظ التغييرات
                   </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* PRODUCT VARIANTS POPUP */}
        <AnimatePresence>
          {showVariantsPopupId && activeOrder && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setShowVariantsPopupId(null)}
                className="absolute inset-0 bg-text-main/60 backdrop-blur-md"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-lg bg-white rounded-2xl shadow-soft overflow-hidden p-6 sm:p-8 lg:p-10 text-right"
              >
                <div className="flex justify-between items-center mb-8 border-b border-border-main pb-6">
                   <h2 className="text-3xl font-black text-text-main">الأحجام المختارة</h2>
                   <button onClick={() => setShowVariantsPopupId(null)} className="p-3 bg-brand-gray rounded-xl text-text-muted hover:text-red-500 transition-all"><X size={24} /></button>
                </div>

                <div className="space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
                   {activeOrder.items.filter(i => i.productId === showVariantsPopupId).map(variantItem => (
                      <div key={variantItem.id} className="flex items-center justify-between p-6 bg-brand-gray/30 rounded-2xl border border-border-main">
                         <div className="flex items-center gap-6">
                            <div className="flex flex-col items-center bg-white p-2 rounded-xl border border-border-main shadow-sm">
                               <button onClick={() => handleUpdateQty(variantItem.id, 1)} className="p-1 hover:text-brand-orange"><Plus size={16} /></button>
                               <span className="text-xl font-black text-text-main leading-none py-1">{variantItem.quantity}</span>
                               <button onClick={() => handleUpdateQty(variantItem.id, -1)} className="p-1 hover:text-red-500"><Minus size={16} /></button>
                            </div>
                            <div>
                               <p className="text-xl font-bold text-text-main mb-1">{variantItem.name}</p>
                               <p className="text-sm font-bold text-text-muted">{variantItem.price} ج.م للوحدة</p>
                            </div>
                         </div>
                         <div className="text-left">
                            <p className="text-2xl font-black text-brand-orange">{variantItem.price * variantItem.quantity} ج.م</p>
                            <button onClick={() => handleRemoveItem(variantItem.id)} className="text-sm font-bold text-red-500 hover:underline mt-1">حذف</button>
                         </div>
                      </div>
                   ))}
                </div>

                <div className="mt-8 pt-8 border-t border-border-main flex justify-between items-center">
                   <div>
                      <p className="text-xs font-bold text-text-muted uppercase mb-1">إجمالي هذا المنتج</p>
                      <p className="text-2xl font-black text-text-main">
                         {activeOrder.items
                            .filter(i => i.productId === showVariantsPopupId)
                            .reduce((sum, i) => sum + (i.price * i.quantity), 0)} ج.م
                      </p>
                   </div>
                   <button onClick={() => setShowVariantsPopupId(null)} className="px-10 py-4 bg-brand-orange text-white rounded-xl font-bold text-lg shadow-md shadow-brand-orange/20">حسناً</button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
        
        {/* CHECKOUT CONFIRMATION MODAL */}
        <AnimatePresence>
          {showCheckoutConfirm && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => !isClosing && setShowCheckoutConfirm(false)}
                className="absolute inset-0 bg-text-main/60 backdrop-blur-md"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-md bg-brand-gray rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
              >
                <button 
                  onClick={() => setShowCheckoutConfirm(false)}
                  className="absolute top-4 left-4 z-10 p-2 bg-white/80 backdrop-blur-sm rounded-full text-text-muted hover:bg-white transition-all shadow-sm"
                >
                  <X size={18} />
                </button>
                <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar">
                   <div className="bg-white p-6 rounded-2xl shadow-sm font-mono text-right text-text-main max-w-sm mx-auto">
                      {/* Receipt Header */}
                      <div className="text-center mb-4">
                         {printerSettings?.logo && (
                            <img src={printerSettings.logo} alt="Logo" className="h-20 w-auto grayscale mx-auto mb-2" referrerPolicy="no-referrer" />
                         )}
                         {printerSettings?.restaurantName && (
                            <h4 className="text-xl font-black uppercase tracking-wider">{printerSettings.restaurantName}</h4>
                         )}
                      </div>

                      {/* Info */}
                      <div className="border-t border-b border-dashed border-border-main py-3 mb-4 space-y-1">
                         <div className="flex justify-between text-[10px] font-bold">
                            <span>TBL {selectedTable?.number}</span>
                            <span>CHK {activeOrder?.id.slice(-4)}</span>
                         </div>
                         <div className="flex justify-end text-[10px]">
                            <span>{new Date().toLocaleDateString('en-GB')} {new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
                         </div>
                      </div>

                      {/* Order Type */}
                      <div className="text-center mb-4">
                         <span className="px-4 py-1 border-y border-dashed border-border-main text-[10px] font-black uppercase tracking-[0.2em] inline-block">Dine In</span>
                      </div>

                      {/* Items List */}
                      <div className="space-y-2 mb-6">
                         {activeOrder?.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-xs">
                               <div className="flex gap-2">
                                  <span>{item.quantity}</span>
                                  <span>{item.name} {item.quantity > 1 && `@ ${item.price}`}</span>
                               </div>
                               <span className="font-bold">{(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                         ))}
                         {activeOrder?.sessions.map((session, idx) => (
                            <div key={idx} className="flex justify-between text-xs">
                               <div className="flex gap-2 pr-2">
                                  <span>-</span>
                                  <span className="flex-1">{session.name} ({session.durationMinutes || 0} دقيقة)</span>
                               </div>
                               <span className="font-bold">{(session.total || 0).toFixed(2)}</span>
                            </div>
                         ))}
                      </div>

                      {/* Totals */}
                      <div className="border-t border-dashed border-border-main pt-4 space-y-1">
                         <div className="flex justify-between text-xs">
                            <span className="font-bold">{activeOrder?.total.toFixed(2)} EGP</span>
                            <span>المجموع الفرعي</span>
                         </div>
                         {/* We can calculate service and tax if we had the config, but for now we follow the total */}
                         <div className="flex justify-between text-sm font-black pt-3 border-t border-dashed border-border-main mt-4">
                            <span>{activeOrder?.total.toFixed(2)} EGP</span>
                            <span>الإجمالي</span>
                         </div>
                      </div>

                      {/* Footer */}
                      <div className="mt-8 text-center space-y-4">
                         <p className="text-[9px] font-bold text-text-muted whitespace-pre-line leading-relaxed">
                            {printerSettings?.footerMessage || 'شكراً لزيارتكم!'}
                         </p>
                         <div className="text-[9px] text-text-muted font-bold space-y-1">
                            {printerSettings?.address && <p>{printerSettings.address}</p>}
                            <p>هاتف: {printerSettings?.phone || '0000000000'}</p>
                         </div>
                         <div className="pt-4 border-t border-dotted border-border-main text-[7px] font-black text-text-main uppercase tracking-widest leading-relaxed">
                            تم تطوير نظام Levora بواسطة سعيد ابو زيد
                         </div>
                      </div>
                   </div>
                </div>

                <div className="p-6 bg-white border-t border-border-main">
                  <div className="mb-4 text-center">
                    <h2 className="text-xl font-black text-text-main mb-1">إتمام الحساب؟</h2>
                    <p className="text-xs font-bold text-text-muted">هل أنت متأكد من إتمام وتحصيل الفاتورة؟</p>
                  </div>
                  <div className="flex gap-3">
                    <button disabled={isClosing} onClick={handleCheckout} className="flex-[2] py-3.5 bg-brand-orange text-white rounded-xl font-bold text-base transition-all active:scale-95 shadow-lg shadow-brand-orange/20">
                      {isClosing ? 'جاري الإغلاق...' : 'نعم، إتمام الدفع'}
                    </button>
                    <button disabled={isClosing} onClick={() => window.print()} className="flex-1 py-3.5 bg-white text-text-muted border border-border-main rounded-xl font-bold font-sans text-base transition-all flex items-center justify-center gap-2 hover:bg-brand-gray">
                      <Printer size={18} /> طباعه
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* DELIVERY MODAL */}
        <AnimatePresence>
          {showDeliveryModal && (
            <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }}
                onClick={() => setShowDeliveryModal(false)}
                className="absolute inset-0 bg-text-main/70 backdrop-blur-xl"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 50 }} 
                animate={{ opacity: 1, scale: 1, y: 0 }} 
                exit={{ opacity: 0, scale: 0.9, y: 50 }}
                className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col"
              >
                <div className="p-6 border-b border-border-main flex justify-between items-center bg-white sticky top-0 z-10">
                   <div className="text-right">
                      <h2 className="text-2xl font-black text-text-main">طلب توصيل جديد</h2>
                      <p className="text-sm font-bold text-text-muted mt-0.5">إدخال بيانات العميل والبدء في الطلب</p>
                   </div>
                   <button 
                     onClick={() => setShowDeliveryModal(false)}
                     className="p-3 bg-brand-gray rounded-xl text-text-muted hover:text-red-500 transition-all shadow-sm"
                   >
                      <X size={20} strokeWidth={3} />
                   </button>
                </div>

                <div className="p-6 space-y-6">
                   <div className="space-y-2">
                      <label className="block text-[10px] font-black text-text-muted uppercase tracking-widest text-right pr-2">اسم العميل</label>
                      <div className="relative">
                         <User className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
                         <input 
                           type="text" 
                           value={deliveryForm.name}
                           onChange={(e) => setDeliveryForm(prev => ({ ...prev, name: e.target.value }))}
                           placeholder="اسم العميل الرباعي..." 
                           className="w-full pl-12 pr-6 py-3.5 bg-brand-gray border-2 border-transparent rounded-2xl text-base font-bold outline-none focus:border-brand-orange focus:bg-white transition-all text-right" 
                         />
                      </div>
                   </div>

                   <div className="space-y-4">
                      <div className="space-y-2">
                         <div className="flex items-center justify-between pr-2">
                            <button 
                               onClick={() => setShowSecondaryPhone(!showSecondaryPhone)}
                               className={`flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider transition-colors ${showSecondaryPhone ? 'text-brand-orange' : 'text-text-muted hover:text-brand-orange'}`}
                            >
                               {showSecondaryPhone ? 'إلغاء الرقم الإضافي' : 'إضافة رقم إضافي'}
                               <Plus size={12} className={`transition-transform ${showSecondaryPhone ? 'rotate-45' : ''}`} />
                            </button>
                            <label className="block text-[10px] font-black text-text-muted uppercase tracking-widest text-right">رقم الهاتف</label>
                         </div>
                         <div className="grid grid-cols-1 gap-3">
                            <div className="relative">
                               {isFindingCustomer ? (
                                  <RotateCcw className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-orange animate-spin" size={18} />
                               ) : (
                                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
                               )}
                               <input 
                                 type="tel" 
                                 value={deliveryForm.phone}
                                 onChange={(e) => setDeliveryForm(prev => ({ ...prev, phone: e.target.value }))}
                                 placeholder="الرقم الأساسي..." 
                                 className="w-full pl-12 pr-6 py-3.5 bg-brand-gray border-2 border-transparent rounded-2xl text-base font-bold outline-none focus:border-brand-orange focus:bg-white transition-all text-right" 
                               />
                            </div>
                            
                            <AnimatePresence>
                               {showSecondaryPhone && (
                                  <motion.div 
                                    initial={{ opacity: 0, height: 0 }} 
                                    animate={{ opacity: 1, height: 'auto' }} 
                                    exit={{ opacity: 0, height: 0 }}
                                    className="relative overflow-hidden"
                                  >
                                     <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted/40" />
                                     <input 
                                       type="tel" 
                                       value={deliveryForm.secondaryPhone}
                                       onChange={(e) => setDeliveryForm(prev => ({ ...prev, secondaryPhone: e.target.value }))}
                                       placeholder="رقم آخر..." 
                                       className="w-full pl-12 pr-6 py-3.5 bg-brand-gray border-2 border-brand-orange/20 rounded-2xl text-base font-bold outline-none focus:border-brand-orange focus:bg-white transition-all text-right" 
                                     />
                                  </motion.div>
                               )}
                            </AnimatePresence>
                         </div>
                      </div>

                      <div className="space-y-2">
                         <div className="flex items-center justify-between pr-2">
                            <button 
                               onClick={() => setShowSecondaryAddress(!showSecondaryAddress)}
                               className={`flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider transition-colors ${showSecondaryAddress ? 'text-brand-orange' : 'text-text-muted hover:text-brand-orange'}`}
                            >
                               {showSecondaryAddress ? 'إلغاء العنوان الإضافي' : 'إضافة عنوان إضافي'}
                               <Plus size={12} className={`transition-transform ${showSecondaryAddress ? 'rotate-45' : ''}`} />
                            </button>
                            <label className="block text-[10px] font-black text-text-muted uppercase tracking-widest text-right">العنوان بالتفصيل</label>
                         </div>
                         <div className="space-y-3">
                            <div className="relative">
                               <MapPin className="absolute left-4 top-4 text-text-muted" size={18} />
                               <textarea 
                                 value={deliveryForm.address}
                                 onChange={(e) => setDeliveryForm(prev => ({ ...prev, address: e.target.value }))}
                                 placeholder="العنوان الأساسي..." 
                                 className="w-full pl-12 pr-6 py-3.5 bg-brand-gray border-2 border-transparent rounded-2xl text-base font-bold outline-none focus:border-brand-orange focus:bg-white transition-all text-right h-20 resize-none" 
                               />
                            </div>

                            <AnimatePresence>
                               {showSecondaryAddress && (
                                  <motion.div 
                                    initial={{ opacity: 0, height: 0 }} 
                                    animate={{ opacity: 1, height: 'auto' }} 
                                    exit={{ opacity: 0, height: 0 }}
                                    className="relative overflow-hidden"
                                  >
                                     <Map className="absolute left-4 top-4 text-text-muted/40" size={18} />
                                     <textarea 
                                       value={deliveryForm.secondaryAddress}
                                       onChange={(e) => setDeliveryForm(prev => ({ ...prev, secondaryAddress: e.target.value }))}
                                       placeholder="العنوان الإضافي..." 
                                       className="w-full pl-12 pr-6 py-3.5 bg-brand-gray border-2 border-brand-orange/20 rounded-2xl text-base font-bold outline-none focus:border-brand-orange focus:bg-white transition-all text-right h-20 resize-none" 
                                     />
                                  </motion.div>
                               )}
                            </AnimatePresence>
                         </div>
                      </div>
                   </div>

                   <button 
                     onClick={handleCreateDelivery}
                     className="w-full py-4 bg-brand-orange text-white rounded-2xl font-black text-lg shadow-lg shadow-brand-orange/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-3 mt-2"
                   >
                      <CheckCircle2 size={24} strokeWidth={3} />
                      <span>بدء الطلب الآن</span>
                   </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* SETTINGS: MANAGE ITEMS MODAL */}
        <AnimatePresence>
          {showAddItemModal && (
            <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setShowAddItemModal(false)}
                className="absolute inset-0 bg-text-main/70 backdrop-blur-xl"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 50 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 50 }}
                className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="p-6 border-b border-border-main flex justify-between items-center">
                   <div className="text-right">
                      <h2 className="text-xl font-black text-text-main">إدارة العناصر</h2>
                      <p className="text-sm font-bold text-text-muted mt-0.5">إضافة وحذف الطاولات والرومات</p>
                   </div>
                   <button 
                     onClick={() => setShowAddItemModal(false)}
                     className="p-2 bg-brand-gray rounded-xl text-text-muted hover:text-red-500 transition-all shadow-sm"
                   >
                      <X size={20} strokeWidth={2.5} />
                   </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                   <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                      <div className="lg:col-span-1 border-l border-border-main pl-8 text-right">
                         <h3 className="text-base font-black text-text-main mb-6">إضافة عنصر جديد</h3>
                         <form 
                           onSubmit={async (e) => {
                             e.preventDefault();
                             const form = e.target as HTMLFormElement;
                             const formData = new FormData(form);
                             const number = formData.get('number') as string;
                             const type = formData.get('type') as any;
                             if (number) {
                               await addTable(restaurantId, { number, type });
                               form.reset();
                             }
                           }}
                           className="space-y-4"
                         >
                            <div>
                               <label className="block text-[10px] font-black text-text-muted uppercase tracking-widest mb-2">رقم العنصر</label>
                               <input name="number" required type="text" placeholder="مثال: TA-01 أو Room 5" className="w-full px-4 py-3 bg-brand-gray border-2 border-transparent rounded-xl text-base font-bold outline-none focus:border-brand-orange focus:bg-white transition-all text-right" />
                            </div>
                            <div>
                               <label className="block text-[10px] font-black text-text-muted uppercase tracking-widest mb-2">النوع</label>
                               <select name="type" className="w-full px-4 py-3 bg-brand-gray border-2 border-transparent rounded-xl text-base font-bold outline-none focus:border-brand-orange focus:bg-white transition-all appearance-none text-right">
                                  <option value="table">طاولة عادية</option>
                                  <option value="room">غرفة / روم</option>
                                  <option value="ps">جهاز بلايستيشن</option>
                               </select>
                            </div>
                            <button type="submit" className="w-full py-4 bg-brand-orange text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-md shadow-brand-orange/20 hover:scale-[1.02] active:scale-0.98 transition-all">
                               <Plus size={20} strokeWidth={3} />
                               <span>إضافة إلى النظام</span>
                            </button>
                         </form>
                      </div>

                      <div className="lg:col-span-2">
                         <div className="flex justify-between items-center mb-6 text-right">
                            <h3 className="text-base font-black text-text-main">العناصر الحالية ({tables.length})</h3>
                            <div className="flex gap-4">
                               <div className="flex items-center gap-2 px-3 py-1.5 bg-brand-gray rounded-lg">
                                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                  <span className="text-xs font-bold text-text-main">متاح</span>
                               </div>
                            </div>
                         </div>
                         
                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {tables.map(table => (
                              <div key={table.id} className="bg-brand-gray/30 p-5 rounded-2xl border border-border-main flex items-center justify-between group transition-all hover:bg-white hover:shadow-md text-right">
                                 <button onClick={() => deleteTable(table.id)} className="p-3 text-text-muted opacity-40 hover:opacity-100 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                                    <Trash2 size={20} />
                                 </button>
                                 <div className="flex items-center gap-4">
                                    <div className="text-right">
                                       <span className="text-xl font-black block leading-tight">{table.number}</span>
                                       <span className="text-[10px] font-bold text-text-muted uppercase">
                                          {table.type === 'ps' ? 'جهاز' : table.type === 'room' ? 'غرفة' : 'طاولة'}
                                       </span>
                                    </div>
                                    <div className={`p-4 rounded-xl shadow-sm ${
                                       table.type === 'ps' ? 'bg-blue-50 text-blue-500' : 
                                       table.type === 'room' ? 'bg-emerald-50 text-emerald-500' : 
                                       'bg-white text-text-muted'
                                    }`}>
                                       {table.type === 'ps' ? <Gamepad2 size={24} /> : 
                                        table.type === 'room' ? <DoorOpen size={24} /> : 
                                        <LayoutGrid size={24} />}
                                    </div>
                                 </div>
                              </div>
                            ))}
                         </div>
                      </div>
                   </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Monitor Details Popup */}
        <AnimatePresence>
          {selectedMonitorOrder && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedMonitorOrder(null)}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white w-full max-w-2xl rounded-[40px] shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh] z-10"
              >
                <div className="p-8 border-b border-border-main flex items-center justify-between bg-white sticky top-0 z-10">
                  <button 
                    onClick={() => setSelectedMonitorOrder(null)}
                    className="p-3 hover:bg-brand-gray rounded-2xl transition-all text-text-muted"
                  >
                    <X size={24} />
                  </button>
                  <div className="text-right">
                    <h2 className="text-2xl font-black text-text-main">تفاصيل الطلب: {selectedMonitorOrder.tableNumber}</h2>
                    <p className="text-sm font-bold text-text-muted">عرض محتويات الفاتورة الحالية</p>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
                  {/* Items Section */}
                  {selectedMonitorOrder.items && selectedMonitorOrder.items.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-text-main font-black border-r-4 border-brand-orange pr-3">
                        <Utensils size={18} />
                        <h3>الأصناف والمشروبات ({selectedMonitorOrder.items.length})</h3>
                      </div>
                      <div className="grid gap-3 text-right">
                        {selectedMonitorOrder.items.map((item, idx) => (
                           <div key={idx} className="flex items-center justify-between p-4 bg-brand-gray rounded-2xl border border-border-main/50">
                              <div className="text-left font-black text-brand-orange">
                                 {safeText(item.price * item.quantity)} ج.م
                              </div>
                              <div className="text-right flex-1 pr-4">
                                 <p className="font-black text-text-main">{item.name}</p>
                                 <p className="text-xs font-bold text-text-muted">الكمية: {item.quantity} × {safeText(item.price)} ج.م</p>
                              </div>
                              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center font-black text-brand-orange border border-border-main">
                                 {item.quantity}
                              </div>
                           </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sessions Section */}
                  {selectedMonitorOrder.sessions && selectedMonitorOrder.sessions.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-text-main font-black border-r-4 border-brand-blue pr-3">
                        <Gamepad2 size={18} className="text-brand-blue" />
                        <h3>الخدمات والوقت ({selectedMonitorOrder.sessions.length})</h3>
                      </div>
                      <div className="grid gap-3 text-right">
                        {selectedMonitorOrder.sessions.map((session, idx) => (
                           <div key={idx} className="flex items-center justify-between p-4 bg-brand-gray rounded-2xl border border-border-main/50">
                              <div className="text-left">
                                 <span className={`px-3 py-1 rounded-full text-[10px] font-black ${session.status === 'running' ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-200' : 'bg-text-muted text-white'}`}>
                                    {session.status === 'running' ? 'نشط' : 'منتهي'}
                                 </span>
                              </div>
                              <div className="text-right flex-1 pr-4">
                                 <p className="font-black text-text-main">{session.name}</p>
                                 <div className="flex gap-4 justify-end mt-1 text-xs font-bold text-text-muted">
                                    <span>من: {new Date(session.startTime).toLocaleTimeString('ar-EG')}</span>
                                    {session.status === 'running' && <span className="text-brand-orange flex items-center gap-1"><Timer size={10} /> يحسب الآن...</span>}
                                 </div>
                              </div>
                           </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(!selectedMonitorOrder.items?.length && !selectedMonitorOrder.sessions?.length) && (
                    <div className="py-20 text-center space-y-4">
                      <History size={60} className="text-text-muted/20 mx-auto" />
                      <p className="font-bold text-text-muted">لا توجد محتويات في هذا الطلب بعد</p>
                    </div>
                  )}
                </div>

                <div className="p-8 bg-brand-gray/50 border-t border-border-main flex items-center justify-between">
                  <div className="text-right">
                     <p className="text-xs font-black text-text-muted uppercase mb-1">المجموع التقديري</p>
                     <div className="text-[10px] font-bold text-text-muted/40 mb-1 text-center">تم تطوير نظام Levora بواسطة سعيد ابو زيد</div>
                     <p className="text-4xl font-black text-brand-orange">{safeText(selectedMonitorOrder.total)} <span className="text-lg">ج.م</span></p>
                  </div>
                  <button 
                    onClick={() => setSelectedMonitorOrder(null)}
                    className="px-8 py-4 bg-text-main text-white font-black rounded-3xl hover:bg-black transition-all shadow-xl"
                  >
                    إغلاق التفاصيل
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* VARIANT SELECTION MODAL */}
        <AnimatePresence>
          {selectedProductRefinement && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setSelectedProductRefinement(null)}
                className="absolute inset-0 bg-text-main/60 backdrop-blur-md"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-md bg-white rounded-2xl shadow-soft overflow-hidden p-6"
              >
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h2 className="text-xl font-black text-text-main mb-1">اختر الحجم</h2>
                    <p className="text-sm font-bold text-text-muted">{safeText(selectedProductRefinement.nameAr || selectedProductRefinement.name)}</p>
                  </div>
                  <button onClick={() => setSelectedProductRefinement(null)} className="p-2 bg-brand-gray rounded-xl text-text-muted hover:text-red-500">
                    <X size={20} strokeWidth={2.5} />
                  </button>
                </div>
                <div className="grid gap-3">
                  {selectedProductRefinement.variants?.map((variant) => (
                    <button
                      key={variant.id}
                      onClick={() => handleAddDirect(selectedProductRefinement, variant)}
                      className="flex items-center justify-between p-4 rounded-xl border border-border-main hover:border-brand-orange transition-all text-right shadow-sm"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-brand-orange/10 text-brand-orange rounded-lg">
                           <LayoutGrid size={18} />
                        </div>
                        <span className="text-base font-bold text-text-main">{variant.nameAr || variant.nameEn}</span>
                      </div>
                      <span className="text-xl font-black text-brand-orange">{variant.price} ج.م</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ==========================================
            STAFF PIN ENTRY LOGIN OVERLAY
            ========================================== */}
        <AnimatePresence>
          {showPinOverlay && (
            <div className="fixed inset-0 z-[1000] flex flex-col md:flex-row bg-slate-900 overflow-hidden text-right font-sans" dir="rtl">
              
              {/* BRANDING SIGN / STAFF LIST SELECTOR */}
              <div className="w-full md:w-1/2 p-6 md:p-12 flex flex-col justify-between border-b md:border-b-0 md:border-l border-slate-800 bg-slate-950">
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div className="flex items-center gap-3">
                      <LevoraLogo showText={true} size={44} textColorClass="text-white" />
                      <span className="text-xl font-extrabold text-white tracking-tight border-r border-slate-800 pr-3 mr-3 h-8 flex items-center">بوابة الموظفين</span>
                    </div>

                    <button
                      onClick={() => navigate('/dashboard')}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white rounded-xl border border-slate-800 text-xs font-black transition-all cursor-pointer shadow-sm active:scale-95"
                    >
                      <ChevronRight size={16} strokeWidth={2.5} />
                      <span>الرجوع للوحة التحكم</span>
                    </button>
                  </div>
                  <h1 className="text-3xl font-black text-white leading-tight mb-2">تسجيل الدخول للكاشير والويترز</h1>
                  <p className="text-sm font-semibold text-slate-400 mb-8 font-sans">اختر اسمك من القائمة أدناه وأدخل الكود السري الخاص بك لتسجيل الحضور وبدء تلقي الطلبات</p>
                  
                  {/* Realtime User selection list */}
                  <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
                    {/* Default Administrator direct access card */}
                    <button
                      onClick={async () => {
                        const adminStaff: Staff = {
                          id: 'admin_default',
                          restaurantId: restaurantId || '',
                          name: 'المسؤول الأساسي',
                          phone: '0000000000',
                          role: 'owner',
                          status: 'active',
                          pin: '',
                          createdAt: ''
                        };
                        setCurrentStaff(adminStaff);
                        
                        try {
                          await logActivity(restaurantId, {
                            userId: adminStaff.id,
                            userName: adminStaff.name,
                            role: adminStaff.role,
                            action: 'shift_login',
                            details: 'الدخول كمسؤول أساسي تلقائي بدون كود'
                          });
                        } catch (e) {
                          console.error("Activity logging failed:", e);
                        }

                        setShowPinOverlay(false);
                        setPinTargetUser(null);
                        setPinBuffer('');
                      }}
                      className="w-full flex items-center justify-between p-4 rounded-2xl transition-all cursor-pointer border bg-gradient-to-r from-orange-600/20 to-amber-600/20 hover:from-orange-600/30 hover:to-amber-600/30 border-orange-500/30 text-white shadow-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm bg-orange-500 text-white">
                          م
                        </div>
                        <div className="text-right">
                          <p className="font-extrabold text-sm text-amber-400">المسؤول الأساسي (دخول مباشر)</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">
                            المالك • حساب افتراضي بدون رمز مرور
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2.5 py-1 rounded-full font-black">
                        شغال ⚡
                      </span>
                    </button>

                    {staffList.filter(s => s.status === 'active').map((user) => (
                      <button
                        key={user.id}
                        onClick={() => {
                          setPinTargetUser(user);
                          setPinBuffer('');
                          setPinError('');
                        }}
                        className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all cursor-pointer border ${pinTargetUser?.id === user.id ? 'bg-orange-600/10 border-orange-500 text-white' : 'bg-slate-900 hover:bg-slate-850 border-slate-800 text-slate-300'}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${pinTargetUser?.id === user.id ? 'bg-orange-500 text-white' : 'bg-slate-800 text-white'}`}>
                            {safeText(user.name).charAt(0)}
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-sm text-white">{safeText(user.name)}</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">
                              {user.role === 'owner' ? 'المالك' : user.role === 'manager' ? 'المدير' : user.role === 'waiter' ? 'ويتر / صالة' : user.role === 'cashier' ? 'كاشير' : 'موظف'}
                            </p>
                          </div>
                        </div>
                        {pinTargetUser?.id === user.id && (
                          <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse" />
                        )}
                      </button>
                    ))}
                    {staffList.filter(s => s.status === 'active').length === 0 && (
                      <div className="py-12 border border-dashed border-slate-800 rounded-2xl text-center text-slate-500">
                        <Users className="mx-auto mb-3 opacity-30" size={32} />
                        <p className="text-xs font-bold">لم يتم تسجيل أي موظفين في لوحة التحكم بعد.</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-[10px] text-slate-600 font-bold mt-12">
                  * يرجى إغلاق شاشة التابلت فور مغادرة صالة الطعام لدواعي أمان المعاملات المالية.
                </div>
              </div>

              {/* NUMERIC DIAL PIN PAD */}
              <div className="w-full md:w-1/2 p-6 md:p-12 flex flex-col items-center justify-center bg-slate-900 select-none">
                {pinTargetUser ? (
                  <div className="w-full max-w-sm flex flex-col items-center">
                    <p className="text-xs font-bold text-slate-400 mb-2">يرجى إدخال الكود السري الخاص بـ:</p>
                    <h2 className="text-2xl font-black text-white mb-6 flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-orange-500" />
                      {safeText(pinTargetUser.name)}
                    </h2>

                    {/* Masked PIN bubbles */}
                    <div className="flex gap-4 justify-center items-center h-12 mb-8">
                      {Array.from({ length: (pinTargetUser.pin || '1234').length }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`w-4 h-4 rounded-full border-2 transition-all ${idx < pinBuffer.length ? 'bg-orange-500 border-orange-500 scale-110 shadow-lg shadow-orange-500/20' : 'border-slate-700 bg-transparent'}`}
                        />
                      ))}
                    </div>

                    {pinError && (
                      <div className="p-3.5 bg-red-950/40 border border-red-900/40 text-red-400 font-bold text-xs rounded-xl text-center w-full mb-6">
                        {pinError}
                      </div>
                    )}

                    {/* Dial pad keys */}
                    <div className="grid grid-cols-3 gap-3.5 w-full">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                        <button
                          key={digit}
                          type="button"
                          onClick={() => handlePinDigitPress(digit)}
                          className="h-16 rounded-2xl bg-slate-800 hover:bg-slate-750 text-white font-extrabold text-xl shadow-sm hover:shadow-md transition-all flex items-center justify-center cursor-pointer border border-slate-750 active:scale-95"
                        >
                          {digit}
                        </button>
                      ))}
                      
                      <button
                        type="button"
                        onClick={handlePinClear}
                        className="h-16 rounded-2xl bg-slate-850 hover:bg-red-950 text-slate-300 hover:text-red-400 font-bold text-sm shadow-sm transition-all flex items-center justify-center cursor-pointer"
                      >
                        مسح
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => handlePinDigitPress('0')}
                        className="h-16 rounded-2xl bg-slate-800 hover:bg-slate-750 text-white font-extrabold text-xl shadow-sm transition-all flex items-center justify-center cursor-pointer border border-slate-750 active:scale-95"
                      >
                        0
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPinTargetUser(null);
                          setPinBuffer('');
                          setPinError('');
                        }}
                        className="h-16 rounded-2xl bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center space-y-4">
                    <div className="w-16 h-16 bg-slate-800 rounded-3xl flex items-center justify-center text-slate-500 mx-auto">
                      <Lock size={28} />
                    </div>
                    <p className="font-bold text-slate-400">الرجاء تحديد الموظف من القائمة للمتابعة</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </AnimatePresence>

        {/* ==========================================
            SUPERVISOR / MANAGER PIN OVERRIDE MODAL
            ========================================== */}
        <AnimatePresence>
          {showOverrideModal && (
            <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 text-right" dir="rtl">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  setShowOverrideModal(false);
                  setOverrideAction(null);
                  setOverridePin('');
                }}
                className="absolute inset-0 bg-slate-950/85 backdrop-blur-md"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden p-8 z-[2010] border border-neutral-100"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-full blur-3xl -mr-16 -mt-16" />
                
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-neutral-100">
                  <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center">
                    <Lock size={22} />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-neutral-800">تفويض المشرف مطلوب</h2>
                    <p className="text-xs font-bold text-neutral-400 mt-0.5">عملية مقيدة بالصلاحيات الأمنية</p>
                  </div>
                </div>

                <div className="p-4 bg-orange-50 text-orange-800 rounded-2xl text-xs font-bold leading-relaxed mb-6">
                  الويتر الحالي بمسمى <span className="underline">({currentStaff?.name})</span> غير مصرح له بتأدية: 
                  <p className="font-extrabold mt-1 text-sm text-neutral-900">"{overrideAction?.name || 'تعديل أو تسوية الفاتورة'}"</p>
                  <p className="mt-1 font-semibold text-orange-650/80">* الرجاء إدخال الرمز السري للمشرف أو المالك للتخطي.</p>
                </div>

                <form onSubmit={handleManagerOverrideSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-black text-neutral-500 mb-2">أدخل رمز المدير (PIN):</label>
                    <input
                      required
                      type="password"
                      maxLength={6}
                      className="w-full text-center px-4 py-4 rounded-xl bg-neutral-50 border border-neutral-200 outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-2xl font-mono tracking-[1em] font-black text-neutral-800"
                      placeholder="••••"
                      value={overridePin}
                      onChange={e => setOverridePin(e.target.value)}
                    />
                  </div>

                  {overrideError && (
                    <div className="p-3 bg-red-50 text-red-600 rounded-xl text-xs font-bold text-center border border-red-100">
                      {overrideError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowOverrideModal(false);
                        setOverrideAction(null);
                        setOverridePin('');
                      }}
                      className="py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 font-extrabold rounded-xl text-sm transition-all shadow-sm cursor-pointer"
                    >
                      إلغاء الأمر
                    </button>
                    <button
                      type="submit"
                      className="py-3 bg-orange-600 hover:bg-orange-700 text-white font-extrabold rounded-xl text-sm transition-all shadow-md cursor-pointer"
                    >
                      تأكيد التفويض
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
