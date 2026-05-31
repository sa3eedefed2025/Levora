import React, { useState } from 'react';
import { Palette, Clock, ChevronRight, Moon, Sun, Languages, Image as ImageIcon, FileText, DoorOpen, LayoutGrid } from 'lucide-react';
import { WhatsAppProductItem } from '../restaurant/WhatsAppProductItem';
import { CategoryScroll } from '../restaurant/CategoryScroll';
import ProductDetails from './ProductDetails';
import { MenuCategory, Offer } from '../../types';
import OfferSlider from './OfferSlider';
import { safeText } from '../../lib/render';
import CustomerChatWidget from './CustomerChatWidget';

interface ModernMenuProps {
  products?: any[]; // Legacy
  managedCategories?: MenuCategory[]; // New
  restaurant: any;
  tableNumber?: string;
  offers?: Offer[];
}

export const ModernMenu = ({ products = [], managedCategories, restaurant, tableNumber, offers = [] }: ModernMenuProps) => {
  const [activeCategory, setActiveCategory] = useState<string>('الكل');
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [currentLang, setCurrentLang] = useState<string>(restaurant.theme?.language || 'ar');
  
  const theme = restaurant.theme || {};
  const themeId = theme.id?.toLowerCase();
  const isElegant = themeId === 'elegant';
  const isClassic = themeId === 'classic';
  const isModern = themeId === 'modern';
  const [isDark, setIsDark] = useState(theme.darkMode === true);

  const isValidImageUrl = (url: any) => {
    return typeof url === 'string' && url.length > 5 && (url.startsWith('http') || url.startsWith('data:image'));
  };

  const toggleLanguage = () => {
    setCurrentLang(prev => prev === 'ar' ? 'en' : 'ar');
  };

  // Sync isDark when theme changes
  React.useEffect(() => {
    setIsDark(theme.darkMode === true);
  }, [theme.darkMode]);

  // Derived Values
  const primaryColor = restaurant.themeColor || theme.primary || '#FF5A1F';
  const menuLayout = restaurant.menuLayout || 'list'; 

  const backgroundColor = isDark ? '#0a0a0a' : (theme.background || '#f9fafb');
  const textColor = isDark ? '#f3f4f6' : (theme.textColor || '#111827');
  const cardBackground = isDark ? '#171717' : (theme.cardBackground || '#ffffff');
  const mutedText = isDark ? '#9ca3af' : (theme.mutedText || '#6b7280');
  
  const borderRadius = theme.borderRadius !== undefined ? theme.borderRadius : 20;
  const enableCart = theme.enableCart !== false;
  const enableWhatsApp = theme.enableWhatsApp !== false;
  
  const categories = React.useMemo(() => {
    const allLabel = currentLang === 'en' ? 'All' : 'الكل';
    if (Array.isArray(managedCategories)) {
      const activeCats = managedCategories.filter(c => c.isActive !== false);
      if (isModern) {
        return [
          { name: allLabel, image: '' },
          ...activeCats.map(c => ({ 
            name: (currentLang === 'en' ? c.nameEn : c.name) || c.name,
            image: c.image 
          }))
        ];
      }
      return [allLabel, ...activeCats.map(c => (currentLang === 'en' ? c.nameEn : c.name) || c.name)];
    }
    return [allLabel, ...Array.from(new Set((products || []).map(p => p.category || (currentLang === 'en' ? 'Uncategorized' : 'غير مصنف'))))];
  }, [managedCategories, products, currentLang, isModern]);

  // Update active category when language changes
  React.useEffect(() => {
    setActiveCategory(currentLang === 'en' ? 'All' : 'الكل');
  }, [currentLang]);
  
  const allProducts = React.useMemo(() => {
    const allLabel = currentLang === 'en' ? 'All' : 'الكل';
    if (Array.isArray(managedCategories)) {
      // Filter out products from inactive categories first
      const activeCategories = managedCategories.filter(c => c.isActive !== false);
      
      if (activeCategory === allLabel) {
        return activeCategories.flatMap(c => (c.products || []).map(p => ({ ...p, categoryName: (currentLang === 'en' ? c.nameEn : c.name) || c.name })));
      } else {
        const cat = activeCategories.find(c => ((currentLang === 'en' ? c.nameEn : c.name) || c.name) === activeCategory);
        return cat?.products?.map(p => ({ ...p, categoryName: activeCategory })) || [];
      }
    }
    return activeCategory === allLabel 
        ? (products || []) 
        : (products || []).filter(p => (p.category || (currentLang === 'en' ? 'Uncategorized' : 'غير مصنف')) === activeCategory);
  }, [managedCategories, products, activeCategory, currentLang]);

  const displayProducts = React.useMemo(() => {
    return allProducts.filter(p => {
      const isSoldOut = p.isAvailable === false || p.status === 'sold_out';
      if (isSoldOut && p.hideIfSoldOut) return false;
      return true;
    });
  }, [allProducts]);

  const [cart, setCart] = useState<Record<string, { product: any, qty: number, size?: any }>>({});

  const updateCart = (product: any, size: any, delta: number) => {
    const key = size ? `${product.id}_${size.id}` : product.id;
    setCart(prev => {
      const existing = prev[key];
      const newQty = (existing?.qty || 0) + delta;
      
      if (newQty <= 0) {
        const { [key]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [key]: { product, qty: newQty, size } };
    });
  };

  const totalItemsCount = Object.values(cart).reduce((acc: number, item: any) => acc + (item.qty || 0), 0);
  const totalPrice = Object.values(cart).reduce((acc: number, item: any) => {
    const price = (item.product?.basePrice || item.product?.price || 0) + (item.size?.price || 0);
    return acc + (price * (item.qty || 0));
  }, 0);

  const sendOrder = () => {
    if (!enableWhatsApp) return;
    let message = `## طلب جديد من ${safeText(restaurant.name)}\n\n`;
    Object.values(cart).forEach((item: any) => {
      const productName = safeText(item.product.nameAr || item.product.name);
      const sizeText = item.size ? ` (${safeText(item.size.name)})` : '';
      message += `${productName}${sizeText} ×${Number(item.qty)}\n`;
    });
    message += `\nالإجمالي: ${Number(totalPrice) || 0} ${safeText(theme.currency) || 'ج.م'}`;
    if (tableNumber) {
      if (tableNumber.includes('روم') || tableNumber.includes('غرفة') || tableNumber.toLowerCase().includes('room')) {
        message += `\nرقم الغرفة / الروم: ${safeText(tableNumber)}`;
      } else {
        message += `\nرقم الطاولة: ${safeText(tableNumber)}`;
      }
    }
    
    const whatsappNum = theme.whatsappNumber || restaurant.whatsappNumber || '';
    if (!whatsappNum) return alert('عذراً، رقم الوتساب غير مفعّل لهذا المطعم');
    const cleanNumber = whatsappNum.replace(/\D/g, '');
    const url = `https://api.whatsapp.com/send?phone=${cleanNumber}&text=${encodeURIComponent(message)}`;
    
    // Use dynamic link to bypass iframe restrictions
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (theme.displayMode === 'pdf') {
    return (
      <div 
        className={`min-h-screen relative flex flex-col bg-neutral-900 overflow-hidden ${isDark ? 'dark' : ''}`}
        style={{ direction: currentLang === 'en' ? 'ltr' : 'rtl' }}
      >
        {/* Minimal Control Header */}
        <div className="flex items-center justify-between p-4 bg-black/50 backdrop-blur-md border-b border-white/10 z-50">
          <div className="flex items-center gap-3">
            {isValidImageUrl(theme.logo || restaurant.logo) && (
              <img src={theme.logo || restaurant.logo} className="w-8 h-8 rounded-full object-cover border border-white/20" alt="Logo" referrerPolicy="no-referrer" />
            )}
            <h1 className="text-white text-xs font-black tracking-tight truncate max-w-[150px]">{safeText(restaurant.name)}</h1>
          </div>
          <div className="flex items-center gap-2">
            {theme.pdfUrl && (
              <button 
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = theme.pdfUrl!;
                  link.target = '_blank';
                  link.click();
                }}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-black transition-all flex items-center gap-2"
              >
                <FileText size={14} /> {currentLang === 'en' ? 'Full View' : 'عرض كامل'}
              </button>
            )}
            <button 
              onClick={toggleLanguage}
              className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all"
            >
              <Languages size={14} />
            </button>
          </div>
        </div>

        {/* PDF Iframe */}
        <div className="flex-1 w-full bg-neutral-800 relative flex flex-col items-center justify-center">
          {theme.pdfUrl ? (
            <iframe 
              src={`https://docs.google.com/viewer?url=${encodeURIComponent(theme.pdfUrl)}&embedded=true`} 
              className="w-full h-full border-none z-10"
              title="Menu PDF Viewer"
            />
          ) : (
            <div className="text-center p-6 bg-black/30 rounded-2xl border border-white/10 max-w-sm mx-auto">
              <FileText size={48} className="text-neutral-500 mx-auto mb-4" />
              <h2 className="text-white font-bold mb-2">لا يوجد ملف PDF</h2>
              <p className="text-neutral-400 text-xs">يرجى إضافة رابط ملف الـ PDF من لوحة التحكم في قسم الثيمات لعرض قائمة الطعام.</p>
            </div>
          )}
          {/* Loading Indicator or instruction if it fails to load */}
          {theme.pdfUrl && (
            <div className="absolute inset-0 flex flex-col items-center justify-center -z-0 text-neutral-500 gap-4">
              <FileText size={48} className="animate-pulse" />
              <p className="text-xs font-bold">{currentLang === 'en' ? 'Loading Menu PDF...' : 'جاري تحميل المنيو...'}</p>
            </div>
          )}
        </div>
        
        {/* Footer info */}
        <div className="p-3 bg-black/80 text-white/40 text-[8px] text-center uppercase tracking-widest font-black">
          {safeText(restaurant.name)} • Powered by V3.1.0 PRE PRO
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`min-h-screen relative transition-colors duration-100 ${isDark ? 'dark bg-neutral-950' : ''}`} 
      style={{ 
        backgroundColor: backgroundColor, 
        fontFamily: theme.fontFamily || 'Inter',
        direction: currentLang === 'en' ? 'ltr' : 'rtl'
      }} 
    >
      <div className="max-w-[480px] mx-auto min-h-screen relative">
        {/* Header - Cover Focused */}
        <header 
          className={`relative transition-all duration-300 ${isElegant || isModern ? '' : 'overflow-hidden'} ${isDark ? 'border-b border-white/5' : ''}`}
        >
          {/* Theme Toggle Button */}
          {!isModern && (
            <button 
              onClick={() => setIsDark(!isDark)}
              className={`absolute top-4 left-4 z-50 p-2 rounded-xl transition-all active:scale-95 shadow-lg border ${isDark ? 'bg-neutral-800 border-white/10 text-yellow-400' : 'bg-white/90 border-neutral-100 text-neutral-900'}`}
            >
              {isDark ? <Sun size={18} strokeWidth={2.5} /> : <Moon size={18} strokeWidth={2.5} />}
            </button>
          )}

          <div 
            className="relative w-full flex flex-col"
            style={{ 
              borderRadius: isElegant || isClassic || isModern ? '0' : `0 0 ${borderRadius * 1.5}px ${borderRadius * 1.5}px`,
              minHeight: 'fit-content'
            }}
          >
            {isModern && (
              <div className="flex items-center justify-between p-6 pb-0">
                 <div className="flex items-center gap-3">
                    {isValidImageUrl(theme.logo || restaurant.logo) && (
                      <div className="w-12 h-12 rounded-full border-2 border-white shadow-md overflow-hidden bg-white shrink-0">
                        <img src={theme.logo || restaurant.logo} className="w-full h-full object-cover" alt="Logo" />
                      </div>
                    )}
                    <div>
                      <h1 className="text-lg font-black text-neutral-900 leading-none">{safeText(restaurant.name)}</h1>
                      <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest mt-1">Restaurant & Cafe</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-2">
                    <button 
                      onClick={toggleLanguage}
                      className={`p-2 rounded-xl transition-all active:scale-95 border ${isDark ? 'bg-neutral-800 border-white/10 text-white' : 'bg-white border-neutral-100 text-neutral-900 shadow-sm'}`}
                    >
                      <Languages size={18} strokeWidth={2.5} />
                    </button>
                    <button 
                      onClick={() => setIsDark(!isDark)}
                      className={`p-2 rounded-xl transition-all active:scale-95 border ${isDark ? 'bg-neutral-800 border-white/10 text-yellow-400' : 'bg-white border-neutral-100 text-neutral-900 shadow-sm'}`}
                    >
                      {isDark ? <Sun size={18} strokeWidth={2.5} /> : <Moon size={18} strokeWidth={2.5} />}
                    </button>
                 </div>
              </div>
            )}

            <div className={`relative w-full overflow-hidden ${isModern ? 'px-6 mt-6' : ''}`} style={{ borderRadius: isElegant || isClassic || isModern ? '0' : `0 0 ${borderRadius * 1.5}px ${borderRadius * 1.5}px` }}>
              {isValidImageUrl(theme.coverImage) ? (
                <img 
                  src={theme.coverImage} 
                  alt="" 
                  className={`w-full block object-cover transition-all duration-700 ease-in-out ${isModern ? 'h-48 rounded-[2.5rem] shadow-xl' : 'h-auto max-h-[40vh]'}`} 
                  style={{ minHeight: isModern ? 'unset' : '180px' }}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    const parent = e.currentTarget.parentElement;
                    if (parent) {
                      parent.classList.add(isDark ? 'bg-neutral-800' : 'bg-neutral-200');
                      parent.style.height = '180px';
                    }
                  }}
                />
              ) : (
                <div className={`w-full flex items-center justify-center text-neutral-300 ${isModern ? 'h-48 rounded-[2.5rem] bg-neutral-100' : 'h-32 bg-neutral-100'} ${isDark ? 'bg-neutral-800' : ''}`}>
                   <ImageIcon size={32} />
                </div>
              )}
              
              {!isModern && theme.coverImage && theme.coverOverlayEnabled !== false && (
                  <div 
                    className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none transition-opacity duration-500" 
                  />
              )}
              
              {/* Overlay Title & Logo - Integrated for all themes EXCEPT Modern which has it at top */}
              {!isModern && (
              <div className={`absolute bottom-0 ${currentLang === 'en' ? 'left-0' : 'right-0'} p-6 md:p-8 flex items-center gap-4 z-10 w-full`}>
                {isValidImageUrl(theme.logo || restaurant.logo) && (
                  <div className="w-16 h-16 md:w-20 md:h-20 rounded-full border-4 border-white shadow-xl overflow-hidden bg-white shrink-0">
                    <img 
                      src={theme.logo || restaurant.logo} 
                      alt="" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
                
                {theme.showRestaurantName !== false && (
                  <div className="flex flex-col">
                    <h1 
                      className="tracking-tight leading-tight text-white m-0" 
                      style={{ 
                        fontSize: isClassic ? '36px' : (isElegant ? '32px' : `${(theme.titleSize || 18) * 1.2}px`), 
                        fontWeight: isClassic ? '950' : (theme.fontWeight || '900'),
                        textShadow: '0 2px 10px rgba(0,0,0,0.6)'
                      }}
                    >
                      {safeText(restaurant.name)}
                    </h1>
                    {isElegant && (
                       <div className="flex items-center gap-2 mt-1">
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
                          <span className="text-[10px] uppercase font-black tracking-widest text-white/90 drop-shadow-sm">مفتوح الآن</span>
                       </div>
                    )}
                  </div>
                )}
              </div>
              )}
            </div>

            {/* Modern header text removed */}
          </div>
        </header>

        {/* Location Banner (if table/room QR was scanned) */}
        {tableNumber && (
          <div className="px-5 pt-4">
            <div className={`flex items-center justify-between p-4 rounded-2xl border ${
              isDark 
                ? 'bg-neutral-900/60 border-white/5 text-neutral-200' 
                : 'bg-white border-neutral-100 shadow-sm text-neutral-850'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  tableNumber.includes('روم') || tableNumber.includes('غرفة') || tableNumber.toLowerCase().includes('room')
                    ? 'bg-purple-100/60 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400'
                    : 'bg-orange-100/60 text-brand-orange dark:bg-orange-950/40 dark:text-brand-orange'
                }`}>
                  {tableNumber.includes('روم') || tableNumber.includes('غرفة') || tableNumber.toLowerCase().includes('room')
                    ? <DoorOpen size={20} strokeWidth={2.5} />
                    : <LayoutGrid size={20} strokeWidth={2.5} />}
                </div>
                <div>
                  <p className="text-[10px] font-black text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
                    {tableNumber.includes('روم') || tableNumber.includes('غرفة') || tableNumber.toLowerCase().includes('room') ? 'رقم الروم / الغرفة' : 'رقم الطاولة'}
                  </p>
                  <p className="text-sm font-black mt-0.5">
                    {safeText(tableNumber)}
                  </p>
                </div>
              </div>
              <div className="px-3 py-1 bg-[#10b981]/10 text-[#10b981] rounded-lg text-[10px] font-black uppercase tracking-wider">
                محدد تلقائياً
              </div>
            </div>
          </div>
        )}

        <div 
          className={`sticky ${theme.stickyOrderBar !== false ? 'top-0' : ''} z-40 transition-all duration-300 backdrop-blur-md`}
          style={{ 
            backgroundColor: isDark ? 'rgba(10, 10, 10, 0.8)' : (isElegant ? 'rgba(255, 255, 255, 0.8)' : `${backgroundColor}ee`)
          }}
        >
          <CategoryScroll 
            key={`nav-${theme.id || 'default'}`}
            categories={categories} 
            activeCategory={activeCategory} 
            onSelect={setActiveCategory}
            primaryColor={primaryColor}
            darkMode={isDark}
            theme={theme}
          />
        </div>

        {Array.isArray(offers) && offers.length > 0 && theme.enableOffersSlider !== false && (
          <OfferSlider offers={offers} darkMode={isDark} />
        )}

        {/* Products List */}
        <div 
           className={`px-5 py-6 pb-32 ${menuLayout === 'grid' ? 'grid grid-cols-2 gap-4' : 'flex flex-col'}`}
           style={{ gap: menuLayout === 'grid' ? undefined : `${theme.cardSpacing || 16}px` }}
        >
          {displayProducts.map((product) => (
            <WhatsAppProductItem 
              key={`${theme.id || 'default'}-${product.id}`} 
              product={product as any} 
              cart={cart}
              onUpdateQty={(size, delta) => enableCart ? updateCart(product, size, delta) : null}
              onViewDetails={setSelectedProduct}
              theme={{ ...theme, darkMode: isDark, primary: primaryColor, lang: currentLang }}
              layout={menuLayout}
            />
          ))}
          {displayProducts.length === 0 && (
            <div className="py-20 text-center">
              <p className="text-neutral-400 text-sm font-bold" style={{ color: mutedText }}>{currentLang === 'en' ? 'No products in this category' : 'لا توجد منتجات في هذا القسم'}</p>
            </div>
          )}
        </div>

        {/* Product Details Modal */}
        {selectedProduct && (
          <ProductDetails 
            product={selectedProduct}
            isOpen={!!selectedProduct}
            onClose={() => setSelectedProduct(null)}
            onAddToCart={(size, qty) => updateCart(selectedProduct, size, qty)}
            theme={{ ...theme, darkMode: isDark, primary: primaryColor, lang: currentLang }}
            currentQtyInCart={totalItemsCount}
          />
        )}
        
        {/* Sticky Floating Pill Bar */}
        {(totalItemsCount as number) > 0 && enableCart && (
          <div className="fixed bottom-8 left-0 right-0 z-50 px-6 pointer-events-none">
            <div className="max-w-[420px] mx-auto pointer-events-auto">
              <button
                onClick={sendOrder}
                className={`w-full p-2 pr-6 shadow-[0_20px_50px_rgba(0,0,0,0.3)] flex items-center justify-between group active:scale-95 transition-all duration-300 ${!theme.orderBarBackground && !theme.orderBarText ? (isDark ? 'bg-white text-neutral-900 shadow-white/5' : 'bg-neutral-900 text-white') : ''}`}
                style={{ 
                  borderRadius: `${borderRadius * 1.5}px`,
                  backgroundColor: theme.orderBarBackground,
                  color: theme.orderBarText
                }}
              >
                <div className="flex flex-col items-start px-2">
                  <span 
                    className={`text-[10px] uppercase ${theme.id?.toLowerCase() === 'elegant' ? 'font-black' : 'font-bold'} tracking-widest`}
                    style={{ color: theme.orderBarText ? `${theme.orderBarText}88` : (isDark ? undefined : undefined) }}
                  >
                    سلتك
                  </span>
                  <span className={`text-sm ${theme.id?.toLowerCase() === 'elegant' ? 'font-black' : 'font-bold'}`}>{totalItemsCount} منتجات • {totalPrice as any} {safeText(theme.currency) || 'ج.م'}</span>
                </div>
                
                {enableWhatsApp && (
                  <div 
                    className={`flex items-center gap-2 px-6 py-3 rounded-full transition-colors ${
                      !theme.orderBarBackground && !theme.orderBarText ? (isDark ? 'bg-neutral-950 text-white hover:bg-black' : 'bg-white/10 hover:bg-white/20') : ''
                    }`}
                    style={{ 
                      borderRadius: `${borderRadius}px`,
                      backgroundColor: theme.orderBarText ? `${theme.orderBarText}15` : undefined,
                      color: theme.orderBarText
                    }}
                  >
                    <span className="text-sm font-black whitespace-nowrap">إكمال الطلب</span>
                    <ChevronRight size={18} className="mr-1 group-hover:translate-x-1 transition-transform" />
                  </div>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="fixed bottom-2 left-2 text-[8px] opacity-20 pointer-events-none uppercase">v3.1.0 PRE PRO</div>
      {tableNumber && (
        <CustomerChatWidget 
          restaurantId={restaurant.id} 
          tableNumber={tableNumber} 
          themeColor={primaryColor} 
        />
      )}
    </div>
  );
};
