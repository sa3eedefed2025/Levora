import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, 
  doc, 
  getDoc, 
  setDoc,
  getDocs,
  addDoc,
  query,
  orderBy,
  limit,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { LandingWebsiteSettings, FeatureItem, TestimonialItem, WorkflowStep, StatItem, ComparisonCard } from '../../types/landing';
import { DEFAULT_WEBSITE_DATA } from '../../lib/defaultLandingData';
import LandingPage from '../public/Landing';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import { 
  Save, 
  Globe, 
  Eye, 
  CheckCircle, 
  Trash2, 
  Plus, 
  ArrowUp, 
  ArrowDown, 
  Laptop, 
  Smartphone as PhoneIcon, 
  Tablet as TabletIcon,
  Monitor,
  Settings, 
  Sliders, 
  Search, 
  FileText, 
  Palette, 
  Play, 
  Grid, 
  MessageSquare, 
  Zap, 
  Check, 
  ListOrdered,
  History,
  Info,
  X,
  Sparkles,
  Lock,
  Unlock,
  Copy,
  EyeOff,
  SlidersHorizontal,
  Type,
  Layout,
  Video,
  ExternalLink,
  ChevronRight,
  TrendingDown,
  BarChart3,
  RefreshCw,
  FileCode,
  ShieldAlert,
  UserCheck,
  Languages
} from 'lucide-react';

// Extended Section Type to support custom spacing and styling per section
interface CustomSectionStyle {
  paddingTop: string;
  paddingBottom: string;
  backgroundColor: string;
  textColor: string;
  gradientBackground: string;
  entryAnimation: string;
  hoverAnimation: string;
  contentWidth: string;
}

// Analytics Dummy Data
const MOCK_ANALYTICS = [
  { day: 'السبت', views: 2400, visitors: 1400, conversion: 2.1, clicks: 320 },
  { day: 'الأحد', views: 3200, visitors: 1900, conversion: 2.5, clicks: 450 },
  { day: 'الإثنين', views: 4100, visitors: 2600, conversion: 3.1, clicks: 580 },
  { day: 'الثلاثاء', views: 3800, visitors: 2200, conversion: 2.8, clicks: 520 },
  { day: 'الأربعاء', views: 5200, visitors: 3400, conversion: 3.6, clicks: 710 },
  { day: 'الخميس', views: 6800, visitors: 4500, conversion: 4.2, clicks: 920 },
  { day: 'الجمعة', views: 7400, visitors: 5100, conversion: 4.5, clicks: 1050 }
];

export default function WebsiteBuilder() {
  const navigate = useNavigate();
  // State variables for core drafts
  const [draft, setDraft] = useState<LandingWebsiteSettings>(DEFAULT_WEBSITE_DATA);
  const [published, setPublished] = useState<LandingWebsiteSettings | null>(null);
  const [activeTab, setActiveTab] = useState<string>('hero');
  const [viewportMode, setViewportMode] = useState<'desktop' | 'laptop' | 'notebook' | 'tablet' | 'mobile'>('laptop');
  const [previewLanguage, setPreviewLanguage] = useState<'ar' | 'en'>('ar');
  const [historyBackups, setHistoryBackups] = useState<{ id: string; timestamp: Date; data: LandingWebsiteSettings }[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  
  // Custom right-panel active tab (builder settings category)
  const [rightPanelTab, setRightPanelTab] = useState<'content' | 'properties' | 'animation' | 'video' | 'seo' | 'analytics' | 'theme'>('content');

  // AI assistant state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSelectedType, setAiSelectedType] = useState<'hero' | 'features' | 'cta' | 'faq'>('hero');
  const [aiSuccessMsg, setAiSuccessMsg] = useState<string | null>(null);

  // Theme Manager presets
  const [customThemes, setCustomThemes] = useState([
    { id: 'premium-dark', name: 'Premium Midnight', primary: '#7F00FF', secondary: '#00D2FF', start: '#120024', end: '#010f30', font: 'Cairo', radius: '1rem' },
    { id: 'modern-blue', name: 'Levora Royal Blue', primary: '#4361EE', secondary: '#7F00FF', start: '#7F00FF', end: '#00D2FF', font: 'Cairo', radius: '1.2rem' },
    { id: 'luxury-gold', name: 'Luxury Gold', primary: '#D4AF37', secondary: '#1A1A1A', start: '#1A1A1A', end: '#2D2D2D', font: 'Cairo', radius: '0.5rem' },
    { id: 'neon-tech', name: 'Neon Cyber', primary: '#00FF66', secondary: '#FF007F', start: '#09090E', end: '#141422', font: 'Cairo', radius: '0.2rem' },
    { id: 'minimal-white', name: 'Classic Slate', primary: '#1B1F3B', secondary: '#4A5568', start: '#F7FAFC', end: '#EDF2F7', font: 'Inter', radius: '0.75rem' }
  ]);
  const [currentThemeId, setCurrentThemeId] = useState('modern-blue');

  // Comparison overlay state (shows current draft vs published side-by-side)
  const [comparedSideBySide, setComparedSideBySide] = useState(false);

  // Locked/Unlocked sections tracker
  const [lockedSections, setLockedSections] = useState<Record<string, boolean>>({
    hero: false,
    features: false,
    workflow: false,
    statistics: false,
    offline: false,
    testimonials: false,
    cta: false
  });

  // Custom Styles variables cached per section
  const [sectionStyles, setSectionStyles] = useState<Record<string, CustomSectionStyle>>({
    hero: { paddingTop: '80px', paddingBottom: '80px', backgroundColor: '#020617', textColor: '#ffffff', gradientBackground: 'linear-gradient(to right, #0f172a, #020617)', entryAnimation: 'fade-up', hoverAnimation: 'lift', contentWidth: 'max-w-7xl' },
    features: { paddingTop: '96px', paddingBottom: '96px', backgroundColor: '#020617', textColor: '#ffffff', gradientBackground: 'transparent', entryAnimation: 'zoom-in', hoverAnimation: 'scale', contentWidth: 'max-w-7xl' },
    workflow: { paddingTop: '96px', paddingBottom: '96px', backgroundColor: '#090d1f', textColor: '#ffffff', gradientBackground: 'transparent', entryAnimation: 'slide-right', hoverAnimation: 'bounce', contentWidth: 'max-w-6xl' },
    statistics: { paddingTop: '80px', paddingBottom: '80px', backgroundColor: '#020617', textColor: '#ffffff', gradientBackground: 'transparent', entryAnimation: 'fade-up', hoverAnimation: 'tilt', contentWidth: 'max-w-7xl' },
    offline: { paddingTop: '96px', paddingBottom: '96px', backgroundColor: '#020617', textColor: '#ffffff', gradientBackground: 'transparent', entryAnimation: 'blur-reveal', hoverAnimation: 'lift', contentWidth: 'max-w-7xl' },
    testimonials: { paddingTop: '96px', paddingBottom: '96px', backgroundColor: '#0f172a', textColor: '#ffffff', gradientBackground: 'transparent', entryAnimation: 'fade-up', hoverAnimation: 'lift', contentWidth: 'max-w-7xl' },
    cta: { paddingTop: '80px', paddingBottom: '80px', backgroundColor: '#020617', textColor: '#ffffff', gradientBackground: 'linear-gradient(135deg, #7F00FF, #00D2FF)', entryAnimation: 'zoom-in', hoverAnimation: 'tilt', contentWidth: 'max-w-4xl' }
  });

  // Section Video settings extended
  const [videoConfig, setVideoConfig] = useState({
    videoType: 'mp4',
    youtubeId: 'dQw4w9WgXcQ',
    vimeoId: '',
    mp4Url: 'https://assets.mixkit.co/videos/preview/mixkit-kitchen-chef-preparing-a-fresh-vegetable-salad-40487-large.mp4',
    autoplay: true,
    mute: true,
    loop: true,
    overlayOpacity: 40,
    videoHeight: '450px',
    position: 'center'
  });

  // Section template collections to import inside left panel
  const heroTemplates = [
    { id: 'video-hero', name: 'Hero - فيديو سينمائي مدمج', desc: 'خلفية فيديو عالية الكفاءة مع عناوين براقة وأزرار شفافة دقيقة' },
    { id: 'gradient-hero', name: 'Hero - تدرج لوني فخم (Linear-style)', desc: 'شكل معاصر غامق بتدرج لوني واسع مع بطاقات ميزات منثورة برفق' },
    { id: 'split-hero', name: 'Hero - منقسم مع صورة جانبية', desc: 'نصف يركز على العناوين الدافئة والآخر على لقطة حية ممتازة لجهاز POS' }
  ];

  const featureTemplates = [
    { id: 'grid-features', name: 'Features - شبكة ثلاثية حديثة', desc: 'عرض الميزات في 3 أعمدة أنيقة مع تأثير تحليق (Hover Glow) رائع للغاية' },
    { id: 'timeline-features', name: 'Features - تخطيط دورة التدفق', desc: 'توضيح تدفق العمليات من الكاشير إلى المطبخ مع خط زمني منير' },
    { id: 'cards-features', name: 'Features - بطاقات زجاجية فاخرة', desc: 'خلفية بلورية (Glassmorphism) مع حدود نيون تبرز الهوية التقنية لمطعمك' }
  ];

  // Temp states for items list modals
  const [showFeatureModal, setShowFeatureModal] = useState(false);
  const [editingFeature, setEditingFeature] = useState<Partial<FeatureItem>>({ id: '', title: '', description: '', icon: 'Smartphone', order: 0 });
  const [showStepModal, setShowStepModal] = useState(false);
  const [editingStep, setEditingStep] = useState<Partial<WorkflowStep>>({ id: '', title: '', subtitle: '', icon: 'Users', order: 0 });
  const [showTestimonialModal, setShowTestimonialModal] = useState(false);
  const [editingTestimonial, setEditingTestimonial] = useState<Partial<TestimonialItem>>({ id: '', name: '', company: '', role: '', avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=150', content: '' });
  const [newBadgeText, setNewBadgeText] = useState('');
  const [newBenefitText, setNewBenefitText] = useState('');
  
  // New States for Statistics & Comparison elements
  const [showStatModal, setShowStatModal] = useState(false);
  const [editingStat, setEditingStat] = useState<Partial<StatItem>>({ id: '', label: '', value: '', trend: '' });
  const [showComparisonModal, setShowComparisonModal] = useState(false);
  const [editingComparison, setEditingComparison] = useState<Partial<ComparisonCard>>({ title: '', standardText: '', ordexaText: '' });

  // Fetch Firestore Draft, Published and historical backup timeline
  useEffect(() => {
    const fetchData = async () => {
      try {
        const draftDoc = await getDoc(doc(db, 'landing_settings', 'draft'));
        if (draftDoc.exists()) {
          setDraft(draftDoc.data() as LandingWebsiteSettings);
        } else {
          await setDoc(doc(db, 'landing_settings', 'draft'), DEFAULT_WEBSITE_DATA);
          setDraft(DEFAULT_WEBSITE_DATA);
        }

        const pubDoc = await getDoc(doc(db, 'landing_settings', 'published'));
        if (pubDoc.exists()) {
          setPublished(pubDoc.data() as LandingWebsiteSettings);
        }

        const histSnap = await getDocs(collection(db, 'landing_history'));
        const restoredBackups = histSnap.docs.map(dDoc => {
          const raw = dDoc.data();
          return {
            id: dDoc.id,
            timestamp: raw.createdAt?.toDate ? raw.createdAt.toDate() : new Date(),
            data: raw.data as LandingWebsiteSettings
          };
        }).sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        setHistoryBackups(restoredBackups);

      } catch (err) {
        console.error("Error loading builder database draft:", err);
      }
    };
    fetchData();
  }, []);

  const triggerNotification = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // Save Draft Settings
  const handleSaveDraft = async (updatedDraft = draft) => {
    setIsSaving(true);
    setStatusMessage("جاري الحفظ للتعديلات بالخادم...");
    try {
      await setDoc(doc(db, 'landing_settings', 'draft'), updatedDraft);
      setDraft(JSON.parse(JSON.stringify(updatedDraft)));
      triggerNotification("💾 تم حفظ تعديلات المسودة بنجاح!");
    } catch (err) {
      console.error(err);
      triggerNotification("❌ فشل حفظ المسودة");
    } finally {
      setIsSaving(false);
    }
  };

  // Publish to Live Website
  const handlePublishLive = async () => {
    setIsPublishing(true);
    setStatusMessage("جاري النشر وتوليد النسخة الاحتياطية...");
    try {
      await setDoc(doc(db, 'landing_settings', 'published'), draft);
      setPublished(JSON.parse(JSON.stringify(draft)));

      await addDoc(collection(db, 'landing_history'), {
        createdAt: serverTimestamp(),
        data: draft
      });

      const histSnap = await getDocs(collection(db, 'landing_history'));
      const restoredBackups = histSnap.docs.map(dDoc => {
        const raw = dDoc.data();
        return {
          id: dDoc.id,
          timestamp: raw.createdAt?.toDate ? raw.createdAt.toDate() : new Date(),
          data: raw.data as LandingWebsiteSettings
        };
      }).sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      setHistoryBackups(restoredBackups);

      triggerNotification("🚀 تم نشر موقعك الجديد بنجاح فوري للعامة!");
    } catch (err) {
      console.error(err);
      triggerNotification("❌ فشل النشر العام");
    } finally {
      setIsPublishing(false);
    }
  };

  // Restore history backup
  const handleRestoreVersion = (backupData: LandingWebsiteSettings) => {
    setDraft(JSON.parse(JSON.stringify(backupData)));
    handleSaveDraft(backupData);
    triggerNotification("⏪ تم استعادة النسخة القديمة وحفظها كالمسودة الحالية!");
  };

  const updateDraftSetting = (section: keyof LandingWebsiteSettings, key: string, value: any) => {
    const updated = { ...draft };
    if (typeof updated[section] === 'object') {
       (updated[section] as any)[key] = value;
    }
    setDraft(updated);
  };

  // Section Ordering and Navigation Helpers
  const moveSection = (index: number, direction: 'up' | 'down') => {
    const arr = [...draft.sectionsOrder];
    if (direction === 'up' && index > 0) {
      const temp = arr[index];
      arr[index] = arr[index - 1];
      arr[index - 1] = temp;
    } else if (direction === 'down' && index < arr.length - 1) {
      const temp = arr[index];
      arr[index] = arr[index + 1];
      arr[index + 1] = temp;
    }
    setDraft({ ...draft, sectionsOrder: arr });
  };

  const toggleSectionVisibility = (secId: string) => {
    const updatedVis = { ...draft.sectionVisibilities, [secId]: !draft.sectionVisibilities[secId] };
    setDraft({ ...draft, sectionVisibilities: updatedVis });
  };

  const duplicateSection = (secId: string) => {
    const arr = [...draft.sectionsOrder];
    const index = arr.indexOf(secId);
    if (index !== -1) {
      const newSecId = `${secId}_copy_${Date.now()}`;
      arr.splice(index + 1, 0, newSecId);
      const updatedVis = { ...draft.sectionVisibilities, [newSecId]: true };
      setDraft({
        ...draft,
        sectionsOrder: arr,
        sectionVisibilities: updatedVis
      });
      triggerNotification(`👥 تم تكرار القسم وإضافته تحت ${secId}`);
    }
  };

  const deleteSection = (secId: string) => {
    const arr = draft.sectionsOrder.filter(id => id !== secId);
    setDraft({ ...draft, sectionsOrder: arr });
    triggerNotification(`🗑️ تم إزالة القسم من مخطط الصفحة`);
  };

  const addNewSection = (type: string) => {
    const arr = [...draft.sectionsOrder];
    const newSecId = `${type}_${Date.now()}`;
    arr.push(newSecId);
    const updatedVis = { ...draft.sectionVisibilities, [newSecId]: true };
    setDraft({
      ...draft,
      sectionsOrder: arr,
      sectionVisibilities: updatedVis
    });
    setActiveTab(newSecId);
    triggerNotification(`✨ تم إضافة قسم الجديد [${type}] بنجاح`);
  };

  // Pre-built template apply helper
  const applyTemplate = (category: string, templateId: string) => {
    let updated = { ...draft };
    if (category === 'hero') {
      if (templateId === 'video-hero') {
        updated.hero.title = "دورة العمل الكاملة لمطعمك في شاشة سينمائية فائقة الذكاء";
        updated.hero.imageUrl = "";
        updated.hero.videoUrl = "https://assets.mixkit.co/videos/preview/mixkit-kitchen-chef-preparing-a-fresh-vegetable-salad-40487-large.mp4";
      } else if (templateId === 'gradient-hero') {
        updated.hero.title = "من نقرة الزبون إلى جرد المخازن السحابية لحظياً";
        updated.hero.imageUrl = "https://images.unsplash.com/photo-1552566626-52f8b828add9?q=80&w=1200&auto=format&fit=crop";
      } else {
        updated.hero.title = "نظام ليفورا POS الذكي - الكاشير الأسرع بلا منافسة";
      }
    } else if (category === 'features') {
      updated.features.items = [
        { id: 'feat_t1', icon: 'Smartphone', title: 'كاشير مدمج بالكامل', description: 'يتحمل ضغط الطلبات اللحظية مع طباعة وتكامل تام.', order: 0 },
        { id: 'feat_t2', icon: 'ChefHat', title: 'شاشات مطبخ تفاعلية', description: 'تساعد طهاتك على زيادة الإنتاج وتقليص أخطاء الطهي.', order: 1 }
      ];
    }
    setDraft(updated);
    triggerNotification(`💡 تم تطبيق قالب [${templateId}] على المسودة!`);
  };

  // Custom Theme Applicator
  const applyCustomThemePreset = (themeId: string) => {
    const theme = customThemes.find(t => t.id === themeId);
    if (!theme) return;
    setCurrentThemeId(themeId);
    setDraft({
      ...draft,
      appearance: {
        ...draft.appearance,
        primaryColor: theme.primary,
        secondaryColor: theme.secondary,
        gradientStart: theme.start,
        gradientEnd: theme.end,
        fontFamily: theme.font,
        borderRadius: theme.radius
      }
    });
    triggerNotification(`🎨 تم تفعيل مظهر [${theme.name}] بنجاح`);
  };

  // AI Content Generator integration with backend Server Endpoint
  const handleAIGeneration = async () => {
    if (!aiPrompt.trim()) {
      triggerNotification("⚠️ يرجى إدخال وصف مبسط للفكرة أولاً!");
      return;
    }
    setAiLoading(true);
    setAiSuccessMsg(null);
    try {
      const response = await fetch('/api/builder/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: aiPrompt,
          type: aiSelectedType,
          currentData: draft
        })
      });
      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.error || "Generation error");
      }

      // Update relevant section with generated bilingual texts
      let updatedDraft = { ...draft };
      if (aiSelectedType === 'hero') {
        updatedDraft.hero.title = resData.title_ar || updatedDraft.hero.title;
        updatedDraft.hero.subtitle = resData.subtitle_ar || updatedDraft.hero.subtitle;
        updatedDraft.hero.ctaText = resData.cta_ar || updatedDraft.hero.ctaText;
        updatedDraft.hero.secondaryText = resData.secondary_ar || updatedDraft.hero.secondaryText;
        if (resData.badges) updatedDraft.hero.badges = resData.badges;
      } else if (aiSelectedType === 'cta') {
        updatedDraft.cta.title = resData.title_ar || updatedDraft.cta.title;
        updatedDraft.cta.description = resData.description_ar || updatedDraft.cta.description;
        updatedDraft.cta.buttonText = resData.button_ar || updatedDraft.cta.buttonText;
      } else if (aiSelectedType === 'features' && resData.features) {
        updatedDraft.features.items = resData.features.map((f: any, i: number) => ({
          id: `feat_ai_${i}_${Date.now()}`,
          icon: f.icon || 'Smartphone',
          title: f.title_ar || f.title_en,
          description: f.desc_ar || f.desc_en,
          order: i
        }));
      }

      setDraft(updatedDraft);
      setAiSuccessMsg("✨ نجاح! تم ملء الخيارات المنتجة للتو داخل لوحة بناء وتعديل المسودة.");
      triggerNotification("🪄 تم التوليد الفوري للمحتوى بالذكاء الاصطناعي!");
    } catch (err: any) {
      console.error(err);
      triggerNotification(`❌ فشل التوليد: ${err.message}`);
    } finally {
      setAiLoading(false);
    }
  };

  // Lock toggler
  const toggleLock = (sec: string) => {
    setLockedSections({
      ...lockedSections,
      [sec]: !lockedSections[sec]
    });
    triggerNotification(lockedSections[sec] ? "🔓 تم فتح قفل التحرير" : "🔒 تم قفل القسم من التحرير العشوائي");
  };

  // Dynamic Spacing adjustments helper
  const handleSpacingChange = (sec: string, key: 'paddingTop' | 'paddingBottom' | 'contentWidth', val: string) => {
    const updated = { ...sectionStyles };
    if (updated[sec]) {
      updated[sec][key] = val;
      setSectionStyles(updated);
    }
  };

  // Badge list tools
  const addBadge = () => {
    if (!newBadgeText.trim()) return;
    const badges = [...(draft.hero.badges || [])];
    badges.push(newBadgeText.trim());
    updateDraftSetting('hero', 'badges', badges);
    setNewBadgeText('');
  };

  const removeBadge = (idx: number) => {
    const badges = (draft.hero.badges || []).filter((_, i) => i !== idx);
    updateDraftSetting('hero', 'badges', badges);
  };

  // Benefits list tools
  const addBenefit = () => {
    if (!newBenefitText.trim()) return;
    const benefits = [...(draft.offline.benefits || [])];
    benefits.push(newBenefitText.trim());
    updateDraftSetting('offline', 'benefits', benefits);
    setNewBenefitText('');
  };

  const removeBenefit = (idx: number) => {
    const benefits = (draft.offline.benefits || []).filter((_, i) => i !== idx);
    updateDraftSetting('offline', 'benefits', benefits);
  };

  // Modal actions (Features)
  const saveFeature = () => {
    const items = [...(draft.features.items || [])];
    if (editingFeature.id) {
      const idx = items.findIndex(f => f.id === editingFeature.id);
      if (idx !== -1) items[idx] = editingFeature as FeatureItem;
    } else {
      const newId = 'feat_' + Date.now();
      items.push({ ...editingFeature, id: newId, order: items.length } as FeatureItem);
    }
    setDraft({ ...draft, features: { ...draft.features, items } });
    setShowFeatureModal(false);
  };

  const deleteFeature = (fId: string) => {
    const items = (draft.features.items || []).filter(f => f.id !== fId);
    setDraft({ ...draft, features: { ...draft.features, items } });
  };

  // Step modal actions
  const saveStep = () => {
    const steps = [...(draft.workflow.steps || [])];
    if (editingStep.id) {
      const idx = steps.findIndex(s => s.id === editingStep.id);
      if (idx !== -1) steps[idx] = editingStep as WorkflowStep;
    } else {
      const newId = 'step_' + Date.now();
      steps.push({ ...editingStep, id: newId, order: steps.length } as WorkflowStep);
    }
    setDraft({ ...draft, workflow: { ...draft.workflow, steps } });
    setShowStepModal(false);
  };

  const deleteStep = (sId: string) => {
    const steps = (draft.workflow.steps || []).filter(s => s.id !== sId);
    setDraft({ ...draft, workflow: { ...draft.workflow, steps } });
  };

  // Testimonial modal actions
  const saveTestimonial = () => {
    const items = [...(draft.testimonials.items || [])];
    if (editingTestimonial.id) {
      const idx = items.findIndex(t => t.id === editingTestimonial.id);
      if (idx !== -1) items[idx] = editingTestimonial as TestimonialItem;
    } else {
      const newId = 'test_' + Date.now();
      items.push({ ...editingTestimonial, id: newId } as TestimonialItem);
    }
    setDraft({ ...draft, testimonials: { ...draft.testimonials, items } });
    setShowTestimonialModal(false);
  };

  const deleteTestimonial = (tId: string) => {
    const items = (draft.testimonials.items || []).filter(t => t.id !== tId);
    setDraft({ ...draft, testimonials: { ...draft.testimonials, items } });
  };

  // Helper functions for Statistics management
  const saveStat = () => {
    const items = [...(draft.statistics.items || [])];
    if (editingStat.id) {
      const idx = items.findIndex(s => s.id === editingStat.id);
      if (idx !== -1) items[idx] = editingStat as StatItem;
    } else {
      const newId = 'stat_' + Date.now();
      items.push({ ...editingStat, id: newId } as StatItem);
    }
    setDraft({ ...draft, statistics: { ...draft.statistics, items } });
    setShowStatModal(false);
  };

  const deleteStat = (sId: string) => {
    const items = (draft.statistics.items || []).filter(s => s.id !== sId);
    setDraft({ ...draft, statistics: { ...draft.statistics, items } });
  };

  const saveComparison = (initialTitle?: string) => {
    const cards = [...(draft.offline.comparisonCards || [])];
    const targetTitle = initialTitle || editingComparison.title;
    
    const idx = cards.findIndex(c => c.title === targetTitle);
    if (idx !== -1) {
      cards[idx] = editingComparison as ComparisonCard;
    } else {
      cards.push(editingComparison as ComparisonCard);
    }
    setDraft({ ...draft, offline: { ...draft.offline, comparisonCards: cards } });
    setShowComparisonModal(false);
  };

  const deleteComparison = (title: string) => {
    const cards = (draft.offline.comparisonCards || []).filter(c => c.title !== title);
    setDraft({ ...draft, offline: { ...draft.offline, comparisonCards: cards } });
  };

  // Get viewport class based on selection
  const getViewportWidthClass = () => {
    switch (viewportMode) {
      case 'desktop': return 'w-full max-w-[1920px]';
      case 'laptop': return 'w-full max-w-[1440px]';
      case 'notebook': return 'w-full max-w-[1366px]';
      case 'tablet': return 'w-full max-w-[768px]';
      case 'mobile': return 'w-full max-w-[390px]';
      default: return 'w-full';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 dark:bg-slate-950 font-sans flex flex-col relative text-right text-slate-100" dir="rtl" id="visual-builder-root">
      
      {/* Top Professional Header Bar */}
      <div className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 z-40 sticky top-0 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-500/10 rounded-2xl text-indigo-400 shrink-0 border border-indigo-500/20">
            <SlidersHorizontal size={22} className="animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs bg-indigo-500/20 text-indigo-300 font-extrabold px-2 py-0.5 rounded-full border border-indigo-500/30">V2.0 PRO</span>
              <h1 className="text-xl font-bold bg-gradient-to-l from-white via-slate-105 to-slate-400 bg-clip-text text-transparent">منشئ ومعدل موقع ليفورا المرئي الذكي 🖥️</h1>
            </div>
            <p className="text-xs text-slate-400 mt-1 font-medium">خطط ونظم الهوية البصرية، ولد المحتوى الذكي بالذكاء الاصطناعي واختبر الأجهزة لحظياً</p>
          </div>
        </div>

        {/* Global actions row */}
        <div className="flex items-center gap-2 shrink-0">
          <button 
            type="button"
            onClick={() => navigate('/admin/dashboard')}
            className="px-4 py-2.5 bg-slate-800 border border-slate-700 hover:border-slate-600 text-slate-100 rounded-xl hover:bg-slate-750 flex items-center gap-2 text-xs font-bold transition-all hover:text-white"
          >
            <ChevronRight size={15} />
            <span>العودة للوحة التحكم</span>
          </button>

          <button 
            type="button"
            onClick={() => handleSaveDraft()}
            disabled={isSaving}
            className="px-4 py-2.5 bg-slate-800 border border-slate-700 hover:border-slate-600 text-slate-250 rounded-xl hover:bg-slate-750 flex items-center gap-2 text-xs font-bold transition-all"
          >
            {isSaving ? <RefreshCw className="animate-spin text-indigo-400" size={15} /> : <Save size={15} />}
            <span>حفظ كمسودة</span>
          </button>

          <button 
            type="button"
            onClick={handlePublishLive}
            disabled={isPublishing}
            className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white rounded-xl flex items-center gap-2 text-xs font-bold transition-all shadow-lg shadow-indigo-600/20"
          >
            {isPublishing ? <RefreshCw className="animate-spin text-white" size={15} /> : <Globe size={15} />}
            <span>نشر الموقع العام</span>
          </button>

          <button
            type="button"
            onClick={() => setComparedSideBySide(!comparedSideBySide)}
            className={`px-3.5 py-2.5 rounded-xl border flex items-center gap-2 text-xs font-bold transition-all ${
              comparedSideBySide 
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' 
                : 'bg-slate-800/60 border-slate-700 text-slate-350 hover:bg-slate-800'
            }`}
          >
            <Eye size={15} />
            <span>{comparedSideBySide ? "إنهاء المقارنة" : "مقارنة المسودة بالمنشور"}</span>
          </button>
        </div>
      </div>

      {/* Main Workspace Layout inside 3-Panel system */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden min-h-[calc(100vh-80px)] lg:h-[calc(100vh-80px)]">
        
        {/* LEFT PANEL: Sections Navigator */}
        <div className="w-full lg:w-[360px] bg-slate-900 border-l border-slate-800 flex flex-col overflow-y-auto shrink-0 custom-scrollbar z-25 lg:h-full">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-400 tracking-wider flex items-center gap-2 uppercase">
              <Layout size={14} className="text-indigo-400" />
              مستعرض الأقسام والترتيب ({draft.sectionsOrder.length})
            </span>
            <span className="text-[10px] text-slate-500 font-mono">Framer Grid</span>
          </div>

          {/* DRAG-STYLE ORDERED LIST FOR SECTIONS */}
          <div className="p-3 space-y-2">
            {draft.sectionsOrder.map((section, index) => {
              const isLocked = lockedSections[section];
              const isVisible = draft.sectionVisibilities[section] !== false;
              const isActive = activeTab === section;

              return (
                <div 
                  key={section}
                  onClick={() => {
                    if (!isLocked) {
                      setActiveTab(section);
                    }
                  }}
                  className={`group relative p-3 rounded-2xl border transition-all duration-200 cursor-pointer ${
                    isActive 
                      ? 'bg-indigo-600/15 border-indigo-500 text-white shadow-md' 
                      : 'bg-slate-850/70 border-slate-800 text-slate-300 hover:bg-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="flex flex-col gap-1 items-center shrink-0">
                        <button 
                          disabled={index === 0} 
                          onClick={(e) => { e.stopPropagation(); moveSection(index, 'up'); }}
                          className="p-0.5 hover:bg-slate-700 rounded text-slate-500 hover:text-white disabled:opacity-20"
                        >
                          <ArrowUp size={11} />
                        </button>
                        <button 
                          disabled={index === draft.sectionsOrder.length - 1} 
                          onClick={(e) => { e.stopPropagation(); moveSection(index, 'down'); }}
                          className="p-0.5 hover:bg-slate-700 rounded text-slate-500 hover:text-white disabled:opacity-20"
                        >
                          <ArrowDown size={11} />
                        </button>
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-bold leading-none">{section.toUpperCase()}</p>
                          {isLocked && <Lock size={10} className="text-amber-400 inline" />}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-1">
                          {section === 'hero' ? 'البانر الترحيبي الرئيسي' : 
                           section === 'features' ? 'شبكة ميزات المطاعم' :
                           section === 'workflow' ? 'دورة حياة الطلبات' :
                           section === 'statistics' ? 'العدادات والأرقام الذكية' :
                           section === 'offline' ? 'دعم الأوفلاين الأسطوري' :
                           section === 'testimonials' ? 'توصيات وآراء الشركاء' :
                           section === 'cta' ? 'مربع الدعوة للتجربة' : 'قسم إضافي للهوية'}
                        </p>
                      </div>
                    </div>

                    {/* Section controllers */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); toggleLock(section); }}
                        className="p-1 hover:bg-slate-750 rounded text-slate-400 hover:text-amber-300"
                        title="قفل التحرير"
                      >
                        {isLocked ? <Lock size={12} /> : <Unlock size={12} />}
                      </button>

                      <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); toggleSectionVisibility(section); }}
                        className="p-1 hover:bg-slate-750 rounded text-slate-400 hover:text-white"
                        title={isVisible ? "إخفاء القسم" : "إظهار القسم"}
                      >
                        {isVisible ? <Eye size={12} /> : <EyeOff size={12} className="text-rose-400" />}
                      </button>

                      <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); duplicateSection(section); }}
                        className="p-1 hover:bg-slate-750 rounded text-slate-400 hover:text-indigo-400"
                        title="تكرار النسخة"
                      >
                        <Copy size={12} />
                      </button>

                      <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); deleteSection(section); }}
                        disabled={draft.sectionsOrder.length <= 2}
                        className="p-1 hover:bg-rose-950 rounded text-slate-500 hover:text-rose-400 disabled:opacity-30"
                        title="حذف كلي"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ADD NEW CUSTOM SECTION TRIGGER LIST */}
          <div className="p-4 border-t border-slate-800 bg-slate-900/60">
            <label className="text-xs font-bold text-slate-400 block mb-2">➕ إضافة قسم جديد إلى المخطط:</label>
            <div className="grid grid-cols-2 gap-1.5">
              {['hero', 'features', 'workflow', 'statistics', 'offline', 'testimonials', 'cta'].map(cat => (
                <button
                  key={cat}
                  onClick={() => addNewSection(cat)}
                  className="p-2 bg-slate-850 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 rounded-xl text-[10px] font-bold text-right flex items-center justify-between"
                >
                  <span>{cat.toUpperCase()}</span>
                  <Plus size={10} className="text-indigo-400" />
                </button>
              ))}
            </div>
          </div>

          {/* TEMPLATE LIBRARIES EXPANSION CONTAINER */}
          <div className="border-t border-slate-800 p-4 space-y-4">
            <div>
              <span className="text-[11px] font-extrabold text-indigo-300 uppercase tracking-widest flex items-center gap-1.5 block mb-3">
                <Sparkles size={11} />
                مكتبة القوالب الجاهزة
              </span>
              
              <div className="space-y-4">
                {/* Hero Templates */}
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400">قوالب البانر المطور (Hero):</p>
                  <div className="space-y-1.5">
                    {heroTemplates.map(tmp => (
                      <div 
                        key={tmp.id}
                        onClick={() => applyTemplate('hero', tmp.id)}
                        className="bg-slate-850 border border-slate-800 hover:border-indigo-500/40 p-2 rounded-xl text-right cursor-pointer group transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-white group-hover:text-indigo-300 transition-colors">{tmp.name}</span>
                          <span className="text-[8px] bg-slate-800 px-1 rounded text-slate-550 border border-slate-750">استيراد</span>
                        </div>
                        <p className="text-[8px] text-slate-500 mt-1 leading-relaxed">{tmp.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Features Templates */}
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400">قوالب الميزات والأدوات (Features):</p>
                  <div className="space-y-1.5">
                    {featureTemplates.map(tmp => (
                      <div 
                        key={tmp.id}
                        onClick={() => applyTemplate('features', tmp.id)}
                        className="bg-slate-850 border border-slate-800 hover:border-emerald-550/40 p-2 rounded-xl text-right cursor-pointer group transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-white group-hover:text-emerald-300 transition-colors">{tmp.name}</span>
                          <span className="text-[8px] bg-slate-800 px-1 rounded text-slate-550 border border-slate-750">استيراد</span>
                        </div>
                        <p className="text-[8px] text-slate-500 mt-1 leading-relaxed">{tmp.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CENTER PANEL: Interactive High-Fidelity Preview & Resize Sandbox */}
        <div className="flex-1 bg-slate-950 flex flex-col overflow-hidden relative">
          
          {/* Simulation Header Controls Bar */}
          <div className="bg-slate-900/80 border-b border-slate-800 px-6 py-3 flex flex-col md:flex-row items-center justify-between gap-3 z-30 shadow-md">
            
            {/* Viewport resizing tools */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-450 font-bold ml-2">دقة المعاينة والنوع:</span>
              <div className="bg-slate-850/80 p-0.5 rounded-xl border border-slate-850 flex gap-0.5">
                {[
                  { id: 'desktop', icon: Monitor, label: 'Desktop 1920px' },
                  { id: 'laptop', icon: Laptop, label: 'Laptop 1440px' },
                  { id: 'notebook', icon: Laptop, label: 'Slim 1366px' },
                  { id: 'tablet', icon: TabletIcon, label: 'IPad 768px' },
                  { id: 'mobile', icon: PhoneIcon, label: 'Mobile 390px' }
                ].map(opt => {
                  const Icon = opt.icon;
                  const isSel = viewportMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setViewportMode(opt.id as any)}
                      className={`p-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                        isSel 
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10' 
                          : 'text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                      title={opt.label}
                    >
                      <Icon size={14} />
                      <span className="hidden xl:inline text-[9px]">{opt.label.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Language switch button & Interactive guide info */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-950/40 border border-emerald-900/30 px-2.5 py-1 rounded-full shrink-0">
                <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-ping" />
                <span>المعاينة حية تتجاوب مع المدخلات لحظياً</span>
              </div>

              {/* Language Switch */}
              <div className="bg-slate-850 p-0.5 rounded-xl border border-slate-800 flex gap-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewLanguage('ar')}
                  className={`px-3 py-1 text-[10px] font-extrabold rounded-lg transition-all ${
                    previewLanguage === 'ar' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  العربية (RTL)
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLanguage('en')}
                  className={`px-3 py-1 text-[10px] font-extrabold rounded-lg transition-all ${
                    previewLanguage === 'en' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  English (LTR)
                </button>
              </div>
            </div>
          </div>

          {/* Sandbox Center Stage Canvas - Contains the resizable iframe or component view */}
          <div className="flex-1 overflow-auto p-8 flex justify-center items-start bg-slate-920 custom-scrollbar relative">
            
            <div 
              className={`transition-all duration-300 ${getViewportWidthClass()} h-full min-h-[750px] bg-slate-950 rounded-2xl border border-slate-800 shadow-2xl relative flex flex-col overflow-hidden`}
              style={{ maxHeight: viewportMode === 'mobile' ? '780px' : undefined }}
            >
              {/* Device Notch Simulator for Mobile Viewport */}
              {viewportMode === 'mobile' && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 h-5 w-36 bg-slate-900 border-b border-slate-850 rounded-b-xl z-50 flex items-center justify-center">
                  <div className="h-1.5 w-8 bg-slate-800 rounded-full" />
                </div>
              )}

              {/* LIVE SIMULATED HIGH-FIDELITY INTERACTIVE COMPONENT CANVAS */}
              <div 
                className="flex-1 overflow-y-auto custom-scrollbar pt-6"
                style={{ direction: previewLanguage === 'ar' ? 'rtl' : 'ltr' }}
              >
                
                {/* Visual Section: HERO BANNER (Inline double-click clickable selector) */}
                {draft.sectionsOrder.includes('hero') && draft.sectionVisibilities['hero'] !== false && (
                  <div 
                    onClick={() => setActiveTab('hero')}
                    style={{ 
                      paddingTop: sectionStyles.hero.paddingTop, 
                      paddingBottom: sectionStyles.hero.paddingBottom,
                      backgroundImage: sectionStyles.hero.gradientBackground !== 'transparent' ? sectionStyles.hero.gradientBackground : undefined,
                      backgroundColor: sectionStyles.hero.backgroundColor,
                      color: sectionStyles.hero.textColor
                    }}
                    className={`relative p-8 border-2 transition-all duration-300 group/v ${
                      activeTab === 'hero' ? 'border-indigo-500 bg-indigo-505/5' : 'border-transparent hover:border-indigo-600/40'
                    }`}
                  >
                    <div className="absolute top-1 right-2 opacity-0 group-hover/v:opacity-100 bg-indigo-600 text-white text-[9px] px-2 py-0.5 rounded-full z-10 transition-opacity">
                      قسم البانر (انقر للتعديل)
                    </div>

                    <div className={`${sectionStyles.hero.contentWidth} mx-auto text-center space-y-4`}>
                      {/* Badges preview */}
                      <div className="flex flex-wrap justify-center gap-2">
                        {draft.hero.badges?.map((bg, idx) => (
                          <span key={idx} className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[10px] px-3 py-1 rounded-full font-bold">
                            {bg}
                          </span>
                        ))}
                      </div>

                      <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight max-w-4xl mx-auto">
                        {draft.hero.title}
                      </h2>
                      
                      <p className="text-sm md:text-base text-slate-350 max-w-2xl mx-auto leading-relaxed">
                        {draft.hero.subtitle}
                      </p>

                      <div className="pt-4 flex flex-wrap justify-center gap-3">
                        <span className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-cyan-550 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-indigo-600/10">
                          {draft.hero.ctaText}
                        </span>
                        <span className="px-5 py-3 bg-slate-800 border border-slate-700 text-slate-300 font-extrabold text-xs  rounded-xl">
                          {draft.hero.secondaryText}
                        </span>
                      </div>

                      {/* Video configuration element inside hero preview */}
                      {draft.hero.videoUrl && (
                        <div className="mt-8 rounded-2xl overflow-hidden border border-slate-800 max-w-4xl mx-auto shadow-inner relative" style={{ height: videoConfig.videoHeight }}>
                          <div className="absolute inset-0 bg-slate-950/40 flex items-center justify-center">
                            <div className="p-4 bg-white/10 backdrop-blur-md rounded-full text-white cursor-pointer hover:scale-110 transition-transform">
                              <Play size={24} />
                            </div>
                          </div>
                          <video 
                            src={draft.hero.videoUrl} 
                            autoPlay={videoConfig.autoplay} 
                            muted={videoConfig.mute} 
                            loop={videoConfig.loop} 
                            className="w-full h-full object-cover" 
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Visual Section: FEATURES */}
                {draft.sectionsOrder.includes('features') && draft.sectionVisibilities['features'] !== false && (
                  <div 
                    onClick={() => setActiveTab('features')}
                    style={{ 
                      paddingTop: sectionStyles.features.paddingTop, 
                      paddingBottom: sectionStyles.features.paddingBottom,
                      backgroundColor: sectionStyles.features.backgroundColor,
                      color: sectionStyles.features.textColor
                    }}
                    className={`relative p-8 border-2 transition-all duration-300 group/v ${
                      activeTab === 'features' ? 'border-indigo-500 bg-indigo-505/5' : 'border-transparent hover:border-indigo-600/40'
                    }`}
                  >
                    <div className="absolute top-1 right-2 opacity-0 group-hover/v:opacity-100 bg-indigo-600 text-white text-[9px] px-2 py-0.5 rounded-full z-10 transition-opacity">
                      قسم الميزات (انقر للتعديل)
                    </div>

                    <div className={`${sectionStyles.features.contentWidth} mx-auto`}>
                      <div className="text-center mb-8 space-y-2">
                        <span className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-widest block">المزايا التنافسية</span>
                        <h3 className="text-2xl font-bold">باقات وحلول تفصيلية لكل أنواع المشاكل</h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {draft.features.items?.map((feat, i) => (
                          <div key={feat.id || i} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500/30 transition-all duration-200">
                            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl w-fit mb-4">
                              <Zap size={18} />
                            </div>
                            <h4 className="font-bold text-base text-white mb-2">{feat.title}</h4>
                            <p className="text-xs text-slate-400 leading-relaxed">{feat.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Visual Section: WORKFLOW FLOWCHART */}
                {draft.sectionsOrder.includes('workflow') && draft.sectionVisibilities['workflow'] !== false && (
                  <div 
                    onClick={() => setActiveTab('workflow')}
                    style={{ 
                      paddingTop: sectionStyles.workflow.paddingTop, 
                      paddingBottom: sectionStyles.workflow.paddingBottom,
                      backgroundColor: sectionStyles.workflow.backgroundColor,
                      color: sectionStyles.workflow.textColor
                    }}
                    className={`relative p-8 border-2 transition-all duration-300 group/v ${
                      activeTab === 'workflow' ? 'border-indigo-500 bg-indigo-505/5' : 'border-transparent hover:border-indigo-600/40'
                    }`}
                  >
                    <div className="absolute top-1 right-2 opacity-0 group-hover/v:opacity-100 bg-indigo-600 text-white text-[9px] px-2 py-0.5 rounded-full z-10 transition-opacity">
                      دورة حياة الطلب (انقر للتعديل)
                    </div>

                    <div className={`${sectionStyles.workflow.contentWidth} mx-auto text-center space-y-3`}>
                      <span className="text-[10px] text-indigo-400 font-extrabold uppercase block">{draft.workflow.subtitle}</span>
                      <h3 className="text-2xl font-bold text-center mb-8">{draft.workflow.title}</h3>

                      <div className="flex flex-wrap justify-center gap-4">
                        {draft.workflow.steps?.map((step, idx) => (
                          <div key={step.id || idx} className="flex items-center gap-2 group/s">
                            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl text-right max-w-xs hover:border-indigo-500/40 transition-colors">
                              <div className="flex items-center gap-2.5 mb-1.5">
                                <span className="text-[10px] bg-indigo-600 text-white h-5 w-5 rounded-full flex items-center justify-center font-bold">{idx + 1}</span>
                                <h4 className="font-bold text-xs text-white">{step.title}</h4>
                              </div>
                              <p className="text-[10px] text-slate-450">{step.subtitle}</p>
                            </div>
                            {idx < draft.workflow.steps.length - 1 && (
                              <ChevronRight className="text-slate-700 hidden lg:block" size={16} />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Visual Section: STATISTICS */}
                {draft.sectionsOrder.includes('statistics') && draft.sectionVisibilities['statistics'] !== false && (
                  <div 
                    onClick={() => setActiveTab('statistics')}
                    style={{ 
                      paddingTop: sectionStyles.statistics.paddingTop, 
                      paddingBottom: sectionStyles.statistics.paddingBottom,
                      backgroundColor: sectionStyles.statistics.backgroundColor,
                      color: sectionStyles.statistics.textColor
                    }}
                    className={`relative p-8 border-2 transition-all duration-300 group/v ${
                      activeTab === 'statistics' ? 'border-indigo-500 bg-indigo-505/5' : 'border-transparent hover:border-indigo-600/40'
                    }`}
                  >
                    <div className="absolute top-1 right-2 opacity-0 group-hover/v:opacity-100 bg-indigo-600 text-white text-[9px] px-2 py-0.5 rounded-full z-10 transition-opacity">
                      قسم الأرقام والعدادات (انقر للتعديل)
                    </div>

                    <div className={`${sectionStyles.statistics.contentWidth} mx-auto text-center`}>
                      <h3 className="text-lg font-bold text-slate-350 mb-8">{draft.statistics.title}</h3>
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                        {draft.statistics.items?.map((stat, i) => (
                          <div key={stat.id || i} className="p-4 bg-slate-900/60 border border-slate-850 rounded-2xl hover:border-slate-8 c-pointer">
                            <span className="text-2xl font-extrabold text-indigo-400 block tracking-tight">{stat.value}</span>
                            <span className="text-[10px] text-slate-400 block mt-1">{stat.label}</span>
                            {stat.trend && (
                              <span className="inline-block text-[9px] mt-1.5 px-2 py-0.5 bg-emerald-950 text-emerald-350 rounded-full">
                                {stat.trend}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Visual Section: OFFLINE SUPPORT */}
                {draft.sectionsOrder.includes('offline') && draft.sectionVisibilities['offline'] !== false && (
                  <div 
                    onClick={() => setActiveTab('offline')}
                    style={{ 
                      paddingTop: sectionStyles.offline.paddingTop, 
                      paddingBottom: sectionStyles.offline.paddingBottom,
                      backgroundColor: sectionStyles.offline.backgroundColor,
                      color: sectionStyles.offline.textColor
                    }}
                    className={`relative p-8 border-2 transition-all duration-300 group/v ${
                      activeTab === 'offline' ? 'border-indigo-500 bg-indigo-505/5' : 'border-transparent hover:border-indigo-600/40'
                    }`}
                  >
                    <div className="absolute top-1 right-2 opacity-0 group-hover/v:opacity-100 bg-indigo-600 text-white text-[9px] px-2 py-0.5 rounded-full z-10 transition-opacity">
                      عرض الأوفلاين والمقارنة (انقر للتعديل)
                    </div>

                    <div className={`${sectionStyles.offline.contentWidth} mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8`}>
                      <div className="space-y-4">
                        <span className="text-[10px] text-rose-450 font-extrabold uppercase">استقرار دائم بدون فواتير مهدرة</span>
                        <h3 className="text-xl font-bold">{draft.offline.title}</h3>
                        <p className="text-xs text-slate-400 leading-relaxed">{draft.offline.subtitle}</p>

                        <div className="space-y-2 mt-4">
                          {draft.offline.benefits?.map((ben, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-[11px] text-slate-300">
                              <CheckCircle className="text-emerald-450 shrink-0" size={14} />
                              <span>{ben}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-4">
                        {draft.offline.comparisonCards?.map((card, idx) => (
                          <div key={idx} className="p-4 bg-slate-900 border border-slate-800 rounded-2xl grid grid-cols-2 gap-4">
                            <div>
                              <span className="text-[10px] text-rose-400 font-bold block mb-1">الأنظمة التقليدية</span>
                              <p className="text-[10px] text-slate-450 leading-relaxed">{card.standardText}</p>
                            </div>
                            <div className="border-r border-slate-800 pr-4">
                              <span className="text-[10px] text-emerald-400 font-bold block mb-1">نظام ليفورا POS</span>
                              <p className="text-[10px] text-slate-200 leading-relaxed font-semibold">{card.ordexaText}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Visual Section: TESTIMONIALS */}
                {draft.sectionsOrder.includes('testimonials') && draft.sectionVisibilities['testimonials'] !== false && (
                  <div 
                    onClick={() => setActiveTab('testimonials')}
                    style={{ 
                      paddingTop: sectionStyles.testimonials.paddingTop, 
                      paddingBottom: sectionStyles.testimonials.paddingBottom,
                      backgroundColor: sectionStyles.testimonials.backgroundColor,
                      color: sectionStyles.testimonials.textColor
                    }}
                    className={`relative p-8 border-2 transition-all duration-300 group/v ${
                      activeTab === 'testimonials' ? 'border-indigo-500 bg-indigo-505/5' : 'border-transparent hover:border-indigo-600/40'
                    }`}
                  >
                    <div className="absolute top-1 right-2 opacity-0 group-hover/v:opacity-100 bg-indigo-600 text-white text-[9px] px-2 py-0.5 rounded-full z-10 transition-opacity">
                      توصيات الشركاء (انقر للتعديل)
                    </div>

                    <div className={`${sectionStyles.testimonials.contentWidth} mx-auto`}>
                      <div className="text-center mb-8 space-y-2">
                        <span className="text-[10px] text-indigo-400 font-extrabold uppercase">{draft.testimonials.subtitle}</span>
                        <h3 className="text-2xl font-bold">{draft.testimonials.title}</h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {draft.testimonials.items?.map((test, i) => (
                          <div key={test.id || i} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between">
                            <p className="text-xs text-slate-300 leading-relaxed italic mb-6">"{test.content}"</p>
                            <div className="flex items-center gap-2.5">
                              <img src={test.avatarUrl} alt={test.name} className="h-8 w-8 rounded-full object-cover" referrerPolicy="no-referrer" />
                              <div>
                                <h4 className="font-bold text-xs text-white leading-none">{test.name}</h4>
                                <span className="text-[9px] text-slate-450">{test.role} - {test.company}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Visual Section: CTA */}
                {draft.sectionsOrder.includes('cta') && draft.sectionVisibilities['cta'] !== false && (
                  <div 
                    onClick={() => setActiveTab('cta')}
                    style={{ 
                      paddingTop: sectionStyles.cta.paddingTop, 
                      paddingBottom: sectionStyles.cta.paddingBottom,
                      backgroundColor: sectionStyles.cta.backgroundColor,
                      color: sectionStyles.cta.textColor
                    }}
                    className={`relative p-8 border-2 transition-all duration-300 group/v ${
                      activeTab === 'cta' ? 'border-indigo-500 bg-indigo-505/5' : 'border-transparent hover:border-indigo-600/40'
                    }`}
                  >
                    <div className="absolute top-1 right-2 opacity-0 group-hover/v:opacity-100 bg-slate-900 text-white text-[9px] px-2 py-0.5 rounded-full z-10 transition-opacity">
                      دعوة للتسجيل النهائي (انقر للتعديل)
                    </div>

                    <div className={`${sectionStyles.cta.contentWidth} mx-auto text-center space-y-4`}>
                      <h3 className="text-2xl font-bold text-white tracking-tight">{draft.cta.title}</h3>
                      <p className="text-xs text-indigo-100 max-w-xl mx-auto leading-relaxed">{draft.cta.description}</p>
                      <span className="inline-block px-6 py-3 bg-white text-indigo-900 font-extrabold text-xs rounded-xl shadow-xl hover:scale-105 transition-transform cursor-pointer">
                        {draft.cta.buttonText}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Properties/Settings tab selection */}
        <div className="w-full lg:w-[420px] bg-slate-900 border-r border-slate-800 flex flex-col overflow-hidden lg:h-full shrink-0 z-20">
          
          {/* Tabs Menu in right panel */}
          <div className="grid grid-cols-4 bg-slate-950 p-1 border-b border-slate-800 text-[10px] font-bold text-center gap-0.5">
            <button
              onClick={() => setRightPanelTab('content')}
              className={`py-2 rounded-lg transition-colors ${rightPanelTab === 'content' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              المحتوى
            </button>
            <button
              onClick={() => setRightPanelTab('properties')}
              className={`py-2 rounded-lg transition-colors ${rightPanelTab === 'properties' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              الهوية والخطوط
            </button>
            <button
              onClick={() => setRightPanelTab('animation')}
              className={`py-2 rounded-lg transition-colors ${rightPanelTab === 'animation' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              الحركات
            </button>
            <button
              onClick={() => setRightPanelTab('seo')}
              className={`py-2 rounded-lg transition-colors ${rightPanelTab === 'seo' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              SEO / داتا
            </button>
          </div>

          <div className="grid grid-cols-3 bg-slate-950 p-1 border-b border-slate-800 text-[9px] font-bold text-center gap-0.5">
            <button
              onClick={() => setRightPanelTab('theme')}
              className={`py-1.5 rounded-lg transition-colors ${rightPanelTab === 'theme' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              مدير الثيمات
            </button>
            <button
              onClick={() => setRightPanelTab('video')}
              className={`py-1.5 rounded-lg transition-colors ${rightPanelTab === 'video' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              تكوين الفيديو
            </button>
            <button
              onClick={() => setRightPanelTab('analytics')}
              className={`py-1.5 rounded-lg transition-colors ${rightPanelTab === 'analytics' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              تحليلات حية
            </button>
          </div>

          {/* Properties body panels */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
            
            {/* SUB-PANEL: Content (Section specific) */}
            {rightPanelTab === 'content' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <span className="text-xs font-bold text-indigo-300">تعديل محتوى قسم: {activeTab.toUpperCase()}</span>
                  <div className="flex gap-1">
                    <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-white font-mono">BILINGUAL</span>
                  </div>
                </div>

                {/* Contextual Forms based on selected Active Section */}
                {activeTab === 'hero' && (
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">العنوان الرئيسي بالعربية:</label>
                      <textarea
                        rows={2}
                        value={draft.hero.title}
                        onChange={(e) => updateDraftSetting('hero', 'title', e.target.value)}
                        className="w-full text-xs p-3 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">العنوان الفرعي والوصفي بالعربية:</label>
                      <textarea
                        rows={3}
                        value={draft.hero.subtitle}
                        onChange={(e) => updateDraftSetting('hero', 'subtitle', e.target.value)}
                        className="w-full text-xs p-3 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-slate-400 font-bold block mb-1">نص الزر الأول:</label>
                        <input
                          type="text"
                          value={draft.hero.ctaText}
                          onChange={(e) => updateDraftSetting('hero', 'ctaText', e.target.value)}
                          className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-400 font-bold block mb-1">رابط الزر الأول:</label>
                        <input
                          type="text"
                          value={draft.hero.ctaUrl}
                          onChange={(e) => updateDraftSetting('hero', 'ctaUrl', e.target.value)}
                          className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-slate-400 font-bold block mb-1">نص الزر الثاني:</label>
                        <input
                          type="text"
                          value={draft.hero.secondaryText}
                          onChange={(e) => updateDraftSetting('hero', 'secondaryText', e.target.value)}
                          className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-400 font-bold block mb-1">رابط الزر الثاني:</label>
                        <input
                          type="text"
                          value={draft.hero.secondaryUrl}
                          onChange={(e) => updateDraftSetting('hero', 'secondaryUrl', e.target.value)}
                          className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">رابط خلفية الفيديو MP4:</label>
                      <input
                        type="text"
                        value={draft.hero.videoUrl}
                        onChange={(e) => updateDraftSetting('hero', 'videoUrl', e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none font-mono"
                        placeholder="أو اتركه فارغاً لعرض صورة البانر فقط"
                      />
                    </div>

                    {/* Manage Badges */}
                    <div className="space-y-2 border-t border-slate-800 pt-3">
                      <label className="text-xs text-slate-400 font-bold block">إدارة الشارات المضيئة (Badges):</label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          placeholder="شارة جديدة..."
                          value={newBadgeText}
                          onChange={(e) => setNewBadgeText(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && addBadge()}
                          className="flex-1 text-xs p-2 bg-slate-950 border border-slate-800 rounded-xl outline-none"
                        />
                        <button onClick={addBadge} className="px-3 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold">إضافة</button>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {draft.hero.badges?.map((bg, i) => (
                          <span key={i} className="bg-slate-850 text-slate-300 text-[10px] px-2.5 py-1 rounded-lg border border-slate-800 flex items-center gap-1.5">
                            <span>{bg}</span>
                            <X size={10} className="text-slate-500 hover:text-white cursor-pointer" onClick={() => removeBadge(i)} />
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'features' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-850">
                      <span className="text-xs font-bold text-slate-350">عناصر الميزات المضافة ({draft.features.items?.length})</span>
                      <button 
                        type="button" 
                        onClick={() => {
                          setEditingFeature({ id: '', title: '', description: '', icon: 'Smartphone', order: draft.features.items?.length || 0 });
                          setShowFeatureModal(true);
                        }} 
                        className="px-2.5 py-1 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 rounded-lg text-[10px] hover:bg-indigo-600/20 flex items-center gap-1 font-bold"
                      >
                        <Plus size={10} />
                        إضافة ميزة
                      </button>
                    </div>

                    <div className="space-y-2 max-h-80 overflow-y-auto custom-scrollbar pr-1">
                      {draft.features.items?.map((feat, i) => (
                        <div key={feat.id || i} className="p-3 bg-slate-950 rounded-xl border border-slate-850 flex items-center justify-between group">
                          <div>
                            <p className="text-xs font-bold text-white mb-1">{feat.title}</p>
                            <p className="text-[10px] text-slate-450 line-clamp-1">{feat.description}</p>
                          </div>
                          <div className="flex gap-1 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
                            <button 
                              onClick={() => {
                                setEditingFeature(feat);
                                setShowFeatureModal(true);
                              }}
                              className="p-1 hover:bg-slate-800 text-indigo-400 rounded"
                            >
                              <Settings size={12} />
                            </button>
                            <button 
                              onClick={() => deleteFeature(feat.id)}
                              className="p-1 hover:bg-slate-800 text-rose-450 rounded"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'workflow' && (
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">اسم القسم العام:</label>
                      <input
                        type="text"
                        value={draft.workflow.title}
                        onChange={(e) => updateDraftSetting('workflow', 'title', e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">الوصف الفرعي الأعلى:</label>
                      <input
                        type="text"
                        value={draft.workflow.subtitle}
                        onChange={(e) => updateDraftSetting('workflow', 'subtitle', e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                      />
                    </div>

                    <div className="border-t border-slate-800 pt-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-350">خطوات التدفق ({draft.workflow.steps?.length})</span>
                        <button 
                          onClick={() => {
                            setEditingStep({ id: '', title: '', subtitle: '', icon: 'Users', order: draft.workflow.steps?.length || 0 });
                            setShowStepModal(true);
                          }}
                          className="px-2 py-0.5 bg-emerald-600/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-[9px] hover:bg-emerald-600/20 flex items-center gap-1 font-bold"
                        >
                          <Plus size={9} />
                          خطوة جديدة
                        </button>
                      </div>

                      <div className="space-y-2">
                        {draft.workflow.steps?.map((step, idx) => (
                          <div key={step.id || idx} className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl flex items-center justify-between group">
                            <div>
                              <p className="text-[11px] font-bold text-white">{step.title}</p>
                              <p className="text-[9px] text-slate-450 line-clamp-1">{step.subtitle}</p>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <button 
                                onClick={() => {
                                  setEditingStep(step);
                                  setShowStepModal(true);
                                }}
                                className="p-1 hover:bg-slate-800 text-indigo-400 rounded"
                              >
                                <Settings size={11} />
                              </button>
                              <button 
                                onClick={() => deleteStep(step.id)}
                                className="p-1 hover:bg-slate-800 text-rose-450 rounded"
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'cta' && (
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">عنوان العرض الساخن (CTA):</label>
                      <input
                        type="text"
                        value={draft.cta.title}
                        onChange={(e) => updateDraftSetting('cta', 'title', e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">أبرز منافع وخصومات التسجيل:</label>
                      <textarea
                        rows={3}
                        value={draft.cta.description}
                        onChange={(e) => updateDraftSetting('cta', 'description', e.target.value)}
                        className="w-full text-xs p-3 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                      />
                    </div>
                    <div>
                    </div>
                  </div>
                )}

                {activeTab === 'statistics' && (
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">عنوان قسم الأرقام والعدادات:</label>
                      <input
                        type="text"
                        value={draft.statistics.title}
                        onChange={(e) => updateDraftSetting('statistics', 'title', e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none focus:border-indigo-500"
                      />
                    </div>
                    
                    <div className="border-t border-slate-800 pt-3 space-y-2 font-sans">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-350">العدادات والإحصائيات المضافة ({draft.statistics.items?.length})</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStat({ id: '', label: '', value: '', trend: '' });
                            setShowStatModal(true);
                          }}
                          className="px-2.5 py-1 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 rounded-lg text-[10px] hover:bg-indigo-600/20 flex items-center gap-1 font-bold"
                        >
                          <Plus size={10} />
                          إضافة إحصائية
                        </button>
                      </div>

                      <div className="space-y-2">
                        {draft.statistics.items?.map((stat, i) => (
                          <div key={stat.id || i} className="p-3 bg-slate-950 border border-slate-850 rounded-xl flex items-center justify-between group">
                            <div className="text-right">
                              <p className="text-xs font-extrabold text-indigo-400">{stat.value}</p>
                              <p className="text-[10px] text-slate-400">{stat.label} {stat.trend ? `(${stat.trend})` : ''}</p>
                            </div>
                            <div className="flex gap-1">
                              <button 
                                type="button"
                                onClick={() => {
                                  setEditingStat(stat);
                                  setShowStatModal(true);
                                }}
                                className="p-1 hover:bg-slate-800 text-indigo-400 rounded"
                              >
                                <Settings size={12} />
                              </button>
                              <button 
                                type="button"
                                onClick={() => deleteStat(stat.id)}
                                className="p-1 hover:bg-slate-800 text-rose-450 rounded"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'offline' && (
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">العنوان الرئيسي لقسم الأوفلاين:</label>
                      <input
                        type="text"
                        value={draft.offline.title}
                        onChange={(e) => updateDraftSetting('offline', 'title', e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">الوصف والتمهيد لخدمة الأوفلاين:</label>
                      <textarea
                        rows={3}
                        value={draft.offline.subtitle}
                        onChange={(e) => updateDraftSetting('offline', 'subtitle', e.target.value)}
                        className="w-full text-xs p-3 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none focus:border-indigo-500"
                      />
                    </div>

                    {/* Offline benefits list */}
                    <div className="border-t border-slate-800 pt-3 space-y-2">
                      <label className="text-xs text-slate-400 font-bold block">إدارة مزايا وقدرات الأوفلاين المتوفرة:</label>
                      <div className="flex gap-1.5 animate-none">
                        <input
                          type="text"
                          placeholder="ميزة أوفلاين جديدة..."
                          value={newBenefitText}
                          onChange={(e) => setNewBenefitText(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && addBenefit()}
                          className="flex-1 text-xs p-2 bg-slate-950 border border-slate-800 rounded-xl outline-none text-white focus:border-indigo-500"
                        />
                        <button type="button" onClick={addBenefit} className="px-3 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold shrink-0">إضافة</button>
                      </div>
                      <div className="space-y-1.5 mt-1">
                        {draft.offline.benefits?.map((ben, idx) => (
                          <div key={idx} className="bg-slate-950 text-slate-300 text-[10px] p-2 rounded-lg border border-slate-850 flex items-center justify-between">
                            <span className="line-clamp-2 pl-2 text-right">{ben}</span>
                            <X size={10} className="text-slate-500 hover:text-white cursor-pointer shrink-0" onClick={() => removeBenefit(idx)} />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Offline Comparison cards */}
                    <div className="border-t border-slate-800 pt-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-350">بطاقات المقارنة مع الأنظمة الأخرى ({draft.offline.comparisonCards?.length})</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingComparison({ title: '', standardText: '', ordexaText: '' });
                            setShowComparisonModal(true);
                          }}
                          className="px-2 py-0.5 bg-emerald-600/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-[9px] hover:bg-emerald-600/20 flex items-center gap-1 font-bold"
                        >
                          <Plus size={9} />
                          إضافة مقارنة
                        </button>
                      </div>

                      <div className="space-y-2">
                        {draft.offline.comparisonCards?.map((card, i) => (
                          <div key={i} className="p-3 bg-slate-950 border border-slate-850 rounded-xl flex items-center justify-between group">
                            <div className="flex-1 text-right">
                              <p className="text-xs font-bold text-white mb-1">{card.title || "عنوان المقارنة"}</p>
                              <div className="text-[9px] text-slate-450 grid grid-cols-2 gap-2 mt-0.5">
                                <span>التقليدي: {card.standardText}</span>
                                <span className="text-emerald-400">ليفورا: {card.ordexaText}</span>
                              </div>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <button 
                                type="button"
                                onClick={() => {
                                  setEditingComparison(card);
                                  setShowComparisonModal(true);
                                }}
                                className="p-1 hover:bg-slate-800 text-indigo-400 rounded"
                              >
                                <Settings size={11} />
                              </button>
                              <button 
                                type="button"
                                onClick={() => deleteComparison(card.title)}
                                className="p-1 hover:bg-slate-800 text-rose-450 rounded"
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'testimonials' && (
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">العنوان الرئيسي لقسم التوصيات:</label>
                      <input
                        type="text"
                        value={draft.testimonials.title}
                        onChange={(e) => updateDraftSetting('testimonials', 'title', e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">الوصف الفرعي لقسم شركاء النجاح:</label>
                      <textarea
                        rows={2}
                        value={draft.testimonials.subtitle}
                        onChange={(e) => updateDraftSetting('testimonials', 'subtitle', e.target.value)}
                        className="w-full text-xs p-3 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="border-t border-slate-800 pt-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-350">توصيات شركاء النجاح المضافة ({draft.testimonials.items?.length})</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTestimonial({ id: '', name: '', company: '', role: '', avatarUrl: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?q=80&w=150', content: '' });
                            setShowTestimonialModal(true);
                          }}
                          className="px-2.5 py-1 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 rounded-lg text-[10px] hover:bg-indigo-600/20 flex items-center gap-1 font-bold"
                        >
                          <Plus size={10} />
                          إضافة توصية
                        </button>
                      </div>

                      <div className="space-y-2">
                        {draft.testimonials.items?.map((test, i) => (
                          <div key={test.id || i} className="p-3 bg-slate-950 border border-slate-850 rounded-xl flex items-center justify-between group">
                            <div className="flex items-center gap-2">
                              <img src={test.avatarUrl} alt={test.name} className="h-7 w-7 rounded-full object-cover shrink-0" referrerPolicy="no-referrer" />
                              <div className="text-right">
                                <p className="text-xs font-bold text-white mb-0.5 leading-none">{test.name}</p>
                                <p className="text-[9px] text-slate-450 leading-none">{test.role} - {test.company}</p>
                              </div>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <button 
                                type="button"
                                onClick={() => {
                                  setEditingTestimonial(test);
                                  setShowTestimonialModal(true);
                                }}
                                className="p-1 hover:bg-slate-800 text-indigo-400 rounded"
                              >
                                <Settings size={11} />
                              </button>
                              <button 
                                type="button"
                                onClick={() => deleteTestimonial(test.id)}
                                className="p-1 hover:bg-slate-800 text-rose-450 rounded"
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* GENERAL AI MAGIC CONTENT WRITER */}
                <div className="border border-indigo-500/20 bg-indigo-950/20 p-4 rounded-2xl relative space-y-3 mt-6">
                  <div className="flex items-center gap-2">
                    <Sparkles className="text-indigo-400 animate-pulse" size={17} />
                    <span className="text-xs font-bold text-indigo-300">مساعد ليفورا لتوليد النصوص (بذكاء Gemini)</span>
                  </div>
                  
                  <p className="text-[10px] text-indigo-200/80 leading-relaxed">اكتب موجزًا لميزات مطعمك أو شعاراتك وسيقوم المولد بصياغتها بذكاء وملء الفراغات باللغتين العربية والإنجليزية تلقائياً!</p>

                  <div className="space-y-2 mt-2">
                    <div className="flex gap-1.55 select-none">
                      {['hero', 'features', 'cta'].map(type => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setAiSelectedType(type as any)}
                          className={`px-2 py-1 text-[9px] font-bold rounded-md transition-colors ${
                            aiSelectedType === type ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-450 hover:text-white'
                          }`}
                        >
                          {type.toUpperCase()}
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={2}
                      placeholder="مثال: برجر لذيذ تشيله بالطلب ويحصل على خصم ٢٠% لكل المشترين اللحظيين..."
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      className="w-full text-xs p-2 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:border-indigo-500 outline-none"
                    />

                    <button
                      type="button"
                      onClick={handleAIGeneration}
                      disabled={aiLoading}
                      className="w-full py-2 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-inner"
                    >
                      {aiLoading ? <RefreshCw className="animate-spin" size={13} /> : <Sparkles size={13} />}
                      <span>توليد المحتوى وزرعه فوراً</span>
                    </button>

                    {aiSuccessMsg && (
                      <p className="text-[9px] text-emerald-400 font-medium leading-normal mt-1 flex items-center gap-1">
                        <Check size={11} />
                        {aiSuccessMsg}
                      </p>
                    )}
                  </div>
                </div>

                {/* VERSION COMPARISON LOG */}
                <div className="pt-4 border-t border-slate-800">
                  <span className="text-xs font-bold text-slate-400 block mb-2">سجل النسخ ومحطات الأرشفة:</span>
                  <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                    {historyBackups.map(bak => (
                      <div 
                        key={bak.id}
                        className="p-2 bg-slate-950 rounded-lg text-right text-[10px] border border-slate-850 hover:border-slate-800 flex items-center justify-between group"
                      >
                        <div>
                          <p className="text-white font-bold leading-none mb-1">
                            {bak.timestamp.toLocaleDateString('ar-EG', { dateStyle: 'medium' })}
                          </p>
                          <p className="text-[8px] text-slate-500 tracking-wider font-mono uppercase">Snap: {bak.id.substring(0, 8)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRestoreVersion(bak.data)}
                          className="px-2 py-1 bg-slate-800 hover:bg-emerald-950 hover:text-emerald-300 text-[9px] font-bold rounded-md leading-none select-none transition-colors"
                        >
                          استعادة
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* SUB-PANEL: Properties (Typography, Colors, Spacing) */}
            {rightPanelTab === 'properties' && (
              <div className="space-y-5">
                <p className="text-xs font-bold text-indigo-300 pb-2 border-b border-slate-800 flex items-center gap-2">
                  <Palette size={14} />
                  تخصيص الهوية والخطوط (Properties Panel)
                </p>

                {/* Typography presets */}
                <div className="space-y-2">
                  <label className="text-xs text-slate-400 font-bold block">عائلة الخط المطبوع (Typography):</label>
                  <select
                    value={draft.appearance.fontFamily}
                    onChange={(e) => updateDraftSetting('appearance', 'fontFamily', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                  >
                    <option value="Cairo">Cairo (خط هندسي دافئ ممتاز للعناوين)</option>
                    <option value="Tajawal">Tajawal (خط قرآني تقليدي ناعم وقاريء ثقة)</option>
                    <option value="Inter">Inter (Swiss Neutral Modern for Tech Layouts)</option>
                    <option value="JetBrains Mono">JetBrains Mono (Technical / Mono System)</option>
                  </select>
                </div>

                {/* Borders radiuses */}
                <div className="space-y-2">
                  <label className="text-xs text-slate-400 font-bold block">انحناء حواف الأزرار والبطاقات (Border Radius):</label>
                  <select
                    value={draft.appearance.borderRadius}
                    onChange={(e) => updateDraftSetting('appearance', 'borderRadius', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                  >
                    <option value="0px">حواف مربعة حادة (بروتاليست / Brutalist)</option>
                    <option value="0.375rem">انحناء دقيق (Framer Core)</option>
                    <option value="0.75rem">انحناء معتدل (Modern UX)</option>
                    <option value="1rem">انحناء ليفورا الفاخر (Super Curved 16px)</option>
                    <option value="2rem">أشكال كبسولية ناعمة للغاية</option>
                  </select>
                </div>

                {/* Section Specific Padding & Width controls */}
                <div className="space-y-4 border-t border-slate-800 pt-3">
                  <p className="text-xs font-bold text-slate-350">أبعاد وفضول تباعد الأقسام (Spacing Scale):</p>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">التباعد طولي لبانر الترحيب (Hero Padding):</label>
                      <div className="flex gap-2">
                        <select
                          value={sectionStyles.hero.paddingTop}
                          onChange={(e) => handleSpacingChange('hero', 'paddingTop', e.target.value)}
                          className="flex-1 text-xs p-2 bg-slate-100 dark:bg-slate-950 border border-slate-800 rounded-xl text-white"
                        >
                          <option value="40px">ضيق (40px)</option>
                          <option value="80px">قياسي (80px)</option>
                          <option value="120px">واسع (120px)</option>
                        </select>
                        <select
                          value={sectionStyles.hero.contentWidth}
                          onChange={(e) => handleSpacingChange('hero', 'contentWidth', e.target.value)}
                          className="flex-1 text-xs p-2 bg-slate-100 dark:bg-slate-950 border border-slate-800 rounded-xl text-white"
                        >
                          <option value="max-w-4xl">محتوى ضيق</option>
                          <option value="max-w-6xl">محتوى عريض</option>
                          <option value="max-w-7xl">شاشة كاملة</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">التباعد طولي لشبكة الميزات (Features Spacing):</label>
                      <div className="flex gap-2">
                        <select
                          value={sectionStyles.features.paddingTop}
                          onChange={(e) => handleSpacingChange('features', 'paddingTop', e.target.value)}
                          className="flex-1 text-xs p-2 bg-slate-100 dark:bg-slate-950 border border-slate-800 rounded-xl text-white"
                        >
                          <option value="48px">تباعد صغير</option>
                          <option value="96px">تباعد قياسي</option>
                          <option value="144px">تباعد رويال واسع</option>
                        </select>
                        <select
                          value={sectionStyles.features.contentWidth}
                          onChange={(e) => handleSpacingChange('features', 'contentWidth', e.target.value)}
                          className="flex-1 text-xs p-2 bg-slate-100 dark:bg-slate-950 border border-slate-800 rounded-xl text-white"
                        >
                          <option value="max-w-5xl">محتوى 1000px</option>
                          <option value="max-w-7xl">محتوى 1280px</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Color Spectrum inputs */}
                <div className="space-y-3 border-t border-slate-800 pt-3">
                  <p className="text-xs font-bold text-slate-350">نظام لوحة الألوان الموحد (Color Spectrum):</p>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-450 block mb-1">اللون الأساسي للعلامة:</label>
                      <div className="flex gap-1.5 items-center">
                        <input
                          type="color"
                          value={draft.appearance.primaryColor}
                          onChange={(e) => updateDraftSetting('appearance', 'primaryColor', e.target.value)}
                          className="h-8 w-8 rounded-lg cursor-pointer bg-transparent border-none outline-none shrink-0"
                        />
                        <input
                          type="text"
                          value={draft.appearance.primaryColor}
                          onChange={(e) => updateDraftSetting('appearance', 'primaryColor', e.target.value)}
                          className="w-full text-[10px] p-2 bg-slate-950 border border-slate-850 rounded-xl text-white font-mono uppercase"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-450 block mb-1">اللون الثانوي التميزي:</label>
                      <div className="flex gap-1.5 items-center">
                        <input
                          type="color"
                          value={draft.appearance.secondaryColor}
                          onChange={(e) => updateDraftSetting('appearance', 'secondaryColor', e.target.value)}
                          className="h-8 w-8 rounded-lg cursor-pointer bg-transparent border-none outline-none shrink-0"
                        />
                        <input
                          type="text"
                          value={draft.appearance.secondaryColor}
                          onChange={(e) => updateDraftSetting('appearance', 'secondaryColor', e.target.value)}
                          className="w-full text-[10px] p-2 bg-slate-950 border border-slate-850 rounded-xl text-white font-mono uppercase"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-450 block mb-1">منحنى تدرج البداية (Start):</label>
                      <input
                        type="text"
                        value={draft.appearance.gradientStart}
                        onChange={(e) => updateDraftSetting('appearance', 'gradientStart', e.target.value)}
                        className="w-full text-[10px] p-2 bg-slate-950 border border-slate-850 rounded-xl text-white font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-450 block mb-1">منحنى تدرج النهاية (End):</label>
                      <input
                        type="text"
                        value={draft.appearance.gradientEnd}
                        onChange={(e) => updateDraftSetting('appearance', 'gradientEnd', e.target.value)}
                        className="w-full text-[10px] p-2 bg-slate-950 border border-slate-850 rounded-xl text-white font-mono uppercase"
                      />
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* SUB-PANEL: Theme Presets Manager */}
            {rightPanelTab === 'theme' && (
              <div className="space-y-4">
                <p className="text-xs font-bold text-indigo-300 pb-2 border-b border-slate-800 flex items-center gap-2">
                  <Palette size={14} />
                  إدارة المظهر والقوالب الكاملة (Themes Manager)
                </p>

                <p className="text-[10px] text-slate-400 leading-normal">تأثير القوالب المظهرية يعمل على تغيير الألوان وتخطيطات الأزرار والحدود وحواف الموقع بالكامل ليتناسب مع شخصية زبائن مطعمك:</p>

                <div className="space-y-2">
                  {customThemes.map(th => {
                    const isSel = currentThemeId === th.id;
                    return (
                      <div
                        key={th.id}
                        onClick={() => applyCustomThemePreset(th.id)}
                        className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                          isSel 
                            ? 'bg-indigo-600/15 border-indigo-500 text-white' 
                            : 'bg-slate-950 border-slate-850 hover:bg-slate-800 text-slate-350'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold">{th.name}</span>
                          <span className="text-[8px] bg-slate-800 px-2 py-0.5 rounded border border-slate-750 font-mono text-slate-400">
                            {th.font}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="h-3 w-8 rounded" style={{ backgroundColor: th.primary }} />
                          <span className="h-3 w-8 rounded" style={{ backgroundColor: th.secondary }} />
                          <span className="h-3 w-16 rounded opacity-80" style={{ background: `linear-gradient(to right, ${th.start}, ${th.end})` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SUB-PANEL: Animation Setup */}
            {rightPanelTab === 'animation' && (
              <div className="space-y-4">
                <p className="text-xs font-bold text-indigo-300 pb-2 border-b border-slate-800 flex items-center gap-2">
                  <Sparkles size={14} />
                  مسرعات الحركة البصرية (Micro Animations)
                </p>

                <div>
                  <label className="text-xs text-slate-400 font-bold block mb-1">حالة الحركات لزوار الموقع:</label>
                  <label className="flex items-center gap-2 text-xs text-slate-300 mt-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={draft.appearance.animationsEnabled !== false}
                      onChange={(e) => updateDraftSetting('appearance', 'animationsEnabled', e.target.checked)}
                      className="h-4 w-4 rounded bg-slate-950 border-slate-800 text-indigo-600"
                    />
                    <span>تضمين حركات استثنائية لحظة عبور الصفحة (Smooth transitions)</span>
                  </label>
                </div>

                <div className="space-y-3.5 border-t border-slate-800 pt-4">
                  <p className="text-[10px] font-bold text-slate-450">مؤثرات الدخول الحركي (Entering Transition presets):</p>
                  
                  {['hero', 'features', 'workflow', 'cta'].map(sec => (
                    <div key={sec} className="flex items-center justify-between gap-4 text-xs">
                      <span className="font-mono text-[10px] text-slate-400 uppercase">{sec}:</span>
                      <select
                        value={sectionStyles[sec]?.entryAnimation || 'fade-up'}
                        onChange={(e) => {
                          const updated = { ...sectionStyles };
                          if (updated[sec]) {
                            updated[sec].entryAnimation = e.target.value;
                            setSectionStyles(updated);
                          }
                        }}
                        className="p-1.5 bg-slate-1050 border border-slate-800 rounded-lg text-[10px] text-white"
                      >
                        <option value="fade-up">تحليق للأعلى (Fade Up)</option>
                        <option value="slide-right">انزلاق سلس لليمين</option>
                        <option value="zoom-in">تكبير فائق السرعة</option>
                        <option value="blur-reveal">توهج ضبابي مجهري</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SUB-PANEL: Custom Video configuration */}
            {rightPanelTab === 'video' && (
              <div className="space-y-4">
                <p className="text-xs font-bold text-indigo-300 pb-2 border-b border-slate-800 flex items-center gap-2">
                  <Video size={14} />
                  تخصيص الفيديوهات والأفلام الترويجية
                </p>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-slate-400 font-bold block mb-1">مصدر تشغيل الفيديو:</label>
                    <select
                      value={videoConfig.videoType}
                      onChange={(e) => setVideoConfig({ ...videoConfig, videoType: e.target.value })}
                      className="w-full text-xs p-2.5 bg-slate-1010 border border-slate-800 rounded-xl text-white outline-none"
                    >
                      <option value="mp4">رابط مباشر لملف MP4 السحابي</option>
                      <option value="youtube">مقطع ترويجي عبر منصة YouTube</option>
                      <option value="vimeo">مقطع سينمائي عبر منصة Vimeo</option>
                    </select>
                  </div>

                  {videoConfig.videoType === 'mp4' && (
                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">رابط مباشر للفيديو (MP4 Url):</label>
                      <input
                        type="text"
                        value={videoConfig.mp4Url}
                        onChange={(e) => setVideoConfig({ ...videoConfig, mp4Url: e.target.value })}
                        className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none font-mono"
                      />
                    </div>
                  )}

                  {videoConfig.videoType === 'youtube' && (
                    <div>
                      <label className="text-xs text-slate-400 font-bold block mb-1">معرّف المقطع YouTube Video ID:</label>
                      <input
                        type="text"
                        value={videoConfig.youtubeId}
                        onChange={(e) => setVideoConfig({ ...videoConfig, youtubeId: e.target.value })}
                        className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none font-mono"
                      />
                    </div>
                  )}

                  <div className="border-t border-slate-805 pt-2.5 grid grid-cols-2 gap-2">
                    <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
                      <input
                        type="checkbox"
                        checked={videoConfig.autoplay}
                        onChange={(e) => setVideoConfig({ ...videoConfig, autoplay: e.target.checked })}
                        className="h-3 w-3 bg-slate-950 border-slate-800 rounded"
                      />
                      <span>تشغيل تلقائي (Autoplay)</span>
                    </label>

                    <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
                      <input
                        type="checkbox"
                        checked={videoConfig.mute}
                        onChange={(e) => setVideoConfig({ ...videoConfig, mute: e.target.checked })}
                        className="h-3 w-3 bg-slate-950 border-slate-800 rounded"
                      />
                      <span>كتم الصوت (Muted)</span>
                    </label>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 block mb-1">شفافية الغطاء الداكن لتسهيل قراءة العناوين: ({videoConfig.overlayOpacity}%)</label>
                    <input
                      type="range"
                      min="0"
                      max="90"
                      value={videoConfig.overlayOpacity}
                      onChange={(e) => setVideoConfig({ ...videoConfig, overlayOpacity: parseInt(e.target.value) })}
                      className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer text-indigo-600"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SUB-PANEL: SEO / Data configuration */}
            {rightPanelTab === 'seo' && (
              <div className="space-y-4">
                <p className="text-xs font-bold text-indigo-300 pb-2 border-b border-slate-800 flex items-center gap-2">
                  <Globe size={14} />
                  مستشار التهيئة لمحركات البحث (SEO Panel & Data)
                </p>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-slate-400 font-bold block mb-1">عنوان الصفحة الرئيسي (Meta Title):</label>
                    <input
                      type="text"
                      value={draft.seo.metaTitle}
                      onChange={(e) => updateDraftSetting('seo', 'metaTitle', e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-bold block mb-1">وصف محرك البحث (Meta Description):</label>
                    <textarea
                      rows={3}
                      value={draft.seo.metaDescription}
                      onChange={(e) => updateDraftSetting('seo', 'metaDescription', e.target.value)}
                      className="w-full text-xs p-3 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-bold block mb-1">الكلمات الدلالية الـ Keywords (مفصولة بفاصلة):</label>
                    <input
                      type="text"
                      value={draft.seo.keywords}
                      onChange={(e) => updateDraftSetting('seo', 'keywords', e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                    />
                  </div>

                  {/* GOOGLE PREVIEW SNIPPET SIMULATOR */}
                  <div className="bg-slate-950 border border-slate-850 p-3.5 rounded-2xl space-y-2 mt-4 text-left font-sans" style={{ direction: 'ltr' }}>
                    <p className="text-[10px] text-slate-500 font-bold">GOOGLE SEARCH PREVIEW SIMULATOR</p>
                    <p className="text-emerald-450 text-[10px] leading-none select-none">https://levora.io › menu-pos</p>
                    <p className="text-[#1a0dab] hover:underline text-xs font-medium cursor-pointer max-w-sm overflow-hidden text-ellipsis line-clamp-1">
                      {draft.seo.metaTitle || "ليفورا - نظام منيو مطاعم كاشير"}
                    </p>
                    <p className="text-slate-400 text-[10px] leading-relaxed max-w-sm line-clamp-2">
                      {draft.seo.metaDescription || "تم تهيئة تفاصيل الموقع من خلال نظام الإدارة لضمان تصنيف سلس على محركات البحث."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SUB-PANEL: Simulated Real Analytics Dashboard widget */}
            {rightPanelTab === 'analytics' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <span className="text-xs font-bold text-indigo-300 flex items-center gap-2">
                    <BarChart3 size={15} />
                    تحليلات أداء موقع ليفورا الحالي
                  </span>
                  <span className="text-[9px] bg-emerald-950 text-emerald-350 px-2 py-0.5 rounded-full font-bold">مباشر</span>
                </div>

                {/* Dashboard micro badges */}
                <div className="grid grid-cols-2 gap-2 text-right">
                  <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl">
                    <span className="text-[10px] text-slate-500 block mb-1">مجموع الزائرين الموحدين:</span>
                    <span className="text-base font-extrabold text-white">٣٢,٤٥٠</span>
                  </div>
                  <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl">
                    <span className="text-[10px] text-slate-500 block mb-1">معدل تحويل المبيعات:</span>
                    <span className="text-base font-extrabold text-indigo-400">٣.٤٥٪</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-955 border border-slate-850 rounded-xl space-y-1">
                  <p className="text-[10px] text-slate-505">تجربة حجز ديمو ليفورا الناجحة:</p>
                  <p className="text-base font-extrabold text-white">٨٩٢ <span className="text-[10px] text-slate-500 font-normal">خطوة تجريبية ناجحة</span></p>
                </div>

                {/* Premium Area Chart Tracking Views & Visitors */}
                <div className="h-44 w-full bg-slate-950 p-2 rounded-2xl border border-slate-850 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={MOCK_ANALYTICS} margin={{ top: 10, right: 5, left: -25, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4361EE" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#4361EE" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#10273a" />
                      <XAxis dataKey="day" stroke="#5c758d" fontSize={8} />
                      <YAxis stroke="#5c758d" fontSize={8} />
                      <Tooltip contentStyle={{ backgroundColor: '#090d1f', borderColor: '#1e293b', borderRadius: '8px', color: '#fff', fontSize: '10px' }} />
                      <Area type="monotone" dataKey="views" name="المشاهدات" stroke="#4361EE" fillOpacity={1} fill="url(#colorViews)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

          </div>

          <div className="p-4 bg-slate-950 border-t border-slate-800 text-center">
            <p className="text-[10px] text-slate-500">منظومة ليفورا السحابية - مطور بواسطة الـ AI المتقدم</p>
          </div>
        </div>

      </div>

      {/* MODALS SECTION (Bilingual form inputs to prevent bugs and support smooth additions) */}
      
      {/* Feature Modal */}
      {showFeatureModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-6 text-right space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-sm font-bold text-white">⚙️ إضافة / تعديل ميزات المنيو</span>
              <button onClick={() => setShowFeatureModal(false)} className="text-slate-400 hover:text-white"><X size={16} /></button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">اسم الميزة:</label>
                <input
                  type="text"
                  value={editingFeature.title}
                  onChange={(e) => setEditingFeature({ ...editingFeature, title: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">شرح الميزة بالتفصيل:</label>
                <textarea
                  rows={3}
                  value={editingFeature.description}
                  onChange={(e) => setEditingFeature({ ...editingFeature, description: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">أيقونة الميزة البصرية:</label>
                <select
                  value={editingFeature.icon}
                  onChange={(e) => setEditingFeature({ ...editingFeature, icon: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                >
                  <option value="Smartphone">Smartphone (رسم هاتف ذكي)</option>
                  <option value="TrendingUp">TrendingUp (إحصاء وأرقام تصاعدية)</option>
                  <option value="ChefHat">ChefHat (غطاء الطاهي العريق)</option>
                  <option value="ShoppingBag">ShoppingBag (حقيبة المشتريات والطلبات)</option>
                  <option value="Users">Users (مجموعة موظفين وعملاء)</option>
                </select>
              </div>
            </div>

            <div className="pt-3 flex gap-2 justify-end">
              <button onClick={() => setShowFeatureModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 text-xs rounded-xl">إلغاء</button>
              <button onClick={saveFeature} className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl">حفظ التغييرات</button>
            </div>
          </div>
        </div>
      )}

      {/* Workflow step modal */}
      {showStepModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-6 text-right space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-sm font-bold text-white">🧬 إضافة / تعديل خطوة التدفق للطلبات</span>
              <button onClick={() => setShowStepModal(false)} className="text-slate-400 hover:text-white"><X size={16} /></button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">اسم الخطوة:</label>
                <input
                  type="text"
                  value={editingStep.title}
                  onChange={(e) => setEditingStep({ ...editingStep, title: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">الوصف المختصر المساعد:</label>
                <input
                  type="text"
                  value={editingStep.subtitle}
                  onChange={(e) => setEditingStep({ ...editingStep, subtitle: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">أيقونة التمثيل البصري:</label>
                <select
                  value={editingStep.icon}
                  onChange={(e) => setEditingStep({ ...editingStep, icon: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                >
                  <option value="Users">العملاء والزوار</option>
                  <option value="ShoppingBag">صندوق مبيعات الكاشير</option>
                  <option value="ChefHat">طهي وتحضير المطبخ</option>
                  <option value="Package">المخزون والمواد الخام</option>
                  <option value="TrendingUp">الأرباح والنمو والتقارير</option>
                </select>
              </div>
            </div>

            <div className="pt-3 flex gap-2 justify-end">
              <button onClick={() => setShowStepModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 text-xs rounded-xl">إلغاء</button>
              <button onClick={saveStep} className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl">حفظ</button>
            </div>
          </div>
        </div>
      )}

      {/* Stat Modal */}
      {showStatModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-sm rounded-2xl p-6 text-right space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-sm font-bold text-white">📊 إضافة / تعديل عدّاد إحصائي</span>
              <button onClick={() => setShowStatModal(false)} className="text-slate-400 hover:text-white"><X size={16} /></button>
            </div>

            <div className="space-y-3 font-sans">
              <div>
                <label className="text-xs text-slate-400 block mb-1">القيمة أو الرقم (مثل: +٢,٥٠٠,٠٠٠):</label>
                <input
                  type="text"
                  value={editingStat.value || ''}
                  onChange={(e) => setEditingStat({ ...editingStat, value: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">الوصف الفرعي (مثل: إجمالي الطلبات المنجزة):</label>
                <input
                  type="text"
                  value={editingStat.label || ''}
                  onChange={(e) => setEditingStat({ ...editingStat, label: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">الاتجاه السنوي أو الشهري (مثل: +٢٤٪):</label>
                <input
                  type="text"
                  value={editingStat.trend || ''}
                  onChange={(e) => setEditingStat({ ...editingStat, trend: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                />
              </div>
            </div>

            <div className="pt-3 flex gap-2 justify-end">
              <button onClick={() => setShowStatModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 text-xs rounded-xl">إلغاء</button>
              <button onClick={saveStat} className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl">حفظ</button>
            </div>
          </div>
        </div>
      )}

      {/* Comparison Modal */}
      {showComparisonModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-6 text-right space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-sm font-bold text-white">🔄 إضافة / تعديل بطاقة المقارنة للأنظمة</span>
              <button onClick={() => setShowComparisonModal(false)} className="text-slate-400 hover:text-white"><X size={16} /></button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">اسم/مجال المقارنة (مثال: شاشات الكاشير):</label>
                <input
                  type="text"
                  value={editingComparison.title || ''}
                  onChange={(e) => setEditingComparison({ ...editingComparison, title: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">سلوك الأنظمة التقليدية (سلبي):</label>
                <textarea
                  rows={2}
                  value={editingComparison.standardText || ''}
                  onChange={(e) => setEditingComparison({ ...editingComparison, standardText: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">سلوك نظام ليفورا (إيجابي أوفلاين):</label>
                <textarea
                  rows={2}
                  value={editingComparison.ordexaText || ''}
                  onChange={(e) => setEditingComparison({ ...editingComparison, ordexaText: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                />
              </div>
            </div>

            <div className="pt-3 flex gap-2 justify-end">
              <button onClick={() => setShowComparisonModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 text-xs rounded-xl">إلغاء</button>
              <button onClick={() => saveComparison()} className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl">حفظ</button>
            </div>
          </div>
        </div>
      )}

      {/* Testimonial Modal */}
      {showTestimonialModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-6 text-right space-y-4 font-sans">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-sm font-bold text-white">💬 إضافة / تعديل توصية شريك نجاح</span>
              <button onClick={() => setShowTestimonialModal(false)} className="text-slate-400 hover:text-white"><X size={16} /></button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">اسم الشريك:</label>
                  <input
                    type="text"
                    value={editingTestimonial.name || ''}
                    onChange={(e) => setEditingTestimonial({ ...editingTestimonial, name: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1">الشركة والمطعم:</label>
                  <input
                    type="text"
                    value={editingTestimonial.company || ''}
                    onChange={(e) => setEditingTestimonial({ ...editingTestimonial, company: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">الصفة أو المسمى الوظيفي:</label>
                  <input
                    type="text"
                    value={editingTestimonial.role || ''}
                    onChange={(e) => setEditingTestimonial({ ...editingTestimonial, role: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1">روبط صورة الأفاتار الشخصية:</label>
                  <input
                    type="text"
                    value={editingTestimonial.avatarUrl || ''}
                    onChange={(e) => setEditingTestimonial({ ...editingTestimonial, avatarUrl: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">نص التوصية ورأيه الملهم:</label>
                <textarea
                  rows={3}
                  value={editingTestimonial.content || ''}
                  onChange={(e) => setEditingTestimonial({ ...editingTestimonial, content: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                />
              </div>
            </div>

            <div className="pt-3 flex gap-2 justify-end">
              <button onClick={() => setShowTestimonialModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 text-xs rounded-xl">إلغاء</button>
              <button onClick={saveTestimonial} className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl">حفظ</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
