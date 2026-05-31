import React, { useState } from 'react';
import { Plus, Trash2, Edit3, ChevronDown, ChevronUp, Copy, Maximize2, Layers, Tag, DollarSign, Image as ImageIcon, Eye, EyeOff, Ban } from 'lucide-react';
import { MenuCategory, MenuProduct, MenuProductSize } from '../../types';

interface MenuEditorProps {
  categories: MenuCategory[];
  setCategories: (cats: MenuCategory[]) => void;
}

export default function MenuEditor({ categories, setCategories }: MenuEditorProps) {
  const [expandedCats, setExpandedCats] = useState<string[]>([]);

  const toggleCat = (id: string) => {
    setExpandedCats(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const addCategory = () => {
    const newCat: MenuCategory = {
      id: Date.now().toString(),
      name: 'قسم جديد',
      products: []
    };
    setCategories([...categories, newCat]);
    setExpandedCats([...expandedCats, newCat.id]);
  };

  const deleteCategory = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setCategories(categories.filter(c => c.id !== id));
  };

  const toggleCategoryVisibility = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setCategories(categories.map(c => c.id === id ? { ...c, isActive: c.isActive === false } : c));
  };

  const updateCategoryName = (id: string, name: string) => {
    setCategories(categories.map(c => c.id === id ? { ...c, name } : c));
  };

  const updateCategoryImage = (id: string, image: string) => {
    setCategories(categories.map(c => c.id === id ? { ...c, image } : c));
  };

  const addProduct = (catId: string) => {
    const newProduct: MenuProduct = {
      id: Date.now().toString(),
      name: 'منتج جديد',
      description: 'وصف المنتج هنا...',
      image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200',
      basePrice: 100,
      sizes: []
    };
    setCategories(categories.map(c => c.id === catId ? { ...c, products: [...c.products, newProduct] } : c));
  };

  const updateProduct = (catId: string, prodId: string, updates: Partial<MenuProduct>) => {
    setCategories(categories.map(c => {
      if (c.id === catId) {
        return {
          ...c,
          products: c.products.map(p => p.id === prodId ? { ...p, ...updates } : p)
        };
      }
      return c;
    }));
  };

  const deleteProduct = (catId: string, prodId: string) => {
    setCategories(categories.map(c => {
      if (c.id === catId) {
        return { ...c, products: c.products.filter(p => p.id !== prodId) };
      }
      return c;
    }));
  };

  const duplicateProduct = (catId: string, product: MenuProduct) => {
    const dup: MenuProduct = { ...product, id: Date.now().toString(), name: `${product.name} (نسخة)` };
    setCategories(categories.map(c => c.id === catId ? { ...c, products: [...c.products, dup] } : c));
  };

  const addSize = (catId: string, prodId: string) => {
    const newSize: MenuProductSize = { id: Date.now().toString(), name: 'حجم جديد', price: 0 };
    setCategories(categories.map(c => {
      if (c.id === catId) {
        return {
          ...c,
          products: c.products.map(p => p.id === prodId ? { ...p, sizes: [...p.sizes, newSize] } : p)
        };
      }
      return c;
    }));
  };

  const updateSize = (catId: string, prodId: string, sizeId: string, updates: Partial<MenuProductSize>) => {
    setCategories(categories.map(c => {
      if (c.id === catId) {
        return {
          ...c,
          products: c.products.map(p => {
            if (p.id === prodId) {
              return {
                ...p,
                sizes: p.sizes.map(s => s.id === sizeId ? { ...s, ...updates } : s)
              };
            }
            return p;
          })
        };
      }
      return c;
    }));
  };

  const deleteSize = (catId: string, prodId: string, sizeId: string) => {
    setCategories(categories.map(c => {
      if (c.id === catId) {
        return {
          ...c,
          products: c.products.map(p => p.id === prodId ? { ...p, sizes: p.sizes.filter(s => s.id !== sizeId) } : p)
        };
      }
      return c;
    }));
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-xl font-black text-neutral-900 mb-1 flex items-center gap-2">
            <Layers size={20} className="text-neutral-400" />
            إدارة المنيو
          </h2>
          <p className="text-xs text-neutral-400 font-medium">أضف الأقسام والمنتجات وحدد الأسعار والأحجام</p>
        </div>
        <button 
          onClick={addCategory}
          className="bg-neutral-900 text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-neutral-800 transition-all shadow-sm"
        >
          <Plus size={18} />
          إضافة قسم جديد
        </button>
      </div>

      <div className="space-y-4">
        {categories.map((cat) => (
          <div key={cat.id} className="border border-neutral-100 rounded-2xl overflow-hidden bg-white shadow-sm">
            <div className={`p-4 flex items-center justify-between cursor-pointer transition-colors ${expandedCats.includes(cat.id) ? 'bg-neutral-50 border-b border-neutral-100' : 'hover:bg-neutral-50'}`}>
              <div className="flex items-center gap-4 flex-1" onClick={() => toggleCat(cat.id)}>
                <div className="bg-neutral-900 text-white w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs">
                  {cat.products.length}
                </div>
                <input 
                  value={cat.name} 
                  onChange={(e) => updateCategoryName(cat.id, e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  className={`bg-transparent font-bold focus:outline-none focus:ring-2 focus:ring-neutral-200 rounded px-2 py-1 flex-1 ${cat.isActive === false ? 'text-neutral-400 line-through' : 'text-neutral-900'}`}
                />
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={(e) => toggleCategoryVisibility(e, cat.id)}
                  className={`p-2 rounded-lg transition-all ${cat.isActive === false ? 'text-orange-500 bg-orange-50' : 'text-neutral-400 hover:bg-neutral-50'}`}
                  title={cat.isActive === false ? 'إظهار القسم' : 'إخفاء القسم'}
                >
                  {cat.isActive === false ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <button 
                  onClick={(e) => deleteCategory(e, cat.id)}
                  className="p-2 text-neutral-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                >
                  <Trash2 size={16} />
                </button>
                <button 
                  onClick={() => toggleCat(cat.id)}
                  className="p-2 text-neutral-400 hover:text-neutral-900"
                >
                  {expandedCats.includes(cat.id) ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
              </div>
            </div>

            {expandedCats.includes(cat.id) && (
              <div className="p-6 bg-white space-y-6">
                <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-white border border-neutral-200 overflow-hidden shrink-0 flex items-center justify-center">
                    {cat.image ? (
                      <img src={cat.image} className="w-full h-full object-cover" alt="Category" />
                    ) : (
                      <ImageIcon className="text-neutral-300" size={24} />
                    )}
                  </div>
                  <div className="flex-1">
                    <label className="text-[10px] font-black uppercase text-neutral-400 block mb-1">رابط صورة القسم (مطلوب لثيم مودرن)</label>
                    <div className="flex gap-2">
                      <input 
                        value={cat.image || ''} 
                        onChange={(e) => updateCategoryImage(cat.id, e.target.value)}
                        placeholder="https://example.com/image.jpg"
                        className="flex-1 bg-white border border-neutral-200 rounded-lg px-3 py-1.5 text-xs focus:ring-2 focus:ring-neutral-900 outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {cat.products.map((prod) => (
                    <div key={prod.id} className="p-5 border border-neutral-100 rounded-2xl group relative hover:border-neutral-200 transition-all">
                      <div className="absolute top-4 left-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => duplicateProduct(cat.id, prod)} className="p-1.5 bg-white border border-neutral-100 rounded-lg text-neutral-400 hover:text-neutral-900 shadow-sm"><Copy size={12} /></button>
                        <button onClick={() => deleteProduct(cat.id, prod.id)} className="p-1.5 bg-white border border-neutral-100 rounded-lg text-neutral-400 hover:text-red-500 shadow-sm"><Trash2 size={12} /></button>
                      </div>

                      <div className="flex gap-4">
                        <div className="w-20 h-20 rounded-xl bg-neutral-50 flex-shrink-0 overflow-hidden relative group/img">
                           <img src={prod.image} className="w-full h-full object-cover" />
                           <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity cursor-pointer">
                              <ImageIcon size={16} className="text-white" />
                           </div>
                        </div>
                        <div className="flex-1 space-y-3">
                          <input 
                            value={prod.name} 
                            onChange={(e) => updateProduct(cat.id, prod.id, { name: e.target.value })}
                            className="block w-full font-bold text-neutral-900 bg-transparent focus:outline-none"
                            placeholder="اسم المنتج"
                          />
                          <textarea 
                            value={prod.description}
                            onChange={(e) => updateProduct(cat.id, prod.id, { description: e.target.value })}
                            className="block w-full text-xs text-neutral-400 bg-transparent focus:outline-none resize-none"
                            placeholder="وصف مختصر..."
                            rows={1}
                          />
                          <div className="flex items-center gap-2">
                             <div className="flex items-center px-2 py-1 bg-neutral-50 border border-neutral-100 rounded-lg">
                               <span className="text-[10px] text-neutral-400 ml-1">ج.م</span>
                               <input 
                                 type="number"
                                 value={prod.basePrice}
                                 onChange={(e) => updateProduct(cat.id, prod.id, { basePrice: parseInt(e.target.value) || 0 })}
                                 className="w-16 bg-transparent text-sm font-black text-neutral-900 focus:outline-none"
                               />
                             </div>

                             <div className="flex gap-1 bg-neutral-50 border border-neutral-100 rounded-lg p-0.5">
                                <button 
                                  onClick={() => updateProduct(cat.id, prod.id, { isAvailable: prod.isAvailable === false ? true : false })}
                                  className={`p-1.5 rounded-md transition-all flex items-center gap-1 ${prod.isAvailable !== false ? 'bg-white text-green-600 shadow-sm' : 'text-neutral-400 opacity-50'}`}
                                  title={prod.isAvailable !== false ? 'متوفر' : 'نفذت'}
                                >
                                  {prod.isAvailable !== false ? <Tag size={12} /> : <Ban size={12} />}
                                  <span className="text-[8px] font-black">{prod.isAvailable !== false ? 'متوفر' : 'نفذت'}</span>
                                </button>
                                <button 
                                  onClick={() => updateProduct(cat.id, prod.id, { hideIfSoldOut: !prod.hideIfSoldOut })}
                                  className={`p-1.5 rounded-md transition-all flex items-center gap-1 ${prod.hideIfSoldOut ? 'bg-white text-orange-600 shadow-sm' : 'text-neutral-400 opacity-50'}`}
                                  title={prod.hideIfSoldOut ? 'مخفي' : 'ظاهر'}
                                >
                                  {prod.hideIfSoldOut ? <EyeOff size={12} /> : <Eye size={12} />}
                                  <span className="text-[8px] font-black">{prod.hideIfSoldOut ? 'إخفاء' : 'إظهار'}</span>
                                </button>
                             </div>

                             <div className="flex-1 flex items-center px-2 py-1 bg-neutral-50 border border-neutral-100 rounded-lg">
                               <ImageIcon size={12} className="text-neutral-400 ml-1" />
                               <input 
                                 type="text"
                                 value={prod.image}
                                 onChange={(e) => updateProduct(cat.id, prod.id, { image: e.target.value })}
                                 placeholder="رابط الصورة"
                                 className="w-full bg-transparent text-[10px] font-medium text-neutral-600 focus:outline-none truncate"
                               />
                             </div>
                          </div>
                        </div>
                      </div>

                      {/* Sizes Section */}
                      <div className="mt-5 pt-5 border-t border-dashed border-neutral-100">
                        <div className="flex justify-between items-center mb-3">
                           <span className="text-[10px] font-black uppercase text-neutral-400 tracking-wider">الأحجام والإضافات</span>
                           <button 
                            onClick={() => addSize(cat.id, prod.id)}
                            className="text-xs font-bold text-neutral-900 flex items-center gap-1 hover:underline"
                           >
                              <Plus size={12} /> أضف حجم
                           </button>
                        </div>
                        <div className="space-y-2">
                          {prod.sizes.map(size => (
                            <div key={size.id} className="flex items-center gap-2">
                               <input 
                                 value={size.name}
                                 onChange={(e) => updateSize(cat.id, prod.id, size.id, { name: e.target.value })}
                                 className="flex-1 text-[11px] font-bold bg-neutral-50 border-none rounded px-2 py-1 focus:ring-1 focus:ring-neutral-200"
                                 placeholder="مثل: كبير"
                               />
                               <div className="flex items-center gap-1 bg-neutral-50 px-2 py-1 rounded">
                                 <span className="text-[10px] text-neutral-400">+</span>
                                 <input 
                                   type="number"
                                   value={size.price}
                                   onChange={(e) => updateSize(cat.id, prod.id, size.id, { price: parseInt(e.target.value) || 0 })}
                                   className="w-10 bg-transparent text-[11px] font-black focus:outline-none"
                                 />
                               </div>
                               <button onClick={() => deleteSize(cat.id, prod.id, size.id)} className="text-neutral-300 hover:text-red-500"><Trash2 size={12} /></button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  <button 
                    onClick={() => addProduct(cat.id)}
                    className="border-2 border-dashed border-neutral-100 rounded-2xl p-5 flex flex-col items-center justify-center gap-2 hover:border-neutral-200 hover:bg-neutral-50 transition-all text-neutral-400 hover:text-neutral-900 group"
                  >
                    <div className="w-10 h-10 rounded-full bg-neutral-50 group-hover:bg-white flex items-center justify-center transition-colors">
                       <Plus size={20} />
                    </div>
                    <span className="text-xs font-bold">إضافة منتج لهذا القسم</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}

        {categories.length === 0 && (
          <div className="py-20 flex flex-col items-center justify-center text-center">
             <div className="w-16 h-16 bg-neutral-50 rounded-full flex items-center justify-center mb-4 text-neutral-200">
                <Maximize2 size={32} />
             </div>
             <h3 className="font-bold text-neutral-900 mb-2">لا يوجد أقسام حالياً</h3>
             <p className="text-sm text-neutral-400 max-w-xs">ابدأ بإضافة أول قسم لمنيو مطعمك واملأه بالمنتجات</p>
          </div>
        )}
      </div>
    </div>
  );
}
