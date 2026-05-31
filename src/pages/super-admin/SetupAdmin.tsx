import React, { useState } from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../../lib/firebase';
import { useNavigate } from 'react-router-dom';

export default function SetupAdmin() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const handleSetup = async () => {
    setLoading(true);
    setError('');
    try {
      // Create user
      const userCred = await createUserWithEmailAndPassword(auth, 'admin@admin.com', 'admin123456');
      
      // Create document in Firestore
      await setDoc(doc(db, 'users', userCred.user.uid), {
        email: 'admin@admin.com',
        role: 'admin',
        createdAt: new Date().toISOString()
      });
      
      setSuccess('تم إنشاء حساب الإدارة بنجاح! الإيميل: admin@admin.com | الباسورد: admin123456 سيتم تحويلك لصفحة الدخول...');
      setTimeout(() => navigate('/management-login'), 5000);
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') {
         setError('الحساب موجود مسبقاً. يمكنك تسجيل الدخول باستخدام admin@admin.com وكلمة المرور المشابهة.');
      } else {
         setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-10 h-screen bg-neutral-50" dir="rtl">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-neutral-100 max-w-sm w-full text-center">
            <h1 className="font-bold text-xl mb-4">إنشاء حساب أدمن افتراضي</h1>
            <p className="text-neutral-500 text-sm mb-6">
                سيتم إنشاء حساب إدارة بالبيانات التالية:
                <br/><strong className="text-black font-mono mt-2 block">admin@admin.com</strong>
                <strong className="text-black font-mono block">admin123456</strong>
            </p>
            <button 
                onClick={handleSetup} 
                disabled={loading} 
                className="w-full p-4 bg-neutral-900 text-white rounded-xl font-bold hover:bg-black transition-colors"
             >
                {loading ? 'جاري الإنشاء...' : 'إنشاء حساب الإدارة'}
            </button>
            {error && <p className="text-red-500 mt-4 text-sm font-medium">{error}</p>}
            {success && <p className="text-emerald-500 mt-4 text-sm font-medium">{success}</p>}
        </div>
    </div>
  );
}
