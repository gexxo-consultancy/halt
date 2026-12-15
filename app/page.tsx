'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken,
  onAuthStateChanged
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  onSnapshot, 
  serverTimestamp
} from 'firebase/firestore';
import { 
  Sun, 
  Moon, 
  BookOpen, 
  Calendar as CalendarIcon, 
  X, 
  ChevronLeft, 
  Flower2,
  Smartphone,
  Download,
  Apple,
  Plus
} from 'lucide-react';

// Optional ambient globals provided in preview environments (declared for TypeScript safety in VS Code)
declare const __firebase_config: string | undefined;
declare const __app_id: string | undefined;
declare const __initial_auth_token: string | undefined;

// --- Firebase Configuration ---
// IMPORTANT: PASTE YOUR ACTUAL FIREBASE KEYS HERE WHEN DEPLOYING FROM VS CODE
const productionFirebaseConfig = {
  apiKey: "AIzaSy...", // Paste your real API Key here
  authDomain: "halt-journal.firebaseapp.com", // Paste your real Auth Domain here
  projectId: "halt-journal", // Paste your real Project ID here
  storageBucket: "halt-journal.appspot.com", // Paste your real Storage Bucket here
  messagingSenderId: "...", // Paste your real Sender ID here
  appId: "..." // Paste your real App ID here
};

// Resolve runtime config (uses environment config if available, otherwise productionFirebaseConfig)
const resolvedFirebaseConfig = (() => {
  try {
    if (typeof __firebase_config !== 'undefined' && __firebase_config) {
      return JSON.parse(__firebase_config);
    }
  } catch (e) {
    console.warn("Could not parse environment Firebase config:", e);
  }
  return productionFirebaseConfig;
})();

// Verify that the API key is real and not a placeholder like "AIzaSy..."
const hasValidFirebaseConfig = Boolean(
  resolvedFirebaseConfig?.apiKey &&
  typeof resolvedFirebaseConfig.apiKey === 'string' &&
  !resolvedFirebaseConfig.apiKey.includes('...') &&
  resolvedFirebaseConfig.apiKey.length > 15
);

// --- Initialization Logic ---
let app: any = null;
let auth: any = null;
let db: any = null;
const rawAppId = typeof __app_id !== 'undefined' && __app_id ? __app_id : 'halt-journal-production';
const appId = rawAppId.replace(/[^a-zA-Z0-9_-]/g, '_');

if (typeof window !== 'undefined' && hasValidFirebaseConfig) {
  try {
    if (!getApps().length) {
      app = initializeApp(resolvedFirebaseConfig);
    } else {
      app = getApp();
    }
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (e) {
    console.warn("Firebase init skipped:", e);
  }
}

// --- Local Preview Storage Helpers (Fallback when placeholder keys are used) ---
const LOCAL_PREVIEW_USER_ID = 'local-preview-user';
const LOCAL_STORAGE_KEY = 'halt_journal_preview_checkins';

const readLocalCheckins = (): Record<string, any> => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const writeLocalCheckin = (docId: string, entryData: any) => {
  if (typeof window === 'undefined') return;
  try {
    const current = readLocalCheckins();
    current[docId] = entryData;
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(new Event('halt-local-checkin-updated'));
  } catch (e) {
    console.warn("Local preview save failed:", e);
  }
};

// --- Brand Design Tokens ---
const BRAND = {
  orange: '#ff8e00',
  yellow: '#fff001',
  darkGrey: '#556370',
  teal: '#71cab8',
  cream: '#fcf5ef',
  white: '#ffffff'
};

// Ordered list of the 5 daily snack keys
const SNACK_KEYS = ['snack1', 'snack2', 'snack3', 'snack4', 'snack5'];

// --- Helper Functions ---

// Returns YYYY-MM-DD formatted string in the user's local device timezone
const getLocalDateKey = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Converts internal timeOfDay keys (e.g., 'snack1') into friendly display labels ('Snack 1')
const formatTimeOfDay = (timeOfDay: string | null) => {
  if (!timeOfDay) return '';
  if (timeOfDay.startsWith('snack')) {
    const num = timeOfDay.replace('snack', '');
    return `Snack ${num}`;
  }
  return timeOfDay.charAt(0).toUpperCase() + timeOfDay.slice(1);
};

// Defines a clean display sort order for entries within a single day in Journal history
const ENTRY_ORDER: Record<string, number> = {
  morning: 1,
  afternoon: 2,
  evening: 3,
  snack1: 4,
  snack2: 5,
  snack3: 6,
  snack4: 7,
  snack5: 8
};

// --- Components ---

// Banner prompting mobile browser users to save the PWA to their home screen
const InstallBanner = ({ onOpenInstallGuide }: { onOpenInstallGuide: () => void }) => {
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const checkStandalone = () => {
      return (window.matchMedia('(display-mode: standalone)').matches) || 
             ((window.navigator as any).standalone);
    };
    setIsStandalone(checkStandalone());
  }, []);

  if (isStandalone) return null;

  return (
    <div className="fixed bottom-24 left-4 right-4 text-white p-4 rounded-xl shadow-xl z-30 flex items-center justify-between" style={{ backgroundColor: BRAND.darkGrey }}>
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg text-white" style={{ backgroundColor: BRAND.orange }}><Download size={20} /></div>
        <div className="text-sm font-poppins">
          <p className="font-bold">Install App</p>
          <p className="opacity-80 text-xs">Add to home screen for easy access</p>
        </div>
      </div>
      <button onClick={onOpenInstallGuide} className="bg-white px-4 py-2 rounded-lg text-xs font-bold" style={{ color: BRAND.darkGrey }}>Install</button>
    </div>
  );
};

// Modal with iOS Safari and Android Chrome installation instructions
const InstallModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4 font-poppins">
      <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden p-6">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl" style={{ backgroundColor: `${BRAND.orange}20` }}><Smartphone size={24} style={{ color: BRAND.orange }} /></div>
            <h3 className="font-playfair text-xl font-bold" style={{ color: BRAND.darkGrey }}>Save to Phone</h3>
          </div>
          <button onClick={onClose} className="p-1 text-stone-400 hover:text-stone-800"><X size={24} /></button>
        </div>
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-stone-100" style={{ backgroundColor: BRAND.cream }}>
            <strong className="block mb-2 text-xs uppercase" style={{ color: BRAND.darkGrey }}>iPhone (Safari)</strong>
            <p className="text-sm" style={{ color: BRAND.darkGrey }}>Tap Share (square with arrow) then <strong>"Add to Home Screen"</strong>.</p>
          </div>
          <div className="p-4 rounded-xl border border-stone-100" style={{ backgroundColor: BRAND.cream }}>
            <strong className="block mb-2 text-xs uppercase" style={{ color: BRAND.darkGrey }}>Android (Chrome)</strong>
            <p className="text-sm" style={{ color: BRAND.darkGrey }}>Tap the 3 dots (top right) then <strong>"Add to Home Screen"</strong>.</p>
          </div>
        </div>
        <button onClick={onClose} className="w-full text-white py-4 rounded-xl font-medium mt-6" style={{ backgroundColor: BRAND.darkGrey }}>Got it</button>
      </div>
    </div>
  );
};

// Main application shell with Silke's header branding and bottom navigation bar
const Layout = ({ children, user, activeTab, setActiveTab, showInstallGuide }: any) => (
  <div className="min-h-screen font-poppins flex flex-col max-w-md mx-auto shadow-2xl border-x border-stone-200" style={{ backgroundColor: BRAND.cream, color: BRAND.darkGrey }}>
    <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Poppins:wght@300;400;500;600&family=Sacramento&display=swap');
        .font-playfair { font-family: 'Playfair Display', serif; }
        .font-poppins { font-family: 'Poppins', sans-serif; }
        .font-script { font-family: 'Sacramento', cursive; }
    `}} />
    <header className="bg-white p-4 sticky top-0 z-10 border-b border-stone-100 flex justify-center items-center h-20">
      <div className="flex flex-col items-start">
          <div className="flex items-baseline gap-1">
              <span className="font-script text-4xl" style={{ color: BRAND.orange, transform: 'rotate(-5deg)' }}>Silke</span>
              <span className="font-sans font-bold text-2xl tracking-tight" style={{ color: BRAND.darkGrey }}>Holguin</span>
          </div>
          <span className="text-[0.65rem] uppercase tracking-[0.15em] w-full text-center mt-[-4px]" style={{ color: BRAND.darkGrey }}>Certified Health Coach</span>
      </div>
    </header>
    <main className="flex-1 overflow-y-auto pb-28 relative">{children}</main>
    <InstallBanner onOpenInstallGuide={showInstallGuide} />
    {user && (
      <nav className="bg-white border-t border-stone-100 fixed bottom-0 w-full max-w-md flex justify-around py-4 pb-8 z-20 text-xs font-medium">
        <NavBtn icon={Sun} label="Today" active={activeTab === 'today'} onClick={() => setActiveTab('today')} />
        <NavBtn icon={CalendarIcon} label="Journal" active={activeTab === 'journal'} onClick={() => setActiveTab('journal')} />
        <NavBtn icon={BookOpen} label="Guidance" active={activeTab === 'guide'} onClick={() => setActiveTab('guide')} />
      </nav>
    )}
  </div>
);

const NavBtn = ({ icon: Icon, label, active, onClick }: any) => (
  <button onClick={onClick} className="flex flex-col items-center gap-1 transition-colors" style={{ color: active ? BRAND.orange : '#9ca3af' }}>
    <Icon size={24} strokeWidth={active ? 2.5 : 2} />
    <span>{label}</span>
  </button>
);

// Daily check-in view with 3 main meal check-ins + progressive Snack Check-ins (up to 5)
const TodayView = ({ userId, onCheckIn }: any) => {
  const [dateKey, setDateKey] = useState('');
  const [entries, setEntries] = useState<any>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setDateKey(getLocalDateKey());
  }, []);

  useEffect(() => {
    if (!userId || !dateKey) return;

    // Local Preview Mode when placeholder Firebase keys are present
    if (userId === LOCAL_PREVIEW_USER_ID || !db) {
      const syncLocalToday = () => {
        const allLocal = readLocalCheckins();
        const todaysData: any = {};
        Object.values(allLocal).forEach((data: any) => {
          if (data?.date === dateKey) {
            todaysData[data.timeOfDay] = data;
          }
        });
        setEntries(todaysData);
        setLoading(false);
      };
      syncLocalToday();
      window.addEventListener('halt-local-checkin-updated', syncLocalToday);
      return () => window.removeEventListener('halt-local-checkin-updated', syncLocalToday);
    }
    
    const q = collection(db, 'artifacts', appId, 'users', userId, 'checkins');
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
      console.error("Firestore snapshot error:", error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [userId, dateKey]);

  // Compute which snacks have been logged today and which slot is next
  const completedSnacks = useMemo(() => {
    return SNACK_KEYS
      .filter((key) => !!entries[key])
      .map((key) => ({ key, entry: entries[key] }));
  }, [entries]);

  const nextAvailableSnackKey = useMemo(() => {
    return SNACK_KEYS.find((key) => !entries[key]) || null;
  }, [entries]);

  // Card component for Morning, Afternoon, and Evening
  const TimeCard = ({ time, icon: Icon, title, subtitle, iconColor, bgClass }: any) => {
    const entry = entries[time];
    const isComplete = !!entry;
    return (
      <div onClick={() => onCheckIn(time, entry)} className="relative overflow-hidden rounded-2xl p-6 transition-all cursor-pointer border shadow-sm hover:shadow-md bg-white mb-4" style={{ borderColor: isComplete ? 'transparent' : '#e5e7eb' }}>
        {isComplete && <div className="absolute top-0 right-0 px-3 py-1 rounded-bl-xl text-xs font-bold uppercase text-white" style={{ backgroundColor: BRAND.teal }}>Checked In</div>}
        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-xl ${isComplete ? 'opacity-40' : ''} ${bgClass}`}><Icon size={24} style={{ color: iconColor }} /></div>
          <div className="flex-1">
            <h3 className="font-playfair text-xl font-bold mb-1" style={{ color: BRAND.darkGrey }}>{title}</h3>
            <p className="text-sm opacity-80">{subtitle}</p>
            {isComplete && (
              <div className="mt-2 p-3 rounded-lg border border-stone-100 italic text-sm" style={{ backgroundColor: BRAND.cream }}>
                {entry.note ? `"${entry.note}" ` : ''}{entry.emoji}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading) return <div className="p-8 text-center opacity-50 font-playfair">Setting up your space...</div>;

  return (
    <div className="p-4">
      <div className="p-8 rounded-2xl text-center mb-8 bg-white border border-stone-100">
        <h2 className="font-playfair text-3xl mb-3">Hello, friend.</h2>
        <p className="text-sm opacity-80 italic">Pause. Breathe. Check in.</p>
      </div>

      {/* Main Daily Check-ins */}
      <TimeCard time="morning" icon={Sun} title="Morning" subtitle="Start with intention." iconColor={BRAND.orange} bgClass="bg-orange-50" />
      <TimeCard time="afternoon" icon={Sun} title="Afternoon" subtitle="Midday reset." iconColor="#eab308" bgClass="bg-yellow-50" />
      <TimeCard time="evening" icon={Moon} title="Evening" subtitle="Reflect before rest." iconColor={BRAND.darkGrey} bgClass="bg-slate-100" />

      {/* Progressive Snack Check-ins Section (Option B: Up to 5 snacks) */}
      <div className="mt-8 pt-6 border-t border-stone-200/70">
        <div className="flex items-center justify-between mb-3 px-1">
          <div>
            <h3 className="font-playfair text-xl font-bold" style={{ color: BRAND.darkGrey }}>Snack Check-ins</h3>
            <p className="text-xs opacity-75">Mindful pause whenever you have a snack.</p>
          </div>
          <span
            className="text-xs font-semibold px-3 py-1 rounded-full bg-white border border-stone-200"
            style={{ color: BRAND.darkGrey }}
          >
            {completedSnacks.length} / 5
          </span>
        </div>

        {/* List of completed snacks for today (tappable to view or edit) */}
        <div className="space-y-3 mb-4">
          {completedSnacks.map(({ key, entry }) => (
            <div
              key={key}
              onClick={() => onCheckIn(key, entry)}
              className="relative overflow-hidden rounded-2xl p-5 transition-all cursor-pointer border border-transparent shadow-sm hover:shadow-md bg-white"
            >
              <div
                className="absolute top-0 right-0 px-3 py-1 rounded-bl-xl text-xs font-bold uppercase text-white"
                style={{ backgroundColor: BRAND.teal }}
              >
                Checked In
              </div>
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-teal-50 opacity-60">
                  <Apple size={22} style={{ color: BRAND.teal }} />
                </div>
                <div className="flex-1">
                  <h4 className="font-playfair text-lg font-bold" style={{ color: BRAND.darkGrey }}>
                    {formatTimeOfDay(key)}
                  </h4>
                  <div
                    className="mt-2 p-3 rounded-lg border border-stone-100 italic text-sm"
                    style={{ backgroundColor: BRAND.cream }}
                  >
                    {entry.note ? `"${entry.note}" ` : ''}{entry.emoji}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Progressive "+ Log a Snack" button (shown while fewer than 5 snacks are logged) */}
        {nextAvailableSnackKey ? (
          <button
            onClick={() => onCheckIn(nextAvailableSnackKey, null)}
            className="w-full py-4 px-5 rounded-2xl border-2 border-dashed bg-white/80 hover:bg-white transition-all flex items-center justify-center gap-2 font-semibold text-sm shadow-sm"
            style={{ borderColor: BRAND.teal, color: BRAND.darkGrey }}
          >
            <span
              className="p-1.5 rounded-full text-white flex items-center justify-center"
              style={{ backgroundColor: BRAND.teal }}
            >
              <Plus size={16} strokeWidth={3} />
            </span>
            <span>Log a Snack ({formatTimeOfDay(nextAvailableSnackKey)})</span>
          </button>
        ) : (
          <div className="text-center py-3 px-4 rounded-xl bg-white/70 border border-stone-100 text-xs italic opacity-80">
            All 5 snack check-ins completed for today. Tap any snack above to edit.
          </div>
        )}
      </div>
    </div>
  );
};

// Two-step H.A.L.T. reflection & note/emoji check-in modal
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

  const handleSave = async () => {
    if (!userId || !timeOfDay) return;
    setIsSaving(true);
    const dateKey = getLocalDateKey();
    const docId = `${dateKey}-${timeOfDay}`;
    try {
      if (userId === LOCAL_PREVIEW_USER_ID || !db) {
        writeLocalCheckin(docId, {
          date: dateKey,
          timeOfDay,
          note,
          emoji,
          timestamp: Date.now()
        });
        onClose();
        return;
      }

      await setDoc(doc(db, 'artifacts', appId, 'users', userId, 'checkins', docId), {
        date: dateKey,
        timeOfDay,
        note,
        emoji,
        timestamp: serverTimestamp()
      });
      onClose();
    } catch (e) {
      console.error("Save error:", e);
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-md h-[80vh] sm:h-auto sm:rounded-3xl rounded-t-3xl flex flex-col shadow-2xl p-6">
        <div className="flex justify-between items-center mb-6">
            <button onClick={() => step > 1 ? setStep(step - 1) : onClose()} className="p-2"><ChevronLeft /></button>
            <span className="font-bold font-playfair text-lg">{formatTimeOfDay(timeOfDay)} Check-in</span>
            <button onClick={onClose} className="p-2"><X /></button>
        </div>
        {step === 1 ? (
          <div className="flex-1 flex flex-col justify-center">
            <h3 className="text-3xl font-playfair font-bold text-center mb-6">H.A.L.T.</h3>
            <div className="space-y-4 mb-8">
              <div className="flex gap-3 text-sm italic opacity-80"><span className="font-bold text-teal-600">H:</span> Am I Hungry?</div>
              <div className="flex gap-3 text-sm italic opacity-80"><span className="font-bold text-teal-600">A:</span> Am I Angry or Anxious?</div>
              <div className="flex gap-3 text-sm italic opacity-80"><span className="font-bold text-teal-600">L:</span> Am I Lonely or Bored?</div>
              <div className="flex gap-3 text-sm italic opacity-80"><span className="font-bold text-teal-600">T:</span> Am I Tired or Tense?</div>
            </div>
            <button onClick={() => setStep(2)} className="w-full text-white py-4 rounded-xl font-bold" style={{ backgroundColor: BRAND.darkGrey }}>I've Checked In</button>
          </div>
        ) : (
          <div className="flex-1">
            <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="How are you feeling?" className="w-full h-32 p-4 rounded-xl bg-stone-50 border-0 mb-4 focus:ring-1 focus:ring-teal-500" />
            <div className="grid grid-cols-5 gap-2 mb-6">
                {['😊', '😌', '😐', '😣', '😤', '😴', '😢', '🧘‍♀️', '💪', '🍎'].map(em => (
                    <button key={em} onClick={() => setEmoji(em)} className={`text-2xl p-2 rounded-lg ${emoji === em ? 'bg-teal-100 ring-1 ring-teal-500' : 'bg-stone-50'}`}>{em}</button>
                ))}
            </div>
            <button onClick={handleSave} disabled={isSaving} className="w-full text-white py-4 rounded-xl font-bold" style={{ backgroundColor: BRAND.orange }}>{isSaving ? 'Saving...' : 'Save'}</button>
          </div>
        )}
      </div>
    </div>
  );
};

// Historical journal entries grouped by local date and sorted neatly within each day
const JournalView = ({ userId }: any) => {
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    const sortEntries = (data: any[]) => {
      data.sort((a, b) => {
        const dateDiff = (b.date || '').localeCompare(a.date || '');
        if (dateDiff !== 0) return dateDiff;
        const orderA = ENTRY_ORDER[a.timeOfDay] || 99;
        const orderB = ENTRY_ORDER[b.timeOfDay] || 99;
        return orderA - orderB;
      });
      return data.slice(0, 120);
    };

    // Local Preview Mode when placeholder Firebase keys are present
    if (userId === LOCAL_PREVIEW_USER_ID || !db) {
      const syncLocalHistory = () => {
        const allLocal = Object.values(readLocalCheckins());
        setEntries(sortEntries(allLocal));
        setLoading(false);
      };
      syncLocalHistory();
      window.addEventListener('halt-local-checkin-updated', syncLocalHistory);
      return () => window.removeEventListener('halt-local-checkin-updated', syncLocalHistory);
    }
    
    const q = collection(db, 'artifacts', appId, 'users', userId, 'checkins');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: any[] = [];
      snapshot.forEach((doc) => data.push(doc.data()));
      // Sort descending by date, then by logical check-in order within the same day
      setEntries(sortEntries(data));
      setLoading(false);
    }, (error) => {
      console.error("Journal snapshot error:", error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [userId]);

  const grouped = useMemo(() => {
    const groups: any = {};
    entries.forEach(e => {
      if (!groups[e.date]) groups[e.date] = [];
      groups[e.date].push(e);
    });
    return groups;
  }, [entries]);

  if (loading) return <div className="p-8 text-center opacity-50">Loading journal...</div>;

  return (
    <div className="p-4 space-y-6">
      <h2 className="font-playfair text-2xl font-bold">My History</h2>
      {Object.keys(grouped).length === 0 ? (
        <div className="text-center py-12 text-stone-400 font-playfair">No entries found.</div>
      ) : (
        Object.keys(grouped).map(date => (
          <div key={date} className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100">
            <div className="font-bold text-sm mb-3 text-teal-600">{date}</div>
            <div className="space-y-3">
              {grouped[date].map((e: any, i: number) => (
                <div key={i} className="flex gap-3 text-sm">
                  <span className="w-20 shrink-0 opacity-60 font-medium">{formatTimeOfDay(e.timeOfDay)}</span>
                  <span className="flex-1">{e.emoji} {e.note}</span>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

// Coaching guidance tab with Silke's photo and install instructions trigger
const GuideView = ({ showInstallGuide }: any) => (
  <div className="p-4 space-y-6">
    <div className="h-48 rounded-2xl bg-stone-200 overflow-hidden relative">
      <img src="/silke.jpg" alt="Silke" className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
        <p className="text-white font-playfair font-bold text-xl">Coaching Guidance</p>
      </div>
    </div>
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-100">
      <h3 className="font-bold mb-2">Build the Habit</h3>
      <p className="text-sm opacity-80 mb-4">Set a daily recurring alarm for your meal times to remind you to check in before you eat.</p>
      <button onClick={showInstallGuide} className="w-full py-3 rounded-xl border border-stone-200 text-sm font-bold">Install App Instructions</button>
    </div>
  </div>
);

// Root application component handling anonymous authentication and modal states
export default function HaltApp() {
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('today');
  const [checkInModal, setCheckInModal] = useState<{ isOpen: boolean; time: string | null; entry: any }>({
    isOpen: false,
    time: null,
    entry: null
  });
  const [showInstallModal, setShowInstallModal] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Fall back cleanly to local preview mode if placeholder keys ("AIzaSy...") are still present
    if (!hasValidFirebaseConfig || !auth) {
      setUser({ uid: LOCAL_PREVIEW_USER_ID, isAnonymous: true });
      return;
    }
    
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) setUser(firebaseUser);
    });

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (e) {
        console.warn("Firebase auth unavailable, using local preview storage:", e);
        setUser({ uid: LOCAL_PREVIEW_USER_ID, isAnonymous: true });
      }
    };

    initAuth();
    return () => unsubscribe();
  }, []);

  if (!user) return (
    <div className="min-h-screen flex items-center justify-center bg-[#fcf5ef]">
      <div className="animate-pulse flex flex-col items-center gap-4 text-[#556370]">
        <Flower2 size={48} className="text-[#ff8e00]" />
        <span className="font-playfair text-lg">Opening your journal...</span>
      </div>
    </div>
  );

  return (
    <Layout user={user} activeTab={activeTab} setActiveTab={setActiveTab} showInstallGuide={() => setShowInstallModal(true)}>
      {activeTab === 'today' && <TodayView userId={user.uid} onCheckIn={(t: string, e: any) => setCheckInModal({ isOpen: true, time: t, entry: e })} />}
      {activeTab === 'journal' && <JournalView userId={user.uid} />}
      {activeTab === 'guide' && <GuideView showInstallGuide={() => setShowInstallModal(true)} />}
      <CheckInModal isOpen={checkInModal.isOpen} timeOfDay={checkInModal.time} existingEntry={checkInModal.entry} userId={user.uid} onClose={() => setCheckInModal({ ...checkInModal, isOpen: false })} />
      <InstallModal isOpen={showInstallModal} onClose={() => setShowInstallModal(false)} />
    </Layout>
  );
}