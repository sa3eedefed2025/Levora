import React, { useState } from 'react';
import { Palette, Type, Square, Layout, List, MousePointer2, Settings2, Image, Sun, Moon, Check, FileText } from 'lucide-react';
import { MenuTheme } from '../../types';

type TabType = 'presets' | 'general' | 'colors' | 'typography' | 'buttons' | 'categories' | 'cards' | 'advanced' | 'pdf';

export default function ThemeControls({ theme, setTheme, onSave }: { theme: MenuTheme, setTheme: (t: MenuTheme) => void, onSave?: () => void }) {
  const [activeTab, setActiveTab] = useState<TabType>('presets');

  const updateTheme = (key: keyof MenuTheme, value: any) => {
    setTheme({ ...theme, [key]: value });
  };

  const themes = [
    {
      id: 'classic',
      name: 'كلاسيكي (الأساسي)',
      description: 'المظهر الافتراضي البسيط والعملي',
      preview: '#FF5A1F',
      config: {
        id: 'classic',
        displayMode: 'menu',
        primary: '#FF5A1F',
        background: '#f9fafb',
        cardBackground: '#ffffff',
        textColor: '#111827',
        accentColor: '#FF5A1F',
        mutedText: '#6b7280',
        borderColor: '#e5e7eb',
        buttonColor: '#FF5A1F',
        fontFamily: 'Cairo',
        fontWeight: '700',
        borderRadius: 20,
        cardStyle: 'elevated',
        categoryShape: 'pills',
        categoryActiveColor: undefined,
        buttonStyle: 'solid',
        buttonSize: 'medium',
        coverHeight: 'medium',
        coverOverlayEnabled: true,
        density: 'comfortable',
        cardSpacing: 16,
        imagePosition: 'left',
        imageSize: 'medium',
        shadows: true,
        animationsEnabled: true,
        showImages: true,
        showDescription: true,
        showRating: false,
        showCategoryIcons: false,
        stickyOrderBar: true,
        showRestaurantName: true,
        orderBarBackground: '#FF5A1F',
        orderBarText: '#ffffff',
      } as Partial<MenuTheme>
    },
    {
      id: 'minimal',
      name: 'بسيط (Minimal)',
      description: 'تركيز كامل على المحتوى والمنتجات',
      preview: '#000000',
      config: {
        id: 'minimal',
        displayMode: 'menu',
        primary: '#000000',
        background: '#FFFFFF',
        cardBackground: '#FFFFFF',
        textColor: '#111827',
        accentColor: '#000000',
        mutedText: '#6b7280',
        borderColor: '#e5e7eb',
        buttonColor: '#000000',
        fontFamily: 'Inter',
        borderRadius: 12,
        cardStyle: 'minimal',
        categoryShape: 'tabs',
        buttonStyle: 'outline',
        coverHeight: 'small',
        density: 'compact',
        shadows: false,
        animationsEnabled: true,
        orderBarBackground: '#000000',
        orderBarText: '#ffffff',
      } as Partial<MenuTheme>
    },
    {
      id: 'sunset',
      name: 'غروب (Warm)',
      description: 'ألوان دافئة مريحة للعين',
      preview: '#D97706',
      config: {
        id: 'sunset',
        displayMode: 'menu',
        primary: '#D97706',
        background: '#FFFBEB',
        cardBackground: '#FFFFFF',
        textColor: '#451a03',
        accentColor: '#D97706',
        mutedText: '#92400e',
        borderColor: '#fef3c7',
        buttonColor: '#D97706',
        fontFamily: 'Cairo',
        borderRadius: 24,
        cardStyle: 'elevated',
        categoryShape: 'pills',
        buttonStyle: 'solid',
        coverHeight: 'medium',
        density: 'comfortable',
        imagePosition: 'top',
        imageSize: 'large',
        shadows: true,
        animationsEnabled: true,
        orderBarBackground: '#D97706',
        orderBarText: '#ffffff',
      } as Partial<MenuTheme>
    },
    {
      id: 'modern',
      name: 'مودرن',
      description: 'تصميم عصري مع صور للأقسام وبطاقات احترافية',
      preview: '#9B2226',
      config: {
        id: 'modern',
        displayMode: 'menu',
        primary: '#9B2226',
        background: '#FFFFFF',
        cardBackground: '#FFFFFF',
        textColor: '#111827',
        accentColor: '#9B2226',
        mutedText: '#6b7280',
        borderColor: '#f3f4f6',
        buttonColor: '#9B2226',
        fontFamily: 'Outfit',
        fontWeight: '900',
        borderRadius: 30,
        cardStyle: 'elevated',
        categoryShape: 'pills',
        buttonStyle: 'solid',
        coverHeight: 'medium',
        density: 'comfortable',
        cardSpacing: 20,
        imagePosition: 'left',
        imageSize: 'medium',
        shadows: true,
        animationsEnabled: true,
        showImages: true,
        showDescription: true,
        showRating: false,
        showCategoryIcons: true,
        stickyOrderBar: true,
        showRestaurantName: true,
        orderBarBackground: '#9B2226',
        orderBarText: '#ffffff',
      } as Partial<MenuTheme>
    },
    {
      id: 'pdf_viewer',
      name: 'عادي',
      description: 'تصميم بسيط واعتيادي',
      preview: '#3b82f6',
      config: {
        id: 'pdf_viewer',
        displayMode: 'menu',
        primary: '#3b82f6',
        background: '#ffffff',
        cardBackground: '#f8fafc',
        textColor: '#1e293b',
        accentColor: '#3b82f6',
        buttonColor: '#3b82f6',
        fontFamily: 'Cairo',
        borderRadius: 8,
        cardStyle: 'flat',
        categoryShape: 'tabs',
        buttonStyle: 'solid',
        coverHeight: 'medium',
        density: 'comfortable',
        cardSpacing: 16,
        imagePosition: 'left',
        imageSize: 'small',
        shadows: false,
        animationsEnabled: false,
        showImages: true,
        showDescription: true,
        showRating: false,
        showCategoryIcons: false,
        stickyOrderBar: false,
      } as Partial<MenuTheme>
    },
    {
      id: 'pdf_only',
      name: 'عرض PDF',
      description: 'عرض المنيو كملف PDF فقط بدون استقبال طلبات',
      preview: '#ef4444',
      config: {
        id: 'pdf_only',
        displayMode: 'pdf',
        primary: '#ef4444',
        background: '#f3f4f6',
        pdfUrl: '',
        enableCart: false,
        enableWhatsApp: false,
      } as Partial<MenuTheme>
    }
  ];

  const handlePreview = (preset: Partial<MenuTheme>) => {
    setTheme({ ...theme, ...preset });
  };

  const applyTheme = (preset: Partial<MenuTheme>) => {
    setTheme({ ...theme, ...preset });
  };

  const tabs = [
    { id: 'presets', label: 'جاهزه', icon: Palette },
    { id: 'general', label: 'عام', icon: Layout },
    { id: 'pdf', label: 'ملف PDF', icon: FileText },
    { id: 'colors', label: 'الألوان', icon: Palette },
    { id: 'typography', label: 'الخطوط', icon: Type },
    { id: 'buttons', label: 'الأزرار', icon: MousePointer2 },
    { id: 'categories', label: 'الأقسام', icon: List },
    { id: 'cards', label: 'البطاقات', icon: Square },
    { id: 'advanced', label: 'متقدم', icon: Settings2 },
  ];

  return (
    <div className="flex flex-col lg:flex-row h-full font-sans bg-white overflow-hidden min-h-[600px]">
      {/* Sidebar Tabs */}
      <div className="w-full lg:w-48 bg-neutral-50 border-r border-neutral-100 p-2 flex lg:flex-col overflow-x-auto gap-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as TabType)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white text-neutral-900 shadow-sm border border-neutral-100' 
                : 'text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            <tab.icon size={16} />
            <span className="hidden lg:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="flex-1 p-8 overflow-y-auto bg-white custom-scrollbar">
      {activeTab === 'presets' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-300">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <Section title="الثيمات الجاهزة" description="اختر تنسيقاً جاهزاً لتطبيقه على المنيو بضغطة واحدة" onSave={onSave} />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                {themes.map((preset) => (
                  <div
                    key={preset.id}
                    className="group relative flex flex-col text-right bg-neutral-50 hover:bg-white border border-neutral-100 hover:border-neutral-200 rounded-3xl p-6 transition-all hover:shadow-2xl hover:-translate-y-1 overflow-hidden"
                  >
                    <div className="flex items-center gap-4 mb-4">
                      <div 
                        className="w-14 h-14 rounded-2xl shadow-inner flex items-center justify-center text-white"
                        style={{ backgroundColor: preset.preview }}
                      >
                         <Palette size={24} />
                      </div>
                      <div className="flex-1">
                        <h4 className="text-lg font-black text-neutral-900">{preset.name}</h4>
                        <p className="text-[10px] font-bold text-neutral-400 uppercase">{preset.description}</p>
                      </div>
                    </div>
                    
                    <div className="flex gap-2 mb-6">
                       <div className="flex-1 h-1.5 rounded-full bg-neutral-200" />
                       <div className="flex-1 h-1.5 rounded-full" style={{ backgroundColor: preset.preview }} />
                       <div className="flex-1 h-1.5 rounded-full bg-neutral-200" />
                    </div>

                    <div className="flex items-center gap-2">
                       <button 
                         onClick={() => handlePreview(preset.config)}
                         className="flex-1 bg-white border border-neutral-200 text-neutral-900 text-[11px] font-black py-2.5 rounded-xl hover:bg-neutral-50 transition-colors"
                       >
                         معاينة
                       </button>
                       <button 
                         onClick={() => applyTheme(preset.config)}
                         className="flex-1 bg-neutral-900 text-white text-[11px] font-black py-2.5 rounded-xl hover:bg-neutral-800 transition-colors shadow-lg shadow-neutral-200"
                       >
                         تطبيق الآن
                       </button>
                    </div>

                    {theme.id === preset.id && (
                      <div className="absolute top-4 left-4 bg-green-500 text-white p-1 rounded-full shadow-sm">
                        <Check size={12} strokeWidth={4} />
                      </div>
                    )}
                    
                    {theme.id === preset.id && preset.id === 'pdf_only' && (
                      <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-xl">
                        <label className="block text-[10px] font-bold text-red-700 mb-1">رابط ملف PDF</label>
                        <input 
                          type="text" 
                          placeholder="https://example.com/menu.pdf"
                          value={theme.pdfUrl || ''} 
                          onChange={(e) => updateTheme('pdfUrl', e.target.value)}
                          className="w-full bg-white border border-red-200 rounded-lg px-3 py-2 text-xs font-medium outline-none focus:ring-2 focus:ring-red-500"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
          </div>
        )}

        {activeTab === 'general' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-300">
            <Section title="الإعدادات الأساسية" description="تغيير المظهر العام، اللغة والعملة" onSave={onSave}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <OptionGroup label="الوضع الحالي">
                  <div className="flex p-1 bg-neutral-100 rounded-xl gap-1">
                    <button 
                      onClick={() => updateTheme('darkMode', false)}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 text-[10px] font-black rounded-lg transition-all ${!theme.darkMode ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500 hover:text-neutral-700'}`}
                    >
                      <Sun size={14} /> فاتح
                    </button>
                    <button 
                      onClick={() => updateTheme('darkMode', true)}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 text-[10px] font-black rounded-lg transition-all ${theme.darkMode ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500 hover:text-neutral-700'}`}
                    >
                      <Moon size={14} /> داكن
                    </button>
                  </div>
                </OptionGroup>
                <OptionGroup label="كثافة العناصر">
                  <Select 
                    value={theme.density} 
                    onChange={(v) => updateTheme('density', v)}
                    options={[
                      { value: 'compact', label: 'مكثف (Compact)' },
                      { value: 'comfortable', label: 'مريح (Comfortable)' }
                    ]}
                  />
                </OptionGroup>
                <OptionGroup label="اللغة">
                  <Select 
                    value={theme.language} 
                    onChange={(v) => updateTheme('language', v)}
                    options={[
                      { value: 'ar', label: 'العربية' },
                      { value: 'en', label: 'English' }
                    ]}
                  />
                </OptionGroup>
                <OptionGroup label="العملة">
                  <input 
                    type="text" 
                    value={theme.currency} 
                    onChange={(e) => updateTheme('currency', e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-100 rounded-xl px-4 py-2.5 text-sm font-bold focus:ring-2 focus:ring-neutral-900 outline-none transition-all"
                  />
                </OptionGroup>
              </div>
            </Section>

            <Section title="نظام الغلاف (Cover)" description="تخصيص صورة الغلاف العلوية" onSave={onSave}>
              <div className="space-y-6">
                <OptionGroup label="رابط صورة الغلاف">
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="https://images.unsplash.com/..."
                      value={theme.coverImage || ''} 
                      onChange={(e) => updateTheme('coverImage', e.target.value)}
                      className="flex-1 bg-neutral-50 border border-neutral-100 rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-2 focus:ring-neutral-900 outline-none"
                    />
                  </div>
                </OptionGroup>
                
                <OptionGroup label="رابط شعار المطعم (Logo)">
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="https://example.com/logo.png"
                      value={theme.logo || ''} 
                      onChange={(e) => updateTheme('logo', e.target.value)}
                      className="flex-1 bg-neutral-50 border border-neutral-100 rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-2 focus:ring-neutral-900 outline-none"
                    />
                  </div>
                </OptionGroup>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <OptionGroup label="ارتفاع الغلاف">
                    <Select 
                      value={theme.coverHeight} 
                      onChange={(v) => updateTheme('coverHeight', v)}
                      options={[
                        { value: 'small', label: 'صغير' },
                        { value: 'medium', label: 'متوسط' },
                        { value: 'large', label: 'كبير' }
                      ]}
                    />
                  </OptionGroup>
                  <OptionGroup label="طبقة الشفافية (Overlay)">
                     <Toggle 
                       label="تفعيل التغطية" 
                       checked={theme.coverOverlayEnabled || false} 
                       onChange={(v) => updateTheme('coverOverlayEnabled', v)} 
                     />
                  </OptionGroup>
                </div>
              </div>
            </Section>
          </div>
        )}

        {activeTab === 'pdf' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-300">
            <Section title="عرض ملف PDF" description="إعدادات عرض المنيو كملف PDF" onSave={onSave}>
              <div className="space-y-6">
                <div className={`p-4 rounded-2xl border ${theme.displayMode === 'pdf' ? 'bg-emerald-50 border-emerald-200' : 'bg-neutral-50 border-neutral-100'}`}>
                  <p className={`text-xs font-bold ${theme.displayMode === 'pdf' ? 'text-emerald-700' : 'text-neutral-500'}`}>
                    {theme.displayMode === 'pdf' 
                      ? 'تم تفعيل وضع عرض PDF. سيظهر الملف للمستخدمين بدلاً من قائمة المنتجات.' 
                      : 'وضع عرض PDF غير مفعل حالياً. اختر ثيم "عرض PDF فقط" من قائمة الثيمات لتفعيله.'}
                  </p>
                </div>

                <OptionGroup label="رابط ملف PDF">
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="https://example.com/menu.pdf"
                      value={theme.pdfUrl || ''} 
                      onChange={(e) => updateTheme('pdfUrl', e.target.value)}
                      className="flex-1 bg-neutral-50 border border-neutral-100 rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-2 focus:ring-neutral-900 outline-none"
                    />
                  </div>
                </OptionGroup>

                <div className="flex items-center gap-2 text-[10px] text-neutral-400 font-bold bg-neutral-50 p-4 rounded-xl border border-neutral-100">
                  <span className="shrink-0 bg-neutral-200 text-neutral-600 px-1.5 py-0.5 rounded uppercase">تنبيه</span>
                  تأكد من أن الرابط هو رابط مباشر لملف PDF وأن الموقع يسمح بالعرض في إطارات (iFrames).
                </div>
              </div>
            </Section>
          </div>
        )}

        {activeTab === 'colors' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-300">
            <Section title="لوحة الألوان" description="تحكم كامل في هوية مطعمك المرئية" onSave={onSave}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <ColorInput label="اللون الأساسي" value={theme.primary} onChange={(v) => updateTheme('primary', v)} />
                <ColorInput label="لون الخلفية" value={theme.background} onChange={(v) => updateTheme('background', v)} />
                <ColorInput label="لون البطاقات" value={theme.cardBackground} onChange={(v) => updateTheme('cardBackground', v)} />
                <ColorInput label="لون النص" value={theme.textColor} onChange={(v) => updateTheme('textColor', v)} />
                <ColorInput label="لون النص الباهت" value={theme.mutedText || '#6b7280'} onChange={(v) => updateTheme('mutedText', v)} />
                <ColorInput label="لون الحدود" value={theme.borderColor || '#e5e7eb'} onChange={(v) => updateTheme('borderColor', v)} />
                <ColorInput label="لون الأزرار" value={theme.buttonColor || theme.primary} onChange={(v) => updateTheme('buttonColor', v)} />
                <ColorInput label="لون التمييز (Accent)" value={theme.accentColor} onChange={(v) => updateTheme('accentColor', v)} />
                <ColorInput label="خلفية شريط الطلب" value={theme.orderBarBackground || (theme.darkMode ? '#ffffff' : '#171717')} onChange={(v) => updateTheme('orderBarBackground', v)} />
                <ColorInput label="نص شريط الطلب" value={theme.orderBarText || (theme.darkMode ? '#171717' : '#ffffff')} onChange={(v) => updateTheme('orderBarText', v)} />
              </div>
            </Section>
          </div>
        )}

        {activeTab === 'typography' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-300">
            <Section title="الخطوط والتنسيق" description="تغيير أحجام وأوزان الخطوط" onSave={onSave}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <OptionGroup label="نوع الخط">
                  <Select 
                    value={theme.fontFamily} 
                    onChange={(v) => updateTheme('fontFamily', v)}
                    options={[
                      { value: 'Cairo', label: 'Cairo (Arabic)' },
                      { value: "'Playfair Display', serif", label: 'Playfair Display (Elegant)' },
                      { value: 'Inter', label: 'Inter (Modern)' },
                      { value: 'Outfit', label: 'Outfit (Tech)' },
                      { value: 'System', label: 'System Default' }
                    ]}
                  />
                </OptionGroup>
                <OptionGroup label="وزن الخط">
                  <Select 
                    value={theme.fontWeight} 
                    onChange={(v) => updateTheme('fontWeight', v)}
                    options={[
                      { value: '400', label: 'Regular' },
                      { value: '500', label: 'Medium' },
                      { value: '700', label: 'Bold' },
                      { value: '900', label: 'Black' }
                    ]}
                  />
                </OptionGroup>
                <SliderOption label="حجم العناوين" value={theme.titleSize} min={14} max={28} onChange={(v) => updateTheme('titleSize', v)} />
                <SliderOption label="حجم الوصف" value={theme.descriptionSize} min={10} max={18} onChange={(v) => updateTheme('descriptionSize', v)} />
                <SliderOption label="حجم السعر" value={theme.priceSize} min={12} max={22} onChange={(v) => updateTheme('priceSize', v)} />
              </div>
            </Section>
          </div>
        )}

        {activeTab === 'buttons' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-300">
            <Section title="تنسيق الأزرار" description="شكل وحجم أزرار التفاعل" onSave={onSave}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <OptionGroup label="نمط الأزرار">
                  <div className="flex gap-2">
                    {['solid', 'outline', 'ghost'].map((style) => (
                      <button
                        key={style}
                        onClick={() => updateTheme('buttonStyle', style)}
                        className={`flex-1 py-10 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-3 ${
                          theme.buttonStyle === style ? 'border-neutral-900 bg-neutral-50 scale-105' : 'border-neutral-100 bg-white hover:border-neutral-200'
                        }`}
                      >
                         <div className={`w-12 h-4 rounded-full ${style === 'solid' ? 'bg-neutral-900' : style === 'outline' ? 'border border-neutral-900' : 'bg-neutral-100'}`} />
                         <span className="text-[10px] font-black uppercase tracking-widest">{style}</span>
                      </button>
                    ))}
                  </div>
                </OptionGroup>
                <OptionGroup label="حجم الأزرار">
                  <Select 
                    value={theme.buttonSize} 
                    onChange={(v) => updateTheme('buttonSize', v)}
                    options={[
                      { value: 'small', label: 'صغير' },
                      { value: 'medium', label: 'متوسط' },
                      { value: 'large', label: 'كبير' }
                    ]}
                  />
                </OptionGroup>
                <SliderOption label="انحناء الحواف (Radius)" value={theme.borderRadius} min={0} max={40} onChange={(v) => updateTheme('borderRadius', v)} />
              </div>
            </Section>
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-300">
            <Section title="قائمة الأقسام" description="تغيير شكل شريط التصنيفات العلوي" onSave={onSave}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <OptionGroup label="شكل الشريط">
                  <Select 
                    value={theme.categoryShape} 
                    onChange={(v) => updateTheme('categoryShape', v)}
                    options={[
                      { value: 'pills', label: 'كبسولات (Pills)' },
                      { value: 'tabs', label: 'تبويبات (Tabs)' }
                    ]}
                  />
                </OptionGroup>
                <OptionGroup label="سلوك التمرير">
                  <Select 
                    value={theme.categoryScrollBehavior} 
                    onChange={(v) => updateTheme('categoryScrollBehavior', v)}
                    options={[
                      { value: 'snap', label: 'القفز التلقائي (Snap)' },
                      { value: 'free', label: 'تمرير حر (Free)' }
                    ]}
                  />
                </OptionGroup>
                <Toggle label="إظهار أيقونات الأقسام" checked={theme.showCategoryIcons} onChange={(v) => updateTheme('showCategoryIcons', v)} />
              </div>
            </Section>
          </div>
        )}

        {activeTab === 'cards' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-300">
            <Section title="بطاقات المنتجات" description="تنسيق عرض كل منتج في القائمة" onSave={onSave}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <OptionGroup label="نمط البطاقة">
                  <Select 
                    value={theme.cardStyle} 
                    onChange={(v) => updateTheme('cardStyle', v)}
                    options={[
                      { value: 'flat', label: 'مسطح (Flat)' },
                      { value: 'elevated', label: 'مرتفع (Elevated)' },
                      { value: 'minimal', label: 'بسيط (Minimal)' }
                    ]}
                  />
                </OptionGroup>
                <OptionGroup label="موقع الصورة">
                  <Select 
                    value={theme.imagePosition} 
                    onChange={(v) => updateTheme('imagePosition', v)}
                    options={[
                      { value: 'left', label: 'يسار' },
                      { value: 'right', label: 'يمين' },
                      { value: 'top', label: 'أعلى' }
                    ]}
                  />
                </OptionGroup>
                <OptionGroup label="حجم الصورة">
                  <Select 
                    value={theme.imageSize} 
                    onChange={(v) => updateTheme('imageSize', v)}
                    options={[
                      { value: 'small', label: 'صغيرة' },
                      { value: 'medium', label: 'متوسطة' },
                      { value: 'large', label: 'كبيرة' }
                    ]}
                  />
                </OptionGroup>
                <SliderOption label="المسافة بين المنتجات" value={theme.cardSpacing} min={0} max={32} onChange={(v) => updateTheme('cardSpacing', v)} />
                
                <div className="space-y-4 pt-4 border-t border-neutral-100 col-span-full grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Toggle label="إظهار التقييم" checked={theme.showRating} onChange={(v) => updateTheme('showRating', v)} />
                  <Toggle label="إظهار وصف المنتج" checked={theme.showDescription} onChange={(v) => updateTheme('showDescription', v)} />
                  <Toggle label="إظهار خيارات الحجم" checked={theme.showSizes} onChange={(v) => updateTheme('showSizes', v)} />
                  <Toggle label="إظهار صور المنتجات" checked={theme.showImages} onChange={(v) => updateTheme('showImages', v)} />
                </div>
              </div>
            </Section>
          </div>
        )}

        {activeTab === 'advanced' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-300">
            <Section title="إعدادات متقدمة" description="تحسينات إضافية وتجربة المستخدم" onSave={onSave}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Toggle label="تفعيل الحركات (Animations)" checked={theme.animationsEnabled} onChange={(v) => updateTheme('animationsEnabled', v)} />
                <Toggle label="تفعيل الظلال" checked={theme.shadows} onChange={(v) => updateTheme('shadows', v)} />
                <Toggle label="شريط طلبات مثبت (Sticky)" checked={theme.stickyOrderBar} onChange={(v) => updateTheme('stickyOrderBar', v)} />
                <Toggle label="سلايدر العروض الترويجية" checked={theme.enableOffersSlider} onChange={(v) => updateTheme('enableOffersSlider', v)} />
                <Toggle label="تفعيل السلة" checked={theme.enableCart} onChange={(v) => updateTheme('enableCart', v)} />
                <Toggle label="الطلب عبر واتساب" checked={theme.enableWhatsApp} onChange={(v) => updateTheme('enableWhatsApp', v)} />
                <Toggle label="إظهار اسم المطعم" checked={theme.showRestaurantName !== false} onChange={(v) => updateTheme('showRestaurantName', v)} />
              </div>
              
              <div className="pt-6 border-t border-neutral-100">
                <OptionGroup label="رقم الواتساب">
                  <input 
                    type="text" 
                    placeholder="201234567890"
                    value={theme.whatsappNumber || ''} 
                    onChange={(e) => updateTheme('whatsappNumber', e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-100 rounded-xl px-4 py-2.5 text-sm font-bold outline-none"
                  />
                </OptionGroup>
              </div>
            </Section>
          </div>
        )}
      </div>
    </div>
  );
}

// Helper Components
function Section({ title, description, children, onSave }: { title: string, description: string, children?: React.ReactNode, onSave?: () => void }) {
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = () => {
    if (onSave) onSave();
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-neutral-900 tracking-tight">{title}</h3>
          <p className="text-xs text-neutral-400 font-bold uppercase mt-1">{description}</p>
        </div>
        <button 
          onClick={handleSave}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black transition-all ${
            isSaved 
              ? 'bg-emerald-100 text-emerald-700 border-emerald-200' 
              : 'bg-neutral-900 text-white hover:bg-neutral-800 border-neutral-900 shadow-lg shadow-neutral-200'
          } border`}
        >
          {isSaved ? <Check size={14} /> : <Settings2 size={14} />}
          {isSaved ? 'تم الحفظ' : 'حفظ التغييرات'}
        </button>
      </div>
      {children}
    </div>
  );
}

function OptionGroup({ label, children }: { label: string, children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-black uppercase tracking-wider text-neutral-400 block px-1">{label}</label>
      {children}
    </div>
  );
}

function ColorInput({ label, value, onChange }: { label: string, value: string, onChange: (v: string) => void }) {
  return (
    <OptionGroup label={label}>
      <div className="flex items-center gap-3 p-3 bg-neutral-50 border border-neutral-100 rounded-xl">
        <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-neutral-200 shadow-sm shrink-0">
          <input 
            type="color" 
            value={value} 
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 w-[150%] h-[150%] -translate-x-1/4 -translate-y-1/4 cursor-pointer"
          />
        </div>
        <input 
          type="text" 
          value={value} 
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent text-xs font-black uppercase text-neutral-900 focus:outline-none"
        />
      </div>
    </OptionGroup>
  );
}

function Select({ value, options, onChange }: { value: any, options: { value: any, label: string }[], onChange: (v: any) => void }) {
  return (
    <div className="relative group">
      <select 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none bg-neutral-50 border border-neutral-100 rounded-xl px-4 py-2.5 text-xs font-black text-neutral-900 outline-none cursor-pointer group-hover:border-neutral-200 transition-colors"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-neutral-400">
        <Layout size={12} />
      </div>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string, checked: boolean, onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between p-4 bg-neutral-50/50 hover:bg-neutral-50 border border-neutral-100 rounded-xl cursor-pointer transition-colors group">
      <span className="text-xs font-black text-neutral-600 group-hover:text-neutral-900">{label}</span>
      <div className="relative inline-flex items-center">
        <input 
          type="checkbox" 
          className="sr-only peer" 
          checked={checked} 
          onChange={(e) => onChange(e.target.checked)} 
        />
        <div className="w-10 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:start-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-neutral-900"></div>
      </div>
    </label>
  );
}

function SliderOption({ label, value, min, max, onChange }: { label: string, value: number, min: number, max: number, onChange: (v: number) => void }) {
  return (
    <OptionGroup label={`${label}: ${value}px`}>
      <input 
        type="range" 
        min={min} 
        max={max} 
        value={value} 
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="w-full h-1.5 bg-neutral-100 rounded-lg appearance-none cursor-pointer accent-neutral-900"
      />
    </OptionGroup>
  );
}
