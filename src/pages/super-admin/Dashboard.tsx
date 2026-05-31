import React, { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import { useTranslation } from "react-i18next";
import {
  useLocation,
  Routes as RRRoutes,
  Route,
  Navigate,
} from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import {
  Users,
  Store,
  TrendingUp,
  Plus,
  MoreVertical,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Ticket,
  Settings as SettingsIcon,
  CreditCard,
  Layers,
  Search,
  Filter,
  Eye,
  Trash2,
  ShieldAlert,
  Calendar,
  DollarSign,
  ArrowUpRight,
  PlusCircle,
  ShieldCheck,
  PauseCircle,
  PlayCircle,
  ChevronRight,
} from "lucide-react";
import {
  collection,
  query,
  getDocs,
  orderBy,
  onSnapshot,
  updateDoc,
  doc,
  addDoc,
  serverTimestamp,
  deleteDoc,
  limit,
  Timestamp,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { Restaurant, Subscription, Payment, Plan, Coupon } from "../../types";
import WebsiteBuilder from "./WebsiteBuilder";
import { motion, AnimatePresence } from "motion/react";
import SafeChartWrapper from "../../components/common/SafeChartWrapper";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const COLORS = ["#171717", "#737373", "#D4D4D4", "#E5E5E5"];

const StatCard = ({
  icon: Icon,
  label,
  value,
  trend,
  color,
  subValue,
}: any) => (
  <div className="bg-white p-8 rounded-[32px] border border-neutral-100 shadow-sm relative overflow-hidden group">
    <div
      className={`absolute -top-12 -right-12 w-32 h-32 ${color.replace("bg-", "bg-")}/10 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-500`}
    />
    <div className="relative">
      <div className="flex justify-between items-start mb-6">
        <div
          className={`p-4 rounded-2xl ${color} shadow-lg shadow-neutral-100`}
        >
          <Icon className="w-6 h-6 text-white" />
        </div>
        {trend && (
          <span
            className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
              trend > 0
                ? "bg-emerald-50 text-emerald-600"
                : "bg-rose-50 text-rose-600"
            }`}
          >
            {trend > 0 ? "+" : ""}
            {trend}%
          </span>
        )}
      </div>
      <h3 className="text-neutral-400 text-xs font-bold uppercase tracking-widest">
        {label}
      </h3>
      <div className="flex items-baseline gap-2 mt-1">
        <p className="text-3xl font-bold text-neutral-900">{value}</p>
        {subValue && (
          <span className="text-sm text-neutral-400 font-medium">
            {subValue}
          </span>
        )}
      </div>
    </div>
  </div>
);

export default function SuperAdminDashboard() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const { user, isAdmin, profile } = useAuth();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<
    "plan" | "payment" | "restaurant" | "view-restaurant" | "edit-restaurant"
  >("restaurant");
  const [selectedRestaurantForView, setSelectedRestaurantForView] =
    useState<Restaurant | null>(null);

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('system-theme') || 'light';
  });

  useEffect(() => {
    const handleThemeChange = () => {
      setTheme(localStorage.getItem('system-theme') || 'light');
    };
    window.addEventListener('system-theme-changed', handleThemeChange);
    return () => window.removeEventListener('system-theme-changed', handleThemeChange);
  }, []);

  const [fetchingOwner, setFetchingOwner] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    slug: "",
    ownerId: "",
    restaurantId: "",
    email: "",
    password: "",
    whatsapp: "",
    currency: "ج.م",
    language: "ar",
    address: "",
  });

  const handleStartEdit = async (resto: Restaurant) => {
    setFetchingOwner(true);
    setEditForm({
      name: resto.name || "",
      slug: resto.slug || "",
      ownerId: resto.ownerId || "",
      restaurantId: resto.id || "",
      email: "",
      password: "",
      whatsapp: resto.settings?.whatsapp || "",
      currency: resto.settings?.currency || "ج.م",
      language: resto.settings?.language || "ar",
      address: resto.settings?.address || "",
    });
    setModalType("edit-restaurant");

    if (resto.ownerId) {
      try {
        const res = await fetch(`/api/admin/get-restaurant-owner/${resto.ownerId}`);
        if (res.ok) {
          const data = await res.json();
          setEditForm((prev) => ({
            ...prev,
            email: data.email || "",
          }));
        }
      } catch (err) {
        console.error("Failed to fetch owner details:", err);
      }
    }
    setFetchingOwner(false);
  };

  const handleUpdateRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/update-restaurant-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update restaurant");
      }

      alert(
        i18n.language === "ar"
          ? "تم تعديل وحفظ كافة بيانات الفرع والمالك بنجاح! 🎉"
          : "All branch credentials and settings saved successfully! 🎉",
      );

      // Return to viewing
      setModalType("view-restaurant");
    } catch (err: any) {
      console.error(err);
      alert(
        i18n.language === "ar"
          ? `فشل تعديل البيانات: ${err.message}`
          : `Failed to update: ${err.message}`,
      );
    } finally {
      setSubmitting(false);
    }
  };
  const [newRestaurant, setNewRestaurant] = useState<{
    name: string;
    ownerUsername: string;
    password: string;
    durationDays: number;
    plan: string;
  }>({
    name: "",
    ownerUsername: "",
    password: "",
    durationDays: 30,
    plan: "Standard",
  });
  const [submitting, setSubmitting] = useState(false);
  const [restaurantError, setRestaurantError] = useState("");
  const [restaurantErrorLink, setRestaurantErrorLink] = useState("");

  const createRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setRestaurantError("");
    if (newRestaurant.password.length < 6) {
      setRestaurantError(
        t(
          "password_short_error",
          "The password must be at least 6 characters.",
        ),
      );
      setSubmitting(false);
      return;
    }
    try {
      const response = await fetch("/api/admin/create-restaurant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantName: newRestaurant.name,
          username: newRestaurant.ownerUsername,
          password: newRestaurant.password,
          durationDays: newRestaurant.durationDays,
          plan: newRestaurant.plan,
        }),
      });

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await response.text();
        console.error("Expected JSON but received:", text);
        throw new Error(
          "Server returned non-JSON response. Please check server logs.",
        );
      }

      const data = await response.json();
      if (!response.ok) {
        if (data.setupUrl) setRestaurantErrorLink(data.setupUrl);
        throw new Error(data.error || "Failed to create restaurant");
      }

      setNewRestaurant({
        name: "",
        ownerUsername: "",
        password: "",
        durationDays: 30,
        plan: "Standard",
      });
      setIsModalOpen(false);
    } catch (err: any) {
      console.error(err);
      setRestaurantError(err.message || "An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  const extendSubscription = async (restaurantId: string) => {
    const sub = subscriptions.find((s) => s.restaurantId === restaurantId);
    try {
      if (!sub) {
        // Create as "active" with 30-day duration starting today
        const newExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await addDoc(collection(db, "subscriptions"), {
          restaurantId,
          planId: "Standard",
          startDate: Timestamp.now(),
          expiryDate: Timestamp.fromDate(newExpiry),
          status: "active",
        });
        await updateDoc(doc(db, "restaurants", restaurantId), {
          status: "Active",
        });
        alert(
          i18n.language === "ar"
            ? "تم إنشاء وتفعيل اشتراك جديد بنجاح لمدة 30 يوماً! 🎉"
            : "New subscription successfully created and activated for 30 days! 🎉",
        );
        return;
      }

      let currentExpiry: Date;
      if (sub.expiryDate && typeof sub.expiryDate.toDate === "function") {
        currentExpiry = sub.expiryDate.toDate();
      } else if (sub.expiryDate && sub.expiryDate.seconds) {
        currentExpiry = new Date(sub.expiryDate.seconds * 1000);
      } else if (sub.expiryDate instanceof Date) {
        currentExpiry = sub.expiryDate;
      } else if (typeof sub.expiryDate === "string") {
        currentExpiry = new Date(sub.expiryDate);
      } else {
        currentExpiry = new Date();
      }

      // If already expired, start 30 days from now, else add 30 days to existing expiry date
      const baseDate = currentExpiry > new Date() ? currentExpiry : new Date();
      const newExpiry = new Date(
        baseDate.getTime() + 30 * 24 * 60 * 60 * 1000,
      );

      await updateDoc(doc(db, "subscriptions", sub.id), {
        expiryDate: Timestamp.fromDate(newExpiry),
        status: "active",
      });
      await updateDoc(doc(db, "restaurants", restaurantId), {
        status: "Active",
      });
      alert(
        i18n.language === "ar"
          ? "تم تمديد الاشتراك وتنشيط الفرع بنجاح لمدة 30 يوماً! 🎉"
          : "Subscription successfully extended and branch activated for 30 days! 🎉",
      );
    } catch (err: any) {
      console.error(err);
      alert(
        i18n.language === "ar"
          ? `فشل تمديد الاشتراك: ${err.message}`
          : `Failed to extend subscription: ${err.message}`,
      );
    }
  };

  // Derive active tab from URL path
  const path = location.pathname.split("/").pop();
  const activeTab = !path || path === "dashboard" ? "overview" : path;

  useEffect(() => {
    if (!isAdmin || !user) return;

    const onError = (err: any) => {
      console.error("Firestore snapshot listener error:", err);
    };

    const unsubRestos = onSnapshot(
      query(
        collection(db, "restaurants"),
        orderBy("createdAt", "desc"),
        limit(100),
      ),
      (snap) => {
        setRestaurants(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Restaurant),
        );
      },
      onError,
    );

    const unsubSubs = onSnapshot(
      query(collection(db, "subscriptions"), limit(200)),
      (snap) => {
        setSubscriptions(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Subscription),
        );
      },
      onError,
    );

    const unsubPayments = onSnapshot(
      query(collection(db, "payments"), orderBy("date", "desc"), limit(100)),
      (snap) => {
        setPayments(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Payment),
        );
      },
      onError,
    );

    const unsubPlans = onSnapshot(
      collection(db, "plans"),
      (snap) => {
        setPlans(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Plan));
      },
      onError,
    );

    return () => {
      unsubRestos();
      unsubSubs();
      unsubPayments();
      unsubPlans();
    };
  }, [isAdmin, user]); // Removed subscriptions.length to prevent resubscription loops

  useEffect(() => {
    if (restaurants.length > 0) setLoading(false);
  }, [restaurants]);

  // Separate effect for auto-expiring to avoid resubscription loops
  useEffect(() => {
    if (!isAdmin || !subscriptions.length) return;

    const checkExpirations = async () => {
      const now = new Date();
      const expiredDocs = (subscriptions as any[]).filter(
        (s) =>
          (s.status?.toLowerCase() === "active" || s.status === "Active") &&
          s.expiryDate?.toDate?.() < now,
      );
      for (const sub of expiredDocs) {
        try {
          await updateDoc(doc(db, "subscriptions", sub.id), {
            status: "expired",
          });
          await updateDoc(doc(db, "restaurants", sub.restaurantId), {
            status: "Expired",
          });
        } catch (err) {
          console.error("Error auto-expiring subscription:", err);
        }
      }
    };

    checkExpirations();
  }, [subscriptions, isAdmin]);

  const totalRevenue = payments.reduce(
    (acc, p) => (p.status === "Paid" ? acc + (Number(p.amount) || 0) : acc),
    0,
  );

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "active":
      case "paid":
        return "emerald";
      case "expired":
      case "suspended":
      case "cancelled":
        return "rose";
      case "pending":
        return "amber";
      default:
        return "neutral";
    }
  };

  const toggleRestaurantStatus = async (resto: Restaurant) => {
    const newStatus = resto.status === "Active" ? "Suspended" : "Active";
    try {
      await updateDoc(doc(db, "restaurants", resto.id), { status: newStatus });
      alert(
        i18n.language === "ar"
          ? `تم تحديث حالة الفرع "${resto.name}" بنجاح إلى: ${newStatus === "Active" ? "نشط ✅" : "موقف مؤقتاً 🔒"}`
          : `Branch "${resto.name}" status successfully updated to: ${newStatus === "Active" ? "Active ✅" : "Suspended 🔒"}`,
      );
    } catch (err: any) {
      console.error(err);
      alert(
        i18n.language === "ar"
          ? `فشل تحديث حالة الفرع: ${err.message}`
          : `Failed to update status: ${err.message}`,
      );
    }
  };

  const deleteRestaurant = async (id: string) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this restaurant? This cannot be undone.",
      )
    )
      return;
    try {
      await deleteDoc(doc(db, "restaurants", id));
    } catch (err) {
      console.error(err);
    }
  };

  if (activeTab === "website-builder") {
    return (
      <div className="h-screen w-screen overflow-y-auto bg-slate-950">
        <RRRoutes>
          <Route path="website-builder" element={<WebsiteBuilder />} />
        </RRRoutes>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-neutral-50 overflow-hidden">
      <Sidebar type="admin" />

      <main className="flex-1 overflow-y-auto p-12">
        <header className="flex justify-between items-center mb-12">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 bg-neutral-900 text-white text-[10px] font-bold uppercase tracking-widest rounded-lg">
                {t("super_admin_title")}
              </span>
              {activeTab !== "overview" && (
                <div className="flex items-center gap-2 text-neutral-400 text-sm">
                  <ChevronRight
                    className={i18n.language === "ar" ? "rotate-180" : ""}
                    size={14}
                  />
                  <span className="capitalize">{activeTab}</span>
                </div>
              )}
            </div>
            <h1 className="text-4xl font-bold text-neutral-900 tracking-tight">
              {activeTab === "overview" && t("platform_overview")}
              {activeTab === "restaurants" && t("restaurants_management")}
              {activeTab === "settings" && t("global_settings")}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="bg-white p-2 rounded-2xl border border-neutral-100 shadow-sm flex items-center gap-2">
              <button className="p-3 hover:bg-neutral-50 rounded-xl transition-all relative">
                <AlertCircle size={20} className="text-neutral-400" />
                <span className="absolute top-3 right-3 w-2 h-2 bg-rose-500 rounded-full border-2 border-white" />
              </button>
              <div className="w-px h-6 bg-neutral-100 mx-1" />
              <div className="flex items-center gap-3 px-3">
                <div className="w-8 h-8 rounded-xl bg-neutral-900 flex items-center justify-center text-white text-xs font-bold">
                  A
                </div>
                <div className="hidden lg:block">
                  <p className="text-xs font-bold text-neutral-900">
                    {t("admin_user")}
                  </p>
                  <p className="text-[10px] text-neutral-400 uppercase font-medium">
                    {t("headquarters")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <RRRoutes>
          <Route index element={<Navigate to="overview" />} />
          <Route
            path="overview"
            element={
              <motion.div
                key="overview"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-10"
              >
                {/* Top Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                  <StatCard
                    icon={Store}
                    label={t("total_restaurants")}
                    value={restaurants.length}
                    color="bg-neutral-900"
                    trend={12}
                  />
                  <StatCard
                    icon={DollarSign}
                    label={t("total_revenue")}
                    value={`ج.م ${totalRevenue.toLocaleString()}`}
                    color="bg-emerald-600"
                    subValue={t("total")}
                    trend={8}
                  />
                  <StatCard
                    icon={ShieldCheck}
                    label={t("active_restaurants")}
                    value={
                      restaurants.filter((r) => r.status === "Active").length
                    }
                    color="bg-blue-600"
                    trend={15}
                  />
                  <StatCard
                    icon={AlertCircle}
                    label={t("expiring_soon")}
                    value={subscriptions
                      .filter((s) => {
                        const sStatus = s.status?.toLowerCase();
                        if (!s.expiryDate || sStatus !== "active")
                          return false;

                        let expiryDate: Date;
                        if (typeof s.expiryDate.toDate === "function") {
                          expiryDate = s.expiryDate.toDate();
                        } else if (s.expiryDate.seconds) {
                          expiryDate = new Date(s.expiryDate.seconds * 1000);
                        } else if (s.expiryDate instanceof Date) {
                          expiryDate = s.expiryDate;
                        } else {
                          expiryDate = new Date(s.expiryDate);
                        }

                        if (isNaN(expiryDate.getTime())) return false;

                        const days =
                          (expiryDate.getTime() - Date.now()) /
                          (1000 * 60 * 60 * 24);
                        return days > 0 && days <= 15;
                      })
                      .length.toString()}
                    color="bg-amber-600"
                  />
                </div>

                {/* Charts & Graphs */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 bg-white p-8 rounded-[40px] border border-neutral-100 shadow-sm relative overflow-hidden">
                    <div className="flex justify-between items-center mb-10">
                      <div>
                        <h2 className="text-xl font-bold text-neutral-900">
                          {t("monthly_revenue")}
                        </h2>
                        <p className="text-sm text-neutral-400">
                          {t("monthly_revenue_desc")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-bold text-neutral-500">
                          <div className="w-2 h-2 rounded-full bg-[#FF5A1F]" />
                          {t("revenue")}
                        </div>
                      </div>
                    </div>
                    <div className="w-full">
                      <SafeChartWrapper height={288} minHeight={288}>
                        <ResponsiveContainer width="100%" height={288}>
                          <AreaChart
                            data={Array.from({ length: 6 }).map((_, i) => {
                              const months = [
                                "Jan",
                                "Feb",
                                "Mar",
                                "Apr",
                                "May",
                                "Jun",
                                "Jul",
                                "Aug",
                                "Sep",
                                "Oct",
                                "Nov",
                                "Dec",
                              ];
                              const d = new Date();
                              d.setMonth(d.getMonth() - (5 - i));
                              const mIdx = d.getMonth();
                              const label = months[mIdx];

                              const monthPayments = payments.filter((p) => {
                                const pDate = p.date?.toDate?.();
                                return (
                                  pDate &&
                                  pDate.getMonth() === mIdx &&
                                  pDate.getFullYear() === d.getFullYear() &&
                                  p.status === "Paid"
                                );
                              });

                              return {
                                name: label,
                                value: monthPayments.reduce(
                                  (sum, p) => sum + (Number(p.amount) || 0),
                                  0,
                                ),
                              };
                            })}
                          >
                            <defs>
                              <linearGradient
                                id="colorRev"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop
                                  offset="5%"
                                  stopColor={theme === 'dark' ? "#FF5A1F" : "#171717"}
                                  stopOpacity={0.2}
                                />
                                <stop
                                  offset="95%"
                                  stopColor={theme === 'dark' ? "#FF5A1F" : "#171717"}
                                  stopOpacity={0}
                                />
                              </linearGradient>
                            </defs>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              vertical={false}
                              stroke={theme === 'dark' ? "#27273C" : "#FAFAFA"}
                            />
                            <XAxis
                              dataKey="name"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: theme === 'dark' ? "#E2E8F0" : "#A3A3A3", fontSize: 11 }}
                              dy={10}
                            />
                            <YAxis
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: theme === 'dark' ? "#E2E8F0" : "#A3A3A3", fontSize: 11 }}
                              dx={-10}
                            />
                            <Tooltip
                              contentStyle={{
                                borderRadius: "20px",
                                border: "none",
                                boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
                              }}
                            />
                            <Area
                              type="monotone"
                              dataKey="value"
                              stroke={theme === 'dark' ? "#FF5A1F" : "#171717"}
                              strokeWidth={3}
                              fillOpacity={1}
                              fill="url(#colorRev)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </SafeChartWrapper>
                    </div>
                  </div>

                  <div className="bg-white p-8 rounded-[40px] border border-neutral-100 shadow-sm flex flex-col justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-neutral-900 mb-2">
                        {t("platform_health")}
                      </h2>
                      <p className="text-sm text-neutral-400">
                        {t("user_split")}
                      </p>
                    </div>
                    <div className="w-full flex items-center justify-center">
                      <SafeChartWrapper height={224} minHeight={224}>
                        <ResponsiveContainer width="100%" height={224}>
                          <PieChart>
                            <Pie
                              data={[
                                {
                                  name: t("active"),
                                  value: restaurants.filter(
                                    (r) => r.status === "Active",
                                  ).length,
                                },
                                {
                                  name: t("expired"),
                                  value: restaurants.filter(
                                    (r) => r.status === "Expired",
                                  ).length,
                                },
                                {
                                  name: t("suspended"),
                                  value: restaurants.filter(
                                    (r) => r.status === "Suspended",
                                  ).length,
                                },
                              ]}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              <Cell fill={theme === 'dark' ? "#10B981" : "#171717"} />
                              <Cell fill="#F43F5E" />
                              <Cell fill="#F59E0B" />
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      </SafeChartWrapper>
                    </div>
                    <div className="space-y-3 pt-4 border-t border-neutral-50 dark:border-neutral-800">
                      <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${theme === 'dark' ? "bg-emerald-500" : "bg-neutral-900"}`} />
                          <span className="text-neutral-500 dark:text-neutral-300 font-medium">
                            {t("active")}
                          </span>
                        </div>
                        <span className="font-bold text-neutral-900 dark:text-white">
                          {
                            restaurants.filter((r) => r.status === "Active")
                              .length
                          }
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-rose-500" />
                          <span className="text-neutral-500 dark:text-neutral-300 font-medium">
                            {t("expired")}
                          </span>
                        </div>
                        <span className="font-bold text-neutral-900 dark:text-white">
                          {
                            restaurants.filter((r) => r.status === "Expired")
                              .length
                          }
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-amber-500" />
                          <span className="text-neutral-500 dark:text-neutral-300 font-medium">
                            {t("suspended")}
                          </span>
                        </div>
                        <span className="font-bold text-neutral-900 dark:text-white">
                          {
                            restaurants.filter((r) => r.status === "Suspended")
                              .length
                          }
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Restaurants Table */}
                <div className="bg-white rounded-[40px] border border-neutral-100 shadow-sm overflow-hidden">
                  <div className="p-8 border-b border-neutral-50 flex justify-between items-center">
                    <h2 className="font-bold text-xl">
                      {t("recent_restaurants")}
                    </h2>
                    <button className="text-sm font-bold text-neutral-400 hover:text-neutral-900 transition-colors uppercase tracking-widest px-4 py-2 hover:bg-neutral-50 rounded-xl">
                      {t("view_all")}
                    </button>
                  </div>

                  <div className="overflow-x-auto px-4 pb-4">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="text-neutral-400 text-[10px] font-bold uppercase tracking-widest border-b border-neutral-50">
                          <th className="px-6 py-6">{t("restaurant")}</th>
                          <th className="px-6 py-6">{t("plan")}</th>
                          <th className="px-6 py-6">{t("status")}</th>
                          <th className="px-6 py-6">{t("created_at")}</th>
                          <th className="px-6 py-6 text-left">
                            {t("actions")}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-50">
                        {restaurants.slice(0, 5).map((resto) => (
                          <tr
                            key={resto.id}
                            className="hover:bg-neutral-50/50 transition-colors group"
                          >
                            <td className="px-6 py-6">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-neutral-50 border border-neutral-100 flex items-center justify-center font-bold text-neutral-900 overflow-hidden shadow-sm">
                                  {resto.logo ? (
                                    <img
                                      src={resto.logo}
                                      alt=""
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    resto.name.charAt(0)
                                  )}
                                </div>
                                <div>
                                  <p className="font-bold text-neutral-900">
                                    {resto.name}
                                  </p>
                                  <p className="text-xs text-neutral-400">
                                    /{resto.slug}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-6 font-bold text-neutral-900 border-b border-neutral-50">
                              <span className="bg-neutral-50 px-4 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest border border-neutral-100 italic">
                                {t("plan_standard")}
                              </span>
                            </td>
                            <td className="px-6 py-6">
                              <div className="flex items-center gap-2">
                                <div
                                  className={`w-2 h-2 rounded-full ${
                                    resto.status === "Active"
                                      ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                                      : resto.status === "Suspended"
                                        ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]"
                                        : "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]"
                                  }`}
                                />
                                <span className="text-sm font-semibold text-neutral-700">
                                  {resto.status === "Active"
                                    ? t("active")
                                    : resto.status === "Suspended"
                                      ? t("suspended")
                                      : t("expired")}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-6 text-sm text-neutral-400 font-medium font-mono">
                              {resto.createdAt?.seconds
                                ? new Date(
                                    resto.createdAt.seconds * 1000,
                                  ).toLocaleDateString()
                                : t("just_now")}
                            </td>
                            <td className="px-6 py-6 text-left">
                              <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => toggleRestaurantStatus(resto)}
                                  className="p-2.5 bg-neutral-900 text-white rounded-xl hover:bg-neutral-800 transition-all shadow-md"
                                >
                                  {resto.status === "Active" ? (
                                    <PauseCircle size={18} />
                                  ) : (
                                    <PlayCircle size={18} />
                                  )}
                                </button>
                                <button
                                  onClick={() => deleteRestaurant(resto.id)}
                                  className="p-2.5 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all shadow-sm"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            }
          />

          <Route
            path="restaurants"
            element={
              <motion.div
                key="restaurants"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center bg-white p-8 rounded-[32px] border border-neutral-100 shadow-sm">
                  <div className="flex-1 max-w-lg relative">
                    <Search
                      className={`${i18n.language === "ar" ? "right-4" : "left-4"} absolute top-1/2 -translate-y-1/2 text-neutral-400`}
                      size={20}
                    />
                    <input
                      type="text"
                      placeholder={t("search_placeholder")}
                      className={`w-full ${i18n.language === "ar" ? "pr-12 pl-4" : "pl-12 pr-4"} py-4 rounded-2xl bg-neutral-50 border border-neutral-100 focus:bg-white focus:ring-4 focus:ring-neutral-900/5 outline-none transition-all font-medium`}
                    />
                  </div>
                  <div className="flex gap-4">
                    <button className="p-4 bg-neutral-50 text-neutral-600 rounded-2xl border border-neutral-100 hover:bg-neutral-100 transition-all">
                      <Filter size={20} />
                    </button>
                    <button
                      onClick={() => {
                        setModalType("restaurant");
                        setIsModalOpen(true);
                      }}
                      className="bg-neutral-900 text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-3 hover:bg-neutral-800 transition-all shadow-xl shadow-neutral-200"
                    >
                      <PlusCircle size={20} />
                      {t("add_restaurant")}
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-[40px] border border-neutral-100 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto p-4">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="text-neutral-400 text-[10px] font-bold uppercase tracking-widest border-b border-neutral-50">
                          <th className="px-6 py-6">{t("restaurant")}</th>
                          <th className="px-6 py-6">{t("plan")}</th>
                          <th className="px-6 py-6">{t("status")}</th>
                          <th className="px-6 py-6 font-bold">
                            {t("last_payment")}
                          </th>
                          <th className="px-6 py-6 text-left">
                            {t("actions")}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-50">
                        {restaurants.map((resto) => (
                          <tr
                            key={resto.id}
                            className="hover:bg-neutral-50/50 transition-colors group"
                          >
                            <td className="px-6 py-6">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-neutral-900 flex items-center justify-center font-bold text-white shadow-lg shadow-neutral-200">
                                  {resto.name.charAt(0)}
                                </div>
                                <div>
                                  <p className="font-bold text-neutral-900">
                                    {resto.name}
                                  </p>
                                  <p className="text-xs text-neutral-400 font-mono tracking-tight">
                                    {resto.id.slice(0, 8)}...
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-6">
                              <span className="bg-neutral-50 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border border-neutral-100">
                                {t("plan_standard")}
                              </span>
                            </td>
                            <td className="px-6 py-6">
                              <button
                                onClick={() => toggleRestaurantStatus(resto)}
                                className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border transition-all ${
                                  resto.status === "Active"
                                    ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                                    : resto.status === "Suspended"
                                      ? "bg-amber-50 text-amber-600 border-amber-200"
                                      : "bg-rose-50 text-rose-600 border-rose-200"
                                }`}
                              >
                                {resto.status === "Active"
                                  ? t("active")
                                  : resto.status === "Suspended"
                                    ? t("suspended")
                                    : t("expired")}
                              </button>
                            </td>
                            <td className="px-6 py-6">
                              {(() => {
                                const lastPayment = payments
                                  .filter((p) => p.restaurantId === resto.id)
                                  .sort(
                                    (a, b) =>
                                      (b.date?.seconds || 0) -
                                      (a.date?.seconds || 0),
                                  )[0];

                                if (!lastPayment)
                                  return (
                                    <span className="text-neutral-300 italic text-xs">
                                      {t("no_payments")}
                                    </span>
                                  );

                                const color = getStatusColor(
                                  lastPayment.status,
                                );
                                return (
                                  <div className="flex flex-col">
                                    <span className="text-neutral-900 font-bold">
                                      ج.م {lastPayment.amount.toLocaleString()}
                                    </span>
                                    <span
                                      className={`text-[10px] uppercase font-bold text-${color}-500`}
                                    >
                                      {lastPayment.status}
                                    </span>
                                  </div>
                                );
                              })()}
                            </td>
                            <td className="px-6 py-6 text-left">
                              <div className="flex justify-end gap-2">
                                <button onClick={() => { setSelectedRestaurantForView(resto); setModalType("view-restaurant"); setIsModalOpen(true); }} className="p-3 bg-neutral-50 text-neutral-900 rounded-xl hover:bg-neutral-900 hover:text-white transition-all shadow-sm">
                                  <Eye size={18} />
                                </button>
                                <button
                                  onClick={() => deleteRestaurant(resto.id)}
                                  className="p-3 bg-neutral-50 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all shadow-sm"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            }
          />


          <Route
            path="website-builder"
            element={<WebsiteBuilder />}
          />


          <Route
            path="settings"
            element={
              <motion.div
                key="settings"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="max-w-4xl space-y-8"
              >
                <div className="bg-white p-12 rounded-[40px] border border-neutral-100 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-neutral-900/5 rounded-full blur-3xl -mr-32 -mt-32" />
                  <div className="relative">
                    <h2 className="text-3xl font-bold mb-8">
                      {t("global_settings")}
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <div className="space-y-6">
                        <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest">
                          {t("settings")}
                        </h3>
                        <div className="space-y-4">
                          <label className="block">
                            <span className="text-sm font-bold text-neutral-700 block mb-2">
                              {t("platform_name")}
                            </span>
                            <input
                              type="text"
                              defaultValue="Levora"
                              className="w-full px-5 py-4 rounded-2xl bg-neutral-50 border border-neutral-100 outline-none"
                            />
                          </label>
                          <label className="block">
                            <span className="text-sm font-bold text-neutral-700 block mb-2">
                              {t("primary_currency")}
                            </span>
                            <select className="w-full px-5 py-4 rounded-2xl bg-neutral-50 border border-neutral-100 outline-none">
                              <option>EGP (ج.م)</option>
                            </select>
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="pt-10 border-t border-neutral-50 mt-10">
                      <button
                        onClick={() => alert(t("save_success"))}
                        className="bg-neutral-900 text-white px-10 py-5 rounded-2xl font-bold hover:bg-neutral-800 transition-all shadow-xl shadow-neutral-200"
                      >
                        {t("save")}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            }
          />
        </RRRoutes>

        {/* Modals */}
        <AnimatePresence>
          {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsModalOpen(false)}
                className="absolute inset-0 bg-neutral-900/60 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className={`relative w-full ${(modalType === "view-restaurant" || modalType === "edit-restaurant") ? "max-w-2xl" : "max-w-lg"} bg-white rounded-[40px] shadow-2xl overflow-hidden`}
              >
                <div
                  className="p-10 font-sans"
                  dir={i18n.language === "ar" ? "rtl" : "ltr"}
                >
                  <h2 className="text-3xl font-bold text-neutral-900 mb-2 text-right">
                    {modalType === "restaurant" && t("add_restaurant")}
                    {modalType === "view-restaurant" &&
                      (i18n.language === "ar"
                        ? "تفاصيل الفرع والمشترك"
                        : "Branch & Subscriber Details")}
                    {modalType === "edit-restaurant" &&
                      (i18n.language === "ar"
                        ? "تعديل كافة بيانات ونظام الفرع ✏️"
                        : "Modify Branch & Owner Credentials")}
                  </h2>
                  <p className="text-neutral-500 mb-8 text-right">
                    {modalType === "restaurant" &&
                      t("manage_your_global_restaurants")}
                    {modalType === "view-restaurant" &&
                      (i18n.language === "ar"
                        ? "عرض تفاصيل الفرع ومستندات الاشتراك والعمليات الجارية"
                        : "Inspect branch parameters, subscription docs, and billing transactions")}
                    {modalType === "edit-restaurant" &&
                      (i18n.language === "ar"
                        ? "تعديل اسم الفرع، الرابط، رقم الهاتف، واليوزر والرقم السري والعملة بضغطة واحدة"
                        : "Modify owner username, password, WhatsApp number, regional currency, and address details")}
                  </p>

                  {modalType === "restaurant" && (
                    <form onSubmit={createRestaurant} className="space-y-6">
                      {restaurantError && (
                        <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm font-bold flex flex-col gap-2">
                          <span>{restaurantError}</span>
                          {restaurantErrorLink && (
                            <a
                              href={restaurantErrorLink}
                              target="_blank"
                              rel="noreferrer"
                              className="px-4 py-2 bg-red-600 text-white rounded-lg inline-block text-center hover:bg-red-700 transition-colors"
                            >
                              Enable API in Google Console
                            </a>
                          )}
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-4">
                        <label className="block col-span-2">
                          <span className="text-sm font-bold text-neutral-700 block mb-2">
                            {t("restaurant_name")}
                          </span>
                          <input
                            required
                            type="text"
                            className="w-full px-5 py-4 rounded-2xl bg-neutral-50 border border-neutral-100 outline-none"
                            value={newRestaurant.name ?? ""}
                            onChange={(e) =>
                              setNewRestaurant({
                                ...newRestaurant,
                                name: e.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="block">
                          <span className="text-sm font-bold text-neutral-700 block mb-2">
                            {t("owner_username")}
                          </span>
                          <input
                            required
                            type="text"
                            className="w-full px-5 py-4 rounded-2xl bg-neutral-50 border border-neutral-100 outline-none"
                            value={newRestaurant.ownerUsername ?? ""}
                            onChange={(e) =>
                              setNewRestaurant({
                                ...newRestaurant,
                                ownerUsername: e.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="block">
                          <span className="text-sm font-bold text-neutral-700 block mb-2">
                            {t("password")}
                          </span>
                          <input
                            required
                            type="password"
                            minLength={6}
                            className="w-full px-5 py-4 rounded-2xl bg-neutral-50 border border-neutral-100 outline-none"
                            value={newRestaurant.password ?? ""}
                            onChange={(e) =>
                              setNewRestaurant({
                                ...newRestaurant,
                                password: e.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="block">
                          <span className="text-sm font-bold text-neutral-700 block mb-2">
                            {t("duration_days")}
                          </span>
                          <input
                            required
                            type="number"
                            className="w-full px-5 py-4 rounded-2xl bg-neutral-50 border border-neutral-100 outline-none"
                            value={newRestaurant.durationDays ?? 0}
                            onChange={(e) =>
                              setNewRestaurant({
                                ...newRestaurant,
                                durationDays: Number(e.target.value),
                              })
                            }
                          />
                        </label>
                        <label className="block">
                          <span className="text-sm font-bold text-neutral-700 block mb-2">
                            {t("plan")}
                          </span>
                          <div className="w-full px-5 py-4 rounded-2xl bg-neutral-50 border border-neutral-100 text-neutral-400 font-bold italic">
                            {t("plan_standard")}
                          </div>
                        </label>
                      </div>

                      <div className="flex gap-4 pt-4">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => setIsModalOpen(false)}
                          className="flex-1 px-8 py-4 rounded-2xl font-bold text-neutral-500 hover:bg-neutral-50 transition-all border border-neutral-100"
                        >
                          {t("cancel")}
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="flex-1 px-8 py-4 rounded-2xl font-bold bg-neutral-900 text-white hover:bg-emerald-600 transition-all shadow-xl disabled:opacity-50"
                        >
                          {submitting ? "..." : t("add_restaurant")}
                        </button>
                      </div>
                    </form>
                  )}

                  {modalType === "view-restaurant" &&
                    selectedRestaurantForView &&
                    (() => {
                      const currentViewedResto =
                        restaurants.find(
                          (r) => r.id === selectedRestaurantForView.id,
                        ) || selectedRestaurantForView;
                      const sub = subscriptions.find(
                        (s) => s.restaurantId === currentViewedResto.id,
                      );
                      const subExpiryDate =
                        sub?.expiryDate?.toDate?.() ||
                        (sub?.expiryDate
                          ? new Date(sub.expiryDate.seconds * 1000)
                          : null);
                      const subDaysLeft = subExpiryDate
                        ? Math.ceil(
                            (subExpiryDate.getTime() - Date.now()) /
                              (1000 * 60 * 60 * 24),
                          )
                        : 0;
                      const restoPayments = payments.filter(
                        (p) => p.restaurantId === currentViewedResto.id,
                      );
                      const totalPaid = restoPayments.reduce(
                        (sum, p) =>
                          p.status === "Paid" ? sum + p.amount : sum,
                        0,
                      );

                      return (
                        <div
                          className="space-y-6 text-right"
                          dir={i18n.language === "ar" ? "rtl" : "ltr"}
                        >
                          {/* Beautiful Sub-Header with Status & Quick actions */}
                          <div className="bg-neutral-50 p-6 rounded-3xl border border-neutral-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <div className="flex items-center gap-4">
                              <div className="w-16 h-16 bg-white rounded-2xl shadow-sm border border-neutral-100 flex items-center justify-center text-2xl font-black text-neutral-900 uppercase">
                                {currentViewedResto.name?.charAt(0) || "?"}
                              </div>
                              <div className="text-right">
                                <h3 className="font-bold text-xl text-neutral-900">
                                  {currentViewedResto.name}
                                </h3>
                                <div className="flex items-center gap-2 mt-1">
                                  <span
                                    className={`inline-flex px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                      currentViewedResto.status === "Active"
                                        ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                                        : currentViewedResto.status ===
                                            "Suspended"
                                          ? "bg-amber-50 text-amber-600 border border-amber-100"
                                          : "bg-rose-50 text-rose-600 border border-rose-100"
                                    }`}
                                  >
                                    {currentViewedResto.status === "Active"
                                      ? t("active")
                                      : currentViewedResto.status ===
                                          "Suspended"
                                        ? t("suspended")
                                        : t("expired")}
                                  </span>
                                  <a
                                    href={`${window.location.origin}/menu/${currentViewedResto.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                                  >
                                    <span>
                                      {i18n.language === "ar"
                                        ? "شاشة المنيو"
                                        : "Public Menu"}
                                    </span>
                                    <ArrowUpRight size={14} />
                                  </a>
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() =>
                                  toggleRestaurantStatus(currentViewedResto)
                                }
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                                  currentViewedResto.status === "Active"
                                    ? "bg-amber-500 hover:bg-amber-600 text-white"
                                    : "bg-emerald-500 hover:bg-emerald-600 text-white"
                                }`}
                              >
                                {currentViewedResto.status === "Active"
                                  ? i18n.language === "ar"
                                    ? "تجميد النشاط 🔒"
                                    : "Suspend 🔒"
                                  : i18n.language === "ar"
                                    ? "تنشيط الفرع ✅"
                                    : "Activate ✅"}
                              </button>
                              <button
                                onClick={() =>
                                  extendSubscription(currentViewedResto.id)
                                }
                                className="px-4 py-2 bg-neutral-900 text-white hover:bg-neutral-800 rounded-xl text-xs font-bold transition-all shadow-sm"
                              >
                                {i18n.language === "ar"
                                  ? "تجديد 30 يوم 📅"
                                  : "Renew 30 Days 📅"}
                              </button>
                              <button
                                onClick={() => handleStartEdit(currentViewedResto)}
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                              >
                                {i18n.language === "ar"
                                  ? "تعديل البيانات ✏️"
                                  : "Edit Details ✏️"}
                              </button>
                            </div>
                          </div>

                          {/* Detailed Grid */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                            {/* Left column: basic details */}
                            <div className="space-y-4 bg-neutral-50/50 p-5 rounded-3xl border border-neutral-100/50">
                              <h4 className="font-bold text-sm text-neutral-400 uppercase tracking-widest border-b border-neutral-100 pb-2 text-right">
                                {i18n.language === "ar"
                                  ? "البيانات الأساسية 📋"
                                  : "Basic Parameters"}
                              </h4>

                              <div className="space-y-3 text-xs">
                                <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-neutral-100 shadow-sm">
                                  <span className="text-neutral-400 font-medium">
                                    {i18n.language === "ar"
                                      ? "اسم المطعم"
                                      : "Restaurant Name"}
                                  </span>
                                  <span className="text-neutral-800 font-bold">
                                    {currentViewedResto.name}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-neutral-100 shadow-sm">
                                  <span className="text-neutral-400 font-medium">
                                    {i18n.language === "ar"
                                      ? "رابط المنيو (Slug)"
                                      : "URL Identifier"}
                                  </span>
                                  <a
                                    href={`${window.location.origin}/menu/${currentViewedResto.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:text-blue-700 font-mono font-bold hover:underline transition-colors break-all"
                                  >
                                    /menu/{currentViewedResto.slug}
                                  </a>
                                </div>
                                <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-neutral-100 shadow-sm">
                                  <span className="text-neutral-400 font-medium">
                                    {i18n.language === "ar"
                                      ? "تاريخ التسجيل"
                                      : "Creation Date"}
                                  </span>
                                  <span className="text-neutral-800 font-bold">
                                    {currentViewedResto.createdAt
                                      ? new Date(
                                          currentViewedResto.createdAt.seconds *
                                            1000,
                                        ).toLocaleDateString(
                                          i18n.language === "ar"
                                            ? "ar-EG"
                                            : "en-US",
                                          { dateStyle: "medium" },
                                        )
                                      : "-"}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-neutral-100 shadow-sm">
                                  <span className="text-neutral-400 font-medium">
                                    {i18n.language === "ar"
                                      ? "رقم الواتساب"
                                      : "WhatsApp"}
                                  </span>
                                  <span className="text-neutral-800 font-mono font-bold">
                                    {currentViewedResto.settings?.whatsapp ||
                                      (i18n.language === "ar"
                                        ? "غير مدخل"
                                        : "Not Provided")}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-neutral-100 shadow-sm">
                                  <span className="text-neutral-400 font-medium">
                                    {i18n.language === "ar"
                                      ? "العملة الإقليمية"
                                      : "Currency"}
                                  </span>
                                  <span className="text-neutral-800 font-bold">
                                    {currentViewedResto.settings?.currency ||
                                      "ج.م"}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-neutral-100 shadow-sm">
                                  <span className="text-neutral-400 font-medium">
                                    {i18n.language === "ar"
                                      ? "اللغة الأساسية"
                                      : "Primary Language"}
                                  </span>
                                  <span className="text-neutral-800 font-bold">
                                    {currentViewedResto.settings?.language ===
                                    "en"
                                      ? "English"
                                      : "العربية"}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Right column: subscription check */}
                            <div className="space-y-4 bg-neutral-50/50 p-5 rounded-3xl border border-neutral-100/50">
                              <h4 className="font-bold text-sm text-neutral-400 uppercase tracking-widest border-b border-neutral-100 pb-2 text-right">
                                {i18n.language === "ar"
                                  ? "الاشتراك والمحاسبة 💳"
                                  : "Subscription & Status"}
                              </h4>

                              <div className="space-y-3 text-xs">
                                <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-neutral-100 shadow-sm">
                                  <span className="text-neutral-400 font-medium">
                                    {i18n.language === "ar"
                                      ? "باقة النظام"
                                      : "Plan Name"}
                                  </span>
                                  <span className="text-emerald-600 font-black uppercase tracking-wider">
                                    {sub?.planId ||
                                      sub?.plan ||
                                      t("plan_standard")}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-neutral-100 shadow-sm">
                                  <span className="text-neutral-400 font-medium">
                                    {i18n.language === "ar"
                                      ? "حالة الاشتراك"
                                      : "Subscription Status"}
                                  </span>
                                  <span
                                    className={`font-bold ${sub?.status === "active" ? "text-emerald-600" : "text-rose-600"}`}
                                  >
                                    {sub?.status === "active"
                                      ? i18n.language === "ar"
                                        ? "نشط ومفعل"
                                        : "Active"
                                      : i18n.language === "ar"
                                        ? "غير نشط"
                                        : "Inactive"}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-neutral-100 shadow-sm">
                                  <span className="text-neutral-400 font-medium">
                                    {i18n.language === "ar"
                                      ? "تاريخ انتهاء الصلاحية"
                                      : "Expiry Date"}
                                  </span>
                                  <span
                                    className={`font-bold ${subDaysLeft < 5 ? "text-rose-600 animate-pulse" : "text-neutral-800"}`}
                                  >
                                    {subExpiryDate
                                      ? subExpiryDate.toLocaleDateString(
                                          i18n.language === "ar"
                                            ? "ar-EG"
                                            : "en-US",
                                          { dateStyle: "medium" },
                                        )
                                      : "-"}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-neutral-100 shadow-sm">
                                  <span className="text-neutral-400 font-medium">
                                    {i18n.language === "ar"
                                      ? "المدة المتبقية"
                                      : "Days Remaining"}
                                  </span>
                                  <span
                                    className={`font-black ${subDaysLeft > 0 ? "text-emerald-600" : "text-rose-600"}`}
                                  >
                                    {subDaysLeft > 0
                                      ? `${subDaysLeft} ${i18n.language === "ar" ? "يوم" : "Days"}`
                                      : i18n.language === "ar"
                                        ? "منتهي الاشتراك"
                                        : "Expired"}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-neutral-100 shadow-sm">
                                  <span className="text-neutral-400 font-medium">
                                    {i18n.language === "ar"
                                      ? "سجل المحصلات المكتملة"
                                      : "Payments Received"}
                                  </span>
                                  <span className="text-emerald-600 font-black">
                                    {currentViewedResto.settings?.currency ||
                                      "ج.م"}{" "}
                                    {totalPaid.toLocaleString()}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-neutral-100 shadow-sm">
                                  <span className="text-neutral-400 font-medium">
                                    {i18n.language === "ar"
                                      ? "معرف المالك (UID)"
                                      : "Owner User ID"}
                                  </span>
                                  <span
                                    className="text-neutral-400 font-mono text-[10px] select-all max-w-[140px] truncate"
                                    title={currentViewedResto.ownerId}
                                  >
                                    {currentViewedResto.ownerId}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Close button */}
                          <div className="pt-4 flex justify-end">
                            <button
                              type="button"
                              onClick={() => setIsModalOpen(false)}
                              className="w-full sm:w-auto px-10 py-4 bg-neutral-900 hover:bg-neutral-800 text-white rounded-2xl font-bold transition-all shadow-md text-center"
                            >
                              {i18n.language === "ar"
                                ? "إغلاق نافذة التفاصيل"
                                : "Close Details"}
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                  {modalType === "edit-restaurant" && (
                    <form onSubmit={handleUpdateRestaurant} className="space-y-6 text-right" dir={i18n.language === "ar" ? "rtl" : "ltr"}>
                      {fetchingOwner && (
                        <div className="p-3 bg-blue-50 text-blue-600 rounded-xl text-xs font-bold animate-pulse text-center">
                          {i18n.language === "ar" ? "جاري جلب بيانات المالك..." : "Loading owner details..."}
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Right / First Column: Basic Info */}
                        <div className="space-y-4 text-right">
                          <h4 className="font-bold text-sm text-neutral-400 uppercase tracking-widest border-b border-neutral-100 pb-2 text-right">
                            {i18n.language === "ar" ? "البيانات الأساسية 📋" : "Basic Information"}
                          </h4>
                          
                          <label className="block text-right">
                            <span className="text-xs font-bold text-neutral-600 block mb-1">
                              {i18n.language === "ar" ? "اسم المطعم / الفرع" : "Restaurant Name"}
                            </span>
                            <input
                              required
                              type="text"
                              className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-100 outline-none text-sm font-bold text-right"
                              value={editForm.name}
                              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            />
                          </label>

                          <label className="block text-right">
                            <span className="text-xs font-bold text-neutral-600 block mb-1">
                              {i18n.language === "ar" ? "رابط المنيو (Slug)" : "URL Identifier (Slug)"}
                            </span>
                            <input
                              required
                              type="text"
                              className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-100 outline-none text-sm font-bold font-mono text-right"
                              value={editForm.slug}
                              onChange={(e) => setEditForm({ ...editForm, slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })}
                            />
                          </label>

                          <label className="block text-right">
                            <span className="text-xs font-bold text-neutral-600 block mb-1">
                              {i18n.language === "ar" ? "رقم الواتساب" : "WhatsApp Number"}
                            </span>
                            <input
                              type="text"
                              placeholder="e.g. 201234567890"
                              className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-100 outline-none text-sm font-bold font-mono text-right"
                              value={editForm.whatsapp}
                              onChange={(e) => setEditForm({ ...editForm, whatsapp: e.target.value })}
                            />
                          </label>

                          <label className="block text-right">
                            <span className="text-xs font-bold text-neutral-600 block mb-1">
                              {i18n.language === "ar" ? "العنوان بالتفصيل" : "Address Details"}
                            </span>
                            <input
                              type="text"
                              className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-100 outline-none text-sm font-bold text-right"
                              value={editForm.address}
                              onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                            />
                          </label>
                        </div>

                        {/* Left / Second Column: Account Credentials & Settings */}
                        <div className="space-y-4 text-right">
                          <h4 className="font-bold text-sm text-neutral-400 uppercase tracking-widest border-b border-neutral-100 pb-2 text-right">
                            {i18n.language === "ar" ? "بيانات الحساب والإعدادات 🔐" : "Account & Region"}
                          </h4>

                          <label className="block text-right">
                            <span className="text-xs font-bold text-neutral-600 block mb-1">
                              {i18n.language === "ar" ? "اسم المستخدم (أو البريد الإلكتروني)" : "Username (or Email)"}
                            </span>
                            <input
                              required
                              type="text"
                              className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-100 outline-none text-sm font-bold text-right font-mono"
                              value={editForm.email}
                              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                            />
                          </label>

                          <label className="block text-right">
                            <span className="text-xs font-bold text-neutral-600 block mb-1 flex justify-between">
                              <span>{i18n.language === "ar" ? "الرمز السري الجديد" : "New Password"}</span>
                              <span className="text-[10px] text-neutral-400 font-normal">({i18n.language === "ar" ? "اتركه فارغاً بعدم التغيير" : "Leave empty to keep current"})</span>
                            </span>
                            <input
                              type="password"
                              minLength={6}
                              placeholder="******"
                              className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-100 outline-none text-sm font-bold text-right font-mono"
                              value={editForm.password}
                              onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                            />
                          </label>

                          <div className="grid grid-cols-2 gap-4">
                            <label className="block text-right">
                              <span className="text-xs font-bold text-neutral-600 block mb-1">
                                {i18n.language === "ar" ? "العملة" : "Currency"}
                              </span>
                              <input
                                required
                                type="text"
                                className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-100 outline-none text-sm font-bold text-right"
                                value={editForm.currency}
                                onChange={(e) => setEditForm({ ...editForm, currency: e.target.value })}
                              />
                            </label>

                            <label className="block text-right">
                              <span className="text-xs font-bold text-neutral-600 block mb-1">
                                {i18n.language === "ar" ? "اللغة الأساسية" : "Language"}
                              </span>
                              <select
                                className="w-full px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-100 outline-none text-sm font-bold text-right"
                                value={editForm.language}
                                onChange={(e) => setEditForm({ ...editForm, language: e.target.value })}
                              >
                                <option value="ar">العربية</option>
                                <option value="en">English</option>
                              </select>
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-4 pt-4 border-t border-neutral-100">
                        <button
                          type="button"
                          onClick={() => setModalType("view-restaurant")}
                          className="flex-1 px-8 py-4 rounded-2xl font-bold text-neutral-500 hover:bg-neutral-50 transition-all border border-neutral-100 text-center text-sm"
                        >
                          {i18n.language === "ar" ? "رجوع للتفاصيل" : "Back to Details"}
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="flex-1 px-8 py-4 rounded-2xl font-bold bg-neutral-900 text-white hover:bg-emerald-600 transition-all shadow-xl disabled:opacity-50 text-center text-sm"
                        >
                          {submitting ? "..." : (i18n.language === "ar" ? "حفظ وإدخال التغييرات ✅" : "Save Changes ✅")}
                        </button>
                      </div>
                    </form>
                  )}


                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
