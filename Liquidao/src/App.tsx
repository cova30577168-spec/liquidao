import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  onSnapshot
} from 'firebase/firestore';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Calendar,
  Plus,
  Search,
  CheckCircle2,
  Building2,
  Heart,
  Smartphone,
  ShieldCheck,
  Trash2,
  X,
  RefreshCw,
  PieChart as PieChartIcon,
  Receipt,
  Bell,
  Calculator,
  Link2,
  Lock,
  LogOut,
  ShoppingBag,
  Copy,
  Edit3,
  Palette,
  UserPlus,
  LogIn
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

// ============================================================================
// CONEXIÓN FIREBASE (PROYECTO LIQUIDAO)
// ============================================================================
const firebaseConfig = {
  apiKey: "AIzaSyDGO5X8IZdi2Ue0ThyuKNKYXYaUIIijcZw",
  authDomain: "liquidao-88fdb.firebaseapp.com",
  projectId: "liquidao-88fdb",
  storageBucket: "liquidao-88fdb.firebasestorage.app",
  messagingSenderId: "215444008113",
  appId: "1:215444008113:web:5a8f2be45820fcd56b0690",
  measurementId: "G-66BD7NGQNP"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ============================================================================
// 4 TEMAS DE COLOR DE LIQUIDAO (VARIABLES CSS EXACTAS)
// ============================================================================
const THEMES = {
  menta: {
    id: 'menta',
    name: 'Menta & Salvia',
    isDark: false,
    bgMain: '#F7F9F7',
    bgCard: '#E4EFE7',
    accentPrimary: '#529471',
    accentAlert: '#E07A5F',
    textMain: '#24332B',
    border: 'rgba(36, 51, 43, 0.12)',
    mutedText: 'rgba(36, 51, 43, 0.65)'
  },
  atardecer: {
    id: 'atardecer',
    name: 'Atardecer Chill',
    isDark: false,
    bgMain: '#FFFDF9',
    bgCard: '#FDECE2',
    accentPrimary: '#E88D67',
    accentAlert: '#6B9080',
    textMain: '#3D2C2E',
    border: 'rgba(61, 44, 46, 0.12)',
    mutedText: 'rgba(61, 44, 46, 0.65)'
  },
  lavanda: {
    id: 'lavanda',
    name: 'Lavanda & Sueño',
    isDark: false,
    bgMain: '#F8F7FF',
    bgCard: '#EAE6FF',
    accentPrimary: '#7B61FF',
    accentAlert: '#F28482',
    textMain: '#231F36',
    border: 'rgba(35, 31, 54, 0.12)',
    mutedText: 'rgba(35, 31, 54, 0.65)'
  },
  noche: {
    id: 'noche',
    name: 'Noche Lo-Fi (Dark)',
    isDark: true,
    bgMain: '#181A20',
    bgCard: '#242832',
    accentPrimary: '#81C784',
    accentAlert: '#FF8A80',
    textMain: '#F1F3F5',
    border: 'rgba(241, 243, 245, 0.12)',
    mutedText: 'rgba(241, 243, 245, 0.65)'
  }
};

type ThemeKey = keyof typeof THEMES;

// ============================================================================
// UTILIDADES DE FORMATO Y PARSEO
// ============================================================================
const parseAmountInput = (raw: any) => {
  if (raw === null || raw === undefined) return 0;
  const cleaned = String(raw).replace(/[^0-9.,-]/g, '').replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
};

const formatUSD = (amount: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount || 0);

const formatBs = (amount: number) =>
  `Bs. ${new Intl.NumberFormat('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount || 0)}`;

const addDaysToDate = (dateStr: string, days: number) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
};

const getSecondFortnightDate = (yearMonth: string) => {
  const [y, m] = yearMonth.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const targetDay = Math.min(30, lastDay);
  return `${yearMonth}-${String(targetDay).padStart(2, '0')}`;
};

const CATEGORIES: Record<string, string[]> = {
  fijo: [
    'Alquiler / Condominio',
    'Servicios (Corpoelec, Hidro, Gas)',
    'Internet Fibra y Telefonía',
    'Suscripciones Digitales',
    'Gasolina / Transporte Fijo',
    'Seguro / Colegios'
  ],
  variable: [
    'Supermercado / Mercado',
    'Comida Rápida y Cafés',
    'Transporte / Delivery',
    'Compras Personales',
    'Ocio y Salidas'
  ],
  imprevisto: [
    'Farmacia y Salud',
    'Reparación Vehículo / Hogar',
    'Emergencia Familiar',
    'Trámites / Multas',
    'Otro Imprevisto'
  ]
};

const VENEZUELAN_BANKS = [
  { code: '0102', name: 'Banco de Venezuela (BDV)' },
  { code: '0104', name: 'Banco Venezolano de Crédito' },
  { code: '0105', name: 'Banco Mercantil' },
  { code: '0108', name: 'Banco Provincial (BBVA)' },
  { code: '0114', name: 'Bancaribe' },
  { code: '0115', name: 'Banco Exterior' },
  { code: '0128', name: 'Banco Caroní' },
  { code: '0134', name: 'Banesco Banco Universal' },
  { code: '0137', name: 'Banco Sofitasa' },
  { code: '0138', name: 'Banco Plaza' },
  { code: '0146', name: 'Bangente' },
  { code: '0151', name: 'BFC Banco Fondo Común' },
  { code: '0156', name: '100% Banco' },
  { code: '0157', name: 'DelSur Banco Universal' },
  { code: '0163', name: 'Banco del Tesoro' },
  { code: '0166', name: 'Banco Agrícola de Venezuela' },
  { code: '0168', name: 'Bancrecer' },
  { code: '0169', name: 'R4 Banco Microfinanciero' },
  { code: '0171', name: 'Banco Activo' },
  { code: '0172', name: 'Bancamiga Banco Universal' },
  { code: '0174', name: 'Banplus Banco Universal' },
  { code: '0175', name: 'Banco Digital de los Trabajadores' },
  { code: '0177', name: 'BANFANB' },
  { code: '0178', name: 'N58 Banco Digital' },
  { code: '0191', name: 'Banco Nacional de Crédito (BNC)' }
];

const VENEZUELAN_BANK_OPTIONS = VENEZUELAN_BANKS.map((b) => `${b.code} - ${b.name}`);
const MOVEMENT_BANK_OPTIONS = [...VENEZUELAN_BANK_OPTIONS, 'Efectivo ($ / Bs.) / Zelle / Binance'];
const PAYMENT_METHODS = [
  'Pago Móvil',
  'Transferencia Bancaria',
  'Punto de Venta / Débito',
  'Biopago BDV',
  'Efectivo ($ / Bs.)',
  'Zelle / Binance / Otro'
];

const DEFAULT_RATES = {
  bcvUsd: 52.45,
  bcvEur: 56.80,
  usdt: 61.20,
  lastUpdated: new Date().toISOString().split('T')[0]
};

// ============================================================================
// COMPONENTE PRINCIPAL LIQUIDAO
// ============================================================================
export default function App() {
  // --- Tema Visual ---
  const [themeKey, setThemeKey] = useState<ThemeKey>(() => {
    const saved = localStorage.getItem('liquidao_theme') as ThemeKey;
    return saved && THEMES[saved] ? saved : 'menta';
  });
  const theme = THEMES[themeKey];

  useEffect(() => {
    localStorage.setItem('liquidao_theme', themeKey);
    const root = document.documentElement;
    root.style.setProperty('--bg-main', theme.bgMain);
    root.style.setProperty('--bg-card', theme.bgCard);
    root.style.setProperty('--accent-primary', theme.accentPrimary);
    root.style.setProperty('--accent-alert', theme.accentAlert);
    root.style.setProperty('--text-main', theme.textMain);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme.accentPrimary);
  }, [themeKey, theme]);

  // --- Estado de Autenticación y Perfil en la Nube ---
  const [authUser, setAuthUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({
    name: '',
    username: '',
    password: ''
  });
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Datos Privados del Usuario (Guardados en Firestore users/{uid})
  const [userProfile, setUserProfile] = useState<any>(null);
  const [rates, setRates] = useState(DEFAULT_RATES);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [scheduledPayments, setScheduledPayments] = useState<any[]>([]);
  const [casheaPlans, setCasheaPlans] = useState<any[]>([]);

  // Datos Compartidos 50/50 en Tiempo Real (Firestore sharedPairs/{pairKey})
  const [sharedBills, setSharedBills] = useState<any[]>([]);

  // UI & Modales
  const [activeTab, setActiveTab] = useState('dashboard');
  const [displayCurrency, setDisplayCurrency] = useState<'BOTH' | 'USD' | 'BS'>('BOTH');
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [loadingRates, setLoadingRates] = useState(false);

  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [showRatesModal, setShowRatesModal] = useState(false);
  const [showTxModal, setShowTxModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showCasheaModal, setShowCasheaModal] = useState(false);
  const [showSharedModal, setShowSharedModal] = useState(false);
  const [showPartnerLinkModal, setShowPartnerLinkModal] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Convertir @usuario a correo interno para Firebase Auth
  const usernameToEmail = (uname: string) => {
    const clean = uname.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
    return clean.includes('@') ? clean : `${clean}@liquidao.app`;
  };

  // Escuchar sesión de Firebase
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setAuthUser(fbUser);
      if (!fbUser) {
        setUserProfile(null);
        setTransactions([]);
        setScheduledPayments([]);
        setCasheaPlans([]);
        setSharedBills([]);
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // Escuchar documento privado del usuario en tiempo real
  useEffect(() => {
    if (!authUser) return;
    const userRef = doc(db, 'users', authUser.uid);
    const unsub = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setUserProfile({ uid: authUser.uid, ...data });
          setTransactions(data.transactions || []);
          setScheduledPayments(data.scheduledPayments || []);
          setCasheaPlans(data.casheaPlans || []);
          if (data.rates) setRates(data.rates);
        }
        setAuthLoading(false);
      },
      (err) => {
        console.error('Error leyendo perfil:', err);
        setAuthLoading(false);
      }
    );
    return () => unsub();
  }, [authUser]);

  // Calcular pairKey cuando hay pareja vinculada
  const pairKey = useMemo(() => {
    if (!userProfile?.uid || !userProfile?.linkedPartnerUid) return null;
    return [userProfile.uid, userProfile.linkedPartnerUid].sort().join('__');
  }, [userProfile?.uid, userProfile?.linkedPartnerUid]);

  // Escuchar Pagos Compartidos 50/50 en tiempo real entre ambos teléfonos
  useEffect(() => {
    if (!pairKey) {
      setSharedBills([]);
      return;
    }
    const pairRef = doc(db, 'sharedPairs', pairKey);
    const unsub = onSnapshot(pairRef, (snap) => {
      if (snap.exists()) {
        setSharedBills(snap.data().bills || []);
      } else {
        setSharedBills([]);
      }
    });
    return () => unsub();
  }, [pairKey]);

  // Helper para guardar cambios privados en Firestore
  const saveUserCloudData = async (partialData: Record<string, any>) => {
    if (!authUser) return;
    try {
      await updateDoc(doc(db, 'users', authUser.uid), partialData);
    } catch (e) {
      console.error('Error sincronizando en nube:', e);
      notify('Error guardando en la nube. Revisa tu conexión.', 'error');
    }
  };

  // ============================================================================
  // REGISTRO E INICIO DE SESIÓN
  // ============================================================================
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);

    try {
      const email = usernameToEmail(authForm.username);
      if (authForm.password.length < 6) {
        setAuthError('La clave debe tener al menos 6 caracteres.');
        setAuthSubmitting(false);
        return;
      }

      if (authMode === 'register') {
        if (!authForm.name.trim() || !authForm.username.trim()) {
          setAuthError('Completa tu nombre y usuario.');
          setAuthSubmitting(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email, authForm.password);
        const prefix = authForm.name.trim().slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'LIQ');
        const rand = Math.floor(100 + Math.random() * 900);
        const partnerCode = `${prefix.padEnd(3, 'X')}-${rand}`;

        await setDoc(doc(db, 'users', cred.user.uid), {
          name: authForm.name.trim(),
          username: authForm.username.trim().toLowerCase(),
          partnerCode,
          linkedPartnerUid: null,
          linkedPartnerName: null,
          payroll: {
            bankName: '0134 - Banesco Banco Universal',
            salaryUSD: 0,
            autoCreditPayroll: true,
            initialBalanceUSD: 0
          },
          rates: DEFAULT_RATES,
          transactions: [],
          scheduledPayments: [],
          casheaPlans: []
        });
        notify(`¡Bienvenido a Liquidao! Tu código de pareja es ${partnerCode}`);
      } else {
        await signInWithEmailAndPassword(auth, email, authForm.password);
        notify('Sesión iniciada correctamente');
      }
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') {
        setAuthError('Ese nombre de usuario ya está registrado.');
      } else if (
        err.code === 'auth/invalid-credential' ||
        err.code === 'auth/user-not-found' ||
        err.code === 'auth/wrong-password'
      ) {
        setAuthError('Usuario o clave incorrectos.');
      } else {
        setAuthError('No se pudo conectar. Verifica que Authentication esté activo en Firebase.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  // ============================================================================
  // TASAS BCV EN VIVO (DOLARAPI VE)
  // ============================================================================
  const fetchLiveVenezuelanRates = async (silent = false) => {
    setLoadingRates(true);
    try {
      const [usdRes, eurRes] = await Promise.allSettled([
        fetch('https://ve.dolarapi.com/v1/dolares'),
        fetch('https://ve.dolarapi.com/v1/euros')
      ]);

      let newBcvUsd = rates.bcvUsd;
      let newUsdt = rates.usdt;
      let newBcvEur = rates.bcvEur;
      let updatedAny = false;

      if (usdRes.status === 'fulfilled' && usdRes.value.ok) {
        const usdData = await usdRes.value.json();
        if (Array.isArray(usdData)) {
          const oficial = usdData.find((d: any) => d.fuente === 'oficial');
          const paralelo = usdData.find((d: any) => d.fuente === 'paralelo');
          if (oficial?.promedio) {
            newBcvUsd = Number(oficial.promedio.toFixed(2));
            updatedAny = true;
          }
          if (paralelo?.promedio) {
            newUsdt = Number(paralelo.promedio.toFixed(2));
            updatedAny = true;
          }
        }
      }

      if (eurRes.status === 'fulfilled' && eurRes.value.ok) {
        const eurData = await eurRes.value.json();
        if (Array.isArray(eurData)) {
          const oficialEur = eurData.find((d: any) => d.fuente === 'oficial');
          if (oficialEur?.promedio) {
            newBcvEur = Number(oficialEur.promedio.toFixed(2));
            updatedAny = true;
          }
        }
      }

      const today = new Date().toISOString().split('T')[0];
      const newRates = {
        bcvUsd: newBcvUsd,
        bcvEur: newBcvEur,
        usdt: newUsdt,
        lastUpdated: today
      };
      setRates(newRates);
      if (authUser) await saveUserCloudData({ rates: newRates });

      if (!silent) {
        notify(
          updatedAny
            ? `Tasas BCV actualizadas: $ Bs. ${newBcvUsd} | USDT Bs. ${newUsdt}`
            : 'Tasas sincronizadas'
        );
      }
    } catch {
      if (!silent) notify('Usando tasas guardadas', 'error');
    } finally {
      setLoadingRates(false);
    }
  };

  useEffect(() => {
    if (!userProfile) return;
    const today = new Date().toISOString().split('T')[0];
    if (rates.lastUpdated !== today) {
      fetchLiveVenezuelanRates(true);
    }
  }, [userProfile?.uid]);

  // ============================================================================
  // ABONO AUTOMÁTICO DE QUINCENAS (DÍAS 15 Y 30)
  // ============================================================================
  useEffect(() => {
    if (!userProfile?.payroll?.autoCreditPayroll) return;
    const monthlySalary = Number(userProfile.payroll?.salaryUSD) || 0;
    if (monthlySalary <= 0) return;

    const now = new Date();
    const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const currentDay = now.getDate();
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const secondFortnightDay = Math.min(30, lastDayOfMonth);
    const halfSalary = Number((monthlySalary / 2).toFixed(2));

    const pendingCredits: any[] = [];
    const q15Key = `${currentYM}-Q15`;
    const q15Date = `${currentYM}-15`;
    const hasQ15 = transactions.some((t) => t.payrollPeriodKey === q15Key);

    if (currentDay >= 15 && !hasQ15) {
      pendingCredits.push({
        id: `tx_auto_q15_${currentYM}`,
        kind: 'income',
        expenseType: 'ingreso',
        category: 'Abono de Nómina',
        description: `1ra Quincena Nómina (Día 15) - ${userProfile.payroll.bankName}`,
        payrollPeriodKey: q15Key,
        amountUSD: halfSalary,
        amountBs: Number((halfSalary * rates.bcvUsd).toFixed(2)),
        rateUsed: rates.bcvUsd,
        rateLabel: 'BCV $',
        date: q15Date,
        bankName: userProfile.payroll.bankName,
        paymentMethod: 'Transferencia Bancaria'
      });
    }

    const q30Key = `${currentYM}-Q30`;
    const q30Date = getSecondFortnightDate(currentYM);
    const hasQ30 = transactions.some((t) => t.payrollPeriodKey === q30Key);

    if (currentDay >= secondFortnightDay && !hasQ30) {
      pendingCredits.push({
        id: `tx_auto_q30_${currentYM}`,
        kind: 'income',
        expenseType: 'ingreso',
        category: 'Abono de Nómina',
        description: `2da Quincena Nómina (Día ${secondFortnightDay}) - ${userProfile.payroll.bankName}`,
        payrollPeriodKey: q30Key,
        amountUSD: halfSalary,
        amountBs: Number((halfSalary * rates.bcvUsd).toFixed(2)),
        rateUsed: rates.bcvUsd,
        rateLabel: 'BCV $',
        date: q30Date,
        bankName: userProfile.payroll.bankName,
        paymentMethod: 'Transferencia Bancaria'
      });
    }

    if (pendingCredits.length > 0) {
      saveUserCloudData({ transactions: [...pendingCredits, ...transactions] });
      notify(`Quincena abonada automáticamente (${formatUSD(halfSalary)})`);
    }
  }, [userProfile?.uid, userProfile?.payroll?.autoCreditPayroll, userProfile?.payroll?.salaryUSD]);

  // ============================================================================
  // FILTROS Y CÁLCULOS DEL USUARIO
  // ============================================================================
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [filterType, setFilterType] = useState('todos');
  const [filterBank, setFilterBank] = useState('todos');
  const [searchQuery, setSearchQuery] = useState('');

  const sortedTransactions = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)),
    [transactions]
  );

  const monthTransactions = useMemo(
    () => sortedTransactions.filter((t) => t.date.startsWith(selectedMonth)),
    [sortedTransactions, selectedMonth]
  );

  const filteredTransactions = useMemo(() => {
    return monthTransactions.filter((t) => {
      const okType =
        filterType === 'todos' ||
        (filterType === 'ingreso' && t.kind === 'income') ||
        (t.kind === 'expense' && t.
