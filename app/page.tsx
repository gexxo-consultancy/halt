'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithCustomToken, 
  signInAnonymously, 
  onAuthStateChanged, 
  signOut
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp,
  limit
} from 'firebase/firestore';
import { 
  Heart, 
  Sun, 
  Moon, 
  BookOpen, 
  Calendar as CalendarIcon, 
  PenLine, 
  X, 
  ChevronLeft, 
  ChevronRight,
  Flower2,
  Leaf,
  Smartphone,
  Share,
  MoreVertical,
  Bell,
  Download
} from 'lucide-react';

// --- TypeScript Definitions ---
declare global {
  interface Window {
    __firebase_config?: string;
    __app_id?: string;
    __initial_auth_token?: string;
  }
}

// --- Firebase Configuration ---

const localFirebaseConfig = {
  apiKey: "AIzaSyBzuuyFOT0CswIvgzj5tHGifNqDn2qijqA",
  authDomain: "halt-journal.firebaseapp.com",
  projectId: "halt-journal",
  storageBucket: "halt-journal.firebasestorage.app",
  messagingSenderId: "370897190284",
  appId: "1:370897190284:web:197b3d8220e3ed1d9f6aa9"
};

// --- INITIALIZATION LOGIC ---
let app: any = null;
let auth: any = null;
let db: any = null;
let appId = 'halt-journal'; 

// Initialize immediately if in browser environment
if (typeof window !== 'undefined') {
  try {
    let configToUse = localFirebaseConfig;

    if (typeof window.__firebase_config !== 'undefined') {
       try {
         configToUse = JSON.parse(window.__firebase_config || '{}');
         if (window.__app_id) {
           appId = window.__app_id.replace(/[^a-zA-Z0-9_-]/g, '_');
         }
       } catch (err) {
         console.error("Error parsing preview config", err);
       }
    }

    if (!getApps().length) {
      app = initializeApp(configToUse);
    } else {
      app = getApp();
    }

    auth = getAuth(app);
    db = getFirestore(app);

  } catch (e) {
    console.error("Firebase initialization error:", e);
  }
}


// --- Branding Constants ---
const BRAND = {
  orange: '#ff8e00',
  yellow: '#fff001',
  darkGrey: '#556370',
  teal: '#71cab8',
  cream: '#fcf5ef',
  white: '#ffffff'
};

// --- Components ---

// 1. Install Banner Component
const InstallBanner = ({ onOpenInstallGuide }: { onOpenInstallGuide: () => void }) => {
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const checkStandalone = () => {
      // Safety check for navigator in SSR
      if (typeof window === 'undefined') return false;
      return (window.matchMedia('(display-mode: standalone)').matches) || 
             ((window.navigator as any).standalone) || 
             document.referrer.includes('android-app://');
    };
    setIsStandalone(checkStandalone());
  }, []);

  if (isStandalone) return null;

  return (
    <div className="fixed bottom-24 left-4 right-4 text-white p-4 rounded-xl shadow-xl z-30 flex items-center justify-between animate-fade-in" style={{ backgroundColor: BRAND.darkGrey }}>
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg text-white" style={{ backgroundColor: BRAND.orange }}>
          <Download size={20} />
        </div>
        <div className="text-sm font-poppins">
          <p className="font-bold">Install App</p>
          <p className="opacity-80 text-xs">Add to home screen for easy access</p>
        </div>
      </div>
      <button 
        onClick={onOpenInstallGuide}
        className="bg-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-stone-100 transition-colors font-poppins"
        style={{ color: BRAND.darkGrey }}
      >
        Install
      </button>
    </div>
  );
};

// 2. Install Modal
const InstallModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4 font-poppins">
      <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden animate-slide-up p-6">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl" style={{ backgroundColor: `${BRAND.orange}20` }}>
              <Smartphone size={24} style={{ color: BRAND.orange }} />
            </div>
            <h3 className="font-playfair text-xl font-bold" style={{ color: BRAND.darkGrey }}>Save to Phone</h3>
          </div>
          <button onClick={onClose} className="p-1 text-stone-400 hover:text-stone-800">
            <X size={24} />
          </button>
        </div>
        
        <p className="text-sm mb-6 leading-relaxed" style={{ color: BRAND.darkGrey }}>
          This app doesn't take up space like a normal app. Save it to your home screen to check in daily.
        </p>

        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-stone-100" style={{ backgroundColor: BRAND.cream }}>
            <strong className="block mb-2 flex items-center gap-2" style={{ color: BRAND.darkGrey }}>
              <span className="text-xs bg-white px-1.5 py-0.5 rounded border border-stone-200">iPhone</span> iOS
            </strong>
            <p className="text-sm" style={{ color: BRAND.darkGrey }}>
              1. Tap the <Share size={14} className="inline mx-1 text-blue-500"/> Share button below.<br/>
              2. Scroll down and tap <strong>"Add to Home Screen"</strong>.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-stone-100" style={{ backgroundColor: BRAND.cream }}>
            <strong className="block mb-2 flex items-center gap-2" style={{ color: BRAND.darkGrey }}>
              <span className="text-xs bg-white px-1.5 py-0.5 rounded border border-stone-200">Android</span> Chrome
            </strong>
            <p className="text-sm" style={{ color: BRAND.darkGrey }}>
              1. Tap the three dots <MoreVertical size={14} className="inline mx-1 text-stone-400"/> top right.<br/>
              2. Tap <strong>"Add to Home Screen"</strong> or "Install App".
            </p>
          </div>
        </div>

        <button 
          onClick={onClose}
          className="w-full text-white py-4 rounded-xl font-medium mt-6 transition-colors"
          style={{ backgroundColor: BRAND.darkGrey }}
        >
          Got it
        </button>
      </div>
    </div>
  );
};

// 3. Navigation / Layout
const Layout = ({ children, user, activeTab, setActiveTab, showInstallGuide }: any) => (
  <div className="min-h-screen font-poppins flex flex-col max-w-md mx-auto shadow-2xl border-x border-stone-200" style={{ backgroundColor: BRAND.cream, color: BRAND.darkGrey }}>
    {/* Google Fonts Import */}
    <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Poppins:wght@300;400;500;600&family=Sacramento&display=swap');
        
        .font-playfair { font-family: 'Playfair Display', serif; }
        .font-poppins { font-family: 'Poppins', sans-serif; }
        .font-script { font-family: 'Sacramento', cursive; }
        
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #ddd; border-radius: 3px; }

        @keyframes slide-up {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        .animate-slide-up {
          animation: slide-up 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
    `}} />

    {/* Header */}
    <header className="bg-white p-4 sticky top-0 z-10 border-b border-stone-100 flex justify-center items-center h-20">
      <div className="flex items-center gap-3">
        <div className="flex flex-col items-start">
            <div className="flex items-baseline gap-1">
                <span className="font-script text-4xl" style={{ color: BRAND.orange, transform: 'rotate(-5deg)' }}>Silke</span>
                <span className="font-sans font-bold text-2xl tracking-tight" style={{ color: BRAND.darkGrey }}>Holguin</span>
            </div>
            <span className="text-[0.65rem] uppercase tracking-[0.15em] w-full text-center mt-[-4px]" style={{ color: BRAND.darkGrey }}>Certified Health Coach</span>
        </div>
      </div>
    </header>

    {/* Main Content */}
    <main className="flex-1 overflow-y-auto pb-24 relative">
      {children}
    </main>

    <InstallBanner onOpenInstallGuide={showInstallGuide} />

    {/* Bottom Nav */}
    {user && (
      <nav className="bg-white border-t border-stone-100 fixed bottom-0 w-full max-w-md flex justify-around py-4 pb-8 z-20 text-xs font-medium">
        <NavBtn 
          icon={Sun} 
          label="Today" 
          active={activeTab === 'today'} 
          onClick={() => setActiveTab('today')} 
        />
        <NavBtn 
          icon={CalendarIcon} 
          label="Journal" 
          active={activeTab === 'journal'} 
          onClick={() => setActiveTab('journal')} 
        />
        <NavBtn 
          icon={BookOpen} 
          label="Guidance" 
          active={activeTab === 'guide'} 
          onClick={() => setActiveTab('guide')} 
        />
      </nav>
    )}
  </div>
);

const NavBtn = ({ icon: Icon, label, active, onClick }: any) => (
  <button 
    onClick={onClick}
    className="flex flex-col items-center gap-1 transition-colors"
    style={{ color: active ? BRAND.orange : '#9ca3af' }}
  >
    <Icon size={24} strokeWidth={active ? 2.5 : 2} />
    <span>{label}</span>
  </button>
);

// 4. Today's Dashboard
const TodayView = ({ userId, onCheckIn }: any) => {
  const [dateKey, setDateKey] = useState('');
  const [entries, setEntries] = useState<any>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setDateKey(new Date().toISOString().split('T')[0]);
  }, []);

  useEffect(() => {
    // FIX: Added 'db' to the check here. If DB isn't ready, we don't run the query.
    if (!userId || !dateKey || !db) return;

    try {
      const q = query(collection(db, 'artifacts', appId, 'users', userId, 'checkins'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const todaysData: any = {};
        snapshot.forEach((doc) => {
          const data = doc.data();
          if (data.date === dateKey) {
            todaysData[data.timeOfDay] = data;
          }
        });
        setEntries(todaysData);
        setLoading(false);
      }, (error) => {
        console.error("Snapshot error", error);
        setLoading(false); // Ensure we stop loading on error
      });
      return () => unsubscribe();
    } catch (err) {
      console.error("Error setting up listener:", err);
      setLoading(false);
    }
  }, [userId, dateKey]);

  const TimeCard = ({ time, icon: Icon, title, subtitle, iconColor, bgClass }: any) => {
    const entry = entries[time];
    const isComplete = !!entry;

    return (
      <div 
        onClick={() => onCheckIn(time, entry)}
        className={`
          relative overflow-hidden rounded-2xl p-6 transition-all cursor-pointer border shadow-sm hover:shadow-md
        `}
        style={{ 
          backgroundColor: BRAND.white,
          borderColor: isComplete ? 'transparent' : '#e5e7eb'
        }}
      >
        {isComplete && (
          <div className="absolute top-0 right-0 px-3 py-1 rounded-bl-xl text-xs font-bold uppercase tracking-wider text-white" style={{ backgroundColor: BRAND.teal }}>
            Checked In
          </div>
        )}
        
        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-xl ${isComplete ? 'opacity-40' : ''} ${bgClass}`}>
            <Icon size={24} style={{ color: iconColor }} />
          </div>
          <div className="flex-1">
            <h3 className="font-playfair text-xl font-bold mb-1" style={{ color: BRAND.darkGrey }}>{title}</h3>
            <p className="text-sm mb-3 opacity-80">{subtitle}</p>
            
            {isComplete ? (
              <div className="mt-2 p-3 rounded-lg border border-stone-100 italic text-sm" style={{ backgroundColor: BRAND.cream, color: BRAND.darkGrey }}>
                "{entry.note}" <span className="ml-1 text-xl">{entry.emoji}</span>
              </div>
            ) : (
              <div className="mt-2 inline-flex items-center text-sm font-medium group" style={{ color: BRAND.orange }}>
                Start HALT Check-in <ChevronRight size={16} className="ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading || !dateKey) return <div className="p-8 text-center opacity-50 font-poppins">Loading your space...</div>;

  return (
    <div className="p-4 space-y-6">
      <div className="p-8 rounded-2xl text-center mb-8 border border-stone-100" style={{ backgroundColor: BRAND.white }}>
        <h2 className="font-playfair text-3xl mb-3" style={{ color: BRAND.darkGrey }}>Hello, friend.</h2>
        <p className="text-sm leading-relaxed opacity-80">Remember: One bite doesn't have to turn into a binge. One "off" moment doesn't ruin your day.</p>
      </div>

      <div className="space-y-4">
        <TimeCard 
          time="morning" 
          icon={Sun} 
          title="Morning" 
          subtitle="Start your day with intention." 
          iconColor={BRAND.orange}
          bgClass="bg-orange-50"
        />
        <TimeCard 
          time="afternoon" 
          icon={Sun} 
          title="Afternoon" 
          subtitle="A gentle midday reset." 
          iconColor="#eab308"
          bgClass="bg-yellow-50"
        />
        <TimeCard 
          time="evening" 
          icon={Moon} 
          title="Evening" 
          subtitle="Reflect before rest." 
          iconColor={BRAND.darkGrey}
          bgClass="bg-slate-100"
        />
      </div>
    </div>
  );
};

// 5. Check-In Flow Modal
const CheckInModal = ({ isOpen, onClose, timeOfDay, userId, existingEntry }: any) => {
  const [step, setStep] = useState(1);
  const [note, setNote] = useState(existingEntry?.note || '');
  const [emoji, setEmoji] = useState(existingEntry?.emoji || '');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setNote(existingEntry?.note || '');
      setEmoji(existingEntry?.emoji || '');
    }
  }, [isOpen, existingEntry]);

  if (!isOpen) return null;

const handleSave = async () => {
    // 1. Safety Checks
    if (!db) {
      alert("Cannot save: Database not connected.");
      return;
    }
    if (!userId) {
      alert("Cannot save: User ID is missing. Please refresh the page.");
      return;
    }

    setIsSaving(true);
    const dateKey = new Date().toISOString().split('T')[0];
    const docId = `${dateKey}-${timeOfDay}`;
    
    try {
      // 2. Debugging Log (Check your browser console if the alert isn't clear)
      console.log(`Saving to path: artifacts/${appId}/users/${userId}/checkins/${docId}`);
      
      await setDoc(doc(db, 'artifacts', appId, 'users', userId, 'checkins', docId), {
        date: dateKey,
        timeOfDay,
        note,
        emoji,
        timestamp: serverTimestamp()
      });
      onClose();
    } catch (e: any) {
      console.error("Full save error:", e);
      // 3. SHOW THE REAL ERROR
      // This will pop up with the specific reason (e.g. "Missing or insufficient permissions")
      alert(`Save failed: ${e.message}`); 
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 font-poppins">
      <div className="bg-white w-full max-w-md h-[90vh] sm:h-auto sm:rounded-3xl rounded-t-3xl flex flex-col shadow-2xl overflow-hidden animate-slide-up">
        
        {/* Header */}
        <div className="p-4 border-b border-stone-100 flex justify-between items-center">
          <button onClick={() => step > 1 ? setStep(step - 1) : onClose()} className="p-2 text-stone-400 hover:text-stone-800">
            <ChevronLeft />
          </button>
          <span className="font-bold capitalize font-playfair text-lg" style={{ color: BRAND.darkGrey }}>{timeOfDay} Check-in</span>
          <button onClick={onClose} className="p-2 text-stone-400 hover:text-stone-800">
            <X />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 1 && (
            <div className="space-y-6 animate-fade-in">
              <div className="text-center mb-8">
                <div className="inline-block p-3 rounded-full mb-4" style={{ backgroundColor: `${BRAND.teal}20` }}>
                  <Heart size={32} fill={BRAND.teal} className="opacity-50" stroke="none" />
                </div>
                <h3 className="text-3xl font-playfair font-bold mb-2" style={{ color: BRAND.darkGrey }}>H.A.L.T.</h3>
                <p className="opacity-60">Stop + Check In With Your Needs</p>
              </div>

              <div className="space-y-3">
                <HaltItem letter="H" question="Am I Hungry?" />
                <HaltItem letter="A" question="Am I Angry, Anxious, or Avoiding something?" />
                <HaltItem letter="L" question="Am I Lonely, flat, or bored?" />
                <HaltItem letter="T" question="Am I Tired, Tense, or craving a Treat to fix everything?" />
              </div>

              <button 
                onClick={() => setStep(2)}
                className="w-full text-white py-4 rounded-xl font-medium mt-8 shadow-lg transition-all hover:opacity-90"
                style={{ backgroundColor: BRAND.darkGrey }}
              >
                I've Checked In
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-fade-in">
              <div className="text-center mb-6">
                <h3 className="text-2xl font-playfair font-bold mb-2" style={{ color: BRAND.darkGrey }}>How are you feeling?</h3>
                <p className="opacity-60 text-sm">Simply jot down a word, emoji, or feeling.</p>
              </div>

              <div className="grid grid-cols-5 gap-2 mb-6">
                {['😊', '😌', '😐', '😣', '😤', '😴', '😢', '🤪', '🧘‍♀️', '💪'].map(em => (
                  <button 
                    key={em}
                    onClick={() => setEmoji(em)}
                    className={`text-2xl p-3 rounded-xl transition-all ${emoji === em ? 'scale-110 shadow-inner' : 'hover:bg-stone-50'}`}
                    style={{ backgroundColor: emoji === em ? `${BRAND.teal}30` : BRAND.cream }}
                  >
                    {em}
                  </button>
                ))}
              </div>

              <textarea 
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="I'm feeling..."
                className="w-full h-32 p-4 border-0 rounded-xl placeholder:text-stone-400 focus:ring-2 transition-all resize-none"
                style={{ backgroundColor: BRAND.cream, color: BRAND.darkGrey, outlineColor: BRAND.teal }}
              />

              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="w-full text-white py-4 rounded-xl font-medium shadow-lg transition-all hover:opacity-90"
                style={{ backgroundColor: BRAND.orange }}
              >
                {isSaving ? 'Saving...' : 'Save Check-in'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const HaltItem = ({ letter, question }: any) => (
  <div className="flex gap-4 p-4 rounded-xl border border-stone-100 bg-white">
    <span className="font-playfair font-bold text-xl" style={{ color: BRAND.teal }}>{letter}</span>
    <span className="text-sm leading-relaxed opacity-80">{question}</span>
  </div>
);

// 6. History / Journal View
const JournalView = ({ userId }: any) => {
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // FIX: Added !db check
    if (!userId || !db) return;
    
    try {
      const q = query(
        collection(db, 'artifacts', appId, 'users', userId, 'checkins'),
        orderBy('date', 'desc'),
        limit(90)
      );
      
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const data: any[] = [];
        snapshot.forEach((doc) => data.push(doc.data()));
        setEntries(data);
        setLoading(false);
      }, (error) => {
        console.error("Journal load error", error);
        setLoading(false);
      });
      return () => unsubscribe();
    } catch(err) {
      console.error("Journal setup error", err);
      setLoading(false);
    }
  }, [userId]);

  const grouped = useMemo(() => {
    const groups: any = {};
    entries.forEach(e => {
      if (!groups[e.date]) groups[e.date] = [];
      groups[e.date].push(e);
    });
    return groups;
  }, [entries]);

  if (loading) return <div className="p-8 text-center opacity-50 font-poppins">Loading journal...</div>;

  return (
    <div className="p-4 space-y-6">
      <h2 className="font-playfair text-2xl font-bold px-2" style={{ color: BRAND.darkGrey }}>My 90 Days</h2>
      
      {Object.keys(grouped).length === 0 ? (
        <div className="text-center py-12 rounded-2xl border-2 border-dashed border-stone-200 bg-white">
          <PenLine className="mx-auto text-stone-300 mb-4" size={32} />
          <p className="text-stone-500">No entries yet. Start today!</p>
        </div>
      ) : (
        Object.keys(grouped).map(date => (
          <div key={date} className="bg-white border border-stone-100 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b border-stone-100 flex justify-between items-center" style={{ backgroundColor: `${BRAND.cream}` }}>
              <span className="font-bold font-playfair" style={{ color: BRAND.darkGrey }}>
                {new Date(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              </span>
            </div>
            <div className="divide-y divide-stone-50">
              {grouped[date].map((entry: any, i: number) => (
                <div key={i} className="p-4 flex gap-3 items-start">
                  <div className="mt-1">
                    {entry.timeOfDay === 'morning' && <Sun size={16} style={{ color: BRAND.orange }} />}
                    {entry.timeOfDay === 'afternoon' && <Sun size={16} style={{ color: '#eab308' }} />}
                    {entry.timeOfDay === 'evening' && <Moon size={16} style={{ color: BRAND.darkGrey }} />}
                  </div>
                  <div>
                    <span className="text-xs font-bold opacity-40 uppercase tracking-wider mb-1 block">{entry.timeOfDay}</span>
                    <p style={{ color: BRAND.darkGrey }}>{entry.emoji} {entry.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

// 7. Guidance / Mindset View
const GuideView = ({ showInstallGuide }: any) => {
  const [permission, setPermission] = useState('default');

  useEffect(() => {
    // FIX: Safety check for Notification API
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  const requestPermission = async () => {
    if (!('Notification' in window)) {
      alert("Your browser doesn't support notifications.");
      return;
    }
    const perm = await Notification.requestPermission();
    setPermission(perm);
    if (perm === 'granted') {
      new Notification("Reminders enabled!", {
        body: "We will gently remind you to check in.",
      });
    }
  };

  const getGoogleCalendarUrl = (hour: number) => {
    const now = new Date();
    const start = new Date(now);
    start.setDate(start.getDate() + 1);
    start.setHours(hour, 0, 0, 0);
    const fmt = (d: Date) => d.toISOString().replace(/-|:|\.\d+/g, '').slice(0, 15) + 'Z';
    const startStr = fmt(start);
    start.setMinutes(15);
    const endStr = fmt(start);
    const title = "HALT Check-in";
    const details = "Take a gentle pause. Check in with your needs.";
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${startStr}/${endStr}&details=${encodeURIComponent(details)}&recur=RRULE:FREQ=DAILY`;
  };

  return (
    <div className="p-4 space-y-6">
      {/* Hero Section */}
      <div className="relative h-64 rounded-2xl overflow-hidden mb-6 shadow-md bg-stone-200">
        <img 
          src="/silke.jpg" 
          alt="Silke Holguin"
          className="w-full h-full object-cover"
          onError={(e: any) => {
            e.target.onerror = null;
            e.target.parentElement.style.backgroundColor = `${BRAND.teal}20`;
            e.target.style.display = 'none';
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center -z-10">
              <Flower2 size={64} style={{ color: BRAND.teal }} />
        </div>
        
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex items-end p-6">
          <p className="text-white font-playfair font-bold text-2xl drop-shadow-md">Guidance & Mindset</p>
        </div>
      </div>

      {/* Reminders Section */}
      <section className="bg-white border border-stone-100 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg" style={{ backgroundColor: `${BRAND.yellow}30` }}>
            <Bell size={20} style={{ color: '#dca000' }} />
          </div>
          <h3 className="font-playfair font-bold text-lg" style={{ color: BRAND.darkGrey }}>Daily Reminders</h3>
        </div>
        
        <div className="flex items-center justify-between mb-6 p-3 rounded-xl border border-stone-100" style={{ backgroundColor: BRAND.cream }}>
          <div className="text-sm">
            <p className="font-bold" style={{ color: BRAND.darkGrey }}>Push Notifications</p>
            <p className="opacity-60 text-xs">Get alerts on your device</p>
          </div>
          <button 
            onClick={requestPermission}
            disabled={permission === 'granted'}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              permission === 'granted' 
                ? 'cursor-default text-emerald-600 bg-emerald-50' 
                : 'text-white hover:opacity-90'
            }`}
            style={permission !== 'granted' ? { backgroundColor: BRAND.darkGrey } : {}}
          >
            {permission === 'granted' ? 'Active' : 'Enable'}
          </button>
        </div>

        <p className="text-xs font-bold opacity-40 uppercase tracking-wider mb-3">Add to Calendar (Reliable)</p>
        
        <div className="grid grid-cols-3 gap-2">
          <a 
            href={getGoogleCalendarUrl(8)} 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-2 p-3 bg-stone-50 border border-stone-100 rounded-xl transition-all text-center group hover:bg-white hover:shadow-md"
          >
            <Sun size={20} style={{ color: BRAND.orange }} />
            <span className="text-xs font-bold opacity-80">Morning</span>
          </a>
          <a 
            href={getGoogleCalendarUrl(13)} 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-2 p-3 bg-stone-50 border border-stone-100 rounded-xl transition-all text-center group hover:bg-white hover:shadow-md"
          >
            <Sun size={20} style={{ color: '#eab308' }} />
            <span className="text-xs font-bold opacity-80">Afternoon</span>
          </a>
          <a 
            href={getGoogleCalendarUrl(19)} 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-2 p-3 bg-stone-50 border border-stone-100 rounded-xl transition-all text-center group hover:bg-white hover:shadow-md"
          >
            <Moon size={20} style={{ color: BRAND.darkGrey }} />
            <span className="text-xs font-bold opacity-80">Evening</span>
          </a>
        </div>
      </section>

      {/* Install Guide Button */}
      <section className="bg-white border border-stone-100 rounded-2xl p-5 mt-6 shadow-sm">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2 rounded-lg" style={{ backgroundColor: `${BRAND.orange}20` }}>
            <Smartphone size={20} style={{ color: BRAND.orange }} />
          </div>
          <h3 className="font-playfair font-bold text-lg" style={{ color: BRAND.darkGrey }}>Save to your phone</h3>
        </div>
        <p className="text-sm mb-4 leading-relaxed opacity-70">
          Tap below to see how to install this app on your home screen.
        </p>
        <button 
          onClick={showInstallGuide}
          className="w-full py-3 font-medium rounded-xl border border-stone-200 hover:bg-stone-50 transition-colors"
          style={{ backgroundColor: BRAND.cream, color: BRAND.darkGrey }}
        >
          Show Install Instructions
        </button>
      </section>

      <section className="p-6 rounded-2xl mt-8 text-white" style={{ backgroundColor: BRAND.darkGrey }}>
        <h3 className="font-playfair text-xl font-bold mb-2 text-white">Reminder</h3>
        <p className="mb-4 font-medium text-white">Lapse ≠ Failure.</p>
        <blockquote className="italic border-l-2 pl-4 my-4 opacity-90" style={{ borderColor: BRAND.orange }}>
          "If you spill a little water from your glass, you don't dump the whole thing out."
        </blockquote>
        <div className="mt-6 pt-6 border-t border-white/20 text-xs text-center opacity-50 uppercase tracking-widest">
          Silke Holguin
        </div>
      </section>
    </div>
  );
};

// --- Main App ---

export default function HaltApp() {
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('today');
  const [checkInModal, setCheckInModal] = useState({ isOpen: false, time: null, entry: null });
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (typeof window === 'undefined') return;

    const initAuth = async () => {
      // FIX: Check if auth is initialized before using
      if (!auth) {
         console.warn("Auth not initialized yet");
         return;
      }
      
      if (typeof (window as any).__initial_auth_token !== 'undefined' && (window as any).__initial_auth_token) {
        await signInWithCustomToken(auth, (window as any).__initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    };
    
    try {
      initAuth();
      if (auth) {
        const unsubscribe = onAuthStateChanged(auth, setUser);
        return () => unsubscribe();
      }
    } catch (e) {
      console.log('Auth skipped or failed');
    }
  }, []);

  const handleCheckIn = (time: any, entry: any) => {
    setCheckInModal({ isOpen: true, time, entry });
  };

  if (!isMounted) return null;

  if (!user) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: BRAND.cream }}>
      <div className="animate-pulse flex flex-col items-center gap-4">
        <Flower2 size={48} style={{ color: BRAND.orange }} />
        <span className="font-playfair text-lg" style={{ color: BRAND.darkGrey }}>Opening your journal...</span>
      </div>
    </div>
  );

  return (
    <Layout 
      user={user} 
      activeTab={activeTab} 
      setActiveTab={setActiveTab}
      showInstallGuide={() => setShowInstallModal(true)}
    >
      {activeTab === 'today' && <TodayView userId={user.uid} onCheckIn={handleCheckIn} />}
      {activeTab === 'journal' && <JournalView userId={user.uid} />}
      {activeTab === 'guide' && <GuideView showInstallGuide={() => setShowInstallModal(true)} />}
      
      <CheckInModal 
        isOpen={checkInModal.isOpen} 
        timeOfDay={checkInModal.time} 
        existingEntry={checkInModal.entry}
        userId={user?.uid}
        onClose={() => setCheckInModal({ ...checkInModal, isOpen: false })} 
      />

      <InstallModal 
        isOpen={showInstallModal} 
        onClose={() => setShowInstallModal(false)} 
      />
    </Layout>
  );
}