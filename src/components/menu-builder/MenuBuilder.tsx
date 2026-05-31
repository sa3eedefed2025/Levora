import React, { useState, useEffect } from 'react';
import DevicePreview from './DevicePreview';
import ThemeControls from './ThemeControls';
import MenuEditor from './MenuEditor';
import OffersManager from './OffersManager';
import { MenuCategory, MenuTheme, Offer } from '../../types';
import { safeStorageGet } from '../../lib/storage';

interface MenuBuilderProps {
  restaurant: any;
}

export default function MenuBuilder({ restaurant }: MenuBuilderProps) {
  const getRestId = (restaurant: any) => {
    if (typeof restaurant?.id === 'string' || typeof restaurant?.id === 'number') {
      return String(restaurant.id);
    }
    return 'default';
  };

  const [viewMode, setViewMode] = useState<'preview' | 'split' | 'editor'>('split');
  const [activeTab, setActiveTab] = useState<'menu' | 'offers' | 'theme'>('menu');
  const [theme, setTheme] = useState<MenuTheme>(() => 
    safeStorageGet(`theme_${getRestId(restaurant)}`, restaurant.theme || { 
      primary: "#16a34a", 
      background: "#f9fafb",
      textColor: "#111827",
      cardBackground: "#ffffff",
      accentColor: "#16a34a",
      mutedText: "#6b7280",
      borderColor: "#e5e7eb",
      buttonColor: "#111827",
      
      darkMode: false,
      language: 'ar',
      currency: 'ج.م',
      density: 'comfortable',
      
      coverHeight: 'medium',
      coverOverlayEnabled: true,
      coverOverlayColor: 'rgba(0,0,0,0.3)',
      
      fontFamily: 'Inter',
      titleSize: 18,
      descriptionSize: 12,
      priceSize: 14,
      fontWeight: '700',
      
      borderRadius: 20,
      buttonStyle: 'solid',
      buttonSize: 'medium',
      
      categoryShape: 'pills',
      categoryScrollBehavior: 'snap',
      showCategoryIcons: false,
      
      cardStyle: 'elevated',
      imagePosition: 'left',
      imageSize: 'medium',
      showRating: false,
      showDescription: true,
      showSizes: true,
      cardSpacing: 16,
      
      showImages: true,
      compactMode: false,
      enableCart: true,
      enableWhatsApp: true,
      shadows: true,
      animationsEnabled: true,
      stickyOrderBar: true,
      enableOffersSlider: true,
      showRestaurantName: true,
      whatsappNumber: restaurant.whatsappNumber || ""
    })
  );

  const [categories, setCategories] = useState<MenuCategory[]>(() => 
    safeStorageGet(`menu_${getRestId(restaurant)}`, [
      {
        id: '1',
        name: 'المشروبات',
        products: [
          {
            id: 'p1',
            name: 'عصير برتقال',
            description: 'عصير طازج 100%',
            image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200',
            basePrice: 50,
            sizes: [
              { id: 's1', name: 'صغير', price: 0 },
              { id: 's2', name: 'كبير', price: 15 }
            ]
          }
        ]
      }
    ], Array.isArray)
  );

  const [offers, setOffers] = useState<Offer[]>(() => 
    safeStorageGet(`offers_${getRestId(restaurant)}`, [], Array.isArray)
  );

  useEffect(() => {
    if (typeof localStorage === 'undefined') return;
    const restId = getRestId(restaurant);
    localStorage.setItem(`menu_${restId}`, JSON.stringify(categories));
    localStorage.setItem(`theme_${restId}`, JSON.stringify(theme));

    // Auto-sync to Firestore (Debounced)
    const timeoutId = setTimeout(async () => {
      if (!restaurant.id) return;
      try {
        await fetch('/api/admin/menu/sync', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'x-admin-key': import.meta.env.VITE_ADMIN_API_KEY
          },
          body: JSON.stringify({
            restaurantId: restaurant.id,
            categories: categories,
            theme: theme
          })
        });
      } catch (e) {
        console.error('Auto-sync failed:', e);
      }
    }, 2000); // 2 second debounce

    return () => clearTimeout(timeoutId);
  }, [categories, theme, restaurant?.id]);

  useEffect(() => {
    if (typeof localStorage === 'undefined') return;
    const restId = getRestId(restaurant);
    localStorage.setItem(`offers_${restId}`, JSON.stringify(offers));
  }, [offers, restaurant?.id]);

  const resetMenu = () => {
    setCategories([]);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] overflow-hidden bg-white relative">
      {/* Top Preview Section */}
      <div 
        onClick={() => setViewMode('preview')}
        className={`transition-all duration-100 ease-in-out border-b border-neutral-200 overflow-hidden cursor-pointer relative group ${
          viewMode === 'editor' ? 'h-[10%]' : viewMode === 'preview' ? 'h-[90%]' : 'h-[60%]'
        }`}
      >
        <div className={`h-full transition-all duration-100 ${viewMode === 'editor' ? 'opacity-40 pointer-events-none scale-95' : 'opacity-100'}`}>
          <DevicePreview 
            slug={restaurant.slug} 
            theme={theme} 
            menu={categories} 
            offers={offers}
            viewMode={viewMode}
            setViewMode={setViewMode}
          />
        </div>
        {viewMode === 'editor' && (
           <div className="absolute inset-0 flex items-center justify-center bg-white/40 opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="text-[10px] font-black uppercase tracking-widest text-neutral-900 bg-white px-4 py-2 rounded-full shadow-lg">توسيع المعاينة</span>
           </div>
        )}
      </div>

      {/* Bottom Management Section */}
      <div 
        onClick={() => viewMode !== 'editor' && setViewMode('editor')}
        className={`transition-all duration-100 ease-in-out flex flex-col bg-neutral-50/50 ${
          viewMode === 'editor' ? 'h-[90%]' : viewMode === 'preview' ? 'h-[10%]' : 'h-[40%]'
        } relative shadow-[0_-20px_50px_rgba(0,0,0,0.15)] z-10 group`}
      >
         {/* Drawer Handle / Mini-Header */}
         <div className={`h-full flex flex-col overflow-hidden transition-all duration-100`}>
            {viewMode !== 'editor' && (
               <div className="flex-1 flex items-center justify-between px-8 cursor-pointer hover:bg-neutral-100/50 transition-colors">
                  <div className="flex items-center gap-4">
                     <div className="w-10 h-1 bg-neutral-400 rounded-full" />
                     <h3 className="text-xs font-black uppercase tracking-wider text-neutral-500">لوحة التحكم والبيانات</h3>
                  </div>
                  <span className="text-[10px] font-bold text-neutral-400">انقر للتعديل</span>
               </div>
            )}

            <div className={`overflow-y-auto flex-1 h-full font-sans transition-all duration-100 ${viewMode !== 'editor' ? 'opacity-0 invisible pointer-events-none' : 'opacity-100 visible'}`}>
            
            {/* Tab Navigation */}
            <div className="bg-white border-b border-neutral-100 px-6 py-2 sticky top-0 z-20 flex items-center gap-1 overflow-x-auto no-scrollbar">
               {[
                 { id: 'menu', label: 'المنيو' },
                 { id: 'offers', label: 'العروض' },
                 { id: 'theme', label: 'المظهر' }
               ].map((tab) => (
                 <button
                   key={tab.id}
                   onClick={(e) => {
                     e.stopPropagation();
                     setActiveTab(tab.id as any);
                   }}
                   className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${
                     activeTab === tab.id ? 'bg-neutral-900 text-white shadow-lg' : 'text-neutral-400 hover:text-neutral-900 hover:bg-neutral-50'
                   }`}
                 >
                   {tab.label}
                 </button>
               ))}
               
               <button
                 onClick={async () => {
                   if (!restaurant.id) return;
                   const btn = document.querySelector('#sync-btn');
                   if (btn) (btn as HTMLButtonElement).innerHTML = 'جاري المزامنة...';
                   try {
                     const response = await fetch('/api/admin/menu/sync', {
                       method: 'POST',
                       headers: { 
                         'Content-Type': 'application/json',
                         'x-admin-key': import.meta.env.VITE_ADMIN_API_KEY
                       },
                       body: JSON.stringify({
                         restaurantId: restaurant.id,
                         categories: categories
                       })
                     });
                     if (response.ok) {
                       alert('تمت مزامنة المنيو مع نظام الكاشير بنجاح! 🎉');
                     } else {
                       const err = await response.json();
                       alert(`خطأ في المزامنة: ${err.error}`);
                     }
                   } catch (e) {
                     alert('حدث خطأ أثناء المزامنة');
                   } finally {
                     if (btn) (btn as HTMLButtonElement).innerHTML = 'مزامنة مع الكاشير 🔄';
                   }
                 }}
                 id="sync-btn"
                 className="mr-auto px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap bg-emerald-600 text-white shadow-lg hover:bg-emerald-700"
               >
                 مزامنة مع الكاشير 🔄
               </button>
            </div>

            {/* Content Based on Tab */}
            <div className="min-h-full">
               {activeTab === 'menu' && (
                  <div className="bg-white">
                     <MenuEditor categories={categories} setCategories={setCategories} />
                  </div>
               )}

               {activeTab === 'offers' && (
                  <OffersManager offers={offers} setOffers={setOffers} />
               )}

               {activeTab === 'theme' && (
                  <div className="bg-white animate-in fade-in slide-in-from-bottom-4 duration-500">
                     <div className="p-6 border-b border-neutral-100 flex justify-between items-center bg-white font-sans">
                        <div>
                           <h3 className="text-lg font-black text-neutral-900 tracking-tight">تخصيص المظهر</h3>
                           <p className="text-[10px] text-neutral-400 font-bold uppercase mt-1">الألوان، الخطوط، وشكل القائمة</p>
                        </div>
                        <button onClick={resetMenu} className="text-xs font-bold text-red-500 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-all">إعادة تعيين المنيو</button>
                     </div>
                     <ThemeControls theme={theme} setTheme={setTheme} onSave={async () => {
                       if (!restaurant.id) return;
                       try {
                         await fetch('/api/admin/menu/sync', {
                           method: 'POST',
                           headers: { 
                             'Content-Type': 'application/json',
                             'x-admin-key': import.meta.env.VITE_ADMIN_API_KEY
                           },
                           body: JSON.stringify({
                             restaurantId: restaurant.id,
                             categories: categories,
                             theme: theme
                           })
                         });
                       } catch (e) {
                         console.error('Manual save failed:', e);
                       }
                     }} />
                  </div>
               )}
            </div>
            
            {/* Footer Spacer */}
            <div className="h-20" />
         </div>
      </div>
    </div>
    </div>
  );
}
