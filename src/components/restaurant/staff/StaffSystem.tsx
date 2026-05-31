import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../../lib/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, query, where } from 'firebase/firestore';
import { 
  Users, 
  UserPlus, 
  Clock, 
  Map, 
  TrendingUp, 
  FileText, 
  Search, 
  Shield, 
  Lock, 
  Phone, 
  User, 
  Briefcase, 
  MapPin, 
  CheckCircle, 
  XCircle, 
  Trash2, 
  Pencil, 
  RefreshCw, 
  DollarSign, 
  ShoppingBag, 
  AlertCircle, 
  Award,
  Calendar,
  Layers,
  Sparkles,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { Staff, WaiterShift, ActivityLog, TableAssignment, POSTable } from '../../../types';
import { 
  logActivity, 
  startWaiterShift, 
  endWaiterShift, 
  saveTableAssignment 
} from '../../../services/posService';

interface StaffSystemProps {
  restaurantId: string;
}

const ROLES_LIST = [
  { value: 'owner', label: 'مالك المطعم (Full Access)' },
  { value: 'manager', label: 'المدير (Manager)' },
  { value: 'cashier', label: 'كاشير (Cashier)' },
  { value: 'waiter', label: 'ويتر (Waiter)' },
  { value: 'kitchen', label: 'طاقم المطبخ (Kitchen)' }
];

export default function StaffSystem({ restaurantId }: StaffSystemProps) {
  const [subTab, setSubTab] = useState<'accounts' | 'shifts' | 'assignments' | 'analytics' | 'logs'>('accounts');
  
  // Real-time states
  const [staff, setStaff] = useState<Staff[]>([]);
  const [shifts, setShifts] = useState<WaiterShift[]>([]);
  const [assignments, setAssignments] = useState<TableAssignment[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [tables, setTables] = useState<POSTable[]>([]);
  
  // Loading & Action states
  const [loading, setLoading] = useState(true);
  const [showAddEditStaff, setShowAddEditStaff] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  const [assigningWaiter, setAssigningWaiter] = useState<Staff | null>(null);
  
  // Form states
  const [staffForm, setStaffForm] = useState({
    name: '',
    phone: '',
    role: 'waiter',
    username: '',
    pin: '',
    branch: 'الفرع الرئيسي',
    status: 'active' as 'active' | 'suspended',
    absences: 0,
    lateness: 0,
    deductions: 0,
    loans: 0
  });

  const [assignmentSelectedTableIds, setAssignmentSelectedTableIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [logsFilter, setLogsFilter] = useState('');
  const [logsActionType, setLogsActionType] = useState('');

  // Action state for custom roles
  const [isCustomRole, setIsCustomRole] = useState(false);
  const [customRoleText, setCustomRoleText] = useState('');

  // 1. Subscribe to Collections
  useEffect(() => {
    if (!restaurantId) return;
    setLoading(true);

    // Staff Listener
    const qStaff = query(collection(db, 'restaurants', restaurantId, 'staff'));
    const unsubStaff = onSnapshot(qStaff, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as Staff));
      setStaff(data);
      setLoading(false);
    });

    // POS Tables Listener
    const qTables = query(collection(db, 'pos_tables'), where('restaurantId', '==', restaurantId));
    const unsubTables = onSnapshot(qTables, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as POSTable));
      data.sort((a, b) => (parseInt(a.number) || 0) - (parseInt(b.number) || 0));
      setTables(data);
    });

    // Shifts Listener
    const qShifts = query(collection(db, 'pos_shifts'), where('restaurantId', '==', restaurantId));
    const unsubShifts = onSnapshot(qShifts, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as WaiterShift));
      data.sort((a, b) => new Date(b.clockIn).getTime() - new Date(a.clockIn).getTime());
      setShifts(data);
    });

    // Table Assignments Listener
    const qAssigns = query(collection(db, 'pos_table_assignments'), where('restaurantId', '==', restaurantId));
    const unsubAssigns = onSnapshot(qAssigns, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as TableAssignment));
      setAssignments(data);
    });

    // Activity Logs Listener
    const qLogs = query(collection(db, 'pos_activity_logs'), where('restaurantId', '==', restaurantId));
    const unsubLogs = onSnapshot(qLogs, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as ActivityLog));
      data.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setLogs(data);
    });

    return () => {
      unsubStaff();
      unsubTables();
      unsubShifts();
      unsubAssigns();
      unsubLogs();
    };
  }, [restaurantId]);

  // Handle staff form submission
  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restaurantId) return;

    // Validate PIN
    if (staffForm.pin && !/^\d{4,6}$/.test(staffForm.pin)) {
      alert('الرمز السري (PIN) يجب أن يكون من 4 إلى 6 أرقام فقط!');
      return;
    }

    // Check if PIN or Username in use (excluding the current editing member)
    const normalizedUsername = staffForm.username.trim().toLowerCase();
    const usernameConflict = staff.find(s => s.id !== editingStaff?.id && s.username?.toLowerCase() === normalizedUsername);
    const pinConflict = staffForm.pin && staff.find(s => s.id !== editingStaff?.id && s.pin === staffForm.pin);

    if (staffForm.username && usernameConflict) {
      alert('اسم المستخدم هذا مستخدم بالفعل لموظف آخر!');
      return;
    }

    if (staffForm.pin && pinConflict) {
      alert('رمز الكود السري (PIN) مستخدم بالفعل لموظف آخر! يرجى اختيار PIN فريد.');
      return;
    }

    try {
      if (editingStaff) {
        // Update Doc
        await updateDoc(doc(db, 'restaurants', restaurantId, 'staff', editingStaff.id), {
          ...staffForm,
          username: normalizedUsername
        });
        
        await logActivity(restaurantId, {
          userId: 'owner',
          userName: 'المالك',
          role: 'owner',
          action: 'order_edit',
          details: `تحديث بيانات الموظف ${staffForm.name} (الدور: ${staffForm.role})`
        });
      } else {
        // Create Doc
        const newRef = doc(collection(db, 'restaurants', restaurantId, 'staff'));
        await setDoc(newRef, {
          ...staffForm,
          id: newRef.id,
          username: normalizedUsername,
          createdAt: new Date()
        });

        await logActivity(restaurantId, {
          userId: 'owner',
          userName: 'المالك',
          role: 'owner',
          action: 'order_creation',
          details: `إضافة موظف جديد ${staffForm.name} (الدور: ${staffForm.role})`
        });
      }

      // Close and clear
      setShowAddEditStaff(false);
      setEditingStaff(null);
      setStaffForm({
        name: '',
        phone: '',
        role: 'waiter',
        username: '',
        pin: '',
        branch: 'الفرع الرئيسي',
        status: 'active',
        absences: 0,
        lateness: 0,
        deductions: 0,
        loans: 0
      });
    } catch (err) {
      console.error('Error saving staff member:', err);
      alert('حدث خطأ أثناء حفظ بيانات الموظف.');
    }
  };

  // Open add staff
  const handleOpenAddStaff = () => {
    setEditingStaff(null);
    setStaffForm({
      name: '',
      phone: '',
      role: 'waiter',
      username: '',
      pin: '',
      branch: 'الفرع الرئيسي',
      status: 'active',
      absences: 0,
      lateness: 0,
      deductions: 0,
      loans: 0
    });
    setIsCustomRole(false);
    setCustomRoleText('');
    setShowAddEditStaff(true);
  };

  // Open edit staff
  const handleOpenEditStaff = (member: Staff) => {
    setEditingStaff(member);
    const isCustom = !['owner', 'manager', 'cashier', 'waiter', 'kitchen'].includes(member.role || 'waiter');
    setStaffForm({
      name: member.name || '',
      phone: member.phone || '',
      role: member.role || 'waiter',
      username: member.username || '',
      pin: member.pin || '',
      branch: member.branch || 'الفرع الرئيسي',
      status: member.status || 'active',
      absences: member.absences || 0,
      lateness: member.lateness || 0,
      deductions: member.deductions || 0,
      loans: member.loans || 0
    });
    setIsCustomRole(isCustom);
    setCustomRoleText(isCustom ? (member.role || '') : '');
    setShowAddEditStaff(true);
  };

  // Delete staff member
  const handleDeleteStaff = async (memberId: string, memberName: string) => {
    if (!window.confirm(`هل أنت متأكد من رغبتك في حذف حساب الموظف "${memberName}"؟`)) return;
    try {
      await deleteDoc(doc(db, 'restaurants', restaurantId, 'staff', memberId));
      await logActivity(restaurantId, {
        userId: 'owner',
        userName: 'المالك',
        role: 'owner',
        action: 'item_cancel',
        details: `حذف حساب الموظف ${memberName}`
      });
    } catch (err) {
      console.error('Error deleting staff:', err);
    }
  };

  // Table assignments setup
  const handleOpenAssignment = (waiter: Staff) => {
    setAssigningWaiter(waiter);
    const existingAssign = assignments.find(a => a.waiterId === waiter.id);
    setAssignmentSelectedTableIds(existingAssign ? existingAssign.tableIds : []);
  };

  const handleToggleAssignmentTable = (tableId: string) => {
    setAssignmentSelectedTableIds(prev => 
      prev.includes(tableId) ? prev.filter(t => t !== tableId) : [...prev, tableId]
    );
  };

  const handleSaveAssignments = async () => {
    if (!assigningWaiter) return;
    try {
      await saveTableAssignment(restaurantId, assigningWaiter.id, assigningWaiter.name, assignmentSelectedTableIds);
      setAssigningWaiter(null);
      setAssignmentSelectedTableIds([]);
    } catch (err) {
      console.error('Failed to save assignments:', err);
    }
  };

  // Quick Action: Change Status of shift (manually terminate)
  const handleEndShiftManually = async (shift: WaiterShift) => {
    if (!window.confirm(`هل أنت متأكد من رغبتك في إنهاء وردية الموظف "${shift.staffName}" يدوياً؟`)) return;
    try {
      await endWaiterShift(restaurantId, shift.id, shift.staffId, shift.staffName);
    } catch (err) {
      console.error('Failed to terminate shift:', err);
    }
  };

  // Search filter for staff list
  const filteredStaff = useMemo(() => {
    return staff.filter(m => 
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      m.phone.includes(searchQuery) ||
      m.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.username || '').toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [staff, searchQuery]);

  // Analytics helper - Aggregate performance data for all waiters
  const waiterPerformanceData = useMemo(() => {
    // We can group all shifts and pos orders to calculate statistics
    const metricsMap: { [waiterId: string]: { name: string, sales: number, orders: number, cancels: number } } = {};
    
    // Fallback: list all staff and initialize
    staff.forEach(w => {
      metricsMap[w.id] = { name: w.name, sales: 0, orders: 0, cancels: 0 };
    });

    // Sum from shifts
    shifts.forEach(s => {
      if (!metricsMap[s.staffId]) {
        metricsMap[s.staffId] = { name: s.staffName, sales: 0, orders: 0, cancels: 0 };
      }
      metricsMap[s.staffId].sales += Number(s.salesTotal || 0);
      metricsMap[s.staffId].orders += Number(s.ordersCount || 0);
    });

    // Convert map to Array
    return Object.keys(metricsMap).map(key => ({
      id: key,
      ...metricsMap[key],
      avgTicket: metricsMap[key].orders > 0 ? Math.round(metricsMap[key].sales / metricsMap[key].orders) : 0
    })).sort((a, b) => b.sales - a.sales); // Sort by highest sales
  }, [staff, shifts]);

  // Filter logs
  const filteredLogs = useMemo(() => {
    return logs.filter(l => {
      const matchSearch = l.userName.toLowerCase().includes(logsFilter.toLowerCase()) || 
                          l.details.toLowerCase().includes(logsFilter.toLowerCase()) ||
                          (l.tableNumber || '').includes(logsFilter);
                          
      const matchAction = logsActionType ? l.action === logsActionType : true;
      return matchSearch && matchAction;
    });
  }, [logs, logsFilter, logsActionType]);

  // Calculate high-level KPIs
  const kpis = useMemo(() => {
    let totalSales = 0;
    let totalOrders = 0;
    shifts.forEach(s => {
      totalSales += Number(s.salesTotal || 0);
      totalOrders += Number(s.ordersCount || 0);
    });

    const activeShiftsCount = shifts.filter(s => s.status === 'active').length;
    const topWaiterName = waiterPerformanceData[0]?.name || 'لا يوجد';
    
    return {
      totalSales,
      totalOrders,
      activeShiftsCount,
      topWaiter: topWaiterName,
      averageTicket: totalOrders > 0 ? Math.round(totalSales / totalOrders) : 0
    };
  }, [shifts, waiterPerformanceData]);

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Upper Navigation Row with Stats */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-border-main pb-4">
        {/* Module Sub-Tabs */}
        <div className="flex flex-wrap gap-2 w-full lg:w-auto">
          <button
            onClick={() => setSubTab('accounts')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm ${
              subTab === 'accounts' 
                ? 'bg-brand-orange text-white' 
                : 'bg-white text-text-muted hover:bg-neutral-50 border border-neutral-100'
            }`}
          >
            <Users size={16} />
            <span>قائمة الموظفين ودورهم</span>
          </button>

          <button
            onClick={() => setSubTab('shifts')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm ${
              subTab === 'shifts' 
                ? 'bg-brand-orange text-white' 
                : 'bg-white text-text-muted hover:bg-neutral-50 border border-neutral-100'
            }`}
          >
            <Clock size={16} />
            <div className="flex items-center gap-1.5">
              <span>ورديات الحضور والانصراف</span>
              {kpis.activeShiftsCount > 0 && (
                <span className="bg-emerald-500 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center animate-pulse">
                  {kpis.activeShiftsCount}
                </span>
              )}
            </div>
          </button>

          <button
            onClick={() => setSubTab('assignments')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm ${
              subTab === 'assignments' 
                ? 'bg-brand-orange text-white' 
                : 'bg-white text-text-muted hover:bg-neutral-50 border border-neutral-100'
            }`}
          >
            <Map size={16} />
            <span>جدول وتعيين الطاولات</span>
          </button>

          <button
            onClick={() => setSubTab('analytics')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm ${
              subTab === 'analytics' 
                ? 'bg-brand-orange text-white' 
                : 'bg-white text-text-muted hover:bg-neutral-50 border border-neutral-100'
            }`}
          >
            <TrendingUp size={16} />
            <span>تقارير أداء الويترز</span>
          </button>

          <button
            onClick={() => setSubTab('logs')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm ${
              subTab === 'logs' 
                ? 'bg-brand-orange text-white' 
                : 'bg-white text-text-muted hover:bg-neutral-50 border border-neutral-100'
            }`}
          >
            <FileText size={16} />
            <span>سجل النشاطات الرقابي</span>
          </button>
        </div>

        {/* Action Button for manager list */}
        {subTab === 'accounts' && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleOpenAddStaff}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white font-bold text-sm rounded-xl cursor-pointer hover:bg-emerald-700 transition-all shadow-md mr-auto lg:mr-0"
          >
            <UserPlus size={16} />
            <span>إضافة موظف للمجموع</span>
          </motion.button>
        )}
      </div>

      {loading ? (
        <div className="min-h-[300px] flex flex-col items-center justify-center text-text-muted">
          <RefreshCw className="animate-spin text-brand-orange mb-3" size={32} />
          <p className="font-bold text-sm">جاري تحميل بيانات الموارد البشرية والورديات...</p>
        </div>
      ) : (
        <div className="w-full">
          {/* TAB 1: ACCOUNTS LIST */}
          {subTab === 'accounts' && (
            <div className="space-y-6">
              {/* Search Grid */}
              <div className="flex bg-white p-4 rounded-xl shadow-soft border border-border-main items-center gap-3">
                <Search size={18} className="text-neutral-400" />
                <input
                  type="text"
                  placeholder="ابحث باسم الموظف، الهاتف، اسم المستخدم الكود أو المسمى الوظيفي..."
                  className="w-full bg-transparent text-sm text-text-main direction-rtl outline-none text-right placeholder-neutral-400 font-medium"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>

              {/* Members Cards / Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredStaff.map((member) => {
                  const assignment = assignments.find(a => a.waiterId === member.id);
                  const isShiftActive = shifts.some(s => s.staffId === member.id && s.status === 'active');
                  
                  return (
                    <motion.div
                      key={member.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white border border-border-main rounded-2xl shadow-soft p-5 relative overflow-hidden flex flex-col justify-between"
                    >
                      {/* Active Shift Badge */}
                      {isShiftActive && (
                        <div className="absolute top-0 left-0 bg-emerald-500 text-white text-[10px] uppercase font-black px-4 py-1 rounded-br-2xl flex items-center gap-1">
                          <Clock size={10} />
                          <span>في وردية عمل</span>
                        </div>
                      )}

                      {/* Top Meta info */}
                      <div className="space-y-4">
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white text-lg font-black bg-gradient-to-tr ${
                            member.role === 'owner' ? 'from-amber-500 to-orange-400' :
                            member.role === 'manager' ? 'from-blue-600 to-indigo-500' :
                            member.role === 'cashier' ? 'from-purple-500 to-indigo-500' :
                            member.role === 'waiter' ? 'from-brand-orange to-amber-500' :
                            'from-neutral-500 to-neutral-400'
                          }`}>
                            {member.name.charAt(0)}
                          </div>
                          <div>
                            <h3 className="font-extrabold text-text-main text-base">{member.name}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[11px] font-black text-white px-2.5 py-0.5 rounded-lg bg-neutral-800 uppercase tracking-wider">
                                {ROLES_LIST.find(r => r.value === member.role)?.label || member.role}
                              </span>
                              {member.branch && (
                                <span className="text-[10px] font-bold text-neutral-400 flex items-center gap-1">
                                  <MapPin size={10} />
                                  {member.branch}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Details */}
                        <div className="bg-neutral-50 rounded-xl p-3.5 space-y-2 text-xs text-neutral-600 font-medium">
                          {member.username && (
                            <div className="flex justify-between">
                              <span className="text-neutral-400">اسم مستخدم POS:</span>
                              <span className="font-bold text-neutral-800">{member.username}</span>
                            </div>
                          )}
                          {member.pin && (
                            <div className="flex justify-between">
                              <span className="text-neutral-400">كود الدخول المباشر (PIN):</span>
                              <span className="font-bold font-mono tracking-widest text-brand-orange text-sm">* * * *</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="text-neutral-400">رقم الهاتف:</span>
                            <span className="font-bold">{member.phone}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-400">حالة الحساب:</span>
                            <span className={`font-bold flex items-center gap-1 ${member.status === 'active' ? 'text-emerald-600' : 'text-red-500'}`}>
                              {member.status === 'active' ? <CheckCircle size={12} /> : <XCircle size={12} />}
                              {member.status === 'active' ? 'نشط / جاهز للعمل' : 'معطل'}
                            </span>
                          </div>

                          {/* Table configuration summary */}
                          {member.role === 'waiter' && (
                            <div className="flex justify-between border-t border-neutral-100 pt-2 mt-2">
                              <span className="text-neutral-400">الطاولات المعينة:</span>
                              <span className="font-extrabold text-neutral-700">
                                {assignment && assignment.tableIds.length > 0 
                                  ? `${assignment.tableIds.map(tid => {
                                      const tab = tables.find(t => t.id === tid);
                                      return tab ? tab.number : '';
                                    }).filter(Boolean).join(', ')}`
                                  : 'كل الطاولات'
                                }
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Process controllers */}
                      <div className="flex items-center gap-2 border-t border-neutral-100 pt-4 mt-4 justify-between w-full">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleOpenEditStaff(member)}
                            className="p-2 text-blue-600 hover:bg-blue-50 border border-blue-100 rounded-xl transition-all cursor-pointer"
                            title="تعديل حساب"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteStaff(member.id, member.name)}
                            className="p-2 text-red-500 hover:bg-red-50 border border-red-100 rounded-xl transition-all cursor-pointer"
                            title="حذف حساب"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>

                        {member.role === 'waiter' && (
                          <button
                            onClick={() => handleOpenAssignment(member)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-orange/10 text-brand-orange border border-brand-orange/20 rounded-xl font-bold text-xs transition-colors hover:bg-brand-orange hover:text-white cursor-pointer"
                          >
                            <Map size={12} />
                            <span>تعيين الطاولات ({assignment?.tableIds.length || 0})</span>
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}

                {filteredStaff.length === 0 && (
                  <div className="col-span-full py-16 text-center text-text-muted bg-white border border-border-main rounded-2xl shadow-soft">
                    <Users size={48} className="mx-auto text-neutral-300 mb-2" />
                    <p className="font-bold text-sm">لم نجد أي موظف مطابق للبحث!</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SHIFT MANAGEMENT */}
          {subTab === 'shifts' && (
            <div className="space-y-6">
              {/* Stats Bar */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white border border-border-main p-5 rounded-2xl shadow-soft flex items-center justify-between text-right">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-text-muted">ورديات نشطة الآن</p>
                    <p className="text-2xl font-black text-text-main">{kpis.activeShiftsCount}</p>
                  </div>
                  <div className="p-4 bg-emerald-50 rounded-2xl text-emerald-600 animate-pulse">
                    <Clock size={20} />
                  </div>
                </div>

                <div className="bg-white border border-border-main p-5 rounded-2xl shadow-soft flex items-center justify-between text-right">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-text-muted">إجمالي تذاكر الويترز</p>
                    <p className="text-2xl font-black text-text-main">{kpis.totalOrders} طلب</p>
                  </div>
                  <div className="p-4 bg-brand-orange/10 rounded-2xl text-brand-orange">
                    <ShoppingBag size={20} />
                  </div>
                </div>

                <div className="bg-white border border-border-main p-5 rounded-2xl shadow-soft flex items-center justify-between text-right">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-text-muted">إجمالي المبيعات المحققة</p>
                    <p className="text-2xl font-black text-emerald-600">{kpis.totalSales} ج.م</p>
                  </div>
                  <div className="p-4 bg-emerald-50 rounded-2xl text-emerald-600">
                    <DollarSign size={20} />
                  </div>
                </div>

                <div className="bg-white border border-border-main p-5 rounded-2xl shadow-soft flex items-center justify-between text-right">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-text-muted">متوسط الطلب</p>
                    <p className="text-2xl font-black text-indigo-600">{kpis.averageTicket} ج.م</p>
                  </div>
                  <div className="p-4 bg-indigo-50 rounded-2xl text-indigo-600">
                    <TrendingUp size={20} />
                  </div>
                </div>
              </div>

              {/* Shifts Table Card */}
              <div className="bg-white border border-border-main rounded-2xl shadow-soft overflow-hidden">
                <div className="p-5 border-b border-neutral-100 flex justify-between items-center">
                  <h3 className="font-extrabold text-text-main text-base">سجل الورديات ومتابعة أجهزة الكاشير</h3>
                  <p className="text-xs text-neutral-400 font-medium">مراقبة توقيت الحضور وتذاكر المبيعات للويترز</p>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse text-sm">
                    <thead>
                      <tr className="bg-brand-gray text-text-muted text-[10px] font-black uppercase tracking-widest border-b border-neutral-150">
                        <th className="px-6 py-4">الويتر / الموظف</th>
                        <th className="px-6 py-4">الفرع / الجهاز</th>
                        <th className="px-6 py-4">تسجيل الدخول / الحضور</th>
                        <th className="px-6 py-4">تسجيل الانصراف</th>
                        <th className="px-6 py-4">عدد تذاكر الوردية</th>
                        <th className="px-6 py-4">مبيعات الوردية</th>
                        <th className="px-6 py-4 text-center">الحالة</th>
                        <th className="px-6 py-4 text-left">التحكم</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-main font-medium text-neutral-700">
                      {shifts.map((shift) => {
                        const durationMins = shift.clockOut 
                          ? Math.round((new Date(shift.clockOut).getTime() - new Date(shift.clockIn).getTime()) / 60000)
                          : Math.round((new Date().getTime() - new Date(shift.clockIn).getTime()) / 60000);

                        const hours = Math.floor(durationMins / 60);
                        const mins = durationMins % 60;
                        const durationStr = hours > 0 ? `${hours} س و ${mins} د` : `${mins} د`;

                        return (
                          <tr key={shift.id} className="hover:bg-brand-gray/30 transition-colors">
                            <td className="px-6 py-4 font-extrabold text-neutral-800">{shift.staffName}</td>
                            <td className="px-6 py-4 text-xs font-bold bg-neutral-50 rounded-lg px-2 my-2 inline-block border border-neutral-200">{shift.branch || 'الفرع الرئيسي'}</td>
                            <td className="px-6 py-4 text-xs">
                              <div>{new Date(shift.clockIn).toLocaleDateString('ar-EG')}</div>
                              <div className="text-[10px] text-neutral-400 font-bold mt-0.5">{new Date(shift.clockIn).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</div>
                            </td>
                            <td className="px-6 py-4 text-xs">
                              {shift.clockOut ? (
                                <>
                                  <div>{new Date(shift.clockOut).toLocaleDateString('ar-EG')}</div>
                                  <div className="text-[10px] text-neutral-400 font-bold mt-0.5">{new Date(shift.clockOut).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</div>
                                </>
                              ) : (
                                <span className="text-brand-orange animate-pulse flex items-center gap-1">
                                  <Clock size={12} />
                                  <span>مفتوحة حالياً ({durationStr})</span>
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-center text-sm font-black">{shift.ordersCount || 0}</td>
                            <td className="px-6 py-4 text-emerald-600 font-extrabold">{shift.salesTotal || 0} ج.م</td>
                            <td className="px-6 py-4 text-center">
                              {shift.status === 'active' ? (
                                <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold border border-emerald-100">وردية جارية</span>
                              ) : (
                                <span className="bg-neutral-50 text-neutral-500 px-3 py-1 rounded-full text-xs font-bold border border-neutral-150">إنهاء الوردية ({durationStr})</span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-left">
                              {shift.status === 'active' && (
                                <button
                                  onClick={() => handleEndShiftManually(shift)}
                                  className="px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-500 hover:text-white rounded-xl text-xs font-bold border border-red-200 transition-colors cursor-pointer"
                                >
                                  إنهاء اليدوي للوردية
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}

                      {shifts.length === 0 && (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-neutral-400">
                            لا توجد أي ورديات عمل مسجلة حتى الآن.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TABLE ASSIGNMENTS */}
          {subTab === 'assignments' && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Waiter List */}
              <div className="lg:col-span-1 bg-white p-5 border border-border-main rounded-2xl shadow-soft space-y-4">
                <div className="border-b border-neutral-100 pb-3">
                  <h3 className="font-extrabold text-neutral-800 text-sm flex items-center gap-2">
                    <Users size={16} className="text-brand-orange" />
                    <span>اختر ويتر لتعديل طاولاته</span>
                  </h3>
                  <p className="text-[10px] text-neutral-400 font-bold mt-1">تفعيل نظام الخدمة المحدد لتفادي التداخل</p>
                </div>

                <div className="space-y-2">
                  {staff.filter(m => m.role === 'waiter').map((waiter) => {
                    const assign = assignments.find(a => a.waiterId === waiter.id);
                    const isSelected = assigningWaiter?.id === waiter.id;
                    return (
                      <button
                        key={waiter.id}
                        onClick={() => handleOpenAssignment(waiter)}
                        className={`w-full text-right p-3.5 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                          isSelected 
                            ? 'bg-brand-orange/15 border-brand-orange shadow-sm' 
                            : 'bg-neutral-50 border-neutral-150 hover:bg-white'
                        }`}
                      >
                        <div className="space-y-1">
                          <p className={`font-extrabold text-xs ${isSelected ? 'text-brand-orange' : 'text-neutral-800'}`}>{waiter.name}</p>
                          <p className="text-[10px] font-bold text-neutral-400">
                            معين له ({assign?.tableIds.length || 0}) طاولة
                          </p>
                        </div>
                        <div className={`w-2.5 h-2.5 rounded-full ${isSelected ? 'bg-brand-orange animate-ping' : 'bg-neutral-300'}`} />
                      </button>
                    );
                  })}

                  {staff.filter(m => m.role === 'waiter').length === 0 && (
                    <p className="text-center py-6 text-neutral-400 text-xs font-bold">يرجى تسجيل موظفين بصفة "ويتر" أولاً!</p>
                  )}
                </div>
              </div>

              {/* Assignments Editor */}
              <div className="lg:col-span-3 bg-white p-6 border border-border-main rounded-2xl shadow-soft flex flex-col justify-between space-y-6">
                {assigningWaiter ? (
                  <>
                    <div className="border-b border-neutral-100 pb-4">
                      <h3 className="font-black text-neutral-800 text-base flex items-center gap-2">
                        <span>التحكم في خدمة طاولات الويتر: </span>
                        <span className="text-brand-orange">{assigningWaiter.name}</span>
                      </h3>
                      <p className="text-xs text-neutral-400 mt-1">اضغط على الطاولات لتحديدها / إلغاء تحديدها. الطاولات غير المحددة ستخدم من قِبل الويترز العامين.</p>
                    </div>

                    {/* Table Select Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4 py-2">
                      {tables.map(table => {
                        const isSelected = assignmentSelectedTableIds.includes(table.id);
                        return (
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            key={table.id}
                            onClick={() => handleToggleAssignmentTable(table.id)}
                            className={`p-5 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer shadow-sm ${
                              isSelected 
                                ? 'bg-brand-orange text-white border-brand-orange font-extrabold scale-102' 
                                : 'bg-neutral-50 text-neutral-400 border-neutral-150 hover:bg-white hover:text-neutral-700'
                            }`}
                          >
                            <Layers size={18} />
                            <span className="text-sm font-black">طاولة {table.number}</span>
                            <span className="text-[9px] font-bold opacity-80 uppercase tracking-wider">{table.type === 'ps' ? 'بلايستيشن' : table.type === 'room' ? 'غرفة VIP' : 'طاولة صالة'}</span>
                          </motion.button>
                        );
                      })}

                      {tables.length === 0 && (
                        <p className="col-span-full text-center py-12 text-neutral-400 font-bold text-xs">لا توجد طاولات POS معرّفة حالياً. يمكنك إضافتها من شاشة QR الطاولات أو الكاشير.</p>
                      )}
                    </div>

                    <div className="flex gap-3 justify-end border-t border-neutral-110 pt-4 mt-4">
                      <button
                        onClick={() => {
                          setAssigningWaiter(null);
                          setAssignmentSelectedTableIds([]);
                        }}
                        className="px-5 py-2.5 border border-neutral-200 text-neutral-600 rounded-xl font-bold text-sm cursor-pointer hover:bg-neutral-50 transition-colors"
                      >
                        إلغاء التعديل
                      </button>
                      <button
                        onClick={handleSaveAssignments}
                        className="px-5 py-2.5 bg-brand-orange text-white rounded-xl font-bold text-sm cursor-pointer hover:bg-brand-orange/90 transition-colors shadow-md"
                      >
                        حفظ تعيين الطاولات والاعتماد
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-neutral-400 space-y-4">
                    <Map size={64} className="text-neutral-200 animate-pulse" />
                    <div className="space-y-1 text-center">
                      <p className="font-extrabold text-neutral-700 text-sm">حدد موظف (ويتر) من القائمة الجانبية للبدء</p>
                      <p className="text-xs text-neutral-400">يمكنك هنا تخصيص الطاولات لكل ويتر لتقسيم العمل في الفترات المزدحمة.</p>
                    </div>

                    {/* Overall Assignment Matrix Preview */}
                    <div className="w-full max-w-xl border border-neutral-100 rounded-2xl p-4 bg-neutral-50 space-y-3 mt-4 text-right">
                      <h4 className="text-xs font-black text-neutral-500 flex items-center gap-1">
                        <Award size={14} className="text-brand-orange" />
                        <span>خريطة التوزيع الحالية للفرع الرئيسي:</span>
                      </h4>

                      <div className="space-y-2 text-xs">
                        {assignments.map(a => (
                          <div key={a.id} className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-neutral-150">
                            <span className="font-extrabold text-neutral-800">{a.waiterName}:</span>
                            <span className="font-bold text-brand-orange bg-brand-orange/10 px-2.5 py-0.5 rounded-lg">
                              طاولات: {a.tableIds.map(tid => tables.find(t => t.id === tid)?.number || '').filter(Boolean).join(' • ')}
                            </span>
                          </div>
                        ))}
                        {assignments.length === 0 && (
                          <p className="text-center py-4 text-neutral-400 text-[11px] font-bold">لا توجد تعيينات طاولات نشطة. الخدمة عامة من قِبل جميع الويترز.</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: PERFORMANCE REPORT & ANALYTICS */}
          {subTab === 'analytics' && (
            <div className="space-y-8">
              {/* Leaderboard/Highlights row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Ranking Top Waiter */}
                <div className="bg-gradient-to-br from-amber-500 to-orange-500 p-6 rounded-2xl text-white shadow-md flex items-center justify-between relative overflow-hidden">
                  <div className="space-y-2 relative z-10">
                    <span className="bg-white/20 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">الموظف الأكثر مبيعاً 🏆</span>
                    <h3 className="text-2xl font-black">{kpis.topWaiter}</h3>
                    <p className="text-xs font-semibold opacity-90">حقق أعلى مبيعات للخدمة في الشيفت الحالي</p>
                  </div>
                  <Award size={80} className="text-white/10 absolute -left-4 bottom-0 z-0" />
                </div>

                <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-6 rounded-2xl text-white shadow-md flex items-center justify-between relative overflow-hidden">
                  <div className="space-y-2 relative z-10">
                    <span className="bg-white/20 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">إجمالي المبيعات المحققة</span>
                    <h3 className="text-2xl font-black">{kpis.totalSales} ج.م</h3>
                    <p className="text-xs font-semibold opacity-90">شامل مبيعات كافة طاولات الويترز</p>
                  </div>
                  <DollarSign size={80} className="text-white/10 absolute -left-4 bottom-0 z-0" />
                </div>

                <div className="bg-gradient-to-br from-purple-600 to-indigo-600 p-6 rounded-2xl text-white shadow-md flex items-center justify-between relative overflow-hidden">
                  <div className="space-y-2 relative z-10">
                    <span className="bg-white/20 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">متوسط قيمة الفاتورة</span>
                    <h3 className="text-2xl font-black">{kpis.averageTicket} ج.م</h3>
                    <p className="text-xs font-semibold opacity-90">معدل مبيعات كل طلب ويتر بنجاح</p>
                  </div>
                  <TrendingUp size={80} className="text-white/10 absolute -left-4 bottom-0 z-0" />
                </div>
              </div>

              {/* Charts grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Chart 1: Sales comparison */}
                <div className="bg-white p-5 border border-border-main rounded-2xl shadow-soft">
                  <h3 className="font-extrabold text-neutral-800 text-sm mb-4 flex items-center gap-2">
                    <TrendingUp size={16} className="text-brand-orange" />
                    <span>حجم المبيعات المحقق لكل موظف للشيفت الحالي (ج.م)</span>
                  </h3>
                  <div className="h-[280px]">
                    {waiterPerformanceData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={waiterPerformanceData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                          <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 'bold' }} stroke="#888888" />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Bar dataKey="sales" fill="#f58020" radius={[8, 8, 0, 0]}>
                            {waiterPerformanceData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={index === 0 ? '#f58020' : '#4f46e5'} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-neutral-400 text-xs font-bold">لا توجد ورديات نشطة لإنتاج المخطط</div>
                    )}
                  </div>
                </div>

                {/* Chart 2: Total Orders count */}
                <div className="bg-white p-5 border border-border-main rounded-2xl shadow-soft">
                  <h3 className="font-extrabold text-neutral-800 text-sm mb-4 flex items-center gap-2">
                    <ShoppingBag size={16} className="text-indigo-600" />
                    <span>عدد التذاكر / الطلبات المكتملة لكل ويتر</span>
                  </h3>
                  <div className="h-[280px]">
                    {waiterPerformanceData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={waiterPerformanceData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                          <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 'bold' }} stroke="#888888" />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Bar dataKey="orders" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-neutral-400 text-xs font-bold">لا توجد ورديات نشطة لإنتاج المخطط</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Rankings Table */}
              <div className="bg-white border border-border-main rounded-2xl shadow-soft overflow-hidden">
                <div className="p-5 border-b border-neutral-100">
                  <h3 className="font-extrabold text-text-main text-base">ترتيب الويترز وأكفأ موظفي الخدمة للـ Shiit</h3>
                  <p className="text-xs text-neutral-400 font-medium">مستند إلى إجمالي المبيعات وفواتير الصالة التي تم تسويتها بنجاح</p>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse text-sm">
                    <thead>
                      <tr className="bg-brand-gray text-text-muted text-[10px] font-black uppercase tracking-widest border-b border-neutral-150">
                        <th className="px-6 py-4 text-center">المركز</th>
                        <th className="px-6 py-4">الويتر ومقدم الخدمة</th>
                        <th className="px-6 py-4">إجمالي تذاكر الصالة</th>
                        <th className="px-6 py-4">إجمالي مبيعات الخدمة</th>
                        <th className="px-6 py-4">متوسط قيمة الفاتورة</th>
                        <th className="px-6 py-4">كود PIN</th>
                        <th className="px-6 py-4">الأوسمة والتقييم</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-main font-medium text-neutral-700">
                      {waiterPerformanceData.map((waiter, index) => (
                        <tr key={waiter.id} className="hover:bg-brand-gray/30 transition-colors">
                          <td className="px-6 py-4 text-center font-black">
                            {index === 0 ? (
                              <span className="inline-flex w-7 h-7 bg-amber-500 text-white rounded-full items-center justify-center text-xs">1</span>
                            ) : index === 1 ? (
                              <span className="inline-flex w-7 h-7 bg-slate-300 text-slate-800 rounded-full items-center justify-center text-xs">2</span>
                            ) : index === 2 ? (
                              <span className="inline-flex w-7 h-7 bg-amber-700 text-white rounded-full items-center justify-center text-xs">3</span>
                            ) : (
                              <span className="text-neutral-400">{index + 1}</span>
                            )}
                          </td>
                          <td className="px-6 py-4 font-black text-neutral-800">{waiter.name}</td>
                          <td className="px-6 py-4 font-bold text-sm">{waiter.orders} طلب مفعّل</td>
                          <td className="px-6 py-4 text-emerald-600 font-black">{waiter.sales} ج.م</td>
                          <td className="px-6 py-4 text-indigo-600 font-extrabold">{waiter.avgTicket} ج.م</td>
                          <td className="px-6 py-4 text-neutral-400 font-mono text-xs">{staff.find(s => s.id === waiter.id)?.pin || 'مخفي'}</td>
                          <td className="px-6 py-4">
                            {index === 0 && (
                              <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-xl text-xs font-black border border-amber-200">الويتر الذهبي 🌟</span>
                            )}
                            {index > 0 && waiter.sales > 0 && (
                              <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-xl text-xs font-bold border border-indigo-150">آداء متميز</span>
                            )}
                            {waiter.sales === 0 && (
                              <span className="bg-neutral-50 text-neutral-400 px-3 py-1 rounded-xl text-xs">لم يبدأ بعد</span>
                            )}
                          </td>
                        </tr>
                      ))}

                      {waiterPerformanceData.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-neutral-400">لا توجد بيانات متاحة لهذا الوردية حالياً.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ACTIVITY LOGS */}
          {subTab === 'logs' && (
            <div className="space-y-6">
              {/* Filter controls */}
              <div className="bg-white p-5 border border-border-main rounded-2xl shadow-soft flex flex-col md:flex-row gap-4 items-center">
                <div className="flex bg-neutral-50 px-4 py-3 rounded-xl border border-neutral-150 items-center gap-3 w-full md:flex-1">
                  <Search size={16} className="text-neutral-400" />
                  <input
                    type="text"
                    placeholder="ابحث باسم الموظف، تفاصيل الإجراء، أو رقم الطاولة..."
                    className="w-full bg-transparent text-xs text-text-main direction-rtl outline-none text-right placeholder-neutral-450 font-medium"
                    value={logsFilter}
                    onChange={e => setLogsFilter(e.target.value)}
                  />
                </div>

                <div className="w-full md:w-56 text-right">
                  <select
                    className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-150 focus:bg-white outline-none font-bold text-xs text-neutral-800"
                    value={logsActionType}
                    onChange={e => setLogsActionType(e.target.value)}
                  >
                    <option value="">كل الإجراءات والأحداث</option>
                    <option value="shift_login">تسجيل حضور / وردية</option>
                    <option value="shift_logout">إنهاء تفعيل وردية</option>
                    <option value="order_creation">إنشاء فواتير وطاولات</option>
                    <option value="order_edit">تعديل طلب / إضافة صنف</option>
                    <option value="item_cancel">إلغاء وحذف أصناف</option>
                    <option value="table_transfer">نقل طاولات</option>
                  </select>
                </div>
              </div>

              {/* Timeline list */}
              <div className="bg-white border border-border-main rounded-2xl shadow-soft p-6">
                <div className="border-b border-neutral-100 pb-3 mb-6 flex justify-between items-center">
                  <h3 className="font-extrabold text-neutral-800 text-sm flex items-center gap-1.5">
                    <Shield size={16} className="text-red-500 animate-pulse" />
                    <span>سجل الرقابة على عمليات الويترز والسرقة والمخالفات</span>
                  </h3>
                  <span className="text-[11px] font-bold text-neutral-400">{filteredLogs.length} سجل مرئي</span>
                </div>

                <div className="space-y-4 relative before:absolute before:right-6 before:top-2 before:bottom-2 before:w-0.5 before:bg-neutral-100">
                  {filteredLogs.map(log => (
                    <div key={log.id} className="flex gap-4 relative justify-start items-start pr-12 text-xs">
                      {/* Log Action Icon Indicator */}
                      <div className={`absolute right-3.5 top-0.5 w-5 h-5 rounded-full z-10 flex items-center justify-center text-white ${
                        log.action === 'shift_login' ? 'bg-emerald-500' :
                        log.action === 'shift_logout' ? 'bg-neutral-600' :
                        log.action === 'order_creation' ? 'bg-blue-500' :
                        log.action === 'order_edit' ? 'bg-amber-500' :
                        'bg-red-500'
                      }`}>
                        {log.action === 'shift_login' ? <Clock size={10} /> :
                         log.action === 'shift_logout' ? <XCircle size={10} /> :
                         log.action === 'order_creation' ? <CheckCircle size={10} /> :
                         log.action === 'order_edit' ? <Pencil size={10} /> :
                         <AlertCircle size={10} />}
                      </div>

                      {/* Log Details Box */}
                      <div className="bg-neutral-50 border border-neutral-150 rounded-xl p-3.5 flex-1 space-y-2 text-right">
                        <div className="flex justify-between items-center text-[10px] font-black uppercase text-neutral-400">
                          <span className="text-neutral-500 font-extrabold">المسؤول: {log.userName} ({ROLES_LIST.find(r => r.value === log.role)?.label || log.role})</span>
                          <span>{new Date(log.timestamp).toLocaleDateString('ar-EG')} - {new Date(log.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                        </div>
                        <p className="font-bold text-neutral-800 text-sm">{log.details}</p>
                        {log.tableNumber && (
                          <div className="inline-block bg-neutral-200 text-neutral-700 px-2 py-0.5 rounded font-black text-[9px]">طاولة رقم #{log.tableNumber}</div>
                        )}
                        {log.branch && (
                          <div className="inline-block bg-neutral-200 text-neutral-500 px-2 py-0.5 rounded font-bold text-[9px] mr-2">جهاز: {log.branch}</div>
                        )}
                      </div>
                    </div>
                  ))}

                  {filteredLogs.length === 0 && (
                    <div className="text-center py-12 text-neutral-400 font-bold">لم نجد أي سجل مطابق للتحقق في الشيفت الحالي.</div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: ADD / EDIT STAFF ACCOUNT */}
      <AnimatePresence>
        {showAddEditStaff && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-xl shadow-xl overflow-hidden text-right border border-border-main"
            >
              <div className="px-6 py-4 bg-neutral-900 text-white flex justify-between items-center">
                <h3 className="font-extrabold text-base">
                  {editingStaff ? `تعديل ملف الموظف: ${editingStaff.name}` : 'إضافة موظف جديد للفريق'}
                </h3>
                <button
                  onClick={() => setShowAddEditStaff(false)}
                  className="p-1 text-white hover:text-brand-orange transition-colors cursor-pointer"
                >
                  <XCircle size={20} />
                </button>
              </div>

              <form onSubmit={handleStaffSubmit} className="p-6 space-y-4">
                {/* Full name & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-neutral-500 mb-1 flex justify-start items-center gap-1">
                      <User size={12} />
                      <span>الاسم بالكامل:</span>
                    </label>
                    <input
                      required
                      type="text"
                      className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-150 focus:bg-white outline-none font-bold text-sm text-neutral-800"
                      placeholder="مثال: محمد علي"
                      value={staffForm.name}
                      onChange={e => setStaffForm({ ...staffForm, name: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-neutral-500 mb-1 flex justify-start items-center gap-1">
                      <Phone size={12} />
                      <span>رقم الهاتف الخلوي:</span>
                    </label>
                    <input
                      required
                      type="tel"
                      className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-150 focus:bg-white outline-none font-semibold text-sm text-neutral-800"
                      placeholder="+20 100 000 0000"
                      value={staffForm.phone}
                      onChange={e => setStaffForm({ ...staffForm, phone: e.target.value })}
                    />
                  </div>
                </div>

                {/* Role select & branch */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-neutral-500 mb-1 flex justify-start items-center gap-1">
                      <Briefcase size={12} />
                      <span>الدور والصلاحية بالسيستم:</span>
                    </label>
                    <select
                      className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-150 focus:bg-white outline-none font-bold text-sm text-neutral-800 cursor-pointer"
                      value={isCustomRole ? 'custom' : staffForm.role}
                      onChange={e => {
                        const val = e.target.value;
                        if (val === 'custom') {
                          setIsCustomRole(true);
                          setStaffForm({ ...staffForm, role: customRoleText || 'مخصص' });
                        } else {
                          setIsCustomRole(false);
                          setStaffForm({ ...staffForm, role: val });
                        }
                      }}
                    >
                      {ROLES_LIST.map(r => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                      <option value="custom">✍️ إضافة وظيفة مخصصة يدوياً...</option>
                    </select>
                    {isCustomRole && (
                      <div className="mt-2 animate-fade-in text-right">
                        <input
                          required
                          type="text"
                          className="w-full px-4 py-2.5 rounded-xl bg-orange-50/50 border border-orange-200 focus:bg-white outline-none font-bold text-xs text-neutral-800"
                          placeholder="اكتب اسم الوظيفة المخصصة (شيف، حارس، إلخ)..."
                          value={customRoleText}
                          onChange={e => {
                            const val = e.target.value;
                            setCustomRoleText(val);
                            setStaffForm({ ...staffForm, role: val });
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-bold text-neutral-500 mb-1 flex justify-start items-center gap-1">
                      <MapPin size={12} />
                      <span>الفرع / الصالة التابع لها:</span>
                    </label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-150 focus:bg-white outline-none font-bold text-sm text-neutral-800"
                      placeholder="الفرع الرئيسي"
                      value={staffForm.branch}
                      onChange={e => setStaffForm({ ...staffForm, branch: e.target.value })}
                    />
                  </div>
                </div>

                {/* SECURITY CREDENTIALS FOR POS LOGIN */}
                <div className="border-t border-dashed border-neutral-200 pt-4 mt-2 space-y-3">
                  <h4 className="text-xs font-black text-brand-orange flex items-center gap-1 justify-start">
                    <Lock size={12} />
                    <span>بيانات الدخول السريع وتأمين تابلت الكاشير / POS:</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-neutral-500 mb-1 flex justify-start items-center gap-1">
                        <span>اسم المستخدم (Username):</span>
                      </label>
                      <input
                        required
                        type="text"
                        className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-150 focus:bg-white outline-none font-semibold text-sm text-neutral-800 lowercase"
                        placeholder="waiter_momo"
                        value={staffForm.username}
                        onChange={e => setStaffForm({ ...staffForm, username: e.target.value })}
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-neutral-500 mb-1 flex justify-start items-center gap-1">
                        <span>كود دخول PIN (من 4-6 أرقام فقط):</span>
                      </label>
                      <input
                        required
                        type="password"
                        pattern="\d*"
                        maxLength={6}
                        className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-150 focus:bg-white outline-none font-mono text-center text-sm font-black text-neutral-800 tracking-widest"
                        placeholder="1234"
                        value={staffForm.pin}
                        onChange={e => setStaffForm({ ...staffForm, pin: e.target.value.replace(/\D/g, '') })}
                      />
                    </div>
                  </div>
                </div>

                {/* Status field */}
                <div>
                  <label className="text-xs font-bold text-neutral-500 mb-1.5 flex justify-start items-center gap-1">
                    <span>حالة الموظف التشغيلية:</span>
                  </label>
                  <select
                    className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-150 focus:bg-white outline-none font-bold text-sm text-neutral-800 cursor-pointer"
                    value={staffForm.status}
                    onChange={e => setStaffForm({ ...staffForm, status: e.target.value as 'active' | 'suspended' })}
                  >
                    <option value="active">نشط / على رأس العمل</option>
                    <option value="suspended">معطل / معفى من الشيفت</option>
                  </select>
                </div>

                <div className="flex gap-3 justify-end border-t border-neutral-100 pt-5 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowAddEditStaff(false)}
                    className="px-5 py-2.5 border border-neutral-200 text-neutral-600 rounded-xl font-bold text-sm cursor-pointer hover:bg-neutral-50 transition-colors"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-brand-orange text-white rounded-xl font-bold text-sm cursor-pointer hover:bg-brand-orange/90 transition-colors shadow-md"
                  >
                    حفظ وإقرار البيانات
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
