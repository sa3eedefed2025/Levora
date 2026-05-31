import React, { useState } from 'react';
import { useOrderCart } from '../../hooks/useOrderCart';
import { WhatsAppProductItem } from './WhatsAppProductItem';
import { CategoryScroll } from './CategoryScroll';
import { safeText } from '../../lib/render';

interface WhatsAppMenuProps {
  products: any[];
  restaurant: any;
  tableNumber?: string;
}

export const WhatsAppMenu = ({ products, restaurant, tableNumber }: WhatsAppMenuProps) => {
  const [activeCategory, setActiveCategory] = useState<string>('الكل');
  
  // Extract unique categories, assuming product.category exists
  const categories = ['الكل', ...Array.from(new Set(products.map(p => p.category || 'غير مصنف')))];
  
  const filteredProducts = activeCategory === 'الكل' 
    ? products 
    : products.filter(p => (p.category || 'غير مصنف') === activeCategory);

  const theme = restaurant.theme || {};
  const primaryColor = theme.primary || '#16a34a';
  const backgroundColor = theme.background || '#f7f7f7';
  
  const [localCart, setLocalCart] = useState<Record<string, { product: any, qty: number, size?: any }>>({});

  const updateCart = (product: any, size: any, delta: number) => {
    const key = size ? `${product.id}_${size.id}` : product.id;
    setLocalCart(prev => {
      const existing = prev[key];
      const newQty = (existing?.qty || 0) + delta;
      if (newQty <= 0) {
        const { [key]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [key]: { product, qty: newQty, size } };
    });
  };

  const totalItems = Object.values(localCart).reduce((acc: number, item: any) => acc + (item.qty || 0), 0);
  const totalPrice = Object.values(localCart).reduce((acc: number, item: any) => {
    const price = (item.product?.basePrice || item.product?.price || 0) + (item.size?.price || 0);
    return acc + (price * (item.qty || 0));
  }, 0);

  const sendOrder = () => {
    const phone = restaurant.settings?.whatsapp || restaurant.phone || '201095363402';
    
    let message = `طلب جديد لـ ${safeText(restaurant.name)}\n\n`;
    Object.values(localCart).forEach((item: any) => {
      const sizeText = item.size ? ` (${safeText(item.size.name)})` : '';
      const unitPrice = (Number(item.product.basePrice || item.product.price) || 0) + (Number(item.size?.price) || 0);
      message += `• ${safeText(item.product.name)}${sizeText} × ${Number(item.qty) || 0} (${unitPrice * (Number(item.qty) || 0)} ج.م)\n`;
    });
    message += `\nالإجمالي: ${safeText(totalPrice)} ج.م\n`;
    if (tableNumber) {
      if (tableNumber.includes('روم') || tableNumber.includes('غرفة') || tableNumber.toLowerCase().includes('room')) {
        message += `رقم الغرفة / الروم: ${safeText(tableNumber)}\n`;
      } else {
        message += `رقم الطاولة: ${safeText(tableNumber)}\n`;
      }
    }
    message += `\nيرجى تأكيد الطلب`;
    
    window.open(`https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`, "_blank");
  };

  return (
    <div className="max-w-[480px] mx-auto min-h-screen pb-24 font-sans" style={{ backgroundColor: backgroundColor }} dir="rtl">
      {/* Header */}
      <header className="bg-white pb-6 shadow-sm">
        {restaurant.coverImage && <img src={restaurant.coverImage} alt="Cover" className="w-full h-32 object-cover mb-4" />}
        <div className="px-4 flex items-center gap-4">
           {restaurant.logo && <img src={restaurant.logo} alt={safeText(restaurant.name)} className="w-16 h-16 rounded-full border-2 border-white shadow-md flex-shrink-0" />}
           <h1 className="text-xl font-bold text-gray-900">{safeText(restaurant.name)}</h1>
        </div>
      </header>

      <CategoryScroll 
        categories={categories} 
        activeCategory={activeCategory} 
        onSelect={setActiveCategory}
        primaryColor={primaryColor}
      />

      {/* Products List */}
      <div className="mt-2 bg-white">
        {filteredProducts.map((product) => (
          <WhatsAppProductItem 
            key={product.id} 
            product={product} 
            cart={localCart}
            onUpdateQty={(size, delta) => updateCart(product, size, delta)}
            theme={theme}
          />
        ))}
      </div>

      {/* Sticky Bar */}
      {(totalItems as number) > 0 && (
        <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 p-4 shadow-xl z-50">
          <div className="max-w-[480px] mx-auto flex items-center justify-between">
            <div className="text-sm font-bold text-gray-600">
               {totalItems} منتج | <span className="text-lg text-gray-900">{totalPrice} ج.م</span>
            </div>
            <button
              onClick={sendOrder}
              style={{ backgroundColor: primaryColor }}
              className="text-white px-6 py-3 rounded-full font-bold shadow-lg transition"
            >
              إرسال الطلب
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
