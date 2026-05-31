import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, 
  doc, 
  getDoc 
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { LandingWebsiteSettings, FeatureItem, TestimonialItem, WorkflowStep, StatItem } from '../../types/landing';
import { DEFAULT_WEBSITE_DATA, DEFAULT_WEBSITE_DATA_EN } from '../../lib/defaultLandingData';
import { useAuth } from '../../contexts/AuthContext';
import { LevoraLogo } from '../../components/LevoraLogo';
import { 
  Smartphone, 
  TrendingUp, 
  MessageSquare, 
  Users, 
  User,
  Loader2,
  ShoppingBag, 
  ChefHat, 
  Package, 
  Menu, 
  X, 
  ArrowRight,
  ShieldCheck,
  Zap,
  CheckCircle,
  Play,
  Volume2,
  ArrowLeft,
  Settings,
  Star,
  Quote,
  Languages
} from 'lucide-react';

// Maps icon name to React Component
const getIconComponent = (iconName: string) => {
  switch (iconName) {
    case 'Smartphone': return Smartphone;
    case 'TrendingUp': return TrendingUp;
    case 'MessageSquare': return MessageSquare;
    case 'Users': return Users;
    case 'ShoppingBag': return ShoppingBag;
    case 'ChefHat': return ChefHat;
    case 'Package': return Package;
    case 'Zap': return Zap;
    case 'ShieldCheck': return ShieldCheck;
    default: return Star;
  }
};

interface LandingPageProps {
  previewData?: LandingWebsiteSettings; // If provided, renders live preview state instead of fetching
}

export default function LandingPage({ previewData }: LandingPageProps) {
  const navigate = useNavigate();
  const [data, setData] = useState<LandingWebsiteSettings>(() => {
    if (previewData) return previewData;
    if (typeof localStorage !== 'undefined') {
      const cached = localStorage.getItem('landing_data_cache');
      if (cached) {
        try {
          return JSON.parse(cached);
        } catch (e) {
          return DEFAULT_WEBSITE_DATA;
        }
      }
    }
    return DEFAULT_WEBSITE_DATA;
  });
  const [loading, setLoading] = useState(false); // Default to false to show cached/default data immediately
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeWorkflowIndex, setActiveWorkflowIndex] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [lang, setLang] = useState<'ar' | 'en'>('ar');

  const { signInAsGuest } = useAuth();
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  const handleRealDemoLaunch = async () => {
    setIsDemoLoading(true);
    setDemoError(null);
    try {
      await signInAsGuest();
      navigate('/dashboard');
    } catch (err: any) {
      console.error("Demo failed:", err);
      setDemoError(err.message || "فشل تسجيل الدخول التجريبي. يرجى المحاولة لاحقاً.");
      setIsDemoLoading(false);
    }
  };

  // Translations for static strings
  const t = (ar: string, en: string) => (lang === 'ar' ? ar : en);

  // Determine which data to use
  const displayData = lang === 'en' ? DEFAULT_WEBSITE_DATA_EN : data;

  // Sync with preview data if it changes
  useEffect(() => {
    if (previewData) {
      setData(previewData);
    }
  }, [previewData]);

  // Fetch from Firestore (only if not preview mode)
  useEffect(() => {
    // Check for refresh flag to clear query and ensure clean state
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('refresh')) {
      // If we have a refresh tag, cleanup the URL without triggering another reload
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    if (previewData) return;

    const fetchLandingData = async () => {
      try {
        const landingDoc = await getDoc(doc(db, 'landing_settings', 'published'));
        if (landingDoc.exists()) {
          const newData = landingDoc.data() as LandingWebsiteSettings;
          setData(newData);
          localStorage.setItem('landing_data_cache', JSON.stringify(newData));
        }
      } catch (err) {
        console.error("Error loading landing settings, using defaults:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchLandingData();
  }, [previewData]);

  // Handle document SEO / metadata changes
  useEffect(() => {
    if (displayData.seo) {
      document.title = displayData.seo.metaTitle || "ليفورا - نظام تشغيل وإدارة المطاعم";
      
      // Update meta description
      let metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', displayData.seo.metaDescription || "");
      } else {
        metaDesc = document.createElement('meta');
        metaDesc.setAttribute('name', 'description');
        metaDesc.setAttribute('content', displayData.seo.metaDescription || "");
        document.head.appendChild(metaDesc);
      }
    }
  }, [displayData]);

  // Setup workflow auto-rotation to show storytelling
  useEffect(() => {
    if (!displayData.workflow?.steps?.length) return;
    const interval = setInterval(() => {
      setActiveWorkflowIndex((prev) => (prev + 1) % displayData.workflow.steps.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [displayData.workflow]);

  const handleVideoPlay = () => {
    if (videoRef.current) {
      if (isVideoPlaying) {
        videoRef.current.pause();
        setIsVideoPlaying(false);
      } else {
        videoRef.current.play().catch(err => console.log("Video play interrupted:", err));
        setIsVideoPlaying(true);
      }
    }
  };

  // Build custom CSS styles for Appearance settings
  const customStyles = `
    :root {
      --primary-color: ${displayData.appearance?.primaryColor || '#4361EE'};
      --secondary-color: ${displayData.appearance?.secondaryColor || '#7F00FF'};
      --gradient-start: ${displayData.appearance?.gradientStart || '#7F00FF'};
      --gradient-end: ${displayData.appearance?.gradientEnd || '#00D2FF'};
      --border-radius: ${displayData.appearance?.borderRadius || '1rem'};
    }
    .landing-btn-primary {
      background: linear-gradient(135deg, var(--gradient-start) 0%, var(--primary-color) 50%, var(--gradient-end) 100%);
      border-radius: var(--border-radius);
      box-shadow: 0 10px 20px -10px var(--primary-color);
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .landing-btn-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 15px 30px -8px var(--primary-color);
    }
    .landing-card {
      border-radius: var(--border-radius);
      background: rgba(15, 23, 42, 0.4);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(255, 255, 255, 0.05);
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .landing-card:hover {
      border-color: rgba(67, 97, 238, 0.3);
      box-shadow: 0 10px 30px -15px var(--primary-color);
      transform: translateY(-4px);
    }
    .text-gradient {
      background: linear-gradient(to right, #ffffff 20%, #94a3b8 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .text-accent-gradient {
      background: linear-gradient(135deg, var(--gradient-start) 0%, var(--gradient-end) 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
  `;

  // Filter & sort list of blocks safely
  const activeSections = displayData.sectionsOrder.filter(sec => displayData.sectionVisibilities[sec] !== false);

  return (
    <div className="bg-slate-950 text-slate-100 font-sans min-h-screen relative overflow-hidden selection:bg-indigo-500/30 selection:text-white" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {/* Dynamic Style Injection */}
      <style>{`
        :root {
          --primary-color: ${displayData.appearance?.primaryColor || '#4361EE'};
          --secondary-color: ${displayData.appearance?.secondaryColor || '#7F00FF'};
          --gradient-start: ${displayData.appearance?.gradientStart || '#7F00FF'};
          --gradient-end: ${displayData.appearance?.gradientEnd || '#00D2FF'};
        }
        .landing-btn-primary {
          background: linear-gradient(to right, ${displayData.appearance?.gradientStart}, ${displayData.appearance?.gradientEnd});
          border-radius: ${displayData.appearance?.borderRadius || '1rem'};
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .landing-btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 25px -5px ${displayData.appearance?.primaryColor}40;
        }
      `}</style>

      {/* Grid Pattern Mesh Foreground Overlay (Linear-inspired design) */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem]" 
        style={{ maskImage: 'radial-gradient(ellipse 60% 50% at 50% 0%, #000 70%, transparent 100%)', WebkitMaskImage: 'radial-gradient(ellipse 60% 50% at 50% 0%, #000 70%, transparent 100%)' }}
      />

      {/* Atmospheric radial background glows */}
      <div className="absolute top-[-10%] left-[5%] w-[45rem] h-[45rem] bg-indigo-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-[20%] right-[-10%] w-[50rem] h-[50rem] bg-purple-500/5 rounded-full blur-[160px] pointer-events-none" />
      <div className="absolute bottom-[10%] left-[-10%] w-[40rem] h-[40rem] bg-sky-500/5 rounded-full blur-[140px] pointer-events-none" />

      {/* HEADER SECTION */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-slate-950/70 border-b border-slate-900 transition-all">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <LevoraLogo size={38} showText={true} textColorClass="text-white" lang={lang} />
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-10">
            <a href="#features" className="text-sm font-semibold text-slate-400 hover:text-white transition-colors">{t('المميزات', 'Features')}</a>
            <a href="#workflow" className="text-sm font-semibold text-slate-400 hover:text-white transition-colors">{t('دورة الطلب', 'Workflow')}</a>
            <a href="#offline" className="text-sm font-semibold text-slate-400 hover:text-white transition-colors">{t('ميزة الأوفلاين', 'Offline Mode')}</a>
            <a href="#testimonials" className="text-sm font-semibold text-slate-400 hover:text-white transition-colors">{t('آراء العملاء', 'Testimonials')}</a>
          </nav>

          <div className="hidden md:flex items-center gap-4">
            <button 
              onClick={() => navigate('/login')}
              className="text-sm font-bold text-slate-300 hover:text-white transition-colors px-4 py-2"
            >
              {t('تسجيل الدخول', 'Login')}
            </button>
            <button 
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="landing-btn-primary text-white text-sm font-black px-6 py-3 cursor-pointer flex items-center gap-2"
            >
              <Languages size={16} />
              <span>{t('English', 'العربية')}</span>
            </button>
          </div>

          {/* Mobile hamburger menu */}
          <button 
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2 text-slate-400 hover:text-white transition-colors"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Navigation Panel */}
            <AnimatePresence>
              {menuOpen && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="md:hidden border-b border-slate-900 bg-slate-950/95 backdrop-blur-lg overflow-hidden"
                >
                  <div className="px-6 py-6 flex flex-col gap-4 text-right">
                    <a 
                      href="#features" 
                      onClick={() => setMenuOpen(false)}
                      className="text-base font-bold text-slate-300 py-2 border-b border-slate-900/50 block"
                    >
                      {t('المميزات', 'Features')}
                    </a>
                    <a 
                      href="#workflow" 
                      onClick={() => setMenuOpen(false)}
                      className="text-base font-bold text-slate-300 py-2 border-b border-slate-900/50 block"
                    >
                      {t('دورة الطلب التفاعلية', 'Interactive Workflow')}
                    </a>
                    <a 
                      href="#offline" 
                      onClick={() => setMenuOpen(false)}
                      className="text-base font-bold text-slate-300 py-2 border-b border-slate-900/50 block"
                    >
                      {t('وضع الأوفلاين الذكي', 'Smart Offline Mode')}
                    </a>
                    <a 
                      href="#testimonials" 
                      onClick={() => setMenuOpen(false)}
                      className="text-base font-bold text-slate-300 py-2 block"
                    >
                      {t('آراء العملاء', 'Testimonials')}
                    </a>
                    <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-900">
                      <button 
                        onClick={() => { setMenuOpen(false); navigate('/login'); }}
                        className="border border-slate-800 text-slate-300 text-sm font-bold py-3 rounded-xl hover:text-white"
                      >
                        {t('تسجيل الدخول', 'Login')}
                      </button>
                      <button 
                        onClick={() => { setMenuOpen(false); setLang(lang === 'ar' ? 'en' : 'ar'); }}
                        className="landing-btn-primary text-white text-sm font-black py-3 flex items-center justify-center gap-2"
                      >
                        <Languages size={16} />
                        <span>{t('English', 'العربية')}</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
      </header>

      {/* RENDER ACTIVE SECTIONS DYNAMICALLY */}
      <div className="space-y-24 pb-24">
        {activeSections.map((sectionId) => {
          switch (sectionId) {
            case 'hero':
              return (
                <section key="hero" className="max-w-7xl mx-auto px-6 pt-16 md:pt-24 text-center relative z-10">
                  {/* Badges Slider Element */}
                  <div className="flex flex-wrap justify-center gap-3 mb-8">
                    {displayData.hero.badges?.map((badge, idx) => (
                      <span 
                        key={idx} 
                        className="bg-indigo-500/10 border border-indigo-500/20 px-4 py-1.5 rounded-full text-xs font-bold text-accent-gradient flex items-center gap-1.5 shadow-sm"
                      >
                        <Zap size={11} className="text-[#4361EE] animate-pulse" />
                        {badge}
                      </span>
                    ))}
                  </div>

                  {/* Headline */}
                  <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-sans font-black tracking-tight leading-[1.12] mb-6 max-w-4xl mx-auto text-gradient">
                    {displayData.hero.title}
                  </h1>

                  {/* Subtitle */}
                  <p className="text-slate-400 text-base sm:text-lg md:text-xl leading-relaxed max-w-3xl mx-auto mb-10">
                    {displayData.hero.subtitle}
                  </p>

                  {/* Actions */}
                  <div className="flex flex-col items-center justify-center gap-4 mb-16">
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full">
                      <button 
                        onClick={handleRealDemoLaunch}
                        disabled={isDemoLoading}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-base px-10 py-5 rounded-2xl w-full sm:w-auto flex items-center justify-center gap-3 shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-70"
                      >
                        {isDemoLoading ? (
                          <Loader2 className="animate-spin" />
                        ) : (
                          <>
                            <User size={20} />
                            <span>{t('سجل كمستخدم تجريبي', 'Register as Demo User')}</span>
                          </>
                        )}
                      </button>
                      
                      {displayData.hero.secondaryText && (
                        <button 
                          onClick={() => navigate(displayData.hero.secondaryUrl || '/login')}
                          className="bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800/80 font-bold text-base px-8 py-4.5 rounded-xl w-full sm:w-auto duration-200"
                        >
                          {displayData.hero.secondaryText}
                        </button>
                      )}
                    </div>
                    
                    {demoError && (
                      <p className="text-red-400 text-xs font-bold bg-red-500/10 px-4 py-2 rounded-lg border border-red-500/20">
                        {demoError}
                      </p>
                    )}
                  </div>

                  {/* HERO VIDEO / IMAGE fallback block */}
                  <div className="relative mt-8 max-w-5xl mx-auto landing-card p-2 sm:p-3 overflow-hidden group">
                    <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-slate-950 to-transparent z-10 pointer-events-none" />
                    
                    <div className="relative rounded-lg overflow-hidden bg-slate-900 aspect-video max-h-[520px]">
                      {displayData.hero.videoUrl ? (
                        <>
                          <video 
                            ref={videoRef}
                            src={displayData.hero.videoUrl} 
                            muted
                            loop
                            playsInline
                            className="w-full h-full object-cover rounded-lg"
                            poster={displayData.hero.imageUrl || undefined}
                          />
                          
                          {/* Custom Play overlay overlay */}
                          <div 
                            onClick={handleVideoPlay}
                            className={`absolute inset-0 bg-black/40 flex flex-col items-center justify-center cursor-pointer transition-opacity duration-300 z-20 ${
                              isVideoPlaying ? 'opacity-0 hover:opacity-100' : 'opacity-100'
                            }`}
                          >
                            <div className="bg-white/15 backdrop-blur-md rounded-full p-6 text-white border border-white/20 shadow-2xl hover:scale-110 active:scale-95 duration-200">
                              {isVideoPlaying ? (
                                <div className="flex items-center gap-2">
                                  <Volume2 size={32} className="animate-bounce" />
                                </div>
                              ) : (
                                <Play size={32} className={`${lang === 'ar' ? 'translate-x-[-2px]' : 'translate-x-[2px]'} fill-white`} />
                              )}
                            </div>
                            {!isVideoPlaying && (
                              <p className="text-white text-sm font-bold tracking-wider mt-4 pointer-events-none uppercase bg-slate-950/60 px-4 py-2 rounded-full">
                                {t('تشغيل العرض التوضيحي 🎥', 'Watch Demo 🎥')}
                              </p>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="relative w-full h-full">
                          <img 
                            src={displayData.hero.imageUrl || "https://images.unsplash.com/photo-1552566626-52f8b828add9?q=80&w=1200"} 
                            alt="Levora Platform Mockup" 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              );

            case 'features':
              if (!displayData.features?.enabled) return null;
              return (
                <section key="features" id="features" className="max-w-7xl mx-auto px-6 relative z-10 scroll-mt-20">
                  <div className="text-center mb-16">
                    <h2 className="text-3xl sm:text-4xl font-sans font-black text-gradient tracking-tight mb-4">
                      {t('ميزات تفوق التوقعات لنجاح مطعمك', 'Features Exceeding Expectations for Your Success')}
                    </h2>
                    <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto">
                      {t('ابتكرنا في ليفورا كافة الأدوات الممكنة لمساعدتك على إدارة مطعمك بأسهل ما يمكن، بمزامنة مستقرة تحميك عند انقطاع الإنترنت.', 'At Levora, we created all possible tools to help you manage your restaurant as easily as possible, with stable sync protecting you during internet outages.')}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                    {displayData.features.items?.map((feat, index) => {
                      const Icon = getIconComponent(feat.icon);
                      return (
                        <div 
                          key={feat.id || index}
                          className="landing-card p-6 sm:p-8 flex flex-col items-start text-right relative overflow-hidden group"
                        >
                          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 duration-300" />
                          <div className="mb-6 p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-[#4361EE] group-hover:scale-110 duration-300">
                            <Icon size={26} />
                          </div>
                          <h3 className="text-xl font-bold mb-3 font-sans group-hover:text-[#00D2FF] duration-200">
                            {feat.title}
                          </h3>
                          <p className="text-slate-400 text-sm leading-relaxed">
                            {feat.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );

            case 'workflow':
              if (!displayData.workflow?.enabled) return null;
              return (
                <section key="workflow" id="workflow" className="max-w-7xl mx-auto px-6 relative z-10 scroll-mt-20">
                  <div className="text-center mb-16">
                    <span className="text-xs font-black tracking-[0.2em] uppercase text-accent-gradient block mb-3">
                      {t('واحد للجميع وبثبات تام', 'One for All with Full Stability')}
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-sans font-black text-gradient tracking-tight mb-4">
                      {displayData.workflow.title}
                    </h2>
                    <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto">
                      {displayData.workflow.subtitle}
                    </p>
                  </div>

                  {/* STUNNING INTERACTIVE WORKFLOW LOOP */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                    
                    {/* Left Pane: Simple step navigation & descriptions */}
                    <div className="lg:col-span-5 flex flex-col gap-4">
                      {displayData.workflow.steps?.map((step, index) => {
                        const StepIcon = getIconComponent(step.icon);
                        const isActive = activeWorkflowIndex === index;
                        return (
                          <div 
                            key={step.id || index}
                            onClick={() => setActiveWorkflowIndex(index)}
                            className={`p-5 rounded-2xl border transition-all duration-300 cursor-pointer flex items-center gap-4 ${
                              isActive 
                                ? 'bg-slate-900 border-indigo-500/40 shadow-lg shadow-indigo-500/10' 
                                : 'bg-slate-950/50 border-slate-900 text-slate-400 hover:text-white hover:border-slate-800'
                            }`}
                          >
                            <div className={`p-3 rounded-xl border ${
                              isActive 
                                ? 'bg-indigo-500/10 border-indigo-500/30 text-[#4361EE]' 
                                : 'bg-slate-900 border-slate-800 text-slate-400'
                            }`}>
                              <StepIcon size={20} />
                            </div>
                            <div className="text-right flex-1">
                              <h4 className={`font-bold font-sans text-base transition-colors ${isActive ? 'text-white' : 'text-slate-300'}`}>
                                {step.title}
                              </h4>
                              <p className="text-xs text-slate-400 mt-1">
                                {step.subtitle}
                              </p>
                            </div>
                            <span className={`text-[10px] font-black tracking-widest px-2.5 py-1 rounded-full ${
                              isActive ? 'bg-indigo-500/20 text-[#4361EE]' : 'bg-slate-900 text-slate-500'
                            }`}>
                              {index + 1} / {displayData.workflow.steps.length}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Right Pane: GORGEOUS ANIMATED PIPELINE SYSTEM */}
                    <div className="lg:col-span-7 bg-slate-900/40 border border-slate-900 p-8 sm:p-12 rounded-[2rem] relative min-h-[480px] flex flex-col justify-between overflow-hidden">
                      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-[100px]" />
                      
                      {/* Interactive Visual Canvas Container */}
                      <div className="flex-1 flex flex-col items-center justify-center relative">
                        
                        {/* Dynamic connection pipeline flow indicator */}
                        <div className="absolute inset-y-0 w-1.5 bg-gradient-to-b from-[#7F00FF] via-[#4361EE] to-[#00D2FF] opacity-30 rounded-full" />
                        
                        {/* Active item pulse animation on pipeline track */}
                        <div 
                          className="absolute w-4 h-16 bg-gradient-to-b from-indigo-500 to-sky-400 blur-md rounded-full duration-500 transition-all shadow-glow"
                          style={{
                            top: `${(activeWorkflowIndex / (displayData.workflow.steps?.length || 1)) * 90}%`,
                          }}
                        />

                        {/* Pipeline nodes rendering */}
                        <div className="relative w-full flex flex-col gap-10 items-center">
                          {displayData.workflow.steps?.map((step, index) => {
                            const NdIcon = getIconComponent(step.icon);
                            const isActive = activeWorkflowIndex === index;
                            return (
                              <motion.div 
                                key={step.id || index}
                                animate={{ 
                                  scale: isActive ? 1.05 : 0.95,
                                  opacity: isActive ? 1 : 0.5 
                                }}
                                className={`flex items-center gap-6 w-full max-w-sm px-6 py-4 rounded-2xl border transition-all duration-300 z-10 ${
                                  isActive 
                                    ? 'bg-slate-950 border-[#4361EE]/40 shadow-2xl' 
                                    : 'bg-slate-900/50 border-transparent'
                                }`}
                              >
                                <div className={`p-3.5 rounded-xl ${
                                  isActive ? 'bg-gradient-to-tr from-[#7F00FF] to-[#00D2FF] text-white shadow-lg' : 'bg-slate-900 text-slate-500'
                                }`}>
                                  <NdIcon size={24} />
                                </div>
                                <div className="text-right flex-1">
                                  <span className={`text-[9px] font-black tracking-widest uppercase block ${
                                    isActive ? 'text-[#00D2FF]' : 'text-slate-500'
                                  }`}>
                                    {t('الخطوة', 'Step')} {index + 1}
                                  </span>
                                  <h5 className="font-black text-base text-white mt-0.5">
                                    {step.title}
                                  </h5>
                                  {isActive && (
                                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                                      {step.subtitle}
                                    </p>
                                  )}
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>

                      </div>

                    </div>

                  </div>
                </section>
              );

            case 'statistics':
              if (!displayData.statistics?.enabled) return null;
              return (
                <section key="statistics" className="max-w-7xl mx-auto px-6 relative z-10">
                  <div className="bg-slate-900/30 border border-slate-900 rounded-[2.5rem] p-6 sm:p-10 md:p-16 relative overflow-hidden text-center">
                    <div className="absolute top-0 left-0 w-80 h-80 bg-[#4361EE]/5 rounded-full blur-[120px]" />
                    
                    <h2 className="text-3xl font-sans font-black text-gradient mb-4">
                      {displayData.statistics.title}
                    </h2>
                    <p className="text-slate-400 text-sm sm:text-base max-w-2xl mx-auto mb-12">
                      {t('مؤشرات أداء مذهلة ومكاسب مضاعفة يحظى بها معسكر شركائنا في ليفورا يومياً.', 'Amazing performance indicators and doubled gains enjoyed by our partner camp at Levora daily.')}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
                      {displayData.statistics.items?.map((stat, index) => (
                        <div key={stat.id || index} className="p-4 relative">
                          <span className="text-3xl sm:text-4xl md:text-5xl font-black font-mono text-white block mb-2 tracking-tight">
                            {stat.value}
                          </span>
                          <span className="text-slate-400 text-xs sm:text-sm font-bold block">
                            {stat.label}
                          </span>
                          {stat.trend && (
                            <span className="inline-block bg-emerald-500/10 text-emerald-400 font-bold text-[10px] sm:text-xs px-2.5 py-1 rounded-full mt-2.5">
                              {stat.trend}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              );

            case 'offline':
              if (!displayData.offline?.enabled) return null;
              return (
                <section key="offline" id="offline" className="max-w-7xl mx-auto px-6 relative z-10 scroll-mt-20">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                    
                    {/* Left details */}
                    <div className="lg:col-span-5 text-right">
                      <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00D2FF] block mb-3">
                        {t('بنية تحتية مرنة ⚡', 'Flexible Infrastructure ⚡')}
                      </span>
                      <h2 className="text-3xl sm:text-4xl font-sans font-black text-gradient tracking-tight mb-6 leading-tight">
                        {displayData.offline.title}
                      </h2>
                      <p className="text-slate-400 text-base leading-relaxed mb-8">
                        {displayData.offline.subtitle}
                      </p>

                      <div className="space-y-4">
                        {displayData.offline.benefits?.map((benefit, idx) => (
                          <div key={idx} className="flex items-start gap-3">
                            <CheckCircle size={18} className="text-emerald-400 shrink-0 mt-1" />
                            <p className="text-slate-300 text-sm font-semibold leading-relaxed">{benefit}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Right comparisons */}
                    <div className="lg:col-span-7 space-y-6">
                      {displayData.offline.comparisonCards?.map((card, idx) => (
                        <div key={idx} className="landing-card p-8 flex flex-col gap-6 relative overflow-hidden">
                          <div className="flex justify-between items-center pb-4 border-b border-slate-900">
                            <h3 className="font-black text-lg text-white font-sans">{card.title}</h3>
                          </div>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                            <div className="p-4 rounded-xl bg-red-950/10 border border-red-500/10 text-right">
                              <span className="text-red-400 font-black text-[10px] tracking-wider uppercase block mb-2">
                                {t('الأنظمة الأخرى ❌', 'Other Systems ❌')}
                              </span>
                              <p className="text-slate-400 leading-relaxed text-xs">
                                {card.standardText}
                              </p>
                            </div>
                            
                            <div className="p-4 rounded-xl bg-[#4361EE]/10 border border-[#4361EE]/20 text-right">
                              <span className="text-[#00D2FF] font-black text-[10px] tracking-wider uppercase block mb-2">
                                {t('قوة ليفورا ✅', 'Levora Power ✅')}
                              </span>
                              <p className="text-slate-300 font-bold leading-relaxed text-xs">
                                {card.ordexaText}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                  </div>
                </section>
              );

            case 'testimonials':
              if (!displayData.testimonials?.enabled) return null;
              return (
                <section key="testimonials" id="testimonials" className="max-w-7xl mx-auto px-6 relative z-10 scroll-mt-20">
                  <div className="text-center mb-16">
                    <h2 className="text-3xl sm:text-4xl font-sans font-black text-gradient tracking-tight mb-4">
                      {displayData.testimonials.title}
                    </h2>
                    <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto">
                      {displayData.testimonials.subtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {displayData.testimonials.items?.map((test, index) => (
                      <div 
                        key={test.id || index}
                        className="landing-card p-8 flex flex-col justify-between relative overflow-hidden group"
                      >
                        <div className="absolute top-6 left-6 text-slate-850">
                          <Quote size={40} className="opacity-10 text-indigo-500" />
                        </div>

                        <div>
                          <p className="text-slate-300 italic leading-relaxed text-base mb-8 relative z-10">
                            " {test.content} "
                          </p>
                        </div>

                        <div className="flex items-center gap-4 pt-6 border-t border-slate-900/60">
                          <img 
                            src={test.avatarUrl} 
                            alt={test.name} 
                            className="w-12 h-12 rounded-full object-cover border-2 border-slate-800 shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <div className="text-right">
                            <h4 className="font-sans font-black text-white text-base leading-none mb-1">
                              {test.name}
                            </h4>
                            <span className="text-slate-400 text-xs font-semibold">
                              {test.role} • <span className="text-accent-gradient">{test.company}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );

            case 'cta':
              return (
                <section key="cta" className="max-w-7xl mx-auto px-6 relative z-10">
                  <div className="bg-gradient-to-r from-slate-950 via-[#121320] to-slate-950 border border-slate-900 rounded-[2rem] sm:rounded-[3rem] p-6 sm:p-12 md:p-20 relative overflow-hidden text-center">
                    
                    {/* Decorative glowing gradient blur */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#4361EE]/5 to-transparent blur-3xl pointer-events-none" />

                    <h2 className="text-3xl sm:text-4xl md:text-5xl font-sans font-black text-gradient leading-tight mb-6 max-w-3xl mx-auto">
                      {displayData.cta.title}
                    </h2>
                    
                    <p className="text-slate-400 text-sm sm:text-base md:text-lg max-w-2xl mx-auto mb-10 leading-relaxed">
                      {displayData.cta.description}
                    </p>

                    <div className="flex flex-col items-center gap-4">
                      <button 
                        onClick={handleRealDemoLaunch}
                        disabled={isDemoLoading}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-lg px-12 py-6 rounded-2xl flex items-center justify-center gap-3 shadow-2xl hover:scale-105 active:scale-95 transition-all disabled:opacity-70"
                      >
                        {isDemoLoading ? (
                          <Loader2 className="animate-spin" />
                        ) : (
                          <>
                            <User size={22} />
                            <span>{t('سجل كمستخدم تجريبي', 'Register as Demo User')}</span>
                          </>
                        )}
                      </button>
                      {demoError && (
                        <p className="text-red-400 text-xs font-bold bg-red-500/10 px-4 py-2 rounded-lg border border-red-500/20">
                          {demoError}
                        </p>
                      )}
                    </div>

                  </div>
                </section>
              );

            default:
              return null;
          }
        })}
      </div>

      {/* FOOTER */}
      <footer className="border-t border-slate-900 bg-slate-950 px-6 py-12 relative z-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
          
          <div className="flex items-center gap-2">
            <LevoraLogo size={36} showText={true} textColorClass="text-slate-400" lang={lang} />
          </div>

          <p className="text-slate-500 text-sm font-semibold tracking-wide">
            © {new Date().getFullYear()} Levora Arabia. {t('جميع الحقوق محفوظة.', 'All Rights Reserved.')} {t('تم التطوير بواسطة سعيد ابو زيد', 'Developed by Said Abu Zaid')}
          </p>

          <div className="flex items-center gap-6">
            <a href="#features" className="text-xs font-bold text-slate-500 hover:text-white transition-colors">{t('المميزات', 'Features')}</a>
            <a href="#workflow" className="text-xs font-bold text-slate-500 hover:text-white transition-colors">{t('دورة حياة الطلب', 'Order Lifecycle')}</a>
            <button 
              onClick={() => navigate('/management-login')}
              className="text-xs font-black text-[#4361EE] hover:text-[#00D2FF] transition-colors flex items-center gap-1.5"
            >
              <Settings size={12} className="animate-spin" style={{ animationDuration: '4s' }} />
              {t('لوحة الإدارة السوبر', 'Super Admin Panel')}
            </button>
          </div>

        </div>
      </footer>
    </div>
  );
}
