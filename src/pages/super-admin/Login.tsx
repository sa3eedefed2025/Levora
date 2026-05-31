import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Shield, ChevronLeft, AlertCircle, User, Lock, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { LevoraLogo } from '../../components/LevoraLogo';

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  React.useEffect(() => {
    // Clear dark mode so that the portal opens with a gorgeous, crisp white/light layout
    document.documentElement.classList.remove('dark');
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));
      
      if (!userDoc.exists()) {
        await auth.signOut();
        setError('Access Denied: Unrecognized system identity.');
        setLoading(false);
        return;
      }

      const profile = userDoc.data();

      if (profile?.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        await auth.signOut();
        setError('Access Denied: Specialized Management authorized only.');
      }
    } catch (err: any) {
      console.error('Admin Auth error:', err);
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-gray flex flex-col justify-center items-center p-6 relative overflow-hidden">
      {/* Abstract Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600 blur-[120px] rounded-full" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <button 
          onClick={() => navigate('/login')}
          className="flex items-center gap-2 text-text-muted hover:text-text-main mb-8 transition-colors group font-bold font-sans"
        >
          <ChevronLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          Back to Public Portal
        </button>

        <div className="bg-white border border-border-main p-10 rounded-[32px] shadow-soft">
          <div className="flex flex-col items-center mb-10">
            <LevoraLogo showText={true} size={56} className="mb-4" />
            <div className="bg-[#4361EE]/10 border border-[#4361EE]/20 px-4 py-1.5 rounded-full mt-2">
              <span className="text-[#4361EE] text-sm font-black tracking-widest uppercase">Management</span>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            {error && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-red-50 border border-red-100 p-4 rounded-2xl flex flex-col gap-3 text-red-600 text-sm"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-600" />
                  <p className="font-bold">{error}</p>
                </div>
              </motion.div>
            )}

            <div className="space-y-4">
              <div className="relative group">
                <User className="absolute left-5 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-[#4361EE] transition-colors" size={20} />
                <input
                   type="email"
                   required
                   placeholder="System Identity (Email)"
                   className="w-full bg-brand-gray border border-border-main text-text-main pl-14 pr-6 py-5 rounded-2xl outline-none focus:border-[#4361EE] focus:bg-white transition-all placeholder:text-text-muted font-bold"
                   value={email}
                   onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="relative group">
                <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-[#4361EE] transition-colors" size={20} />
                <input
                   type="password"
                   required
                   placeholder="Encryption Key"
                   className="w-full bg-brand-gray border border-border-main text-text-main pl-14 pr-6 py-5 rounded-2xl outline-none focus:border-[#4361EE] focus:bg-white transition-all placeholder:text-text-muted font-bold"
                   value={password}
                   onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button
              disabled={loading}
              className="w-full bg-gradient-to-r from-[#7F00FF] via-[#4361EE] to-[#00D2FF] text-white font-black py-5 rounded-2xl shadow-lg shadow-[#4361EE]/20 transition-all transform hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 text-lg"
            >
              {loading ? <Loader2 className="animate-spin" /> : 'Authorize Systems'}
            </button>
            
            <p className="text-center text-text-muted text-[10px] px-4 leading-relaxed uppercase tracking-widest font-bold">
              Secure Active Session Control
            </p>
          </form>
        </div>

        <div className="mt-10 text-center">
          <p className="text-text-muted text-[10px] font-black uppercase tracking-[0.2em]">
            Levora Central v2.4.0
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminLogin;
