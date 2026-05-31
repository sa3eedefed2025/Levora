import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, Send, Bot, User, Clock, Paperclip, FileText, 
  FileSpreadsheet, Download, X, Image, File, AlertCircle 
} from 'lucide-react';
import { safeText } from '../../lib/render';

interface Product { name: string, salesCount?: number }
interface Order { total: number | string }
interface Staff { name?: string, role?: string }

interface Attachment {
  name: string;
  type: string;
  size: number;
  data: string; // base64 string
}

interface ChatMessage {
  sender: 'user' | 'bot';
  text: string;
  file?: Attachment;
}

interface AIAssistantChatProps {
  restaurantId: string;
  apiKey: string;
  products: Product[];
  orders: Order[];
  staffList: Staff[];
}

export default function AIAssistantChat({ restaurantId, apiKey, products, orders, staffList }: AIAssistantChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [attachedFile, setAttachedFile] = useState<Attachment | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Handle file conversion to base64
  const processFile = (file: File) => {
    setErrorMsg('');
    
    // Check file size (max 8MB)
    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg('حجم الملف كبير جداً! الحد الأقصى المسموح به هو 8 ميجابايت.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAttachedFile({
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
        data: reader.result as string
      });
    };
    reader.onerror = () => {
      setErrorMsg('حدث خطأ أثناء تحميل الملف.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const removeAttachedFile = () => {
    setAttachedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Parse custom [FILE:name(type)]contents[/FILE] strings to extract files from bot text responses
  const parseMessageFiles = (text: string) => {
    const fileRegex = /\[FILE:([^()]+)\(([^()]+)\)\]([\s\S]*?)\[\/FILE\]/g;
    const files: { name: string; type: string; url: string; size: number }[] = [];
    let cleanText = text;
    let match;

    // We make a copy of regex to search through text
    while ((match = fileRegex.exec(text)) !== null) {
      const [fullMatch, name, type, content] = match;
      cleanText = cleanText.replace(fullMatch, '');

      // Build data blob
      let blob;
      if (type.includes('svg')) {
        blob = new Blob([content], { type: 'image/svg+xml' });
      } else {
        blob = new Blob([content], { type: type || 'text/plain' });
      }
      
      const url = URL.createObjectURL(blob);
      files.push({
        name: name.trim(),
        type: type.trim(),
        url,
        size: content.length // approximate size in bytes
      });
    }

    return { cleanText: cleanText.trim(), files };
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() && !attachedFile) return;

    if (!apiKey) {
      alert("الرجاء إضافة مفتاح اتصال الذكاء الاصطناعي (API Key) من قسم الإعدادات أولاً.");
      return;
    }

    const userMessage: ChatMessage = { 
      sender: 'user', 
      text: inputText,
      ...(attachedFile ? { file: attachedFile } : {})
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputText('');
    setAttachedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setLoading(true);

    try {
      const payload = {
        apiKey,
        messages: newMessages,
        context: {
          productsCount: products?.length || 0,
          ordersCount: orders?.length || 0,
          totalRevenue: (orders || []).reduce((a, b) => a + (Number(b.total) || 0), 0).toFixed(2),
          topProducts: ([...(products || [])]).sort((a, b) => (Number(b.salesCount) || 0) - (Number(a.salesCount) || 0)).slice(0, 3).map(p => safeText(p.name)).join(', '),
          staffCount: staffList?.length || 0,
          staffDetails: (staffList || []).map(s => `${safeText(s.name || 'موظف')} (${safeText(s.role || 'غير محدد')})`).join(', ')
        }
      };

      const response = await fetch("/api/manager/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) throw new Error("فشل الاتصال بالمساعد الذكي");
      const data = await response.json();
      
      setMessages([...newMessages, { sender: 'bot', text: data.reply || "لا يوجد رد." }]);
    } catch (err: any) {
      console.error(err);
      setMessages([...newMessages, { sender: 'bot', text: "عذراً، حدث خطأ في الاتصال. راجع الإعدادات وتأكد من صحة الـ API Key." }]);
    }
    setLoading(false);
  };

  // Helper to choose index icon based on mime type
  const renderFileIcon = (mime: string, name: string) => {
    const m = mime.toLowerCase();
    const isCsv = m.includes('csv') || name.endsWith('.csv');
    const isSpreadsheet = m.includes('excel') || m.includes('sheet') || isCsv;
    const isImage = m.includes('image') || m.includes('svg');
    const isPdf = m.includes('pdf');

    if (isSpreadsheet) return <FileSpreadsheet className="text-emerald-500 w-8 h-8 shrink-0 animate-pulse" />;
    if (isImage) return <Image className="text-brand-orange w-8 h-8 shrink-0" />;
    if (isPdf) return <FileText className="text-red-500 w-8 h-8 shrink-0" />;
    return <FileText className="text-blue-500 w-8 h-8 shrink-0" />;
  };

  // Format file sizes into elegant text
  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 بكسل';
    const k = 1024;
    const sizes = ['بايت', 'كيلوبايت', 'ميجابايت'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div 
      className={`bg-white rounded-3xl shadow-xl shadow-neutral-200/50 p-6 md:p-10 border transition-all h-[750px] flex flex-col relative overflow-hidden ${
        dragActive ? 'border-brand-orange bg-orange-50/10' : 'border-neutral-100'
      }`}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
    >
      {/* Background Drag Indicator Overlay */}
      <AnimatePresence>
        {dragActive && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="absolute inset-0 bg-brand-orange/10 backdrop-blur-[2px] z-50 flex flex-col items-center justify-center border-4 border-dashed border-brand-orange/60 m-3 rounded-2xl pointer-events-none"
          >
            <div className="bg-white p-6 rounded-full shadow-lg flex items-center justify-center text-brand-orange mb-4">
              <Paperclip size={40} className="animate-bounce" />
            </div>
            <p className="font-extrabold text-lg text-brand-orange">اسحب الملف هنا لإرساله فوراً!</p>
            <p className="text-xs font-bold text-neutral-500 mt-1">الصور، تقارير Excel/CSV، والملفات النصية مدعومة</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header section of Chat Card */}
      <div className="flex items-center justify-between mb-6 pb-6 border-b border-neutral-100 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-neutral-950 rounded-2xl flex items-center justify-center shadow-lg shadow-neutral-300">
            <Bot className="text-white w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-black text-neutral-800 tracking-tight">المساعد الذكي للإدارة</h2>
              <span className="bg-orange-50 text-brand-orange text-[10px] font-black px-2 py-0.5 rounded-full">إصدار 2.5 ⚡</span>
            </div>
            <p className="text-neutral-500 font-bold text-xs mt-0.5 flex items-center gap-1.5">
              <span>تحدث معي حول مبيعاتك، وارسل/استلم التقارير والمنيو والملفات فوراً.</span>
            </p>
          </div>
        </div>
      </div>

      {/* Chat Messages Scrolling container */}
      <div className="flex-1 overflow-y-auto space-y-6 p-2 mb-4 scrollbar-thin">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-20 opacity-80">
            <div className="w-20 h-20 bg-orange-50/50 text-brand-orange rounded-full flex items-center justify-center mb-6 border border-orange-100">
              <Sparkles className="w-10 h-10" />
            </div>
            <p className="text-neutral-800 font-extrabold text-lg max-w-sm">أهلاً بك يا مدير النظام!</p>
            <p className="text-neutral-500 font-bold text-sm max-w-md mt-2">
              أنا هنا لمساعدتك في إدارة مطعمك. يمكنك سحب وإفلات أو إرفاق أي ملفات مبيعات، وسنقوم بتحليلها سوياً. كما يمكنك أن تطلب مني توليد ملفات مثل تقارير CSV أو TXT أو تصاميم SVG وتنزيلها مباشرة!
            </p>
          </div>
        ) : (
          messages.map((msg, index) => {
            // Parse for files if from bot
            const isBot = msg.sender === 'bot';
            const { cleanText, files } = isBot ? parseMessageFiles(msg.text) : { cleanText: msg.text, files: [] };

            return (
              <div key={index} className={`flex gap-4 ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center font-black ${
                  msg.sender === 'user' ? 'bg-orange-500 text-white' : 'bg-neutral-900 text-white'
                }`}>
                  {msg.sender === 'user' ? <User size={18} /> : <Bot size={18} />}
                </div>

                <div className="flex flex-col space-y-2 max-w-[80%]">
                  {/* Text bubble */}
                  {cleanText && (
                    <div className={`p-4 rounded-2xl font-bold text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.sender === 'user' 
                        ? 'bg-orange-500/10 text-neutral-800 rounded-tr-none border border-orange-500/10' 
                        : 'bg-neutral-50 border border-neutral-150 text-neutral-700 rounded-tl-none'
                    }`}>
                      {cleanText}
                    </div>
                  )}

                  {/* Render files sent by user in they message bubble */}
                  {msg.file && (
                    <div className="bg-neutral-50 border border-neutral-150 p-3 rounded-2xl flex items-center gap-3 w-72 shadow-sm">
                      <div className="p-2 bg-white rounded-xl border border-neutral-100 shadow-xs">
                        {renderFileIcon(msg.file.type, msg.file.name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-extrabold text-neutral-800 truncate" dir="ltr">{msg.file.name}</p>
                        <p className="text-[10px] font-bold text-neutral-400 mt-0.5">{formatSize(msg.file.size)}</p>
                      </div>
                    </div>
                  )}

                  {/* Render dynamic downloadable files generated by Assistant */}
                  {isBot && files.length > 0 && (
                    <div className="space-y-2 mt-2 w-72 md:w-80">
                      {files.map((file, fIdx) => (
                        <div 
                          key={fIdx} 
                          className="bg-emerald-50/40 border border-emerald-100 p-3.5 rounded-2xl flex items-center justify-between gap-3 shadow-md transition-all hover:bg-emerald-50/60"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="p-2 bg-white rounded-xl border border-emerald-100 shadow-sm">
                              {renderFileIcon(file.type, file.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-emerald-900 truncate" dir="ltr">{file.name}</p>
                              <p className="text-[10px] font-bold text-emerald-600 mt-0.5">جاهز للتنزيل المباشر</p>
                            </div>
                          </div>
                          
                          <a 
                            href={file.url} 
                            download={file.name}
                            className="p-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer shrink-0"
                            title="تنزيل الملف"
                          >
                            <Download size={16} />
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        
        {loading && (
          <div className="flex gap-4">
            <div className="w-10 h-10 shrink-0 rounded-full bg-neutral-900 text-white flex items-center justify-center">
              <Bot size={18} />
            </div>
            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-150 flex items-center gap-2 text-neutral-500 rounded-tl-none font-bold text-sm">
              <Clock className="animate-spin text-brand-orange" size={16} /> جاري تحليل المدخلات وتوليد الرد...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Footer Area - Active Error messages & Attached File Previews */}
      <div className="shrink-0 space-y-2 mb-2">
        {errorMsg && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 text-red-500 text-xs font-bold rounded-xl animate-fade-in">
            <AlertCircle size={14} />
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg('')} className="mr-auto text-red-400 hover:text-red-500">
              <X size={14} />
            </button>
          </div>
        )}

        {attachedFile && (
          <div className="flex items-center justify-between p-3 bg-orange-50/50 border border-orange-100 rounded-2xl w-fit max-w-sm gap-4 animate-fade-in shadow-xs">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white rounded-xl border border-orange-150">
                {renderFileIcon(attachedFile.type, attachedFile.name)}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-neutral-800 truncate" dir="ltr">{attachedFile.name}</p>
                <p className="text-[10px] font-bold text-neutral-400 mt-0.5">{formatSize(attachedFile.size)}</p>
              </div>
            </div>
            <button 
              onClick={removeAttachedFile}
              className="p-1.5 bg-white hover:bg-red-50 text-neutral-400 hover:text-red-500 rounded-lg border border-neutral-150 transition-all cursor-pointer"
              title="إلغاء الإرفاق"
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Input Form at Bottom with multi-media triggers */}
      <form onSubmit={handleSendMessage} className="flex gap-3 relative shrink-0">
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          className="hidden"
          accept=".csv,.txt,.json,.pdf,.png,.jpg,.jpeg,.svg"
        />
        
        {/* Paperclip attachment triggers */}
        <button
          type="button"
          onClick={triggerFileInput}
          className={`p-4 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-neutral-500 hover:text-neutral-800 rounded-2xl flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
            attachedFile ? 'bg-orange-50 border-orange-200 text-brand-orange hover:bg-orange-100' : ''
          }`}
          title="إرفاق ملف أو ورقة عمل"
        >
          <Paperclip size={20} />
        </button>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="اسألني عن مبيعاتك، اطلب تقارير Excel/CSV أو اسحب ملفاتك هنا لتحليلها..."
          className="flex-1 px-6 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold outline-none focus:bg-white focus:border-neutral-800 focus:ring-1 focus:ring-neutral-800 transition-all text-neutral-800"
          dir="rtl"
        />

        <button
          type="submit"
          disabled={loading || (!inputText.trim() && !attachedFile)}
          className="px-8 py-4 bg-neutral-900 hover:bg-neutral-800 text-white rounded-2xl font-bold flex items-center justify-center transition-all disabled:opacity-50 cursor-pointer active:scale-95"
        >
          <Send size={20} className={document.documentElement.dir === 'rtl' ? 'rotate-180' : ''} />
        </button>
      </form>
    </div>
  );
}
