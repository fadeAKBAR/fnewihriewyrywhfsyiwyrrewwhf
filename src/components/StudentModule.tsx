import { useEffect, useState, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { AlertTriangle, Maximize, ShieldAlert, LogOut, ExternalLink, ShieldCheck, Info } from 'lucide-react';

interface StudentModuleProps {
  name: string;
  onExit: () => void;
}

export default function StudentModule({ name, onExit }: StudentModuleProps) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [examStarted, setExamStarted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize Socket
  useEffect(() => {
    const newSocket = io();
    setSocket(newSocket);
    
    newSocket.on('connect', () => {
      newSocket.emit('student:join', name);
    });

    newSocket.on('student:error', (data: { message: string }) => {
      setErrorMessage(data.message);
      setExamStarted(false);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [name]);

  // Fullscreen Detection
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFull = !!document.fullscreenElement;
      setIsFullscreen(isFull);
      
      if (examStarted && !isFull) {
        logAlert('DANGER', 'Keluar dari mode Layar Penuh');
        setWarningCount(prev => prev + 1);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [examStarted]);

  // Visibility & Focus Detection
  useEffect(() => {
    if (!examStarted) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        logAlert('DANGER', 'Berpindah Tab / Menutup Jendela Browser');
        setWarningCount(prev => prev + 1);
      }
    };

    const handleBlur = () => {
      // Small timeout to prevent false positives when clicking inside iframe on some mobile browsers
      setTimeout(() => {
        if (!document.hasFocus()) {
          logAlert('WARNING', 'Kehilangan Fokus (Mengecilkan browser / klik di luar)');
          setWarningCount(prev => prev + 1);
        }
      }, 100);
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    
    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
    };
  }, [examStarted]);

  // Input Blocking
  useEffect(() => {
    if (!examStarted) return;

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      logAlert('INFO', 'Mencoba Klik Kanan');
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrl = e.ctrlKey || e.metaKey;
      
      if (isCtrl && (e.key === 'c' || e.key === 'v' || e.key === 'u' || e.key === 's')) {
        e.preventDefault();
        logAlert('WARNING', `Mencoba shortcut keyboard: ${e.key.toUpperCase()}`);
      }

      if (e.key === 'F12' || e.key === 'PrintScreen') {
        e.preventDefault();
        logAlert('DANGER', `Mencoba menggunakan: ${e.key}`);
      }

      if (e.key === 'PrintScreen') {
        logAlert('DANGER', 'Deteksi Penggunaan PrintScreen / Screenshot');
      }
    };

    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [examStarted]);

  const logAlert = (type: string, message: string) => {
    socket?.emit('student:alert', { type, message });
  };

  const startExam = async () => {
    if (errorMessage) return;
    try {
      if (containerRef.current) {
        if (containerRef.current.requestFullscreen) {
          await containerRef.current.requestFullscreen();
        } else if ((containerRef.current as any).webkitRequestFullscreen) {
          await (containerRef.current as any).webkitRequestFullscreen();
        }
        setExamStarted(true);
        setIsFullscreen(true);
      }
    } catch (err) {
      alert('Gagal memasuki mode layar penuh. Harap izinkan fullscreen untuk memulai ujian.');
    }
  };

  return (
    <div ref={containerRef} className="fixed inset-0 bg-slate-50 z-50 flex flex-col font-sans overflow-hidden">
      {errorMessage ? (
        <div className="flex-1 flex items-center justify-center p-6 text-center bg-slate-100">
          <div className="max-w-md w-full bg-white rounded-xl p-8 shadow-sm border border-red-200 space-y-6">
            <ShieldAlert className="w-16 h-16 text-red-600 mx-auto" />
            <h2 className="text-xl font-bold text-slate-900">Akses Ditolak</h2>
            <p className="text-slate-600 text-sm">{errorMessage}</p>
            <button onClick={onExit} className="w-full py-3 bg-slate-900 text-white rounded-lg font-bold uppercase tracking-widest text-xs">
              Kembali ke Menu Utama
            </button>
          </div>
        </div>
      ) : !examStarted ? (
        <div className="flex-1 flex items-center justify-center p-4 text-center bg-slate-100/50">
          <div className="max-w-md w-full bg-white rounded-xl p-6 md:p-8 shadow-sm border border-slate-200 space-y-6 md:space-y-8">
            <div className="flex justify-center">
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                <ShieldAlert className="w-8 h-8 md:w-12 md:h-12 text-blue-600" />
              </div>
            </div>
            
            <div className="space-y-2">
              <h2 className="text-lg md:text-xl font-bold text-slate-900 tracking-tight text-balance">Examination Protocol</h2>
              <p className="text-slate-500 text-[10px] uppercase tracking-widest font-bold">
                Student: {name}
              </p>
            </div>

            <div className="bg-slate-50 rounded-lg p-4 md:p-5 border border-slate-100">
              <ul className="text-left space-y-3 md:space-y-4 text-xs md:text-sm text-slate-600">
                <li className="flex items-start gap-3">
                  <div className="mt-1 flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full" />
                  <p>Wajib menggunakan mode <span className="font-bold text-slate-900">Layar Penuh</span>.</p>
                </li>
                <li className="flex items-start gap-3">
                  <div className="mt-1 flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full" />
                  <p>Semua perpindahan tab akan <span className="font-bold text-slate-900">tercatat otomatis</span>.</p>
                </li>
                <li className="flex items-start gap-3">
                  <div className="mt-1 flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full" />
                  <p>Klik kanan dan Copy-Paste <span className="font-bold text-slate-900">tidak diizinkan</span>.</p>
                </li>
              </ul>
            </div>

            <button
              onClick={startExam}
              className="w-full py-3 md:py-4 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-all flex items-center justify-center space-x-2 shadow-blue-100 shadow-xl active:scale-[0.98]"
            >
              <Maximize className="w-4 h-4 md:w-5 md:h-5" />
              <span className="text-sm md:text-base tracking-tight">INITIALIZE SECURE SESSION</span>
            </button>
            
            <button onClick={onExit} className="text-slate-400 text-[10px] uppercase font-bold tracking-widest hover:text-slate-600 active:text-slate-800">
              ABORT AND RETURN
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col relative overflow-hidden h-full">
          {/* Header Bar - More compact on mobile */}
          <header className="h-10 md:h-12 bg-white border-b border-slate-200 flex items-center justify-between px-3 md:px-6 flex-shrink-0">
            <div className="flex items-center gap-2 md:gap-4 overflow-hidden">
              <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
                <span className="flex h-1.5 w-1.5 md:h-2 md:w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <p className="hidden md:block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active</p>
              </div>
              <div className="h-3 md:h-4 w-px bg-slate-200"></div>
              <p className="text-[11px] md:text-xs font-bold text-slate-700 truncate max-w-[120px]">{name}</p>
            </div>
            
            <div className="flex items-center gap-2 md:gap-6">
              {warningCount > 0 && (
                <div className="flex items-center gap-1 px-1.5 py-0.5 md:px-3 md:py-1 bg-red-50 text-red-600 rounded-md border border-red-100">
                  <AlertTriangle className="w-3 h-3" />
                  <span className="text-[9px] md:text-[10px] font-bold uppercase shrink-0">Log: {warningCount}</span>
                </div>
              )}
              <button 
                onClick={() => {
                  if(confirm('Akhiri sesi dan keluar?')) {
                    onExit();
                  }
                }}
                className="px-2 py-1 bg-slate-900 text-white rounded-md text-[9px] md:text-[10px] font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors"
              >
                Exit
              </button>
            </div>
          </header>

          {/* Warning Overlay when not fullscreen */}
          {!isFullscreen && (
            <div className="absolute inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="max-w-sm w-full bg-white rounded-xl p-6 md:p-8 text-center space-y-4 md:space-y-6 shadow-2xl border border-red-200">
                <div className="w-12 h-12 md:w-16 md:h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-6 h-6 md:w-8 md:h-8 text-red-600" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base md:text-lg font-bold text-slate-900 tracking-tight">PROTOCOL BREACH</h3>
                  <p className="text-slate-500 text-xs md:text-sm">
                    Mode Layar Penuh wajib aktif selama ujian berlangsung.
                  </p>
                </div>
                <button
                  onClick={startExam}
                  className="w-full py-3 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 transition-all flex items-center justify-center space-x-2"
                >
                  <Maximize className="w-4 h-4" />
                  <span className="text-sm">RESTORE FULLSCREEN</span>
                </button>
              </div>
            </div>
          )}

          {/* The LMS Iframe */}
          <div className="flex-1 bg-slate-200 relative overflow-hidden flex flex-col h-full">
            <div className="bg-blue-50 border-b border-blue-100 p-2 text-[10px] text-blue-700 flex flex-col items-center justify-center gap-1 text-center leading-tight">
              <div className="flex items-center gap-1.5">
                <Info className="w-3 h-3 shrink-0" />
                <span className="font-bold">PENTING: Masalah Login?</span>
              </div>
              <span>Harap izinkan "Third-party Cookies" di Chrome HP Anda atau gunakan HTTPS jika tersedia.</span>
            </div>
            <iframe 
              src="https://lms-smkn3soppeng.com/" 
              className="w-full h-full border-none bg-white flex-1"
              title="LMS SMKN 3 Soppeng"
              sandbox="allow-forms allow-scripts allow-same-origin allow-popups allow-storage-access-by-user-activation allow-modals"
              allow="geolocation; microphone; camera; clipboard-read; clipboard-write; storage-access"
            />
          </div>
        </div>
      )}
    </div>
  );
}
