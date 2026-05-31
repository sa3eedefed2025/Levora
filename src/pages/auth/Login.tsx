import React, { useState, useEffect } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../../lib/firebase';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { 
  Loader2, 
  UtensilsCrossed, 
  User, 
  Lock,
  ArrowRight
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../../contexts/AuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { LevoraLogo } from '../../components/LevoraLogo';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const errorQuery = searchParams.get('error');
  const { t } = useTranslation();
  const { profile } = useAuth();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const userCred = await signInWithEmailAndPassword(auth, email, password);
      const userDoc = await getDoc(doc(db, 'users', userCred.user.uid));
      
      if (!userDoc.exists()) {
        throw new Error('User profile not found in database');
      }
      
      const userData = userDoc.data();
      
      if (userData.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        if (userData.restaurantId) {
          const restoDoc = await getDoc(doc(db, 'restaurants', userData.restaurantId));
          let isSuspendedOrExpired = false;
          
          if (restoDoc.exists()) {
            const restoStatus = restoDoc.data().status;
            if (restoStatus === 'Suspended' || restoStatus === 'Expired') {
              isSuspendedOrExpired = true;
            }
          }

          // Double safety: Check actual subscription documents 
          if (!isSuspendedOrExpired) {
            const { query, collection, where, getDocs } = await import('firebase/firestore');
            const subQuery = query(collection(db, 'subscriptions'), where('restaurantId', '==', userData.restaurantId));
            const subSnap = await getDocs(subQuery);
            
            if (!subSnap.empty) {
              const now = new Date();
              subSnap.forEach((doc) => {
                const subData = doc.data();
                if (subData.status === 'Expired') {
                  isSuspendedOrExpired = true;
                } else if (subData.expiryDate) {
                  const expiryDate = subData.expiryDate.toDate?.() || new Date(subData.expiryDate.seconds * 1000);
                  if (expiryDate < now) {
                    isSuspendedOrExpired = true;
                  }
                }
              });
            }
          }

          if (isSuspendedOrExpired) {
            await auth.signOut();
            setError('هذا الحساب أو الفرع موقوف حالياً بنظام ريستوفلو. يرجى مراجعة الإدارة.');
            setLoading(false);
            localStorage.removeItem('cached_profile');
            navigate('/login?error=suspended', { replace: true });
            return;
          }
        }
        navigate('/dashboard');
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      setError('البيانات غير صحيحة. يرجى التحقق من البريد الإلكتروني وكلمة المرور.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Force a crisp white/light theme for the login portal
    document.documentElement.classList.remove('dark');
    localStorage.setItem('system-theme', 'light');

    if (errorQuery === 'suspended') {
      setError('هذا الحساب أو الفرع موقوف حالياً بنظام ليفورا. يرجى مراجعة الإدارة.');
      localStorage.removeItem('cached_profile');
      auth.signOut();
      return;
    }

    if (profile) {
      if (profile.role === 'admin') navigate('/admin/dashboard');
      else if (profile.role === 'owner') navigate('/dashboard');
    }
  }, [profile, navigate, errorQuery]);

  return (
    <div className="min-h-screen bg-brand-gray flex items-center justify-center p-4 overflow-hidden relative">
      {/* Decorative Orbs */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-brand-orange/10 rounded-full blur-3xl -mr-48 -mt-48 opacity-50" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-brand-gray/20 rounded-full blur-3xl -ml-48 -mb-48 opacity-50" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-white rounded-2xl shadow-soft p-10 border border-border-main relative z-10"
      >
        <div className="flex flex-col items-center mb-10 text-center">
          <LevoraLogo showText={true} size={56} className="mb-2" />
          <p className="text-text-muted mt-2 font-bold uppercase tracking-widest text-xs">
            {t('partner_login_subtitle', 'دخول شركاء النجاح')}
          </p>
        </div>

        <form onSubmit={handleAuth} className="space-y-6">
          {error && (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-[10px] font-black text-center flex flex-col gap-3"
            >
              <span>{error}</span>
            </motion.div>
          )}

          <div className="space-y-4">
            <div className="relative">
              <User className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5 pointer-events-none" />
              <input
                type="email"
                required
                dir="rtl"
                className="w-full pr-12 pl-4 py-4 rounded-xl bg-brand-gray border border-border-main focus:bg-white focus:ring-2 focus:ring-[#4361EE] outline-none transition-all placeholder:text-text-muted font-bold text-right"
                placeholder={t('email', 'البريد الإلكتروني')}
                value={email ?? ""}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="relative">
              <Lock className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5 pointer-events-none" />
              <input
                type="password"
                required
                dir="rtl"
                className="w-full pr-12 pl-4 py-4 rounded-xl bg-brand-gray border border-border-main focus:bg-white focus:ring-2 focus:ring-[#4361EE] outline-none transition-all placeholder:text-text-muted font-bold text-right"
                placeholder={t('password', 'كلمة المرور')}
                value={password ?? ""}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full bg-gradient-to-r from-[#7F00FF] via-[#4361EE] to-[#00D2FF] text-white font-black py-5 rounded-xl flex items-center justify-center gap-3 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 shadow-lg shadow-[#4361EE]/20 uppercase tracking-widest text-sm"
          >
            {loading ? <Loader2 className="animate-spin" /> : <ArrowRight size={20} className="rotate-180" />}
            {t('sign_in', 'دخول للوحة التحكم')}
          </button>
        </form>

        <div className="mt-12 text-center flex flex-col gap-6">
          <button 
            onClick={() => navigate('/management-login')}
            className="text-[9px] text-text-muted hover:text-text-main font-bold uppercase tracking-[0.2em] transition-colors"
          >
            ADMINISTRATION ONLY
          </button>
          <div className="pt-8 border-t border-border-main text-[10px] text-text-muted font-black leading-relaxed text-center tracking-wide">
            © 2026 Levora ARABIA. All Rights Reserved.
            <br />
            Owned and Developed by Saeed Abu Zeid.
          </div>
        </div>
      </motion.div>
    </div>
  );
}
