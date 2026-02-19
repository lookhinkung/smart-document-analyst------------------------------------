import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  FileText, 
  ShieldAlert, 
  GraduationCap, 
  Upload, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  FileSearch,
  ArrowRight,
  Download,
  Copy,
  Check,
  MessageSquare,
  Send,
  User,
  Bot,
  X,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { analyzeDocument, chatWithDocument, AnalysisMode, ChatMessage } from './services/geminiService';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface FileData {
  file: File;
  preview: string;
  base64: string;
}

export default function App() {
  const [fileData, setFileData] = useState<FileData | null>(null);
  const [mode, setMode] = useState<AnalysisMode>('general');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Chat State
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setError(null);
    setResult(null);
    setChatMessages([]);
    setShowChat(false);

    const reader = new FileReader();
    reader.onload = () => {
      setFileData({
        file,
        preview: URL.createObjectURL(file),
        base64: reader.result as string,
      });
    };
    reader.readAsDataURL(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/*': ['.jpeg', '.jpg', '.png', '.webp'],
    },
    multiple: false,
  });

  const handleAnalyze = async () => {
    if (!fileData) return;

    setIsAnalyzing(true);
    setError(null);
    try {
      const analysis = await analyzeDocument(fileData.base64, fileData.file.type, mode);
      setResult(analysis || "ไม่สามารถวิเคราะห์ข้อมูลได้");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "เกิดข้อผิดพลาดในการวิเคราะห์เอกสาร");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!userInput.trim() || !fileData || isChatting) return;

    const newMessage: ChatMessage = { role: 'user', text: userInput };
    setChatMessages(prev => [...prev, newMessage]);
    setUserInput('');
    setIsChatting(true);

    try {
      const response = await chatWithDocument(
        fileData.base64,
        fileData.file.type,
        userInput,
        chatMessages,
        mode
      );
      setChatMessages(prev => [...prev, { role: 'model', text: response || "ขออภัย ฉันไม่สามารถตอบคำถามนี้ได้" }]);
    } catch (err: any) {
      console.error(err);
      setChatMessages(prev => [...prev, { role: 'model', text: "เกิดข้อผิดพลาดในการเชื่อมต่อกับ AI" }]);
    } finally {
      setIsChatting(false);
    }
  };

  const copyToClipboard = () => {
    if (result) {
      navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const reset = () => {
    setFileData(null);
    setResult(null);
    setError(null);
    setChatMessages([]);
    setShowChat(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <FileSearch size={24} />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 leading-tight">Smart Analyst</h1>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">AI Powered Document Intelligence</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs font-medium text-slate-400 hidden sm:inline-block">Powered by Gemini 3 Pro</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Upload & Options */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Upload size={16} className="text-indigo-600" />
                อัปโหลดเอกสาร
              </h2>
              
              {!fileData ? (
                <div 
                  {...getRootProps()} 
                  className={cn(
                    "border-2 border-dashed rounded-xl p-8 transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-4",
                    isDragActive ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:border-indigo-400 hover:bg-slate-50"
                  )}
                >
                  <input {...getInputProps()} />
                  <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
                    <Upload size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-700">ลากไฟล์มาวางที่นี่ หรือคลิกเพื่อเลือกไฟล์</p>
                    <p className="text-xs text-slate-400 mt-1">รองรับ PDF, JPG, PNG (สูงสุด 10MB)</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-indigo-600 shadow-sm">
                      {fileData.file.type === 'application/pdf' ? <FileText size={20} /> : <FileSearch size={20} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{fileData.file.name}</p>
                      <p className="text-xs text-slate-500">{(fileData.file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    <button 
                      onClick={reset}
                      className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition-colors"
                    >
                      <AlertCircle size={18} />
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                <FileSearch size={16} className="text-indigo-600" />
                เลือกโหมดการวิเคราะห์
              </h2>
              
              <div className="grid grid-cols-1 gap-3">
                {[
                  { id: 'general', label: 'สรุปทั่วไป', icon: FileText, desc: 'สรุปประเด็นสำคัญและสิ่งที่ต้องทำ' },
                  { id: 'legal', label: 'นักกฎหมาย', icon: ShieldAlert, desc: 'วิเคราะห์จุดเสี่ยงและข้อสัญญาสำคัญ' },
                  { id: 'student', label: 'นักเรียน/นักศึกษา', icon: GraduationCap, desc: 'สรุปเนื้อหาและสร้างข้อสอบ' },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setMode(item.id as AnalysisMode)}
                    className={cn(
                      "flex items-start gap-4 p-4 rounded-xl border transition-all text-left",
                      mode === item.id 
                        ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600" 
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                    )}
                  >
                    <div className={cn(
                      "mt-1 p-2 rounded-lg",
                      mode === item.id ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"
                    )}>
                      <item.icon size={18} />
                    </div>
                    <div>
                      <p className={cn("text-sm font-bold", mode === item.id ? "text-indigo-900" : "text-slate-900")}>
                        {item.label}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                    </div>
                  </button>
                ))}
              </div>

              <button
                disabled={!fileData || isAnalyzing}
                onClick={handleAnalyze}
                className={cn(
                  "w-full mt-6 py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg",
                  !fileData || isAnalyzing
                    ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                    : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200"
                )}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    กำลังวิเคราะห์...
                  </>
                ) : (
                  <>
                    เริ่มการวิเคราะห์
                    <ArrowRight size={20} />
                  </>
                )}
              </button>
            </section>
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {!result && !isAnalyzing && !error ? (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white border border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[400px]"
                >
                  <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mb-6">
                    <FileSearch size={40} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">พร้อมวิเคราะห์เอกสารของคุณ</h3>
                  <p className="text-slate-500 mt-2 max-w-xs">
                    อัปโหลดไฟล์ PDF หรือรูปภาพ และเลือกโหมดที่ต้องการเพื่อเริ่มต้น
                  </p>
                </motion.div>
              ) : isAnalyzing ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-white border border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[400px]"
                >
                  <Loader2 size={48} className="text-indigo-600 animate-spin mb-6" />
                  <h3 className="text-lg font-bold text-slate-900">กำลังประมวลผลด้วย AI...</h3>
                  <p className="text-slate-500 mt-2">Gemini กำลังอ่านและวิเคราะห์เอกสารของคุณ โปรดรอสักครู่</p>
                  
                  <div className="mt-8 w-full max-w-xs bg-slate-100 h-2 rounded-full overflow-hidden">
                    <motion.div 
                      className="bg-indigo-600 h-full"
                      animate={{ width: ["0%", "100%"] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    />
                  </div>
                </motion.div>
              ) : error ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-red-50 border border-red-100 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[400px]"
                >
                  <AlertCircle size={48} className="text-red-500 mb-6" />
                  <h3 className="text-lg font-bold text-red-900">เกิดข้อผิดพลาด</h3>
                  <p className="text-red-700 mt-2">{error}</p>
                  <button 
                    onClick={handleAnalyze}
                    className="mt-6 px-6 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 transition-colors"
                  >
                    ลองใหม่อีกครั้ง
                  </button>
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
                >
                  <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={18} className="text-emerald-500" />
                      <span className="text-sm font-bold text-slate-700">ผลการวิเคราะห์</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={copyToClipboard}
                        className="p-2 hover:bg-white rounded-lg text-slate-500 hover:text-indigo-600 transition-all flex items-center gap-1.5 text-xs font-medium border border-transparent hover:border-slate-200"
                      >
                        {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                        {copied ? 'คัดลอกแล้ว' : 'คัดลอก'}
                      </button>
                    </div>
                  </div>
                  <div className="p-8">
                    <div className="markdown-body">
                      <Markdown>{result}</Markdown>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>
      </main>

      {/* Chat Bot Toggle Button */}
      {fileData && (
        <button
          onClick={() => setShowChat(true)}
          className="fixed bottom-8 right-8 w-14 h-14 bg-indigo-600 text-white rounded-full shadow-2xl shadow-indigo-300 flex items-center justify-center hover:bg-indigo-700 hover:scale-110 transition-all z-40"
        >
          <MessageSquare size={24} />
          {chatMessages.length > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
              {chatMessages.length}
            </span>
          )}
        </button>
      )}

      {/* Chat Window Overlay */}
      <AnimatePresence>
        {showChat && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowChat(false)}
              className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-50"
            />
            <motion.div 
              initial={{ opacity: 0, x: 400 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 400 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl z-50 flex flex-col"
            >
              {/* Chat Header */}
              <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-white">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                    <Bot size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">แชตถาม-ตอบ</h3>
                    <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                      AI Assistant Online
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowChat(false)}
                  className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
                {chatMessages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-50">
                    <MessageSquare size={40} className="text-slate-300 mb-4" />
                    <p className="text-sm font-medium text-slate-500">
                      คุณสามารถถามคำถามเกี่ยวกับเอกสารนี้ได้เลย<br/>เช่น "สรุปใจความสำคัญให้หน่อย"
                    </p>
                  </div>
                )}
                {chatMessages.map((msg, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "flex gap-3 max-w-[85%]",
                      msg.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
                    )}
                  >
                    <div className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm",
                      msg.role === 'user' ? "bg-indigo-600 text-white" : "bg-white text-indigo-600 border border-slate-200"
                    )}>
                      {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                    </div>
                    <div className={cn(
                      "p-3 rounded-2xl text-sm leading-relaxed shadow-sm",
                      msg.role === 'user' 
                        ? "bg-indigo-600 text-white rounded-tr-none" 
                        : "bg-white text-slate-700 rounded-tl-none border border-slate-100"
                    )}>
                      {msg.role === 'model' ? (
                        <div className="markdown-body text-sm">
                          <Markdown>{msg.text}</Markdown>
                        </div>
                      ) : (
                        msg.text
                      )}
                    </div>
                  </motion.div>
                ))}
                {isChatting && (
                  <div className="flex gap-3 mr-auto max-w-[85%]">
                    <div className="w-8 h-8 bg-white border border-slate-200 rounded-lg flex items-center justify-center text-indigo-600 shadow-sm">
                      <Bot size={16} />
                    </div>
                    <div className="bg-white border border-slate-100 p-3 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" />
                      <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                      <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.4s]" />
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Chat Input */}
              <div className="p-4 border-t border-slate-200 bg-white">
                <form 
                  onSubmit={handleSendMessage}
                  className="relative flex items-center"
                >
                  <input 
                    type="text"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    placeholder="พิมพ์คำถามของคุณที่นี่..."
                    disabled={isChatting}
                    className="w-full bg-slate-100 border-none rounded-xl py-3 pl-4 pr-12 text-sm focus:ring-2 focus:ring-indigo-500 transition-all"
                  />
                  <button 
                    type="submit"
                    disabled={!userInput.trim() || isChatting}
                    className={cn(
                      "absolute right-2 p-2 rounded-lg transition-all",
                      !userInput.trim() || isChatting 
                        ? "text-slate-300" 
                        : "text-indigo-600 hover:bg-indigo-50"
                    )}
                  >
                    <Send size={20} />
                  </button>
                </form>
                <p className="text-[10px] text-slate-400 mt-3 text-center">
                  AI อาจให้ข้อมูลที่คลาดเคลื่อน โปรดตรวจสอบข้อมูลที่สำคัญเสมอ
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Footer Info */}
      <footer className="max-w-5xl mx-auto px-4 mt-12 text-center">
        <p className="text-xs text-slate-400">
          เอกสารของคุณจะถูกประมวลผลผ่าน Gemini API และไม่มีการเก็บข้อมูลถาวรในระบบนี้
        </p>
      </footer>
    </div>
  );
}
