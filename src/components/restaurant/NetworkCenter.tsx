import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Wifi, WifiOff, HardDrive, Download, AlertTriangle, CheckCircle, RefreshCcw, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface NetworkCenterProps {
  restaurantId: string;
  restaurantName?: string;
}

export default function NetworkCenter({ restaurantId, restaurantName }: NetworkCenterProps) {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [latency, setLatency] = useState<number | null>(null);
  const [testing, setTesting] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Monitor network status cleanly without blocking startup
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
      setLatency(null);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const testConnectionSpeed = async () => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.onLine) {
      setIsOnline(false);
      setLatency(null);
      return;
    }
    setTesting(true);
    const startTime = Date.now();
    
    // Create an abort controller with a fast, non-blocking 1.5s timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      try {
        controller.abort();
      } catch (err) {}
    }, 1500);

    try {
      // Direct, fast check to our backend endpoint
      await fetch('/api/health', { 
        method: 'GET', 
        cache: 'no-store',
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      const endTime = Date.now();
      setLatency(endTime - startTime);
      setIsOnline(true);
    } catch (err) {
      clearTimeout(timeoutId);
      console.warn("Latency check failed or timed out:", err);
      // Fallback: estimate latency as a null or generic safe value
      setLatency(null);
      setIsOnline(navigator.onLine);
    } finally {
      setTesting(false);
    }
  };

  // Export local data for safety
  const handleExportDataBackup = () => {
    try {
      const backupData: Record<string, any> = {};
      if (typeof localStorage !== 'undefined') {
        const keys = [
          `resto_${restaurantId}`,
          `products_${restaurantId}`,
          `categories_${restaurantId}`,
          `orders_${restaurantId}`,
          `menu_${restaurantId}`
        ];
        keys.forEach(k => {
          const raw = localStorage.getItem(k);
          if (raw) {
            try {
              backupData[k] = JSON.parse(raw);
            } catch {
              backupData[k] = raw;
            }
          }
        });
      }

      if (Object.keys(backupData).length === 0) {
        alert("لا توجد بيانات محفوظة محلياً لتصديرها حالياً.");
        return;
      }

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `restoflow-emergency-backup-${restaurantId || 'restaurant'}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert("حدث خطأ أثناء محاولة تصدير النسخة الاحتياطية.");
    }
  };

  // Determine connection quality
  let connectionQuality = 'excellent';
  let qualityText = 'ممتاز ومستقر';
  let qualityColor = 'text-emerald-500 bg-emerald-50';

  if (!isOnline) {
    connectionQuality = 'offline';
    qualityText = 'منقطع تماماً';
    qualityColor = 'text-red-500 bg-red-50 animate-pulse';
  } else if (latency !== null) {
    if (latency > 600) {
      connectionQuality = 'poor';
      qualityText = 'ضعيف جداً / غير مستقر';
      qualityColor = 'text-amber-500 bg-amber-50';
    } else if (latency > 250) {
      connectionQuality = 'fair';
      qualityText = 'بطيء / متوسط الاستقرار';
      qualityColor = 'text-yellow-500 bg-yellow-50';
    }
  }

  const faqItems = [
    {
      q: "ماذا يحدث للعمليات والطلبات إذا انقطع الإنترنت فجأة؟",
      a: "يقوم النظام فوراً بالتحويل إلى 'الوضع المحلي المستقل'. يتم حفظ جميع تفاصيل منيو المطعم، وإجراءات الكاشير (POS)، والطلبات المدخلة ومسودات الفواتير محلياً بنسبة 100% في ذاكرة المتصفح التخزينية المدمجة ولن تفقد أي شيء."
    },
    {
      q: "هل يمكنني الاستمرار في إضافة طلبات جديدة من الكاشير أثناء الانقطاع؟",
      a: "نعم تماماً! نظام الكاشير مصمم ليعمل بالكامل أوفلاين. يمكنك تسجيل الطلبات وتحديد أرقام الطاولات وتجهيز الفواتير وإتمام المبيعات بشكل طبيعي جداً."
    },
    {
      q: "كيف تتم مزامنة البيانات والطلبات بعد عودة الإنترنت؟",
      a: "بمجرد اتصال جهاز الكاشير أو الإدارة بالإنترنت مجدداً، يتعرف النظام تلقائياً على الشبكة ويبدأ في مزامنة جميع الطلبات المعلقة والفواتير مع الخادم السحابي بالخلفية دون الحاجة لإجراء أي تدخل يدوي منك."
    },
    {
      q: "ما هي أهم نصيحة لحماية بيانات المطعم عند ضعف أو انقطاع النت؟",
      a: "أهم نصيحة هي: (لا تقم بعمل تحديث للصفحة F5 أو Reload) أثناء مرحلة انقطاع الإنترنت التام لكي لا تفقد أي طلبات معلقة لم يتم مزامنتها بعد مع السحابة. استمر بالعمل على الواجهة المفتوحة حتى تعود الشبكة طبيعياً."
    },
    {
      q: "كيف يمكنني استخدام هاتفي المحمول لتأمين عمل المطعم؟",
      a: "يُنصح دائماً في حالة انقطاع الخط الأرضي بتفعيل نقطة الاتصال الشخصية (Personal Hotspot) من هاتف محمول متاح وتوصيل جهاز الكاشير بها لتكملة العمل بسلاسة بأقل استهلاك للبيانات."
    }
  ];

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-neutral-100 shadow-xl shadow-neutral-200/40 relative overflow-hidden" dir="rtl">
      {/* Background Decorative Gradient */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-brand-orange/5 rounded-full blur-3xl -mr-24 -mt-24" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-neutral-100/60 rounded-full blur-3xl -ml-24 -mb-24" />

      <div className="relative">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 pb-6 border-b border-neutral-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-neutral-900 rounded-xl flex items-center justify-center text-white shadow-md shadow-neutral-200">
              {isOnline ? <Wifi className="w-6 h-6" /> : <WifiOff className="w-6 h-6 text-red-400" />}
            </div>
            <div>
              <h2 className="text-xl font-bold text-neutral-800">مركز قوة وأمان الشبكة والتشغيل الذاتي</h2>
              <p className="text-neutral-500 font-bold text-xs mt-1">نظام طوارئ مدمج لضمان تشغيل مطعمك {restaurantName ? `(${restaurantName})` : ''} 24/7 ودون توقف</p>
            </div>
          </div>
          
          <button 
            type="button"
            onClick={testConnectionSpeed}
            disabled={testing}
            className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 active:scale-95 text-neutral-700 font-bold text-xs rounded-xl flex items-center gap-2 transition-all cursor-pointer"
          >
            <RefreshCcw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
            فحص سرعة الاستجابة
          </button>
        </div>

        {/* Status Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          
          {/* Status Alert Card */}
          <div className={`p-4 rounded-2xl border flex flex-col justify-between ${isOnline ? 'bg-emerald-50/20 border-emerald-100/50' : 'bg-red-50/20 border-red-100/50'}`}>
            <div>
              <span className="text-neutral-400 font-bold text-xs block mb-1">حالة اتصال الشبكة</span>
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-ping' : 'bg-red-500 animate-pulse'}`} />
                <h3 className="text-lg font-bold text-neutral-800">{isOnline ? 'متصل بالإنترنت' : 'منقطع عن الإنترنت'}</h3>
              </div>
            </div>
            <div className="mt-4">
              <span className={`inline-flex px-3 py-1.5 rounded-lg text-xs font-bold leading-none ${qualityColor}`}>
                {qualityText}
              </span>
            </div>
          </div>

          {/* Latency / Performance Card */}
          <div className="p-4 rounded-2xl border border-neutral-100 bg-neutral-50/50 flex flex-col justify-between">
            <div>
              <span className="text-neutral-400 font-bold text-xs block mb-1">سرعة استجابة السحابة</span>
              <h3 className="text-lg font-bold text-neutral-800">
                {isOnline && latency !== null ? `${latency} مللي ثانية` : isOnline ? 'جاهز للفحص ⚡' : 'غير قابلة للقياس'}
              </h3>
            </div>
            <p className="text-neutral-500 font-bold text-xs mt-4">
              {isOnline ? 'تتم التحديثات والطلبات بشكل سريع ومباشر.' : 'يتم حفظ البيانات حالياً محلياً على جهازك مباشرة.'}
            </p>
          </div>

          {/* Data Protection / Storage Safety */}
          <div className="p-4 rounded-2xl border border-neutral-100 bg-neutral-50/50 flex flex-col justify-between">
            <div>
              <span className="text-neutral-400 font-bold text-xs block mb-1">ذاكرة التخزين الاحتياطي المدمجة</span>
              <div className="flex items-center gap-2 text-neutral-800">
                <HardDrive className="w-5 h-5 text-neutral-600" />
                <h3 className="text-base font-bold">حافظة متصفحك آمنة ومفعلة</h3>
              </div>
            </div>
            <button
              onClick={handleExportDataBackup}
              className="mt-4 w-full py-2 bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              تصدير ملف حماية البيانات (JSON)
            </button>
          </div>

        </div>

        {/* Offline Action Guide Panel */}
        <div className="mb-6">
          <button
            onClick={() => setShowGuide(!showGuide)}
            className="w-full flex items-center justify-between p-4 bg-brand-orange/5 hover:bg-brand-orange/10 border border-brand-orange/20 rounded-2xl transition-all font-bold text-sm text-neutral-800 text-right cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="text-brand-orange w-5 h-5" />
              <span>دليلك الفعال للعمل وحماية المبيعات في حال انقطاع أو ضعف الإنترنت</span>
            </div>
            {showGuide ? <ChevronUp className="w-4 h-4 text-neutral-500" /> : <ChevronDown className="w-4 h-4 text-neutral-500" />}
          </button>

          <AnimatePresence>
            {showGuide && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="p-4 md:p-6 bg-neutral-50 border-x border-b border-neutral-100 rounded-b-2xl space-y-4">
                  <h4 className="font-bold text-xs text-neutral-400 uppercase tracking-widest">خطة الطوارئ السريعة لمدير وموظفي المطعم:</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-neutral-100 flex gap-3">
                      <div className="text-brand-orange font-bold text-lg select-none">١.</div>
                      <div>
                        <h5 className="font-bold text-sm text-neutral-800 mb-1">استمر في إدخال الطلبيات في الكاشير</h5>
                        <p className="text-xs text-neutral-500 font-bold leading-relaxed">
                          الكاشير (POS) مُعد مسبقاً لحفظ الفواتير محلياً على جهاز الكاشير مباشرة دون الحاجة للاتصال بالإنترنت.
                        </p>
                      </div>
                    </div>
                    
                    <div className="bg-white p-4 rounded-xl border border-neutral-100 flex gap-3">
                      <div className="text-brand-orange font-bold text-lg select-none">٢.</div>
                      <div>
                        <h5 className="font-bold text-sm text-neutral-800 mb-1">احذر إعادة تحميل أو تحديث المتصفح</h5>
                        <p className="text-xs text-neutral-500 font-bold leading-relaxed">
                          لا تضغط على زر F5 أو تقوم بإغلاق التبويب حتى يعود الاتصال مجدداً لكي تضمن بقاء الفواتير مجهزة في الذاكرة المؤقتة لمزامنتها آلياً.
                        </p>
                      </div>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-neutral-100 flex gap-3">
                      <div className="text-brand-orange font-bold text-lg select-none">٣.</div>
                      <div>
                        <h5 className="font-bold text-sm text-neutral-800 mb-1">شارك الاتصال من الهاتف (هوت سبوت)</h5>
                        <p className="text-xs text-neutral-500 font-bold leading-relaxed">
                          في حال الانقطاع الطويل لشبكة الواي فاي الأرضية، قم بتمرير بيانات الجوال لشبكة المطعم لتتم المزامنة على الفور بأقل استهلاك حزم.
                        </p>
                      </div>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-neutral-100 flex gap-3">
                      <div className="text-brand-orange font-bold text-lg select-none">٤.</div>
                      <div>
                        <h5 className="font-bold text-sm text-neutral-800 mb-1">تابع إرسال الفواتير والمزامنة آلياً</h5>
                        <p className="text-xs text-neutral-500 font-bold leading-relaxed">
                          لا تقلق من المزامنة يدوياً، سيكتشف الخادم عودة الشبكة ويقوم بجمع الفواتير المعلقة وترحيلها لقاعدة البيانات السحابية المركزية تلقائياً.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Dynamic FAQ / Interactive Explanations */}
        <div className="border-t border-neutral-100 pt-6">
          <h3 className="text-base font-bold text-neutral-800 mb-4 flex items-center gap-2">
            <HelpCircle size={18} className="text-neutral-500" />
            <span>الأسئلة الأكثر شيوعاً حول فعالية التشغيل بدون إنترنت</span>
          </h3>
          <div className="space-y-2">
            {faqItems.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={index} className="border border-neutral-100 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="w-full text-right p-4 bg-neutral-50 hover:bg-neutral-100 transition-all flex items-center justify-between font-bold text-xs md:text-sm text-neutral-700 cursor-pointer"
                  >
                    <span>{item.q}</span>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-neutral-500" /> : <ChevronDown className="w-4 h-4 text-neutral-500" />}
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-white border-t border-neutral-50 text-neutral-600 font-bold text-xs p-4 leading-relaxed"
                      >
                        {item.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
