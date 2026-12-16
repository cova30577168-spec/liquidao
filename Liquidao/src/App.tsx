import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  sendPasswordResetEmail
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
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
  LogOut,
  ShoppingBag,
  Copy,
  Edit3,
  Palette,
  UserPlus,
  LogIn,
  Landmark,
  Users,
  KeyRound,
  Lock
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
// 4 TEMAS DE COLOR DE LIQUIDAO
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

interface BankAccount {
  id: string;
  bankName: string;
  alias?: string;
  balanceUSD: number;
  isPayroll?: boolean;
}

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

const getCycleWindow = (frequency: 'quincenal' | 'semanal') => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  if (frequency === 'semanal') {
    const dayOfWeek = now.getDay(); // 0 Dom .. 6 Sab
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const start = new Date(y, m, d + diffToMonday);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    const toStr = (dt: Date) =>
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
        dt.getDate()
      ).padStart(2, '0')}`;
    return {
      startStr: toStr(start),
      endStr: toStr(end),
      label: 'Semana Actual (Lun - Dom)'
    };
  }

  const ym = `${y}-${String(m + 1).padStart(2, '0')}`;
  if (d <= 15) {
    return {
      startStr: `${ym}-01`,
      endStr: `${ym}-15`,
      label: '1ra Quincena (01 al 15)'
    };
  }
  const lastDay = new Date(y, m + 1, 0).getDate();
  return {
    startStr: `${ym}-16`,
    endStr: `${ym}-${String(lastDay).padStart(2, '0')}`,
    label: `2da Quincena (16 al ${lastDay})`
  };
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

const INCOME_CATEGORIES = [
  'Pago de Nómina (Quincena / Semana)',
  'Transferencia de Terceros / Cliente',
  'Reembolso / Préstamo Cobrado',
  'Venta / Ingreso Extra'
];

const VENEZUELAN_BANKS = [
  { code: '0102', name: 'Banco de Venezuela (BDV)' },
  { code: '0134', name: 'Banesco Banco Universal' },
  { code: '0105', name: 'Banco Mercantil' },
  { code: '0108', name: 'Banco Provincial (BBVA)' },
  { code: '0191', name: 'Banco Nacional de Crédito (BNC)' },
  { code: '0172', name: 'Bancamiga Banco Universal' },
  { code: '0114', name: 'Bancaribe' },
  { code: '0115', name: 'Banco Exterior' },
  { code: '0104', name: 'Banco Venezolano de Crédito' },
  { code: '0128', name: 'Banco Caroní' },
  { code: '0137', name: 'Banco Sofitasa' },
  { code: '0138', name: 'Banco Plaza' },
  { code: '0146', name: 'Bangente' },
  { code: '0151', name: 'BFC Banco Fondo Común' },
  { code: '0156', name: '100% Banco' },
  { code: '0157', name: 'DelSur Banco Universal' },
  { code: '0163', name: 'Banco del Tesoro' },
  { code: '0168', name: 'Bancrecer' },
  { code: '0169', name: 'R4 Banco Microfinanciero' },
  { code: '0171', name: 'Banco Activo' },
  { code: '0174', name: 'Banplus Banco Universal' },
  { code: '0175', name: 'Banco Digital de los Trabajadores' },
  { code: '0177', name: 'BANFANB' },
  { code: '0178', name: 'N58 Banco Digital' }
];

const VENEZUELAN_BANK_OPTIONS = VENEZUELAN_BANKS.map((b) => `${b.code} - ${b.name}`);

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

  // --- Estado de Autenticación y Perfil ---
  const [authUser, setAuthUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [authForm, setAuthForm] = useState({
    name: '',
    username: '',
    recoveryEmail: '',
    password: ''
  });
  const [authError, setAuthError] = useState('');
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Estado para recuperación (por correo real o código de pareja)
  const [recoveryMethod, setRecoveryMethod] = useState<'email' | 'code'>('email');
  const [recoveryForm, setRecoveryForm] = useState({
    emailOrUser: '',
    partnerCode: ''
  });
  const [recoveredUsernameHint, setRecoveredUsernameHint] = useState('');

  // Modal cambiar contraseña dentro de la sesión
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordChangeForm, setPasswordChangeForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    recoveryEmail: ''
  });
  const [passwordChangeSubmitting, setPasswordChangeSubmitting] = useState(false);

  const [userProfile, setUserProfile] = useState<any>(null);
  const [rates, setRates] = useState(DEFAULT_RATES);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [scheduledPayments, setScheduledPayments] = useState<any[]>([]);
  const [casheaPlans, setCasheaPlans] = useState<any[]>([]);

  // Datos Compartidos en Pareja (Recibos 50/50 + Cashea Compartido)
  const [sharedBills, setSharedBills] = useState<any[]>([]);
  const [sharedCasheaPlans, setSharedCasheaPlans] = useState<any[]>([]);

  // UI & Modales
  const [activeTab, setActiveTab] = useState('dashboard');
  const [displayCurrency, setDisplayCurrency] = useState<'BOTH' | 'USD' | 'BS'>('BOTH');
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [loadingRates, setLoadingRates] = useState(false);

  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [showRatesModal, setShowRatesModal] = useState(false);
  const [showTxModal, setShowTxModal] = useState(false);
  const [editingTx, setEditingTx] = useState<any | null>(null);
  const [showBankModal, setShowBankModal] = useState(false);
  const [editingBank, setEditingBank] = useState<BankAccount | null>(null);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showCasheaModal, setShowCasheaModal] = useState(false);
  const [showSharedModal, setShowSharedModal] = useState(false);
  const [showSharedCasheaModal, setShowSharedCasheaModal] = useState(false);
  const [showPartnerLinkModal, setShowPartnerLinkModal] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const usernameToEmail = (uname: string) => {
    const clean = uname.trim().toLowerCase().replace(/[^a-z0-9@._-]/g, '');
    return clean.includes('@') ? clean : `${clean}@liquidao.app`;
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setAuthUser(fbUser);
      if (!fbUser) {
        setUserProfile(null);
        setBankAccounts([]);
        setTransactions([]);
        setScheduledPayments([]);
        setCasheaPlans([]);
        setSharedBills([]);
        setSharedCasheaPlans([]);
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // ============================================================================
  // CIERRE DE SESIÓN AUTOMÁTICO POR INACTIVIDAD (10 MINUTOS)
  // ============================================================================
  useEffect(() => {
    if (!authUser) return;

    const INACTIVITY_LIMIT_MS = 10 * 60 * 1000; // 10 minutos
    let inactivityTimer: ReturnType<typeof setTimeout>;

    const handleAutoLogout = async () => {
      setShowThemeModal(false);
      setShowNotifDrawer(false);
      setShowRatesModal(false);
      setShowTxModal(false);
      setShowBankModal(false);
      setShowPayModal(false);
      setShowCasheaModal(false);
      setShowSharedModal(false);
      setShowSharedCasheaModal(false);
      setShowPartnerLinkModal(false);
      setShowInstallModal(false);
      setShowPasswordModal(false);

      await signOut(auth);
      notify('Sesión cerrada automáticamente tras 10 minutos de inactividad.', 'error');
    };

    const resetTimer = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(handleAutoLogout, INACTIVITY_LIMIT_MS);
    };

    const activityEvents = [
      'mousedown',
      'mousemove',
      'keydown',
      'scroll',
      'touchstart',
      'click'
    ];

    activityEvents.forEach((event) =>
      window.addEventListener(event, resetTimer, { passive: true })
    );

    resetTimer();

    return () => {
      clearTimeout(inactivityTimer);
      activityEvents.forEach((event) =>
        window.removeEventListener(event, resetTimer)
      );
    };
  }, [authUser]);

  // Escuchar documento privado del usuario + migración transparente
  useEffect(() => {
    if (!authUser) return;
    const userRef = doc(db, 'users', authUser.uid);
    const unsub = onSnapshot(
      userRef,
      async (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setUserProfile({ uid: authUser.uid, ...data });
          setTransactions(data.transactions || []);
          setScheduledPayments(data.scheduledPayments || []);
          setCasheaPlans(data.casheaPlans || []);
          if (data.rates) setRates(data.rates);

          if (Array.isArray(data.bankAccounts) && data.bankAccounts.length > 0) {
            setBankAccounts(data.bankAccounts);
          } else {
            const legacyBank =
              data.payroll?.bankName || '0102 - Banco de Venezuela (BDV)';
            const initialBank: BankAccount[] = [
              {
                id: 'bank_default_1',
                bankName: legacyBank,
                alias: 'Principal',
                balanceUSD: Number(data.payroll?.initialBalanceUSD) || 0,
                isPayroll: true
              }
            ];
            setBankAccounts(initialBank);
            await updateDoc(userRef, { bankAccounts: initialBank });
          }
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

  const pairKey = useMemo(() => {
    if (!userProfile?.uid || !userProfile?.linkedPartnerUid) return null;
    return [userProfile.uid, userProfile.linkedPartnerUid].sort().join('__');
  }, [userProfile?.uid, userProfile?.linkedPartnerUid]);

  // Escuchar Pagos Compartidos y Cashea Compartido en tiempo real
  useEffect(() => {
    if (!pairKey) {
      setSharedBills([]);
      setSharedCasheaPlans([]);
      return;
    }
    const pairRef = doc(db, 'sharedPairs', pairKey);
    const unsub = onSnapshot(pairRef, (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setSharedBills(d.bills || []);
        setSharedCasheaPlans(d.sharedCasheaPlans || []);
      } else {
        setSharedBills([]);
        setSharedCasheaPlans([]);
      }
    });
    return () => unsub();
  }, [pairKey]);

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
  // REGISTRO, INICIO DE SESIÓN Y RECUPERACIÓN / CAMBIO DE CONTRASEÑA
  // ============================================================================
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');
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

        const defaultBank: BankAccount = {
          id: `bank_${Date.now()}`,
          bankName: '0102 - Banco de Venezuela (BDV)',
          alias: 'Cuenta Principal',
          balanceUSD: 0,
          isPayroll: true
        };

        await setDoc(doc(db, 'users', cred.user.uid), {
          name: authForm.name.trim(),
          username: authForm.username.trim().toLowerCase(),
          authEmail: email,
          recoveryEmail: authForm.recoveryEmail.trim().toLowerCase() || null,
          partnerCode,
          linkedPartnerUid: null,
          linkedPartnerName: null,
          bankAccounts: [defaultBank],
          payroll: {
            frequency: 'quincenal',
            cycleAmountUSD: 0,
            cycleAmountBs: 0,
            cycleInputCurrency: 'BS',
            bankId: defaultBank.id,
            bankName: defaultBank.bankName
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
        setAuthError('Ese nombre de usuario o correo ya está registrado.');
      } else if (
        err.code === 'auth/invalid-credential' ||
        err.code === 'auth/user-not-found' ||
        err.code === 'auth/wrong-password'
      ) {
        setAuthError('Usuario o clave incorrectos.');
      } else {
        setAuthError('No se pudo conectar. Verifica tu conexión.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Recuperar contraseña desde la pantalla de login
  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');
    setRecoveredUsernameHint('');
    setAuthSubmitting(true);

    try {
      if (recoveryMethod === 'email') {
        const inputVal = recoveryForm.emailOrUser.trim().toLowerCase();
        if (!inputVal) {
          setAuthError('Ingresa tu correo electrónico o tu usuario.');
          setAuthSubmitting(false);
          return;
        }

        let targetEmail = '';
        if (inputVal.includes('@')) {
          targetEmail = inputVal;
        } else {
          // Buscar si el usuario registró un correo de recuperación en Firestore
          const q = query(collection(db, 'users'), where('username', '==', inputVal));
          const snap = await getDocs(q);
          if (!snap.empty) {
            const uData = snap.docs[0].data();
            targetEmail =
              uData.recoveryEmail ||
              (uData.authEmail && !uData.authEmail.endsWith('@liquidao.app')
                ? uData.authEmail
                : '');
          }
        }

        if (!targetEmail || targetEmail.endsWith('@liquidao.app')) {
          setAuthError(
            'Esta cuenta no tiene un correo real asociado para enviar el enlace. Usa la pestaña "Con Código de Pareja" o regístrate con tu correo real.'
          );
          setAuthSubmitting(false);
          return;
        }

        await sendPasswordResetEmail(auth, targetEmail);
        setAuthSuccessMsg(
          `¡Listo! Enviamos un enlace de restablecimiento de contraseña a ${targetEmail}. Revisa tu bandeja de entrada o spam.`
        );
      } else {
        // Verificación por Código de Pareja
        const code = recoveryForm.partnerCode.trim().toUpperCase();
        if (!code) {
          setAuthError('Ingresa tu Código Único de Pareja (ej. MAR-412).');
          setAuthSubmitting(false);
          return;
        }
        const q = query(collection(db, 'users'), where('partnerCode', '==', code));
        const snap = await getDocs(q);
        if (snap.empty) {
          setAuthError('No encontramos ninguna cuenta con ese Código de Pareja.');
        } else {
          const uData = snap.docs[0].data();
          setRecoveredUsernameHint(
            `Cuenta verificada: ${uData.name} (Usuario: @${uData.username}). ${
              uData.recoveryEmail
                ? `Su correo de recuperación registrado es ${uData.recoveryEmail}.`
                : 'Esta cuenta no tenía correo real vinculado; una vez entres puedes cambiar la clave o agregar tu correo en el ícono de Llave (🔑).'
            }`
          );
        }
      }
    } catch (err: any) {
      if (err.code === 'auth/user-not-found') {
        setAuthError('No existe una cuenta registrada con ese correo electrónico.');
      } else if (err.code === 'auth/invalid-email') {
        setAuthError('El formato del correo electrónico no es válido.');
      } else {
        setAuthError('No se pudo procesar la solicitud. Intenta de nuevo.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Cambiar contraseña y/o correo de recuperación estando dentro de la app
  const handleChangePasswordInsideApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) return;

    if (passwordChangeForm.newPassword.length < 6) {
      notify('La nueva contraseña debe tener al menos 6 caracteres.', 'error');
      return;
    }
    if (passwordChangeForm.newPassword !== passwordChangeForm.confirmPassword) {
      notify('La nueva contraseña y su confirmación no coinciden.', 'error');
      return;
    }
    if (!passwordChangeForm.currentPassword) {
      notify('Ingresa tu contraseña actual para confirmar.', 'error');
      return;
    }

    setPasswordChangeSubmitting(true);
    try {
      const credential = EmailAuthProvider.credential(
        authUser.email,
        passwordChangeForm.currentPassword
      );
      await reauthenticateWithCredential(authUser, credential);
      await updatePassword(authUser, passwordChangeForm.newPassword);

      if (passwordChangeForm.recoveryEmail.trim()) {
        await saveUserCloudData({
          recoveryEmail: passwordChangeForm.recoveryEmail.trim().toLowerCase()
        });
      }

      setShowPasswordModal(false);
      setPasswordChangeForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
        recoveryEmail: ''
      });
      notify('¡Contraseña actualizada con éxito!');
    } catch (err: any) {
      if (
        err.code === 'auth/wrong-password' ||
        err.code === 'auth/invalid-credential'
      ) {
        notify('La contraseña actual es incorrecta.', 'error');
      } else {
        notify('Error al cambiar la contraseña. Intenta de nuevo.', 'error');
      }
    } finally {
      setPasswordChangeSubmitting(false);
    }
  };

  // ============================================================================
  // TASAS BCV EN VIVO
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
      const newRates = { bcvUsd: newBcvUsd, bcvEur: newBcvEur, usdt: newUsdt, lastUpdated: today };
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
  // GESTIÓN DE CUENTAS BANCARIAS
  // ============================================================================
  const [bankForm, setBankForm] = useState({
    bankName: VENEZUELAN_BANK_OPTIONS[0],
    alias: '',
    inputCurrency: 'BS' as 'USD' | 'BS',
    rawBalance: ''
  });

  const openAddBankModal = () => {
    setEditingBank(null);
    setBankForm({
      bankName: VENEZUELAN_BANK_OPTIONS[0],
      alias: '',
      inputCurrency: 'BS',
      rawBalance: ''
    });
    setShowBankModal(true);
  };

  const openEditBankModal = (account: BankAccount) => {
    setEditingBank(account);
    setBankForm({
      bankName: account.bankName,
      alias: account.alias || '',
      inputCurrency: 'BS',
      rawBalance: (account.balanceUSD * rates.bcvUsd).toFixed(2)
    });
    setShowBankModal(true);
  };

  const handleSaveBankAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const typed = parseAmountInput(bankForm.rawBalance);
    const balanceUSD =
      bankForm.inputCurrency === 'USD'
        ? Number(typed.toFixed(2))
        : rates.bcvUsd > 0
        ? Number((typed / rates.bcvUsd).toFixed(2))
        : 0;

    let updatedBanks: BankAccount[];
    if (editingBank) {
      updatedBanks = bankAccounts.map((b) =>
        b.id === editingBank.id
          ? {
              ...b,
              bankName: bankForm.bankName,
              alias: bankForm.alias.trim(),
              balanceUSD
            }
          : b
      );
      notify('Saldo y datos de cuenta actualizados');
    } else {
      const newAccount: BankAccount = {
        id: `bank_${Date.now()}`,
        bankName: bankForm.bankName,
        alias: bankForm.alias.trim(),
        balanceUSD,
        isPayroll: bankAccounts.length === 0
      };
      updatedBanks = [...bankAccounts, newAccount];
      notify('Cuenta bancaria agregada');
    }

    await saveUserCloudData({ bankAccounts: updatedBanks });
    setShowBankModal(false);
  };

  const handleDeleteBankAccount = async (bankId: string) => {
    if (bankAccounts.length <= 1) {
      notify('Debes mantener al menos una cuenta bancaria.', 'error');
      return;
    }
    const updated = bankAccounts.filter((b) => b.id !== bankId);
    await saveUserCloudData({ bankAccounts: updated });
    notify('Cuenta bancaria eliminada');
  };

  // ============================================================================
  // FILTROS Y CÁLCULOS (CONSOLIDADO BANCOS + CICLO QUINCENAL/SEMANAL CORREGIDO)
  // ============================================================================
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [filterType, setFilterType] = useState('todos');
  const [filterBank, setFilterBank] = useState('todos');
  const [searchQuery, setSearchQuery] = useState('');

  const [cycleInputRaw, setCycleInputRaw] = useState('');
  const [cycleCurrency, setCycleCurrency] = useState<'BS' | 'USD'>('BS');

  useEffect(() => {
    if (!userProfile?.payroll) return;
    const savedCurr: 'BS' | 'USD' = userProfile.payroll.cycleInputCurrency || 'BS';
    setCycleCurrency(savedCurr);
    if (savedCurr === 'BS') {
      const bsVal =
        userProfile.payroll.cycleAmountBs ??
        Number(((Number(userProfile.payroll.cycleAmountUSD) || 0) * rates.bcvUsd).toFixed(2));
      setCycleInputRaw(bsVal > 0 ? String(bsVal) : '');
    } else {
      const usdVal = Number(userProfile.payroll.cycleAmountUSD) || 0;
      setCycleInputRaw(usdVal > 0 ? String(usdVal) : '');
    }
  }, [userProfile?.uid]);

  const handleSaveCycleBase = async (rawVal: string, curr: 'BS' | 'USD') => {
    setCycleInputRaw(rawVal);
    setCycleCurrency(curr);
    const parsed = parseAmountInput(rawVal);
    const usdVal =
      curr === 'USD'
        ? Number(parsed.toFixed(2))
        : rates.bcvUsd > 0
        ? Number((parsed / rates.bcvUsd).toFixed(2))
        : 0;
    const bsVal =
      curr === 'BS'
        ? Number(parsed.toFixed(2))
        : Number((parsed * rates.bcvUsd).toFixed(2));

    await saveUserCloudData({
      payroll: {
        ...userProfile?.payroll,
        cycleAmountUSD: usdVal,
        cycleAmountBs: bsVal,
        cycleInputCurrency: curr
      }
    });
  };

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
        (t.kind === 'expense' && t.expenseType === filterType);
      const okBank = filterBank === 'todos' || t.bankId === filterBank || t.bankName === filterBank;
      const okQuery =
        !searchQuery.trim() ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.category.toLowerCase().includes(searchQuery.toLowerCase());
      return okType && okBank && okQuery;
    });
  }, [monthTransactions, filterType, filterBank, searchQuery]);

  const consolidatedBanks = useMemo(() => {
    const totalUSD = bankAccounts.reduce((acc, b) => acc + (Number(b.balanceUSD) || 0), 0);
    return {
      totalUSD,
      totalBs: totalUSD * rates.bcvUsd
    };
  }, [bankAccounts, rates.bcvUsd]);

  const payrollCycleStats = useMemo(() => {
    const freq: 'quincenal' | 'semanal' =
      userProfile?.payroll?.frequency === 'semanal' ? 'semanal' : 'quincenal';
    const windowInfo = getCycleWindow(freq);

    const cycleTxs = transactions.filter(
      (t) => t.date >= windowInfo.startStr && t.date <= windowInfo.endStr
    );

    const payrollIncomes = cycleTxs.filter((t) => t.kind === 'income' && t.isPayrollEntry);
    const payrollIncomesUSD = payrollIncomes.reduce(
      (sum, t) => sum + (Number(t.amountUSD) || 0),
      0
    );
    const payrollIncomesBs = payrollIncomes.reduce(
      (sum, t) => sum + (Number(t.amountBs) || (Number(t.amountUSD) || 0) * rates.bcvUsd),
      0
    );

    const configuredUSD = Number(userProfile?.payroll?.cycleAmountUSD) || 0;
    const configuredBs =
      Number(userProfile?.payroll?.cycleAmountBs) || configuredUSD * rates.bcvUsd;

    const baseBudgetUSD = payrollIncomesUSD > 0 ? payrollIncomesUSD : configuredUSD;
    const baseBudgetBs = payrollIncomesBs > 0 ? payrollIncomesBs : configuredBs;

    const payrollExpenses = cycleTxs.filter(
      (t) => t.kind === 'expense' && t.affectsPayroll !== false
    );
    const spentFromPayrollUSD = payrollExpenses.reduce(
      (sum, t) => sum + (Number(t.amountUSD) || 0),
      0
    );
    const spentFromPayrollBs = payrollExpenses.reduce(
      (sum, t) => sum + (Number(t.amountBs) || (Number(t.amountUSD) || 0) * rates.bcvUsd),
      0
    );

    const remainingUSD = baseBudgetUSD - spentFromPayrollUSD;
    const remainingBs = baseBudgetBs - spentFromPayrollBs;

    const pctUsed =
      baseBudgetBs > 0
        ? Math.min(100, Math.max(0, Math.round((spentFromPayrollBs / baseBudgetBs) * 100)))
        : spentFromPayrollBs > 0
        ? 100
        : 0;

    return {
      frequency: freq,
      periodName: freq === 'semanal' ? 'Semana' : 'Quincena',
      windowLabel: windowInfo.label,
      baseBudgetUSD,
      baseBudgetBs,
      spentFromPayrollUSD,
      spentFromPayrollBs,
      remainingUSD,
      remainingBs,
      pctUsed
    };
  }, [transactions, userProfile?.payroll, rates.bcvUsd]);

  const summary = useMemo(() => {
    let monthIncomeUSD = 0;
    let monthPayrollIncomeUSD = 0;
    let monthExtraIncomeUSD = 0;
    let fixedUSD = 0;
    let variableUSD = 0;
    let unexpectedUSD = 0;
    let casheaPaidUSD = 0;

    monthTransactions.forEach((t) => {
      if (t.kind === 'income') {
        monthIncomeUSD += t.amountUSD;
        if (t.isPayrollEntry) monthPayrollIncomeUSD += t.amountUSD;
        else monthExtraIncomeUSD += t.amountUSD;
      } else if (t.expenseType === 'fijo') fixedUSD += t.amountUSD;
      else if (t.expenseType === 'imprevisto') unexpectedUSD += t.amountUSD;
      else if (t.expenseType === 'cashea') casheaPaidUSD += t.amountUSD;
      else variableUSD += t.amountUSD;
    });

    const totalExpensesUSD = fixedUSD + variableUSD + unexpectedUSD + casheaPaidUSD;

    return {
      monthIncomeUSD,
      monthPayrollIncomeUSD,
      monthExtraIncomeUSD,
      totalExpensesUSD,
      fixedUSD,
      variableUSD,
      unexpectedUSD,
      casheaPaidUSD
    };
  }, [monthTransactions]);

  const chartData = useMemo(
    () =>
      [
        { name: 'Fijos', value: summary.fixedUSD, color: theme.accentPrimary },
        { name: 'Diarios', value: summary.variableUSD, color: '#3b82f6' },
        { name: 'Imprevistos', value: summary.unexpectedUSD, color: theme.accentAlert },
        { name: 'Cashea', value: summary.casheaPaidUSD, color: '#eab308' }
      ].filter((d) => d.value > 0),
    [summary, theme]
  );

  const casheaSummary = useMemo(() => {
    let pendingTotalUSD = 0;
    let pendingInstallmentsCount = 0;
    casheaPlans.forEach((plan) => {
      plan.installments.forEach((inst: any) => {
        if (!inst.paid) {
          pendingTotalUSD += inst.amountUSD;
          pendingInstallmentsCount += 1;
        }
      });
    });
    return { pendingTotalUSD, pendingInstallmentsCount };
  }, [casheaPlans]);

  const upcomingNotifications = useMemo(() => {
    if (!userProfile) return [];
    const todayStr = new Date().toISOString().split('T')[0];
    const limitStr = addDaysToDate(todayStr, 3);
    const alerts: any[] = [];

    scheduledPayments
      .filter((p) => p.status !== 'pagado' && p.dueDate <= limitStr)
      .forEach((p) => {
        alerts.push({
          id: `pay_${p.id}`,
          title: p.title,
          amountUSD: p.amountUSD,
          dueDate: p.dueDate,
          label: p.dueDate < todayStr ? `Vencido (${p.dueDate})` : `Vence: ${p.dueDate}`
        });
      });

    casheaPlans.forEach((plan) => {
      plan.installments.forEach((inst: any) => {
        if (!inst.paid && inst.dueDate <= limitStr) {
          alerts.push({
            id: `csh_${plan.id}_${inst.number}`,
            title: `Cashea ${plan.storeName} (Cuota ${inst.number})`,
            amountUSD: inst.amountUSD,
            dueDate: inst.dueDate,
            label: `Vence: ${inst.dueDate}`
          });
        }
      });
    });

    sharedBills
      .filter((b) => !b.paidBy?.[userProfile.uid] && b.dueDate <= limitStr)
      .forEach((b) => {
        alerts.push({
          id: `sh_${b.id}`,
          title: `Compartido: ${b.title} (Tu 50%)`,
          amountUSD: b.totalUSD / 2,
          dueDate: b.dueDate,
          label: `Vence: ${b.dueDate}`
        });
      });

    sharedCasheaPlans.forEach((plan) => {
      plan.installments.forEach((inst: any) => {
        if (inst.dueDate > limitStr) return;
        if (plan.splitMode === 'half_each') {
          if (!inst.paidBy?.[userProfile.uid]) {
            alerts.push({
              id: `shcsh_${plan.id}_${inst.number}`,
              title: `Cashea Pareja ${plan.storeName} C${inst.number} (Tu 50%)`,
              amountUSD: inst.amountUSD / 2,
              dueDate: inst.dueDate,
              label: `Vence: ${inst.dueDate}`
            });
          }
        } else if (inst.assignedUid === userProfile.uid && !inst.paid) {
          alerts.push({
            id: `shcsh_${plan.id}_${inst.number}`,
            title: `Cashea Pareja ${plan.storeName} (Tu Cuota ${inst.number})`,
            amountUSD: inst.amountUSD,
            dueDate: inst.dueDate,
            label: `Vence: ${inst.dueDate}`
          });
        }
      });
    });

    return alerts.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [scheduledPayments, casheaPlans, sharedBills, sharedCasheaPlans, userProfile]);

  // ============================================================================
  // FORMULARIO DE MOVIMIENTOS (CREAR Y EDITAR SIN BORRAR)
  // ============================================================================
  const [txForm, setTxForm] = useState({
    kind: 'expense',
    expenseType: 'variable',
    category: 'Supermercado / Mercado',
    description: '',
    inputCurrency: 'BS',
    rawAmount: '',
    rateChoice: 'bcvUsd',
    customRateRaw: '',
    date: new Date().toISOString().split('T')[0],
    bankId: '',
    paymentMethod: 'Pago Móvil',
    affectsPayroll: true,
    isPayrollEntry: true
  });

  useEffect(() => {
    if (bankAccounts.length > 0 && !bankAccounts.some((b) => b.id === txForm.bankId)) {
      setTxForm((p) => ({ ...p, bankId: bankAccounts[0].id }));
    }
  }, [bankAccounts]);

  const openNewTxModal = () => {
    setEditingTx(null);
    setTxForm({
      kind: 'expense',
      expenseType: 'variable',
      category: 'Supermercado / Mercado',
      description: '',
      inputCurrency: 'BS',
      rawAmount: '',
      rateChoice: 'bcvUsd',
      customRateRaw: '',
      date: new Date().toISOString().split('T')[0],
      bankId: bankAccounts[0]?.id || '',
      paymentMethod: 'Pago Móvil',
      affectsPayroll: true,
      isPayrollEntry: true
    });
    setShowTxModal(true);
  };

  const openEditTxModal = (tx: any) => {
    setEditingTx(tx);
    const hasBs = Number(tx.amountBs) > 0;
    setTxForm({
      kind: tx.kind || 'expense',
      expenseType: tx.expenseType === 'ingreso' ? 'variable' : tx.expenseType || 'variable',
      category: tx.category || 'Supermercado / Mercado',
      description: tx.description || '',
      inputCurrency: hasBs ? 'BS' : 'USD',
      rawAmount: hasBs ? String(tx.amountBs) : String(tx.amountUSD),
      rateChoice: 'bcvUsd',
      customRateRaw: '',
      date: tx.date || new Date().toISOString().split('T')[0],
      bankId: tx.bankId || bankAccounts[0]?.id || '',
      paymentMethod: tx.paymentMethod || 'Pago Móvil',
      affectsPayroll: tx.affectsPayroll !== false,
      isPayrollEntry: !!tx.isPayrollEntry
    });
    setShowTxModal(true);
  };

  const activeCalcRate = useMemo(() => {
    if (txForm.rateChoice === 'custom') {
      const c = parseAmountInput(txForm.customRateRaw);
      return c > 0 ? c : rates.bcvUsd;
    }
    return (rates as any)[txForm.rateChoice] || rates.bcvUsd;
  }, [txForm.rateChoice, txForm.customRateRaw, rates]);

  const txCalculated = useMemo(() => {
    const typed = parseAmountInput(txForm.rawAmount);
    return txForm.inputCurrency === 'USD'
      ? { usd: typed, bs: typed * activeCalcRate }
      : { usd: activeCalcRate > 0 ? typed / activeCalcRate : 0, bs: typed };
  }, [txForm.rawAmount, txForm.inputCurrency, activeCalcRate]);

  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txForm.description.trim() || txCalculated.usd <= 0) {
      notify('Ingresa la justificación/concepto y un monto válido', 'error');
      return;
    }

    const targetBank =
      bankAccounts.find((b) => b.id === txForm.bankId) || bankAccounts[0];

    const rateNames: Record<string, string> = {
      bcvUsd: 'BCV $',
      bcvEur: 'BCV €',
      usdt: 'USDT',
      custom: 'Tasa Comercio'
    };

    const amountUSD = Number(txCalculated.usd.toFixed(2));
    const amountBs = Number(txCalculated.bs.toFixed(2));
    const isIncome = txForm.kind === 'income';

    let workingBanks = [...bankAccounts];
    if (editingTx) {
      workingBanks = workingBanks.map((b) => {
        if (editingTx.bankId && b.id === editingTx.bankId) {
          const reverseDelta =
            editingTx.kind === 'income' ? -editingTx.amountUSD : editingTx.amountUSD;
          return {
            ...b,
            balanceUSD: Number((b.balanceUSD + reverseDelta).toFixed(2))
          };
        }
        return b;
      });
    }

    workingBanks = workingBanks.map((b) => {
      if (targetBank && b.id === targetBank.id) {
        const delta = isIncome ? amountUSD : -amountUSD;
        return {
          ...b,
          balanceUSD: Number((b.balanceUSD + delta).toFixed(2))
        };
      }
      return b;
    });

    const txRecord = {
      id: editingTx ? editingTx.id : `tx_${Date.now()}`,
      kind: txForm.kind,
      expenseType: isIncome ? 'ingreso' : txForm.expenseType,
      category: txForm.category,
      description: txForm.description.trim(),
      amountUSD,
      amountBs,
      rateUsed: activeCalcRate,
      rateLabel: rateNames[txForm.rateChoice],
      date: txForm.date,
      bankId: targetBank?.id || '',
      bankName: targetBank
        ? `${targetBank.bankName}${targetBank.alias ? ` (${targetBank.alias})` : ''}`
        : 'Banco Principal',
      paymentMethod: txForm.paymentMethod,
      affectsPayroll: isIncome ? false : txForm.affectsPayroll,
      isPayrollEntry: isIncome ? txForm.isPayrollEntry : false
    };

    const updatedTransactions = editingTx
      ? transactions.map((t) => (t.id === editingTx.id ? txRecord : t))
      : [txRecord, ...transactions];

    await saveUserCloudData({
      transactions: updatedTransactions,
      bankAccounts: workingBanks
    });

    setShowTxModal(false);
    setEditingTx(null);
    setTxForm((prev) => ({ ...prev, description: '', rawAmount: '' }));
    notify(
      editingTx
        ? 'Movimiento y justificación actualizados'
        : `${isIncome ? 'Entrada justificada' : 'Gasto registrado'}: ${formatBs(amountBs)}`
    );
  };

  const handleDeleteTransaction = async (tx: any) => {
    const updatedBanks = bankAccounts.map((b) => {
      if (tx.bankId && b.id === tx.bankId) {
        const reverseDelta = tx.kind === 'income' ? -tx.amountUSD : tx.amountUSD;
        return {
          ...b,
          balanceUSD: Number((b.balanceUSD + reverseDelta).toFixed(2))
        };
      }
      return b;
    });

    await saveUserCloudData({
      transactions: transactions.filter((item) => item.id !== tx.id),
      bankAccounts: updatedBanks
    });
    notify('Movimiento eliminado y saldo ajustado');
  };

  // ============================================================================
  // CASHEA INDIVIDUAL (CUOTAS FLEXIBLES: 3, 6, 9, 12 O PERSONALIZADO)
  // ============================================================================
  const [casheaForm, setCasheaForm] = useState({
    storeName: '',
    itemDescription: '',
    totalRaw: '',
    initialRaw: '',
    installmentsCount: 3,
    customCountRaw: '',
    firstDueDate: addDaysToDate(new Date().toISOString().split('T')[0], 14)
  });

  const handleCreateCasheaPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalUSD = parseAmountInput(casheaForm.totalRaw);
    const initialPaidUSD = parseAmountInput(casheaForm.initialRaw);
    const count =
      casheaForm.installmentsCount === 0
        ? Math.max(1, Math.round(parseAmountInput(casheaForm.customCountRaw)))
        : Number(casheaForm.installmentsCount);

    if (!casheaForm.storeName.trim() || totalUSD <= 0 || count < 1) return;

    const financedUSD = Math.max(0, totalUSD - initialPaidUSD);
    const eachQuotaUSD = Number((financedUSD / count).toFixed(2));

    const installments = Array.from({ length: count }, (_, idx) => ({
      number: idx + 1,
      amountUSD: eachQuotaUSD,
      dueDate: addDaysToDate(casheaForm.firstDueDate, idx * 14),
      paid: false
    }));

    const newPlan = {
      id: `csh_${Date.now()}`,
      storeName: casheaForm.storeName.trim(),
      itemDescription: casheaForm.itemDescription.trim() || 'Compra Cashea',
      totalUSD,
      initialPaidUSD,
      financedUSD,
      installmentsCount: count,
      installments
    };

    await saveUserCloudData({ casheaPlans: [newPlan, ...casheaPlans] });
    setShowCasheaModal(false);
    setCasheaForm({
      storeName: '',
      itemDescription: '',
      totalRaw: '',
      initialRaw: '',
      installmentsCount: 3,
      customCountRaw: '',
      firstDueDate: addDaysToDate(new Date().toISOString().split('T')[0], 14)
    });
    notify(`Plan Cashea de ${count} cuotas guardado`);
  };

  const handlePayCasheaInstallment = async (planId: string, quotaNumber: number) => {
    const plan = casheaPlans.find((p) => p.id === planId);
    if (!plan) return;
    const quota = plan.installments.find((i: any) => i.number === quotaNumber);
    if (!quota || quota.paid) return;

    const primaryBank = bankAccounts[0];
    const today = new Date().toISOString().split('T')[0];
    const tx = {
      id: `tx_${Date.now()}`,
      kind: 'expense',
      expenseType: 'cashea',
      category: 'Cuotas Cashea',
      description: `Cuota ${quota.number}/${plan.installmentsCount} Cashea - ${plan.storeName}`,
      amountUSD: quota.amountUSD,
      amountBs: Number((quota.amountUSD * rates.bcvUsd).toFixed(2)),
      rateUsed: rates.bcvUsd,
      rateLabel: 'BCV $',
      date: today,
      bankId: primaryBank?.id || '',
      bankName: primaryBank?.bankName || 'Banco Principal',
      paymentMethod: 'Pago Móvil',
      affectsPayroll: true
    };

    const updatedBanks = bankAccounts.map((b, idx) =>
      idx === 0 ? { ...b, balanceUSD: Number((b.balanceUSD - quota.amountUSD).toFixed(2)) } : b
    );

    const updatedPlans = casheaPlans.map((p) =>
      p.id === planId
        ? {
            ...p,
            installments: p.installments.map((inst: any) =>
              inst.number === quotaNumber ? { ...inst, paid: true, paidDate: today } : inst
            )
          }
        : p
    );

    await saveUserCloudData({
      casheaPlans: updatedPlans,
      transactions: [tx, ...transactions],
      bankAccounts: updatedBanks
    });
    notify(`Cuota ${quotaNumber} pagada (${formatUSD(quota.amountUSD)})`);
  };

  // ============================================================================
  // PAGOS PROGRAMADOS
  // ============================================================================
  const [payForm, setPayForm] = useState({
    title: '',
    rawAmount: '',
    dueDate: new Date().toISOString().split('T')[0],
    expenseType: 'fijo',
    bankId: '',
    paymentMethod: 'Pago Móvil'
  });

  const handleCreateScheduledPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountUSD = parseAmountInput(payForm.rawAmount);
    if (!payForm.title.trim() || amountUSD <= 0) return;

    const targetBank = bankAccounts.find((b) => b.id === payForm.bankId) || bankAccounts[0];
    const newPay = {
      id: `pay_${Date.now()}`,
      title: payForm.title.trim(),
      amountUSD,
      dueDate: payForm.dueDate,
      expenseType: payForm.expenseType,
      status: 'pendiente',
      bankId: targetBank?.id || '',
      bankName: targetBank?.bankName || 'Banco Principal',
      paymentMethod: payForm.paymentMethod
    };

    await saveUserCloudData({ scheduledPayments: [...scheduledPayments, newPay] });
    setShowPayModal(false);
    setPayForm((p) => ({ ...p, title: '', rawAmount: '' }));
    notify('Pago programado guardado');
  };

  const handleTogglePersonalPayment = async (pay: any) => {
    const isNowPaid = pay.status !== 'pagado';
    const today = new Date().toISOString().split('T')[0];

    const updatedPays = scheduledPayments.map((p) =>
      p.id === pay.id ? { ...p, status: isNowPaid ? 'pagado' : 'pendiente' } : p
    );

    const updatedTxs = isNowPaid
      ? [
          {
            id: `tx_${Date.now()}`,
            kind: 'expense',
            expenseType: pay.expenseType,
            category: 'Pago Programado',
            description: `Pago: ${pay.title}`,
            amountUSD: pay.amountUSD,
            amountBs: Number((pay.amountUSD * rates.bcvUsd).toFixed(2)),
            rateUsed: rates.bcvUsd,
            rateLabel: 'BCV $',
            date: today,
            bankId: pay.bankId || bankAccounts[0]?.id || '',
            bankName: pay.bankName,
            paymentMethod: pay.paymentMethod,
            affectsPayroll: true
          },
          ...transactions
        ]
      : transactions;

    const updatedBanks = isNowPaid
      ? bankAccounts.map((b) =>
          b.id === (pay.bankId || bankAccounts[0]?.id)
            ? { ...b, balanceUSD: Number((b.balanceUSD - pay.amountUSD).toFixed(2)) }
            : b
        )
      : bankAccounts;

    await saveUserCloudData({
      scheduledPayments: updatedPays,
      transactions: updatedTxs,
      bankAccounts: updatedBanks
    });
    notify(isNowPaid ? 'Pago marcado como realizado' : 'Marcado como pendiente');
  };

  // ============================================================================
  // PAREJA: RECIBOS 50/50 + CASHEA COMPARTIDO (TODOS LOS NIVELES / CUOTAS)
  // ============================================================================
  const [partnerCodeInput, setPartnerCodeInput] = useState('');
  const [sharedCalendarMonth, setSharedCalendarMonth] = useState(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [sharedForm, setSharedForm] = useState({
    title: '',
    rawTotalUSD: '',
    dueDate: new Date().toISOString().split('T')[0]
  });

  const [sharedCasheaForm, setSharedCasheaForm] = useState({
    storeName: '',
    itemDescription: '',
    accountOwner: 'me' as 'me' | 'partner',
    totalRaw: '',
    initialRaw: '',
    installmentsCount: 6,
    customCountRaw: '',
    splitMode: 'alternate' as 'half_each' | 'alternate' | 'blocks',
    firstDueDate: addDaysToDate(new Date().toISOString().split('T')[0], 14)
  });

  const handleLinkPartnerByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = partnerCodeInput.trim().toUpperCase();
    if (!code || !userProfile) return;
    if (code === userProfile.partnerCode) {
      notify('No puedes vincularte con tu propio código.', 'error');
      return;
    }

    try {
      const q = query(collection(db, 'users'), where('partnerCode', '==', code));
      const snap = await getDocs(q);
      if (snap.empty) {
        notify('Código no encontrado. Verifica con tu pareja.', 'error');
        return;
      }

      const partnerDoc = snap.docs[0];
      const partnerData = partnerDoc.data();

      await updateDoc(doc(db, 'users', userProfile.uid), {
        linkedPartnerUid: partnerDoc.id,
        linkedPartnerName: partnerData.name
      });

      await updateDoc(doc(db, 'users', partnerDoc.id), {
        linkedPartnerUid: userProfile.uid,
        linkedPartnerName: userProfile.name
      });

      setPartnerCodeInput('');
      setShowPartnerLinkModal(false);
      notify(`¡Vinculado mutuamente con ${partnerData.name}!`);
    } catch (err) {
      console.error(err);
      notify('Error vinculando pareja.', 'error');
    }
  };

  const handleAddSharedBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pairKey || !userProfile) return;
    const totalUSD = parseAmountInput(sharedForm.rawTotalUSD);
    if (!sharedForm.title.trim() || totalUSD <= 0) return;

    const newShared = {
      id: `sh_${Date.now()}`,
      createdBy: userProfile.uid,
      title: sharedForm.title.trim(),
      totalUSD,
      dueDate: sharedForm.dueDate,
      paidBy: {
        [userProfile.uid]: false,
        [userProfile.linkedPartnerUid]: false
      }
    };

    await setDoc(
      doc(db, 'sharedPairs', pairKey),
      { bills: [...sharedBills, newShared] },
      { merge: true }
    );

    setShowSharedModal(false);
    setSharedForm({
      title: '',
      rawTotalUSD: '',
      dueDate: new Date().toISOString().split('T')[0]
    });
    notify('Pago compartido sincronizado con tu pareja (50/50)');
  };

  const handleToggleMyHalfShared = async (bill: any) => {
    if (!pairKey || !userProfile) return;
    const alreadyPaid = !!bill.paidBy?.[userProfile.uid];
    const nowPaid = !alreadyPaid;
    const halfUSD = Number((bill.totalUSD / 2).toFixed(2));
    const today = new Date().toISOString().split('T')[0];

    const updatedBills = sharedBills.map((b) =>
      b.id === bill.id
        ? { ...b, paidBy: { ...b.paidBy, [userProfile.uid]: nowPaid } }
        : b
    );

    await setDoc(doc(db, 'sharedPairs', pairKey), { bills: updatedBills }, { merge: true });

    if (nowPaid) {
      const primaryBank = bankAccounts[0];
      const tx = {
        id: `tx_${Date.now()}`,
        kind: 'expense',
        expenseType: 'fijo',
        category: 'Pago Compartido',
        description: `Mi 50% Compartido: ${bill.title}`,
        amountUSD: halfUSD,
        amountBs: Number((halfUSD * rates.bcvUsd).toFixed(2)),
        rateUsed: rates.bcvUsd,
        rateLabel: 'BCV $',
        date: today,
        bankId: primaryBank?.id || '',
        bankName: primaryBank?.bankName || 'Banco Principal',
        paymentMethod: 'Pago Compartido Pareja',
        affectsPayroll: true
      };
      const updatedBanks = bankAccounts.map((b, idx) =>
        idx === 0 ? { ...b, balanceUSD: Number((b.balanceUSD - halfUSD).toFixed(2)) } : b
      );
      await saveUserCloudData({
        transactions: [tx, ...transactions],
        bankAccounts: updatedBanks
      });
    }

    notify(nowPaid ? `Tu mitad (${formatUSD(halfUSD)}) pagada` : 'Marcado como pendiente');
  };

  const handleDeleteSharedBill = async (billId: string) => {
    if (!pairKey) return;
    await setDoc(
      doc(db, 'sharedPairs', pairKey),
      { bills: sharedBills.filter((b) => b.id !== billId) },
      { merge: true }
    );
  };

  const handleCreateSharedCasheaPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pairKey || !userProfile) return;

    const totalUSD = parseAmountInput(sharedCasheaForm.totalRaw);
    const initialPaidUSD = parseAmountInput(sharedCasheaForm.initialRaw);
    const count =
      sharedCasheaForm.installmentsCount === 0
        ? Math.max(1, Math.round(parseAmountInput(sharedCasheaForm.customCountRaw)))
        : Number(sharedCasheaForm.installmentsCount);

    if (!sharedCasheaForm.storeName.trim() || totalUSD <= 0 || count < 1) return;

    const financedUSD = Math.max(0, totalUSD - initialPaidUSD);
    const eachQuotaUSD = Number((financedUSD / count).toFixed(2));
    const halfCount = Math.ceil(count / 2);

    const installments = Array.from({ length: count }, (_, idx) => {
      let assignedUid = userProfile.uid;
      let assignedName = userProfile.name;

      if (sharedCasheaForm.splitMode === 'alternate') {
        const isMe = idx % 2 === 0;
        assignedUid = isMe ? userProfile.uid : userProfile.linkedPartnerUid;
        assignedName = isMe ? userProfile.name : userProfile.linkedPartnerName;
      } else if (sharedCasheaForm.splitMode === 'blocks') {
        const isMe = idx < halfCount;
        assignedUid = isMe ? userProfile.uid : userProfile.linkedPartnerUid;
        assignedName = isMe ? userProfile.name : userProfile.linkedPartnerName;
      }

      return {
        number: idx + 1,
        amountUSD: eachQuotaUSD,
        dueDate: addDaysToDate(sharedCasheaForm.firstDueDate, idx * 14),
        assignedUid,
        assignedName,
        paid: false,
        paidBy: {
          [userProfile.uid]: false,
          [userProfile.linkedPartnerUid]: false
        }
      };
    });

    const ownerName =
      sharedCasheaForm.accountOwner === 'me'
        ? userProfile.name
        : userProfile.linkedPartnerName;

    const newSharedPlan = {
      id: `shcsh_${Date.now()}`,
      storeName: sharedCasheaForm.storeName.trim(),
      itemDescription: sharedCasheaForm.itemDescription.trim() || 'Compra Conjunta Cashea',
      accountOwnerName: ownerName,
      totalUSD,
      initialPaidUSD,
      financedUSD,
      installmentsCount: count,
      splitMode: sharedCasheaForm.splitMode,
      installments
    };

    await setDoc(
      doc(db, 'sharedPairs', pairKey),
      { sharedCasheaPlans: [newSharedPlan, ...sharedCasheaPlans] },
      { merge: true }
    );

    setShowSharedCasheaModal(false);
    setSharedCasheaForm({
      storeName: '',
      itemDescription: '',
      accountOwner: 'me',
      totalRaw: '',
      initialRaw: '',
      installmentsCount: 6,
      customCountRaw: '',
      splitMode: 'alternate',
      firstDueDate: addDaysToDate(new Date().toISOString().split('T')[0], 14)
    });
    notify(`Cashea compartido de ${count} cuotas sincronizado con ${userProfile.linkedPartnerName}`);
  };

  const handlePaySharedCasheaInstallment = async (planId: string, quotaNumber: number) => {
    if (!pairKey || !userProfile) return;
    const plan = sharedCasheaPlans.find((p) => p.id === planId);
    if (!plan) return;
    const quota = plan.installments.find((i: any) => i.number === quotaNumber);
    if (!quota) return;

    const today = new Date().toISOString().split('T')[0];
    const primaryBank = bankAccounts[0];

    if (plan.splitMode === 'half_each') {
      if (quota.paidBy?.[userProfile.uid]) return;
      const myHalfUSD = Number((quota.amountUSD / 2).toFixed(2));

      const updatedPlans = sharedCasheaPlans.map((p) =>
        p.id === planId
          ? {
              ...p,
              installments: p.installments.map((inst: any) =>
                inst.number === quotaNumber
                  ? {
                      ...inst,
                      paidBy: { ...inst.paidBy, [userProfile.uid]: true }
                    }
                  : inst
              )
            }
          : p
      );

      const tx = {
        id: `tx_${Date.now()}`,
        kind: 'expense',
        expenseType: 'cashea',
        category: 'Cashea Compartido',
        description: `Mi 50% Cuota ${quota.number}/${plan.installmentsCount} Cashea Pareja - ${plan.storeName}`,
        amountUSD: myHalfUSD,
        amountBs: Number((myHalfUSD * rates.bcvUsd).toFixed(2)),
        rateUsed: rates.bcvUsd,
        rateLabel: 'BCV $',
        date: today,
        bankId: primaryBank?.id || '',
        bankName: primaryBank?.bankName || 'Banco Principal',
        paymentMethod: 'Cashea Compartido',
        affectsPayroll: true
      };

      const updatedBanks = bankAccounts.map((b, idx) =>
        idx === 0 ? { ...b, balanceUSD: Number((b.balanceUSD - myHalfUSD).toFixed(2)) } : b
      );

      await setDoc(
        doc(db, 'sharedPairs', pairKey),
        { sharedCasheaPlans: updatedPlans },
        { merge: true }
      );
      await saveUserCloudData({
        transactions: [tx, ...transactions],
        bankAccounts: updatedBanks
      });
      notify(`Tu 50% de la cuota ${quotaNumber} pagado (${formatUSD(myHalfUSD)})`);
    } else {
      if (quota.paid) return;
      const updatedPlans = sharedCasheaPlans.map((p) =>
        p.id === planId
          ? {
              ...p,
              installments: p.installments.map((inst: any) =>
                inst.number === quotaNumber
                  ? { ...inst, paid: true, paidByName: userProfile.name, paidDate: today }
                  : inst
              )
            }
          : p
      );

      const tx = {
        id: `tx_${Date.now()}`,
        kind: 'expense',
        expenseType: 'cashea',
        category: 'Cashea Compartido',
        description: `Cuota ${quota.number}/${plan.installmentsCount} Cashea Pareja - ${plan.storeName}`,
        amountUSD: quota.amountUSD,
        amountBs: Number((quota.amountUSD * rates.bcvUsd).toFixed(2)),
        rateUsed: rates.bcvUsd,
        rateLabel: 'BCV $',
        date: today,
        bankId: primaryBank?.id || '',
        bankName: primaryBank?.bankName || 'Banco Principal',
        paymentMethod: 'Cashea Compartido',
        affectsPayroll: true
      };

      const updatedBanks = bankAccounts.map((b, idx) =>
        idx === 0
          ? { ...b, balanceUSD: Number((b.balanceUSD - quota.amountUSD).toFixed(2)) }
          : b
      );

      await setDoc(
        doc(db, 'sharedPairs', pairKey),
        { sharedCasheaPlans: updatedPlans },
        { merge: true }
      );
      await saveUserCloudData({
        transactions: [tx, ...transactions],
        bankAccounts: updatedBanks
      });
      notify(`Cuota ${quotaNumber} pagada (${formatUSD(quota.amountUSD)})`);
    }
  };

  const handleDeleteSharedCasheaPlan = async (planId: string) => {
    if (!pairKey) return;
    await setDoc(
      doc(db, 'sharedPairs', pairKey),
      { sharedCasheaPlans: sharedCasheaPlans.filter((p) => p.id !== planId) },
      { merge: true }
    );
  };

  const sharedCalendarDays = useMemo(() => {
    const [year, month] = sharedCalendarMonth.split('-').map(Number);
    const firstDay = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const cells: any[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${sharedCalendarMonth}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        dateStr,
        bills: sharedBills.filter((b) => b.dueDate === dateStr)
      });
    }
    return cells;
  }, [sharedCalendarMonth, sharedBills]);

  const renderDualAmount = (usdAmount: number, size: 'sm' | 'md' | 'lg' = 'md', color?: string) => {
    const bsVal = usdAmount * rates.bcvUsd;
    return (
      <div style={color ? { color } : undefined}>
        {(displayCurrency === 'BOTH' || displayCurrency === 'BS') && (
          <span
            className={`font-extrabold block ${
              size === 'lg' ? 'text-2xl sm:text-3xl' : size === 'sm' ? 'text-sm' : 'text-lg'
            }`}
          >
            {formatBs(bsVal)}
          </span>
        )}
        {(displayCurrency === 'BOTH' || displayCurrency === 'USD') && (
          <span
            className={`font-semibold block ${
              displayCurrency === 'USD' ? 'text-base' : 'text-xs'
            }`}
            style={displayCurrency !== 'USD' ? { color: theme.mutedText } : undefined}
          >
            {formatUSD(usdAmount)}
          </span>
        )}
      </div>
    );
  };

  // ============================================================================
  // PANTALLA DE CARGA O LOGIN / REGISTRO / RECUPERAR CONTRASEÑA
  // ============================================================================
  if (authLoading) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center p-6"
        style={{ backgroundColor: theme.bgMain, color: theme.textMain }}
      >
        <img
          src="/icon-liquidao.jpg.jpeg"
          alt="Liquidao"
          className="w-24 h-24 rounded-3xl shadow-xl object-cover mb-4 animate-bounce"
        />
        <p className="font-extrabold text-lg">Cargando Liquidao...</p>
      </div>
    );
  }

  if (!authUser || !userProfile) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4"
        style={{ backgroundColor: theme.bgMain, color: theme.textMain }}
      >
        <div
          className="max-w-md w-full rounded-3xl p-6 sm:p-8 shadow-xl border space-y-5"
          style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
        >
          <div className="text-center space-y-2">
            <img
              src="/icon-liquidao.jpg.jpeg"
              alt="Logo Liquidao"
              className="w-24 h-24 rounded-3xl mx-auto shadow-lg object-cover"
            />
            <h1 className="text-2xl font-black tracking-tight">LIQUIDAO</h1>
            <p className="text-xs italic" style={{ color: theme.mutedText }}>
              “Llegó el pago, pagué todo y ya estoy pidiendo fiado.”
            </p>
          </div>

          {authMode !== 'forgot' ? (
            <>
              <div
                className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl"
                style={{ backgroundColor: theme.bgMain }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError('');
                    setAuthSuccessMsg('');
                  }}
                  className="py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
                  style={
                    authMode === 'login'
                      ? { backgroundColor: theme.accentPrimary, color: '#ffffff' }
                      : { color: theme.mutedText }
                  }
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Iniciar Sesión
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError('');
                    setAuthSuccessMsg('');
                  }}
                  className="py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
                  style={
                    authMode === 'register'
                      ? { backgroundColor: theme.accentPrimary, color: '#ffffff' }
                      : { color: theme.mutedText }
                  }
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Crear Cuenta
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                {authMode === 'register' && (
                  <div>
                    <label className="block text-xs font-bold mb-1">Tu Nombre</label>
                    <input
                      type="text"
                      required
                      value={authForm.name}
                      onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                      placeholder="Ej. María De Los Ángeles"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold border focus:outline-none"
                      style={{
                        backgroundColor: theme.bgMain,
                        color: theme.textMain,
                        borderColor: theme.border
                      }}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold mb-1">
                    {authMode === 'register'
                      ? 'Usuario o Correo Electrónico'
                      : 'Usuario o Correo'}
                  </label>
                  <input
                    type="text"
                    required
                    value={authForm.username}
                    onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                    placeholder={
                      authMode === 'register'
                        ? 'Ej. maria o maria@gmail.com'
                        : 'Ej. maria o maria@gmail.com'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold border focus:outline-none"
                    style={{
                      backgroundColor: theme.bgMain,
                      color: theme.textMain,
                      borderColor: theme.border
                    }}
                  />
                </div>

                {authMode === 'register' && (
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Correo de Recuperación (Recomendado por si olvidas tu clave)
                    </label>
                    <input
                      type="email"
                      value={authForm.recoveryEmail}
                      onChange={(e) =>
                        setAuthForm({ ...authForm, recoveryEmail: e.target.value })
                      }
                      placeholder="Ej. tucorreo@gmail.com"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold border focus:outline-none"
                      style={{
                        backgroundColor: theme.bgMain,
                        color: theme.textMain,
                        borderColor: theme.border
                      }}
                    />
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold">
                      Clave (mínimo 6 caracteres)
                    </label>
                    {authMode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('forgot');
                          setAuthError('');
                          setAuthSuccessMsg('');
                          setRecoveredUsernameHint('');
                        }}
                        className="text-[11px] font-bold underline"
                        style={{ color: theme.accentPrimary }}
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    required
                    value={authForm.password}
                    onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold border focus:outline-none"
                    style={{
                      backgroundColor: theme.bgMain,
                      color: theme.textMain,
                      borderColor: theme.border
                    }}
                  />
                </div>

                {authError && (
                  <p className="text-xs font-bold text-center" style={{ color: theme.accentAlert }}>
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 rounded-2xl text-sm font-extrabold text-white shadow-lg transition disabled:opacity-60"
                  style={{ backgroundColor: theme.accentPrimary }}
                >
                  {authSubmitting
                    ? 'Conectando...'
                    : authMode === 'register'
                    ? 'Crear Mi Cuenta Privada'
                    : 'Entrar a Liquidao'}
                </button>
              </form>
            </>
          ) : (
            /* PANTALLA DE RECUPERAR CONTRASEÑA */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4" style={{ color: theme.accentPrimary }} />
                  Recuperar Acceso
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError('');
                    setAuthSuccessMsg('');
                  }}
                  className="text-xs font-bold underline"
                  style={{ color: theme.mutedText }}
                >
                  ← Volver al Login
                </button>
              </div>

              <div
                className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl"
                style={{ backgroundColor: theme.bgMain }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setRecoveryMethod('email');
                    setAuthError('');
                    setAuthSuccessMsg('');
                  }}
                  className="py-2 rounded-xl text-[11px] font-extrabold transition"
                  style={
                    recoveryMethod === 'email'
                      ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                      : { color: theme.mutedText }
                  }
                >
                  Enviar Enlace al Correo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecoveryMethod('code');
                    setAuthError('');
                    setAuthSuccessMsg('');
                  }}
                  className="py-2 rounded-xl text-[11px] font-extrabold transition"
                  style={
                    recoveryMethod === 'code'
                      ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                      : { color: theme.mutedText }
                  }
                >
                  Verificar Código Pareja
                </button>
              </div>

              <form onSubmit={handleForgotPasswordSubmit} className="space-y-3.5">
                {recoveryMethod === 'email' ? (
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Correo electrónico o usuario registrado
                    </label>
                    <input
                      type="text"
                      required
                      value={recoveryForm.emailOrUser}
                      onChange={(e) =>
                        setRecoveryForm({ ...recoveryForm, emailOrUser: e.target.value })
                      }
                      placeholder="Ej. tucorreo@gmail.com o maria"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold border focus:outline-none"
                      style={{
                        backgroundColor: theme.bgMain,
                        color: theme.textMain,
                        borderColor: theme.border
                      }}
                    />
                    <p className="text-[11px] mt-1" style={{ color: theme.mutedText }}>
                      Te enviaremos un enlace seguro para crear una contraseña nueva.
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Tu Código Único de Pareja
                    </label>
                    <input
                      type="text"
                      required
                      value={recoveryForm.partnerCode}
                      onChange={(e) =>
                        setRecoveryForm({
                          ...recoveryForm,
                          partnerCode: e.target.value.toUpperCase()
                        })
                      }
                      placeholder="Ej. MAR-412"
                      className="w-full px-3.5 py-2.5 rounded-xl font-mono text-sm font-bold uppercase border focus:outline-none"
                      style={{
                        backgroundColor: theme.bgMain,
                        color: theme.textMain,
                        borderColor: theme.border
                      }}
                    />
                    <p className="text-[11px] mt-1" style={{ color: theme.mutedText }}>
                      Si olvidaste tu usuario o correo, tu pareja puede ver tu código en su app.
                    </p>
                  </div>
                )}

                {authError && (
                  <p className="text-xs font-bold text-center" style={{ color: theme.accentAlert }}>
                    {authError}
                  </p>
                )}

                {authSuccessMsg && (
                  <div
                    className="p-3 rounded-2xl text-xs font-bold text-white"
                    style={{ backgroundColor: theme.accentPrimary }}
                  >
                    {authSuccessMsg}
                  </div>
                )}

                {recoveredUsernameHint && (
                  <div
                    className="p-3 rounded-2xl text-xs font-bold border"
                    style={{ backgroundColor: theme.bgMain, borderColor: theme.accentPrimary }}
                  >
                    {recoveredUsernameHint}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 rounded-2xl text-sm font-extrabold text-white shadow-lg transition disabled:opacity-60"
                  style={{ backgroundColor: theme.accentPrimary }}
                >
                  {authSubmitting
                    ? 'Verificando...'
                    : recoveryMethod === 'email'
                    ? 'Enviar Correo de Recuperación'
                    : 'Verificar Mi Cuenta'}
                </button>
              </form>
            </div>
          )}

          <div
            className="pt-2 border-t flex items-center justify-center gap-2"
            style={{ borderColor: theme.border }}
          >
            <span className="text-[11px] font-semibold" style={{ color: theme.mutedText }}>
              Tema:
            </span>
            {Object.values(THEMES).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeKey(t.id as ThemeKey)}
                title={t.name}
                className={`w-6 h-6 rounded-full border-2 transition ${
                  themeKey === t.id ? 'scale-110 ring-2' : 'opacity-75'
                }`}
                style={{ backgroundColor: t.accentPrimary, borderColor: t.bgCard }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // INTERFAZ PRINCIPAL DE LIQUIDAO
  // ============================================================================
  return (
    <div
      className="min-h-screen pb-24 md:pb-10 transition-colors"
      style={{ backgroundColor: theme.bgMain, color: theme.textMain }}
    >
      {/* TOAST */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 max-w-sm">
          <div
            className="flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-xs sm:text-sm font-bold text-white"
            style={{
              backgroundColor: toast.type === 'error' ? theme.accentAlert : theme.accentPrimary
            }}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast.msg}</span>
          </div>
        </div>
      )}

      {/* BARRA DE TASAS BCV EN VIVO */}
      <div
        className="text-xs py-2 px-4 border-b"
        style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <button onClick={() => setShowRatesModal(true)} className="flex items-center gap-1.5">
              <span
                className="px-1.5 py-0.5 rounded font-extrabold text-white"
                style={{ backgroundColor: theme.accentPrimary }}
              >
                BCV $
              </span>
              <span className="font-extrabold">Bs. {Number(rates.bcvUsd).toFixed(2)}</span>
            </button>

            <button onClick={() => setShowRatesModal(true)} className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded font-extrabold bg-sky-600 text-white">
                BCV €
              </span>
              <span className="font-extrabold">Bs. {Number(rates.bcvEur).toFixed(2)}</span>
            </button>

            <button onClick={() => setShowRatesModal(true)} className="flex items-center gap-1.5">
              <span
                className="px-1.5 py-0.5 rounded font-extrabold text-white"
                style={{ backgroundColor: theme.accentAlert }}
              >
                USDT
              </span>
              <span className="font-extrabold">Bs. {Number(rates.usdt).toFixed(2)}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchLiveVenezuelanRates(false)}
              disabled={loadingRates}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-white"
              style={{ backgroundColor: theme.accentPrimary }}
            >
              <RefreshCw className={`w-3 h-3 ${loadingRates ? 'animate-spin' : ''}`} />
              <span>BCV</span>
            </button>
            <button
              onClick={() => setShowRatesModal(true)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border"
              style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
            >
              <Edit3 className="w-3 h-3" />
              <span>Editar</span>
            </button>
          </div>
        </div>
      </div>

      {/* HEADER PRINCIPAL */}
      <header
        className="sticky top-0 z-30 backdrop-blur-lg border-b"
        style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <img
              src="/icon-liquidao.jpg.jpeg"
              alt="Liquidao"
              className="w-10 h-10 rounded-xl object-cover shadow-sm"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-black text-base tracking-tight">LIQUIDAO</span>
                <span
                  className="text-[10px] px-1.5 py-0.5 rounded font-extrabold text-white"
                  style={{ backgroundColor: theme.accentPrimary }}
                >
                  VE
                </span>
              </div>
              <p className="text-xs font-bold" style={{ color: theme.mutedText }}>
                Hola, {userProfile.name} (@{userProfile.username})
              </p>
            </div>
          </div>

          {/* Controles Derecha */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div
              className="hidden sm:flex items-center p-1 rounded-xl text-[11px] font-bold border"
              style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
            >
              {[
                { id: 'BOTH', label: 'Bs. + $' },
                { id: 'BS', label: 'Solo Bs.' },
                { id: 'USD', label: 'Solo $' }
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setDisplayCurrency(m.id as any)}
                  className="px-2 py-1 rounded-lg transition"
                  style={
                    displayCurrency === m.id
                      ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                      : undefined
                  }
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowThemeModal(true)}
              className="p-2 rounded-xl border transition"
              style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              title="Cambiar tema de color"
            >
              <Palette className="w-4 h-4" style={{ color: theme.accentPrimary }} />
            </button>

            <button
              onClick={() => setShowNotifDrawer(true)}
              className="relative p-2 rounded-xl border transition"
              style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
            >
              <Bell className="w-4 h-4" />
              {upcomingNotifications.length > 0 && (
                <span
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-white text-[10px] font-bold flex items-center justify-center"
                  style={{ backgroundColor: theme.accentAlert }}
                >
                  {upcomingNotifications.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setShowPartnerLinkModal(true)}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold border"
              style={
                userProfile.linkedPartnerUid
                  ? { backgroundColor: theme.accentAlert, color: '#fff', borderColor: 'transparent' }
                  : { backgroundColor: theme.bgCard, borderColor: theme.border }
              }
            >
              <Heart className="w-3.5 h-3.5" />
              <span className="hidden md:inline">
                {userProfile.linkedPartnerName
                  ? `Con ${userProfile.linkedPartnerName.split(' ')[0]}`
                  : 'Vincular Pareja'}
              </span>
            </button>

            {/* Botón Cambiar Contraseña y Correo de Recuperación */}
            <button
              onClick={() => {
                setPasswordChangeForm({
                  currentPassword: '',
                  newPassword: '',
                  confirmPassword: '',
                  recoveryEmail: userProfile.recoveryEmail || ''
                });
                setShowPasswordModal(true);
              }}
              className="p-2 rounded-xl border"
              style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              title="Cambiar contraseña o correo de recuperación"
            >
              <KeyRound className="w-4 h-4" style={{ color: theme.accentPrimary }} />
            </button>

            <button
              onClick={() => setShowInstallModal(true)}
              className="p-2 rounded-xl border hidden sm:flex"
              style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              title="Instalar en teléfono"
            >
              <Smartphone className="w-4 h-4" />
            </button>

            <button
              onClick={() => signOut(auth)}
              className="p-2 rounded-xl border"
              style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" style={{ color: theme.accentAlert }} />
            </button>
          </div>
        </div>

        {/* NAVEGACIÓN DESKTOP */}
        <nav className="hidden md:block border-t" style={{ borderColor: theme.border }}>
          <div className="max-w-7xl mx-auto px-6 flex items-center justify-between py-1.5">
            <div className="flex items-center gap-1">
              {[
                { id: 'dashboard', label: 'Resumen', icon: PieChartIcon },
                { id: 'movimientos', label: 'Entradas y Salidas', icon: Receipt },
                { id: 'nomina', label: 'Mis Bancos y Nómina', icon: Landmark },
                { id: 'cashea', label: 'Mi Cashea', icon: ShoppingBag },
                { id: 'pagos', label: 'Mis Pagos', icon: Calendar },
                { id: 'compartidos', label: 'Pareja (50/50 + Cashea)', icon: Heart }
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition"
                    style={
                      active
                        ? { backgroundColor: theme.accentPrimary, color: '#ffffff' }
                        : { color: theme.textMain }
                    }
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              onClick={openNewTxModal}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-extrabold shadow-sm"
              style={{ backgroundColor: theme.accentPrimary }}
            >
              <Plus className="w-4 h-4" />
              Registrar Entrada / Gasto
            </button>
          </div>
        </nav>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
        {/* Banner Superior */}
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-3xl border"
          style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white"
              style={{ backgroundColor: theme.accentPrimary }}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-sm">Cuenta Privada de {userProfile.name}</span>
                <span
                  className="text-[11px] px-2 py-0.5 rounded-full font-mono font-bold"
                  style={{ backgroundColor: theme.bgMain }}
                >
                  Código Pareja: {userProfile.partnerCode}
                </span>
              </div>
              <p className="text-[11px]" style={{ color: theme.mutedText }}>
                Controla el saldo real de tus bancos por separado de tu{' '}
                {payrollCycleStats.periodName.toLowerCase()}.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs font-bold border"
              style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
            />
            <button
              onClick={openNewTxModal}
              className="md:hidden flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-extrabold shadow"
              style={{ backgroundColor: theme.accentPrimary }}
            >
              <Plus className="w-4 h-4" />
              Registrar
            </button>
          </div>
        </div>

        {/* ==================================================================
            VISTA 1: RESUMEN (TOTAL CONSOLIDADO + BANCOS + QUINCENA/SEMANA)
           ================================================================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Tarjeta 1: Saldo Total Consolidado en Bancos */}
              <div
                className="p-5 rounded-3xl shadow-md text-white flex flex-col justify-between"
                style={{ backgroundColor: theme.accentPrimary }}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold opacity-90">
                      Saldo Total en Bancos ({bankAccounts.length}{' '}
                      {bankAccounts.length === 1 ? 'cuenta' : 'cuentas'})
                    </span>
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black">
                    {formatBs(consolidatedBanks.totalBs)}
                  </div>
                  <div className="text-sm font-bold opacity-90 mt-0.5">
                    {formatUSD(consolidatedBanks.totalUSD)}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between">
                  <span className="text-[11px] opacity-90">
                    Dinero real disponible hoy en tus cuentas
                  </span>
                  <button
                    onClick={openAddBankModal}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-extrabold transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar Banco
                  </button>
                </div>
              </div>

              {/* Tarjeta 2: Presupuesto de Nómina Restante (Quincenal o Semanal) */}
              <div
                className="p-5 rounded-3xl border flex flex-col justify-between"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-extrabold" style={{ color: theme.accentPrimary }}>
                      {payrollCycleStats.periodName} Disponible ({payrollCycleStats.windowLabel})
                    </span>
                    <button
                      onClick={() => setActiveTab('nomina')}
                      className="text-[11px] font-bold underline"
                      style={{ color: theme.mutedText }}
                    >
                      Configurar monto
                    </button>
                  </div>

                  {payrollCycleStats.baseBudgetBs <= 0 ? (
                    <div className="py-2">
                      <p className="text-xs font-bold" style={{ color: theme.mutedText }}>
                        Aún no has fijado el monto de tu{' '}
                        {payrollCycleStats.periodName.toLowerCase()}.
                      </p>
                      <button
                        onClick={() => setActiveTab('nomina')}
                        className="mt-2 px-3 py-1.5 rounded-xl text-xs font-extrabold text-white"
                        style={{ backgroundColor: theme.accentPrimary }}
                      >
                        Fijar Monto de {payrollCycleStats.periodName} →
                      </button>
                    </div>
                  ) : (
                    <>
                      <span
                        className="font-extrabold block text-2xl sm:text-3xl"
                        style={{
                          color:
                            payrollCycleStats.remainingBs < 0
                              ? theme.accentAlert
                              : theme.textMain
                        }}
                      >
                        {formatBs(payrollCycleStats.remainingBs)}
                      </span>
                      <span
                        className="font-semibold block text-xs"
                        style={{ color: theme.mutedText }}
                      >
                        {formatUSD(payrollCycleStats.remainingUSD)}
                      </span>
                    </>
                  )}
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span style={{ color: theme.mutedText }}>
                      Gastado de {payrollCycleStats.periodName.toLowerCase()}:{' '}
                      {formatBs(payrollCycleStats.spentFromPayrollBs)}
                    </span>
                    <span>
                      {payrollCycleStats.pctUsed}% de {formatBs(payrollCycleStats.baseBudgetBs)}
                    </span>
                  </div>
                  <div
                    className="w-full h-2.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: theme.bgMain }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${payrollCycleStats.pctUsed}%`,
                        backgroundColor:
                          payrollCycleStats.pctUsed > 85 ? theme.accentAlert : theme.accentPrimary
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* CUENTAS BANCARIAS CON AJUSTE MANUAL RÁPIDO */}
            <div
              className="p-5 rounded-3xl border space-y-3"
              style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-sm">Mis Cuentas Bancarias</h3>
                  <p className="text-[11px]" style={{ color: theme.mutedText }}>
                    Toca el lápiz en cualquier banco para ajustar el saldo real manualmente
                  </p>
                </div>
                <button
                  onClick={openAddBankModal}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold text-white"
                  style={{ backgroundColor: theme.accentPrimary }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nuevo Banco
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {bankAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="p-4 rounded-2xl border flex items-center justify-between gap-2"
                    style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Landmark
                          className="w-4 h-4 shrink-0"
                          style={{ color: theme.accentPrimary }}
                        />
                        <p className="font-extrabold text-xs truncate">
                          {acc.bankName.replace(/^\d+\s-\s/, '')}
                        </p>
                      </div>
                      {acc.alias && (
                        <p
                          className="text-[11px] font-semibold mt-0.5"
                          style={{ color: theme.mutedText }}
                        >
                          {acc.alias}
                        </p>
                      )}
                      <div className="mt-2">{renderDualAmount(acc.balanceUSD, 'sm')}</div>
                    </div>

                    <button
                      onClick={() => openEditBankModal(acc)}
                      className="p-2.5 rounded-xl border shrink-0 transition hover:opacity-80"
                      style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                      title="Ajustar saldo real de este banco"
                    >
                      <Edit3 className="w-4 h-4" style={{ color: theme.accentPrimary }} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* INDICADORES SECUNDARIOS DEL MES */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div
                className="p-5 rounded-3xl border"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold" style={{ color: theme.mutedText }}>
                    Entradas del Mes (Nómina + Extras)
                  </span>
                  <TrendingUp className="w-4 h-4" style={{ color: theme.accentPrimary }} />
                </div>
                {renderDualAmount(summary.monthIncomeUSD, 'md', theme.accentPrimary)}
                <p className="text-[11px] mt-1.5" style={{ color: theme.mutedText }}>
                  Nómina: {formatBs(summary.monthPayrollIncomeUSD * rates.bcvUsd)} • Extras:{' '}
                  {formatBs(summary.monthExtraIncomeUSD * rates.bcvUsd)}
                </p>
              </div>

              <div
                className="p-5 rounded-3xl border"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold" style={{ color: theme.mutedText }}>
                    Salidas / Gastos del Mes
                  </span>
                  <TrendingDown className="w-4 h-4" style={{ color: theme.accentAlert }} />
                </div>
                {renderDualAmount(summary.totalExpensesUSD, 'md')}
              </div>

              <div
                onClick={() => setActiveTab('cashea')}
                className="cursor-pointer p-5 rounded-3xl border transition hover:opacity-95"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold" style={{ color: theme.mutedText }}>
                    Mi Cashea Pendiente
                  </span>
                  <ShoppingBag className="w-4 h-4" style={{ color: theme.accentAlert }} />
                </div>
                {renderDualAmount(casheaSummary.pendingTotalUSD, 'md')}
                <p className="text-[11px] font-bold mt-2" style={{ color: theme.accentPrimary }}>
                  {casheaSummary.pendingInstallmentsCount} cuotas personales pendientes →
                </p>
              </div>
            </div>

            {/* ÚLTIMOS MOVIMIENTOS + GRÁFICO */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div
                className="lg:col-span-2 p-5 rounded-3xl border"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-extrabold text-base">Últimos Movimientos Justificados</h3>
                  <button
                    onClick={() => setActiveTab('movimientos')}
                    className="text-xs font-bold underline"
                    style={{ color: theme.accentPrimary }}
                  >
                    Ver todos
                  </button>
                </div>
                <div className="space-y-2.5">
                  {monthTransactions.slice(0, 5).map((tx) => {
                    const isInc = tx.kind === 'income';
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between p-3 rounded-2xl gap-2"
                        style={{ backgroundColor: theme.bgMain }}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-bold truncate">{tx.description}</p>
                            {isInc ? (
                              <span
                                className="text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0"
                                style={{
                                  backgroundColor: theme.bgCard,
                                  color: theme.accentPrimary
                                }}
                              >
                                {tx.isPayrollEntry ? 'Nómina' : 'Extra / 3ro'}
                              </span>
                            ) : (
                              tx.affectsPayroll === false && (
                                <span
                                  className="text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0"
                                  style={{
                                    backgroundColor: theme.bgCard,
                                    color: theme.mutedText
                                  }}
                                >
                                  No afecta {payrollCycleStats.periodName.toLowerCase()}
                                </span>
                              )
                            )}
                          </div>
                          <p className="text-[11px]" style={{ color: theme.mutedText }}>
                            {tx.date} • {tx.bankName}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right">
                            <span
                              className="text-sm font-extrabold block"
                              style={{ color: isInc ? theme.accentPrimary : theme.textMain }}
                            >
                              {isInc ? '+' : '-'}
                              {formatBs(tx.amountBs || tx.amountUSD * rates.bcvUsd)}
                            </span>
                            <span className="text-[11px]" style={{ color: theme.mutedText }}>
                              {formatUSD(tx.amountUSD)}
                            </span>
                          </div>
                          <button
                            onClick={() => openEditTxModal(tx)}
                            className="p-1.5 rounded-lg"
                            style={{ color: theme.accentPrimary }}
                            title="Editar movimiento o justificación"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {monthTransactions.length === 0 && (
                    <p className="text-xs text-center py-6" style={{ color: theme.mutedText }}>
                      Aún no tienes movimientos este mes. ¡Toca "Registrar" para empezar!
                    </p>
                  )}
                </div>
              </div>

              <div
                className="p-5 rounded-3xl border flex flex-col justify-between"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              >
                <h3 className="font-extrabold text-base mb-2">Distribución de Salidas</h3>
                {chartData.length > 0 ? (
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={72}
                          paddingAngle={4}
                        >
                          {chartData.map((entry, idx) => (
                            <Cell key={idx} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v: any) => formatUSD(Number(v))} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-xs text-center py-12" style={{ color: theme.mutedText }}>
                    Registra un gasto para ver el gráfico.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
            VISTA 2: HISTORIAL DE ENTRADAS Y SALIDAS (CON BOTÓN EDITAR)
           ================================================================== */}
        {activeTab === 'movimientos' && (
          <div
            className="p-5 rounded-3xl border space-y-4"
            style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold">Historial de Entradas y Salidas</h2>
              <button
                onClick={openNewTxModal}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-extrabold self-start"
                style={{ backgroundColor: theme.accentPrimary }}
              >
                <Plus className="w-4 h-4" />
                Nuevo Movimiento
              </button>
            </div>

            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: theme.mutedText }}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por justificación o categoría..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm border"
                  style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
                />
              </div>
              <select
                value={filterBank}
                onChange={(e) => setFilterBank(e.target.value)}
                className="px-3.5 py-2.5 rounded-2xl text-xs font-bold border"
                style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
              >
                <option value="todos">Todos mis Bancos</option>
                {bankAccounts.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bankName} {b.alias ? `(${b.alias})` : ''}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {[
                  { id: 'todos', label: 'Todos' },
                  { id: 'ingreso', label: 'Entradas' },
                  { id: 'fijo', label: 'Fijos' },
                  { id: 'variable', label: 'Diarios' },
                  { id: 'imprevisto', label: 'Imprevistos' },
                  { id: 'cashea', label: 'Cashea' }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilterType(f.id)}
                    className="px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap"
                    style={
                      filterType === f.id
                        ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                        : { backgroundColor: theme.bgMain }
                    }
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {filteredTransactions.map((tx) => {
                const isInc = tx.kind === 'income';
                return (
                  <div
                    key={tx.id}
                    className="p-3.5 rounded-2xl flex items-center justify-between gap-3"
                    style={{ backgroundColor: theme.bgMain }}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-bold text-sm">{tx.description}</p>
                        <span
                          className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                          style={{
                            backgroundColor: theme.bgCard,
                            color: isInc ? theme.accentPrimary : theme.accentAlert
                          }}
                        >
                          {isInc
                            ? tx.isPayrollEntry
                              ? 'Entrada Nómina'
                              : 'Entrada Extra / 3ros'
                            : tx.affectsPayroll === false
                            ? 'Salida Saldo Extra'
                            : `Descuenta ${payrollCycleStats.periodName}`}
                        </span>
                      </div>
                      <p className="text-xs mt-0.5" style={{ color: theme.mutedText }}>
                        {tx.category} • {tx.date} • {tx.bankName}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <span
                          className="text-sm font-extrabold block"
                          style={{ color: isInc ? theme.accentPrimary : theme.textMain }}
                        >
                          {isInc ? '+' : '-'}
                          {formatBs(tx.amountBs || tx.amountUSD * rates.bcvUsd)}
                        </span>
                        <span className="text-[11px]" style={{ color: theme.mutedText }}>
                          {formatUSD(tx.amountUSD)}
                        </span>
                      </div>
                      <button
                        onClick={() => openEditTxModal(tx)}
                        className="p-2 rounded-xl"
                        style={{ color: theme.accentPrimary }}
                        title="Editar movimiento o justificación"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteTransaction(tx)}
                        className="p-2 rounded-xl"
                        style={{ color: theme.accentAlert }}
                        title="Eliminar y revertir saldo en banco"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================================================================
            VISTA 3: MIS BANCOS Y CONFIGURACIÓN DE CICLO (QUINCENAL / SEMANAL)
           ================================================================== */}
        {activeTab === 'nomina' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div
              className="p-6 rounded-3xl border space-y-4"
              style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold">Mis Cuentas Bancarias</h2>
                  <p className="text-xs" style={{ color: theme.mutedText }}>
                    Total Consolidado: <strong>{formatBs(consolidatedBanks.totalBs)}</strong> (
                    {formatUSD(consolidatedBanks.totalUSD)})
                  </p>
                </div>
                <button
                  onClick={openAddBankModal}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-extrabold"
                  style={{ backgroundColor: theme.accentPrimary }}
                >
                  <Plus className="w-4 h-4" />
                  Agregar Banco
                </button>
              </div>

              <div className="space-y-3">
                {bankAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="p-4 rounded-2xl border flex items-center justify-between gap-3"
                    style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold text-sm truncate">{acc.bankName}</p>
                      {acc.alias && (
                        <p className="text-xs" style={{ color: theme.mutedText }}>
                          Etiqueta: {acc.alias}
                        </p>
                      )}
                      <div className="mt-1.5">{renderDualAmount(acc.balanceUSD, 'sm')}</div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => openEditBankModal(acc)}
                        className="px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1"
                        style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Cuadrar
                      </button>
                      {bankAccounts.length > 1 && (
                        <button
                          onClick={() => handleDeleteBankAccount(acc.id)}
                          className="p-2 rounded-xl"
                          style={{ color: theme.accentAlert }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="p-6 rounded-3xl border space-y-5"
              style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
            >
              <div>
                <h2 className="text-lg font-extrabold">Frecuencia de Pago ({userProfile.name})</h2>
                <p className="text-xs" style={{ color: theme.mutedText }}>
                  Define si cobras quincenal o semanal y cuánto recibes por período.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5">Ciclo de Cobro</label>
                  <div
                    className="grid grid-cols-2 gap-2 p-1 rounded-2xl"
                    style={{ backgroundColor: theme.bgMain }}
                  >
                    {[
                      { id: 'quincenal', label: 'Quincenal (Cada 15 días)' },
                      { id: 'semanal', label: 'Semanal (Cada 7 días)' }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          saveUserCloudData({
                            payroll: { ...userProfile.payroll, frequency: opt.id }
                          })
                        }
                        className="py-2.5 px-2 rounded-xl text-xs font-extrabold transition"
                        style={
                          (userProfile.payroll?.frequency || 'quincenal') === opt.id
                            ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                            : { color: theme.mutedText }
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold">
                      Monto Base por{' '}
                      {(userProfile.payroll?.frequency || 'quincenal') === 'semanal'
                        ? 'Semana'
                        : 'Quincena'}
                    </label>
                    <div
                      className="flex rounded-lg p-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: theme.bgMain }}
                    >
                      <button
                        type="button"
                        onClick={() => handleSaveCycleBase(cycleInputRaw, 'BS')}
                        className="px-2 py-0.5 rounded"
                        style={
                          cycleCurrency === 'BS'
                            ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                            : undefined
                        }
                      >
                        En Bs.
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveCycleBase(cycleInputRaw, 'USD')}
                        className="px-2 py-0.5 rounded"
                        style={
                          cycleCurrency === 'USD'
                            ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                            : undefined
                        }
                      >
                        En $
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    inputMode="decimal"
                    value={cycleInputRaw}
                    onChange={(e) => handleSaveCycleBase(e.target.value, cycleCurrency)}
                    placeholder={cycleCurrency === 'BS' ? 'Ej. 15000,00' : 'Ej. 150.00'}
                    className="w-full px-3.5 py-2.5 rounded-xl text-base font-extrabold border"
                    style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
                  />
                  <p className="text-[11px] mt-1" style={{ color: theme.mutedText }}>
                    Presupuesto activo este ciclo:{' '}
                    <strong>{formatBs(payrollCycleStats.baseBudgetBs)}</strong> (
                    {formatUSD(payrollCycleStats.baseBudgetUSD)})
                  </p>
                </div>

                <div
                  className="p-3.5 rounded-2xl text-xs space-y-1 border"
                  style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
                >
                  <p className="font-extrabold">¿Cómo se descuenta tu {payrollCycleStats.periodName}?</p>
                  <p style={{ color: theme.mutedText }}>
                    • Todo gasto marcado con <strong>“Descontar de mi {payrollCycleStats.periodName}”</strong> dentro de las fechas actuales ({payrollCycleStats.windowLabel}) se resta automáticamente de este presupuesto.
                  </p>
                  <p style={{ color: theme.mutedText }}>
                    • Si recibes dinero de terceros, regístralo como <strong>Entrada Extra / Terceros</strong> para que sume a tu banco sin alterar tu nómina.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
            VISTA 4: MI CASHEA PERSONAL (FLEXIBLE PARA CUALQUIER NIVEL)
           ================================================================== */}
        {activeTab === 'cashea' && (
          <div
            className="p-5 rounded-3xl border space-y-5"
            style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">Mis Cuotas Personales de Cashea</h2>
                <p className="text-xs" style={{ color: theme.mutedText }}>
                  Compras individuales en cualquier cantidad de cuotas (3, 6, 9, 12...)
                </p>
              </div>
              <button
                onClick={() => setShowCasheaModal(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-xs font-extrabold self-start"
                style={{ backgroundColor: theme.accentPrimary }}
              >
                <Plus className="w-4 h-4" />
                Nueva Compra Personal Cashea
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {casheaPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="p-4 rounded-2xl border space-y-3"
                  style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-extrabold text-base">{plan.storeName}</h3>
                      <p className="text-xs" style={{ color: theme.mutedText }}>
                        {plan.itemDescription} • Total: {formatUSD(plan.totalUSD)} ({plan.installmentsCount} cuotas)
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        saveUserCloudData({
                          casheaPlans: casheaPlans.filter((p) => p.id !== plan.id)
                        })
                      }
                      style={{ color: theme.accentAlert }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {plan.installments.map((inst: any) => (
                      <div
                        key={inst.number}
                        className="flex items-center justify-between p-2.5 rounded-xl border"
                        style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                      >
                        <div>
                          <p className="text-xs font-bold">
                            Cuota {inst.number}/{plan.installmentsCount}
                          </p>
                          <p className="text-[11px]" style={{ color: theme.mutedText }}>
                            Vence: {inst.dueDate} • {formatBs(inst.amountUSD * rates.bcvUsd)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold">{formatUSD(inst.amountUSD)}</span>
                          {inst.paid ? (
                            <span
                              className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white"
                              style={{ backgroundColor: theme.accentPrimary }}
                            >
                              Pagada ✓
                            </span>
                          ) : (
                            <button
                              onClick={() => handlePayCasheaInstallment(plan.id, inst.number)}
                              className="px-3 py-1.5 rounded-lg text-white text-[11px] font-bold"
                              style={{ backgroundColor: theme.accentAlert }}
                            >
                              Pagar
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {casheaPlans.length === 0 && (
                <p className="text-xs py-6" style={{ color: theme.mutedText }}>
                  No tienes compras personales de Cashea registradas. Si compraste algo en pareja, regístralo en la pestaña <strong>Pareja</strong>.
                </p>
              )}
            </div>
          </div>
        )}

        {/* ==================================================================
            VISTA 5: PAGOS PROGRAMADOS
           ================================================================== */}
        {activeTab === 'pagos' && (
          <div
            className="p-5 rounded-3xl border space-y-4"
            style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Mis Pagos Programados</h2>
              <button
                onClick={() => setShowPayModal(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-extrabold"
                style={{ backgroundColor: theme.accentPrimary }}
              >
                <Plus className="w-4 h-4" />
                Nuevo Pago
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {scheduledPayments.map((pay) => {
                const isPaid = pay.status === 'pagado';
                return (
                  <div
                    key={pay.id}
                    className="p-4 rounded-2xl border flex flex-col justify-between"
                    style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                          style={{
                            backgroundColor: isPaid ? theme.accentPrimary : theme.accentAlert
                          }}
                        >
                          {isPaid ? 'Pagado' : 'Pendiente'}
                        </span>
                        <button
                          onClick={() =>
                            saveUserCloudData({
                              scheduledPayments: scheduledPayments.filter((p) => p.id !== pay.id)
                            })
                          }
                          style={{ color: theme.accentAlert }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <h3 className="font-bold text-base mt-2">{pay.title}</h3>
                      <div className="mt-1">{renderDualAmount(pay.amountUSD, 'md')}</div>
                      <p className="text-xs mt-1" style={{ color: theme.mutedText }}>
                        Vence: {pay.dueDate} • {pay.bankName}
                      </p>
                    </div>

                    <button
                      onClick={() => handleTogglePersonalPayment(pay)}
                      className="mt-4 w-full py-2 rounded-xl text-xs font-bold text-white"
                      style={{ backgroundColor: theme.accentPrimary }}
                    >
                      {isPaid ? 'Desmarcar' : 'Marcar Pagado'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================================================================
            VISTA 6: PAREJA (RECIBOS 50/50 + CASHEA COMPARTIDO EN TODOS LOS NIVELES)
           ================================================================== */}
        {activeTab === 'compartidos' && (
          <div className="space-y-6">
            {!userProfile.linkedPartnerUid ? (
              <div
                className="p-8 rounded-3xl border text-center max-w-lg mx-auto space-y-4"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              >
                <Link2 className="w-10 h-10 mx-auto" style={{ color: theme.accentAlert }} />
                <h2 className="text-lg font-extrabold">Vincula tu Teléfono con el de tu Pareja</h2>
                <p className="text-xs leading-relaxed" style={{ color: theme.mutedText }}>
                  Cada uno maneja sus propios bancos y su propia frecuencia (quincenal o semanal) en privado, y sincronizan aquí los gastos compartidos 50/50 y compras conjuntas en Cashea.
                </p>
                <div
                  className="p-3 rounded-2xl text-xs font-bold"
                  style={{ backgroundColor: theme.bgMain }}
                >
                  Tu Código de Pareja:{' '}
                  <span className="font-mono text-base">{userProfile.partnerCode}</span>
                </div>
                <button
                  onClick={() => setShowPartnerLinkModal(true)}
                  className="px-5 py-2.5 rounded-xl text-white text-xs font-extrabold"
                  style={{ backgroundColor: theme.accentPrimary }}
                >
                  Ingresar Código de Mi Pareja
                </button>
              </div>
            ) : (
              <>
                <div
                  className="p-5 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                >
                  <div>
                    <h2 className="text-lg font-extrabold">
                      Compartidos: {userProfile.name} & {userProfile.linkedPartnerName}
                    </h2>
                    <p className="text-xs" style={{ color: theme.mutedText }}>
                      Sincronizado en vivo • Recibos 50/50 y compras divididas en Cashea
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setShowSharedCasheaModal(true)}
                      className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-xs font-extrabold"
                      style={{ backgroundColor: theme.accentPrimary }}
                    >
                      <ShoppingBag className="w-4 h-4" />
                      + Cashea Compartido
                    </button>
                    <button
                      onClick={() => setShowSharedModal(true)}
                      className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-xs font-extrabold"
                      style={{ backgroundColor: theme.accentAlert }}
                    >
                      <Plus className="w-4 h-4" />
                      + Pago 50/50
                    </button>
                  </div>
                </div>

                {/* SECCIÓN CASHEA COMPARTIDO EN PAREJA */}
                <div
                  className="p-5 rounded-3xl border space-y-4"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-extrabold text-base flex items-center gap-2">
                        <Users className="w-4 h-4" style={{ color: theme.accentPrimary }} />
                        Compras Conjuntas en Cashea (Pareja)
                      </h3>
                      <p className="text-xs" style={{ color: theme.mutedText }}>
                        Compatible con cualquier cantidad de cuotas (3, 6, 9, 12...), divididas 50/50 o por cuotas asignadas.
                      </p>
                    </div>
                  </div>

                  {sharedCasheaPlans.length === 0 ? (
                    <p className="text-xs py-3" style={{ color: theme.mutedText }}>
                      Aún no tienen compras de Cashea compartidas. Toca <strong>+ Cashea Compartido</strong> cuando compren algo juntos con la cuenta de cualquiera de los dos.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {sharedCasheaPlans.map((plan) => (
                        <div
                          key={plan.id}
                          className="p-4 rounded-2xl border space-y-3"
                          style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-extrabold text-base">{plan.storeName}</h4>
                                <span
                                  className="text-[10px] px-2 py-0.5 rounded-full font-bold text-white"
                                  style={{ backgroundColor: theme.accentPrimary }}
                                >
                                  Cuenta de {plan.accountOwnerName?.split(' ')[0]}
                                </span>
                              </div>
                              <p className="text-xs mt-0.5" style={{ color: theme.mutedText }}>
                                {plan.itemDescription} • Total: {formatUSD(plan.totalUSD)} ({plan.installmentsCount} cuotas)
                              </p>
                            </div>
                            <button
                              onClick={() => handleDeleteSharedCasheaPlan(plan.id)}
                              style={{ color: theme.accentAlert }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                            {plan.installments.map((inst: any) => {
                              if (plan.splitMode === 'half_each') {
                                const myHalfUSD = inst.amountUSD / 2;
                                const myPaid = !!inst.paidBy?.[userProfile.uid];
                                const partnerPaid = !!inst.paidBy?.[userProfile.linkedPartnerUid];
                                return (
                                  <div
                                    key={inst.number}
                                    className="p-2.5 rounded-xl border space-y-1.5"
                                    style={{
                                      backgroundColor: theme.bgCard,
                                      borderColor: theme.border
                                    }}
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-extrabold">
                                        Cuota {inst.number}/{plan.installmentsCount} • Vence {inst.dueDate}
                                      </span>
                                      <span className="text-xs font-bold">
                                        Total: {formatUSD(inst.amountUSD)}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[11px]">
                                      <span>
                                        {userProfile.linkedPartnerName?.split(' ')[0]}:{' '}
                                        <strong>{partnerPaid ? 'Pagó 50% ✓' : 'Pendiente'}</strong>
                                      </span>
                                      {myPaid ? (
                                        <span
                                          className="px-2.5 py-1 rounded-lg font-bold text-white"
                                          style={{ backgroundColor: theme.accentPrimary }}
                                        >
                                          Tu 50% Pagado ✓
                                        </span>
                                      ) : (
                                        <button
                                          onClick={() =>
                                            handlePaySharedCasheaInstallment(plan.id, inst.number)
                                          }
                                          className="px-2.5 py-1 rounded-lg font-bold text-white"
                                          style={{ backgroundColor: theme.accentAlert }}
                                        >
                                          Pagar Mi 50% ({formatUSD(myHalfUSD)})
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              }

                              const isMyTurn = inst.assignedUid === userProfile.uid;
                              return (
                                <div
                                  key={inst.number}
                                  className="flex items-center justify-between p-2.5 rounded-xl border"
                                  style={{
                                    backgroundColor: theme.bgCard,
                                    borderColor: isMyTurn ? theme.accentPrimary : theme.border
                                  }}
                                >
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <p className="text-xs font-bold">
                                        Cuota {inst.number}/{plan.installmentsCount}
                                      </p>
                                      <span
                                        className="text-[10px] px-1.5 py-0.5 rounded font-extrabold"
                                        style={{
                                          backgroundColor: theme.bgMain,
                                          color: isMyTurn
                                            ? theme.accentPrimary
                                            : theme.mutedText
                                        }}
                                      >
                                        Toca a: {inst.assignedName?.split(' ')[0]}
                                      </span>
                                    </div>
                                    <p className="text-[11px]" style={{ color: theme.mutedText }}>
                                      Vence: {inst.dueDate} • {formatBs(inst.amountUSD * rates.bcvUsd)}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-extrabold">
                                      {formatUSD(inst.amountUSD)}
                                    </span>
                                    {inst.paid ? (
                                      <span
                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white"
                                        style={{ backgroundColor: theme.accentPrimary }}
                                      >
                                        Pagada ✓
                                      </span>
                                    ) : isMyTurn ? (
                                      <button
                                        onClick={() =>
                                          handlePaySharedCasheaInstallment(plan.id, inst.number)
                                        }
                                        className="px-3 py-1.5 rounded-lg text-white text-[11px] font-bold"
                                        style={{ backgroundColor: theme.accentAlert }}
                                      >
                                        Pagar
                                      </button>
                                    ) : (
                                      <span
                                        className="text-[11px] font-bold px-2 py-1"
                                        style={{ color: theme.mutedText }}
                                      >
                                        Pendiente
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* CALENDARIO Y RECIBOS COMPARTIDOS 50/50 */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div
                    className="lg:col-span-2 p-5 rounded-3xl border"
                    style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-extrabold text-base">Calendario Compartido</h3>
                      <input
                        type="month"
                        value={sharedCalendarMonth}
                        onChange={(e) => setSharedCalendarMonth(e.target.value)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold border"
                        style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
                      />
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold mb-2">
                      {['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'].map((d) => (
                        <div key={d}>{d}</div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1.5">
                      {sharedCalendarDays.map((cell, idx) => {
                        if (!cell) return <div key={`empty_${idx}`} className="h-16" />;
                        const hasBills = cell.bills.length > 0;
                        return (
                          <div
                            key={cell.dateStr}
                            className="h-16 p-1.5 rounded-xl border flex flex-col justify-between"
                            style={{
                              backgroundColor: theme.bgMain,
                              borderColor: hasBills ? theme.accentAlert : theme.border
                            }}
                          >
                            <span className="text-[11px] font-bold">{cell.day}</span>
                            {hasBills && (
                              <span
                                className="text-[9px] font-bold px-1 py-0.5 rounded text-white truncate"
                                style={{ backgroundColor: theme.accentAlert }}
                              >
                                {cell.bills[0].title}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    className="p-5 rounded-3xl border space-y-3"
                    style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                  >
                    <h3 className="font-extrabold text-base">Recibos Mitad y Mitad (50%)</h3>
                    {sharedBills.map((bill) => {
                      const halfUSD = bill.totalUSD / 2;
                      const myPaid = !!bill.paidBy?.[userProfile.uid];
                      const partnerPaid = !!bill.paidBy?.[userProfile.linkedPartnerUid];
                      return (
                        <div
                          key={bill.id}
                          className="p-4 rounded-2xl border space-y-2.5"
                          style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-bold text-sm">{bill.title}</h4>
                              <p className="text-[11px]" style={{ color: theme.mutedText }}>
                                Vence: {bill.dueDate}
                              </p>
                            </div>
                            <button
                              onClick={() => handleDeleteSharedBill(bill.id)}
                              style={{ color: theme.accentAlert }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div
                            className="p-2.5 rounded-xl text-xs space-y-1"
                            style={{ backgroundColor: theme.bgCard }}
                          >
                            <div className="flex justify-between">
                              <span>Total Completo:</span>
                              <strong>{formatUSD(bill.totalUSD)}</strong>
                            </div>
                            <div
                              className="flex justify-between font-extrabold"
                              style={{ color: theme.accentAlert }}
                            >
                              <span>Tu 50%:</span>
                              <span>
                                {formatUSD(halfUSD)} ({formatBs(halfUSD * rates.bcvUsd)})
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[11px]">
                            <span>
                              {userProfile.linkedPartnerName?.split(' ')[0]}:{' '}
                              <strong>{partnerPaid ? 'Pagó ✓' : 'Pendiente'}</strong>
                            </span>
                            <button
                              onClick={() => handleToggleMyHalfShared(bill)}
                              className="px-3 py-1.5 rounded-lg font-bold text-white"
                              style={{
                                backgroundColor: myPaid ? theme.accentPrimary : theme.accentAlert
                              }}
                            >
                              {myPaid ? 'Mi 50% Pagado ✓' : 'Pagar Mi 50%'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* BARRA INFERIOR MÓVIL */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t px-1 py-1.5"
        style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
      >
        <div className="flex items-center justify-around">
          {[
            { id: 'dashboard', label: 'Inicio', icon: PieChartIcon },
            { id: 'movimientos', label: 'Movimientos', icon: Receipt },
            { id: 'nomina', label: 'Bancos', icon: Landmark },
            { id: 'cashea', label: 'Cashea', icon: ShoppingBag },
            { id: 'compartidos', label: 'Pareja', icon: Heart }
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className="flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl"
                style={{ color: active ? theme.accentPrimary : theme.mutedText }}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ====================================================================
          MODAL CAMBIAR CONTRASEÑA Y CORREO DE RECUPERACIÓN
         ==================================================================== */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="rounded-3xl max-w-md w-full p-6 shadow-2xl border space-y-4"
            style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold flex items-center gap-2">
                <Lock className="w-4 h-4" style={{ color: theme.accentPrimary }} />
                Seguridad y Contraseña
              </h3>
              <button
                onClick={() => setShowPasswordModal(false)}
                className="p-1.5 rounded-xl"
                style={{ backgroundColor: theme.bgCard }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePasswordInsideApp} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">Contraseña Actual</label>
                <input
                  type="password"
                  required
                  value={passwordChangeForm.currentPassword}
                  onChange={(e) =>
                    setPasswordChangeForm({
                      ...passwordChangeForm,
                      currentPassword: e.target.value
                    })
                  }
                  placeholder="Tu clave actual"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Nueva Contraseña (mínimo 6 caracteres)
                </label>
                <input
                  type="password"
                  required
                  value={passwordChangeForm.newPassword}
                  onChange={(e) =>
                    setPasswordChangeForm({ ...passwordChangeForm, newPassword: e.target.value })
                  }
                  placeholder="Nueva clave"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Confirmar Nueva Contraseña</label>
                <input
                  type="password"
                  required
                  value={passwordChangeForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordChangeForm({
                      ...passwordChangeForm,
                      confirmPassword: e.target.value
                    })
                  }
                  placeholder="Repite la nueva clave"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Correo de Recuperación (por si algún día la olvidas)
                </label>
                <input
                  type="email"
                  value={passwordChangeForm.recoveryEmail}
                  onChange={(e) =>
                    setPasswordChangeForm({
                      ...passwordChangeForm,
                      recoveryEmail: e.target.value
                    })
                  }
                  placeholder="tucorreo@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>

              <button
                type="submit"
                disabled={passwordChangeSubmitting}
                className="w-full py-3 rounded-2xl text-white text-sm font-extrabold disabled:opacity-60"
                style={{ backgroundColor: theme.accentPrimary }}
              >
                {passwordChangeSubmitting ? 'Actualizando...' : 'Guardar Nueva Contraseña'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL AGREGAR O CUADRAR SALDO DE BANCO
         ==================================================================== */}
      {showBankModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="rounded-3xl max-w-md w-full p-6 shadow-2xl border space-y-4"
            style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">
                {editingBank ? 'Cuadrar Saldo de Banco' : 'Agregar Cuenta Bancaria'}
              </h3>
              <button
                onClick={() => setShowBankModal(false)}
                className="p-1.5 rounded-xl"
                style={{ backgroundColor: theme.bgCard }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBankAccount} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1">Selecciona el Banco</label>
                <select
                  value={bankForm.bankName}
                  onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                  className="w-full px-3.5 py-3 rounded-xl text-sm font-bold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                >
                  {VENEZUELAN_BANK_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Nombre o Etiqueta Opcional (ej. Principal, Ahorros)
                </label>
                <input
                  type="text"
                  value={bankForm.alias}
                  onChange={(e) => setBankForm({ ...bankForm, alias: e.target.value })}
                  placeholder="Ej. Cuenta Principal"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>

              <div
                className="p-3.5 rounded-2xl border space-y-2.5"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold">Saldo Actual en Cuenta</span>
                  <div
                    className="flex rounded-lg p-0.5 text-[11px] font-bold"
                    style={{ backgroundColor: theme.bgMain }}
                  >
                    <button
                      type="button"
                      onClick={() => setBankForm({ ...bankForm, inputCurrency: 'BS' })}
                      className="px-2 py-0.5 rounded"
                      style={
                        bankForm.inputCurrency === 'BS'
                          ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                          : undefined
                      }
                    >
                      En Bs.
                    </button>
                    <button
                      type="button"
                      onClick={() => setBankForm({ ...bankForm, inputCurrency: 'USD' })}
                      className="px-2 py-0.5 rounded"
                      style={
                        bankForm.inputCurrency === 'USD'
                          ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                          : undefined
                      }
                    >
                      En $
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={bankForm.rawBalance}
                  onChange={(e) => setBankForm({ ...bankForm, rawBalance: e.target.value })}
                  placeholder={bankForm.inputCurrency === 'BS' ? 'Ej. 15420,50' : 'Ej. 294.00'}
                  className="w-full px-3.5 py-2.5 rounded-xl text-base font-extrabold border"
                  style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
                  autoFocus
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl text-white text-sm font-extrabold"
                style={{ backgroundColor: theme.accentPrimary }}
              >
                {editingBank ? 'Guardar Saldo Actualizado' : 'Agregar Banco'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL REGISTRAR O EDITAR ENTRADA / SALIDA
         ==================================================================== */}
      {showTxModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="rounded-3xl max-w-md w-full p-6 shadow-2xl border max-h-[92vh] overflow-y-auto"
            style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold">
                {editingTx ? 'Editar Movimiento' : 'Justificar Entrada o Gasto'}
              </h3>
              <button
                onClick={() => {
                  setShowTxModal(false);
                  setEditingTx(null);
                }}
                className="p-1.5 rounded-xl"
                style={{ backgroundColor: theme.bgCard }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTransaction} className="space-y-4">
              <div
                className="grid grid-cols-2 gap-2 p-1 rounded-2xl"
                style={{ backgroundColor: theme.bgCard }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setTxForm({
                      ...txForm,
                      kind: 'expense',
                      category: CATEGORIES[txForm.expenseType][0]
                    })
                  }
                  className="py-2 rounded-xl text-xs font-extrabold"
                  style={
                    txForm.kind === 'expense'
                      ? { backgroundColor: theme.accentAlert, color: '#fff' }
                      : undefined
                  }
                >
                  Salida / Gasto (-)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTxForm({
                      ...txForm,
                      kind: 'income',
                      category: INCOME_CATEGORIES[0]
                    })
                  }
                  className="py-2 rounded-xl text-xs font-extrabold"
                  style={
                    txForm.kind === 'income'
                      ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                      : undefined
                  }
                >
                  Entrada de Plata (+)
                </button>
              </div>

              {txForm.kind === 'expense' ? (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'fijo', label: 'Fijo' },
                      { id: 'variable', label: 'Diario' },
                      { id: 'imprevisto', label: 'Imprevisto' }
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          setTxForm({ ...txForm, expenseType: t.id, category: CATEGORIES[t.id][0] })
                        }
                        className="py-2 rounded-xl text-xs font-bold border"
                        style={
                          txForm.expenseType === t.id
                            ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                            : { backgroundColor: theme.bgCard, borderColor: theme.border }
                        }
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <div
                    className="flex items-center justify-between p-3 rounded-2xl border"
                    style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                  >
                    <div className="pr-2">
                      <p className="text-xs font-extrabold">
                        Descontar de mi {payrollCycleStats.periodName}
                      </p>
                      <p className="text-[10px]" style={{ color: theme.mutedText }}>
                        Apágalo si pagaste con dinero extra o de terceros
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={txForm.affectsPayroll}
                      onChange={(e) =>
                        setTxForm({ ...txForm, affectsPayroll: e.target.checked })
                      }
                      className="w-5 h-5 accent-emerald-600"
                    />
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setTxForm({
                        ...txForm,
                        isPayrollEntry: true,
                        category: 'Pago de Nómina (Quincena / Semana)'
                      })
                    }
                    className="p-2.5 rounded-xl text-left border"
                    style={
                      txForm.isPayrollEntry
                        ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                        : { backgroundColor: theme.bgCard, borderColor: theme.border }
                    }
                  >
                    <p className="text-xs font-extrabold">Pago de Nómina</p>
                    <p className="text-[10px] opacity-85">
                      Recarga mi {payrollCycleStats.periodName.toLowerCase()}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTxForm({
                        ...txForm,
                        isPayrollEntry: false,
                        category: 'Transferencia de Terceros / Cliente'
                      })
                    }
                    className="p-2.5 rounded-xl text-left border"
                    style={
                      !txForm.isPayrollEntry
                        ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                        : { backgroundColor: theme.bgCard, borderColor: theme.border }
                    }
                  >
                    <p className="text-xs font-extrabold">Extra / Terceros</p>
                    <p className="text-[10px] opacity-85">Solo suma al banco</p>
                  </button>
                </div>
              )}

              {/* Calculadora Bs/$ */}
              <div
                className="p-3.5 rounded-2xl border space-y-3"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold">
                    <Calculator className="w-4 h-4" />
                    Monto del Movimiento
                  </span>
                  <div
                    className="flex rounded-lg p-0.5 text-[11px] font-bold"
                    style={{ backgroundColor: theme.bgMain }}
                  >
                    <button
                      type="button"
                      onClick={() => setTxForm({ ...txForm, inputCurrency: 'BS' })}
                      className="px-2 py-0.5 rounded"
                      style={
                        txForm.inputCurrency === 'BS'
                          ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                          : undefined
                      }
                    >
                      En Bs.
                    </button>
                    <button
                      type="button"
                      onClick={() => setTxForm({ ...txForm, inputCurrency: 'USD' })}
                      className="px-2 py-0.5 rounded"
                      style={
                        txForm.inputCurrency === 'USD'
                          ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                          : undefined
                      }
                    >
                      En $
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  inputMode="decimal"
                  value={txForm.rawAmount}
                  onChange={(e) => setTxForm({ ...txForm, rawAmount: e.target.value })}
                  placeholder={txForm.inputCurrency === 'BS' ? 'Ej. 1350,00' : 'Ej. 25.50'}
                  className="w-full px-3.5 py-2.5 rounded-xl text-base font-extrabold border"
                  style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
                  autoFocus
                />

                <div className="grid grid-cols-4 gap-1.5 text-[11px] font-bold">
                  {[
                    { id: 'bcvUsd', label: `BCV $ (${rates.bcvUsd})` },
                    { id: 'bcvEur', label: `BCV € (${rates.bcvEur})` },
                    { id: 'usdt', label: `USDT (${rates.usdt})` },
                    { id: 'custom', label: 'Otra' }
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setTxForm({ ...txForm, rateChoice: r.id })}
                      className="py-1.5 px-1 rounded-lg border truncate"
                      style={
                        txForm.rateChoice === r.id
                          ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                          : { backgroundColor: theme.bgMain, borderColor: theme.border }
                      }
                    >
                      {r.label}
                    </button>
                  ))}
                </div>

                {txForm.rateChoice === 'custom' && (
                  <input
                    type="text"
                    inputMode="decimal"
                    value={txForm.customRateRaw}
                    onChange={(e) => setTxForm({ ...txForm, customRateRaw: e.target.value })}
                    placeholder="Tasa del comercio"
                    className="w-full px-3 py-2 rounded-xl text-xs font-bold border"
                    style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
                  />
                )}

                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span>Equivalente:</span>
                  <span>
                    {formatBs(txCalculated.bs)} • {formatUSD(txCalculated.usd)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  {txForm.kind === 'income'
                    ? 'Justificación de la entrada (¿Por qué entró esta plata?)'
                    : 'Justificación del gasto (¿En qué se gastó?)'}
                </label>
                <input
                  type="text"
                  required
                  value={txForm.description}
                  onChange={(e) => setTxForm({ ...txForm, description: e.target.value })}
                  placeholder={
                    txForm.kind === 'income'
                      ? 'Ej. Pago de quincena / Transferencia de cliente...'
                      : 'Ej. Mercado semanal / Pago de luz...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold mb-1">Cuenta Bancaria</label>
                  <select
                    value={txForm.bankId}
                    onChange={(e) => setTxForm({ ...txForm, bankId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-bold border"
                    style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                  >
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bankName.replace(/^\d+\s-\s/, '')} {b.alias ? `(${b.alias})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">Fecha</label>
                  <input
                    type="date"
                    value={txForm.date}
                    onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-bold border"
                    style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl text-white text-sm font-extrabold"
                style={{ backgroundColor: theme.accentPrimary }}
              >
                {editingTx ? 'Guardar Cambios' : 'Guardar y Actualizar Saldo'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL CASHEA PERSONAL
         ==================================================================== */}
      {showCasheaModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="rounded-3xl max-w-md w-full p-6 shadow-2xl border"
            style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold">Nueva Compra Personal Cashea</h3>
              <button
                onClick={() => setShowCasheaModal(false)}
                className="p-1.5 rounded-xl"
                style={{ backgroundColor: theme.bgCard }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCasheaPlan} className="space-y-4">
              <input
                type="text"
                required
                value={casheaForm.storeName}
                onChange={(e) => setCasheaForm({ ...casheaForm, storeName: e.target.value })}
                placeholder="Tienda / Comercio"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={casheaForm.totalRaw}
                  onChange={(e) => setCasheaForm({ ...casheaForm, totalRaw: e.target.value })}
                  placeholder="Total ($)"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-bold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={casheaForm.initialRaw}
                  onChange={(e) => setCasheaForm({ ...casheaForm, initialRaw: e.target.value })}
                  placeholder="Inicial ($)"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-bold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={casheaForm.installmentsCount}
                  onChange={(e) =>
                    setCasheaForm({ ...casheaForm, installmentsCount: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2.5 rounded-xl text-xs font-bold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                >
                  <option value={3}>3 Cuotas</option>
                  <option value={6}>6 Cuotas</option>
                  <option value={9}>9 Cuotas</option>
                  <option value={12}>12 Cuotas</option>
                  <option value={0}>Otro número de cuotas</option>
                </select>
                <input
                  type="date"
                  value={casheaForm.firstDueDate}
                  onChange={(e) => setCasheaForm({ ...casheaForm, firstDueDate: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl text-xs font-bold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>
              {casheaForm.installmentsCount === 0 && (
                <input
                  type="number"
                  min={1}
                  max={36}
                  required
                  value={casheaForm.customCountRaw}
                  onChange={(e) =>
                    setCasheaForm({ ...casheaForm, customCountRaw: e.target.value })
                  }
                  placeholder="Cantidad exacta de cuotas (ej. 4, 8...)"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-bold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              )}
              <button
                type="submit"
                className="w-full py-3 rounded-2xl text-white text-sm font-extrabold"
                style={{ backgroundColor: theme.accentPrimary }}
              >
                Generar Cuotas
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL CASHEA COMPARTIDO EN PAREJA
         ==================================================================== */}
      {showSharedCasheaModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="rounded-3xl max-w-md w-full p-6 shadow-2xl border max-h-[92vh] overflow-y-auto"
            style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold">Nuevo Cashea Compartido en Pareja</h3>
              <button
                onClick={() => setShowSharedCasheaModal(false)}
                className="p-1.5 rounded-xl"
                style={{ backgroundColor: theme.bgCard }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSharedCasheaPlan} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1">¿Con cuál cuenta Cashea compraron?</label>
                <div
                  className="grid grid-cols-2 gap-2 p-1 rounded-2xl"
                  style={{ backgroundColor: theme.bgCard }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSharedCasheaForm({ ...sharedCasheaForm, accountOwner: 'me' })
                    }
                    className="py-2 rounded-xl text-xs font-extrabold"
                    style={
                      sharedCasheaForm.accountOwner === 'me'
                        ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                        : undefined
                    }
                  >
                    Cuenta de {userProfile.name?.split(' ')[0]}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSharedCasheaForm({ ...sharedCasheaForm, accountOwner: 'partner' })
                    }
                    className="py-2 rounded-xl text-xs font-extrabold"
                    style={
                      sharedCasheaForm.accountOwner === 'partner'
                        ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                        : undefined
                    }
                  >
                    Cuenta de {userProfile.linkedPartnerName?.split(' ')[0]}
                  </button>
                </div>
              </div>

              <input
                type="text"
                required
                value={sharedCasheaForm.storeName}
                onChange={(e) =>
                  setSharedCasheaForm({ ...sharedCasheaForm, storeName: e.target.value })
                }
                placeholder="Tienda / Comercio (ej. Multimax, Damasco...)"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              />

              <input
                type="text"
                value={sharedCasheaForm.itemDescription}
                onChange={(e) =>
                  setSharedCasheaForm({ ...sharedCasheaForm, itemDescription: e.target.value })
                }
                placeholder="¿Qué compraron? (opcional)"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              />

              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={sharedCasheaForm.totalRaw}
                  onChange={(e) =>
                    setSharedCasheaForm({ ...sharedCasheaForm, totalRaw: e.target.value })
                  }
                  placeholder="Total Compra ($)"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-bold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={sharedCasheaForm.initialRaw}
                  onChange={(e) =>
                    setSharedCasheaForm({ ...sharedCasheaForm, initialRaw: e.target.value })
                  }
                  placeholder="Inicial Pagada ($)"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-bold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold mb-1">Cantidad de Cuotas</label>
                  <select
                    value={sharedCasheaForm.installmentsCount}
                    onChange={(e) =>
                      setSharedCasheaForm({
                        ...sharedCasheaForm,
                        installmentsCount: Number(e.target.value)
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-bold border"
                    style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                  >
                    <option value={3}>3 Cuotas</option>
                    <option value={6}>6 Cuotas</option>
                    <option value={9}>9 Cuotas</option>
                    <option value={12}>12 Cuotas</option>
                    <option value={0}>Otro número de cuotas</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">1ra Cuota Vence</label>
                  <input
                    type="date"
                    value={sharedCasheaForm.firstDueDate}
                    onChange={(e) =>
                      setSharedCasheaForm({ ...sharedCasheaForm, firstDueDate: e.target.value })
                    }
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-bold border"
                    style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                  />
                </div>
              </div>

              {sharedCasheaForm.installmentsCount === 0 && (
                <input
                  type="number"
                  min={1}
                  max={36}
                  required
                  value={sharedCasheaForm.customCountRaw}
                  onChange={(e) =>
                    setSharedCasheaForm({ ...sharedCasheaForm, customCountRaw: e.target.value })
                  }
                  placeholder="Cantidad exacta de cuotas (ej. 4, 8...)"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-bold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              )}

              <div>
                <label className="block text-xs font-bold mb-1.5">¿Cómo se dividen las cuotas?</label>
                <div className="space-y-2">
                  {[
                    {
                      id: 'alternate',
                      title: 'Cuotas alternas (1 tú, 1 pareja)',
                      desc: 'Ideal en 6 cuotas: 3 cuotas completas cada uno intercaladas'
                    },
                    {
                      id: 'blocks',
                      title: 'Por bloques (Primera mitad tú, segunda mitad pareja)',
                      desc: 'Ej. Cuotas 1-3 tú y cuotas 4-6 tu pareja'
                    },
                    {
                      id: 'half_each',
                      title: '50% y 50% en cada cuota',
                      desc: 'Ambos pagan la mitad de cada cuota quincenal'
                    }
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() =>
                        setSharedCasheaForm({ ...sharedCasheaForm, splitMode: mode.id as any })
                      }
                      className="w-full p-2.5 rounded-xl text-left border transition"
                      style={
                        sharedCasheaForm.splitMode === mode.id
                          ? { backgroundColor: theme.accentPrimary, color: '#fff' }
                          : { backgroundColor: theme.bgCard, borderColor: theme.border }
                      }
                    >
                      <p className="text-xs font-extrabold">{mode.title}</p>
                      <p className="text-[10px] opacity-85">{mode.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl text-white text-sm font-extrabold"
                style={{ backgroundColor: theme.accentPrimary }}
              >
                Crear y Sincronizar con {userProfile.linkedPartnerName}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TEMAS DE COLOR */}
      {showThemeModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="rounded-3xl max-w-md w-full p-6 shadow-2xl border space-y-4"
            style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Temas de Color Liquidao</h3>
              <button
                onClick={() => setShowThemeModal(false)}
                className="p-1.5 rounded-xl"
                style={{ backgroundColor: theme.bgCard }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {Object.values(THEMES).map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setThemeKey(t.id as ThemeKey);
                    setShowThemeModal(false);
                  }}
                  className="w-full p-3.5 rounded-2xl border flex items-center justify-between text-left transition"
                  style={{
                    backgroundColor: t.bgCard,
                    color: t.textMain,
                    borderColor: themeKey === t.id ? t.accentPrimary : 'transparent',
                    borderWidth: themeKey === t.id ? 2 : 1
                  }}
                >
                  <div>
                    <p className="font-extrabold text-sm">{t.name}</p>
                    <p className="text-[11px] opacity-75">
                      Fondo {t.bgMain} • Acento {t.accentPrimary}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full" style={{ backgroundColor: t.bgMain }} />
                    <span
                      className="w-5 h-5 rounded-full"
                      style={{ backgroundColor: t.accentPrimary }}
                    />
                    <span
                      className="w-5 h-5 rounded-full"
                      style={{ backgroundColor: t.accentAlert }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDITAR TASAS */}
      {showRatesModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="rounded-3xl max-w-sm w-full p-6 shadow-2xl border space-y-4"
            style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Tasas del Día (Bs.)</h3>
              <button
                onClick={() => setShowRatesModal(false)}
                className="p-1.5 rounded-xl"
                style={{ backgroundColor: theme.bgCard }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">Dólar BCV (Bs.)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={rates.bcvUsd}
                  onChange={(e) =>
                    setRates({ ...rates, bcvUsd: parseAmountInput(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-extrabold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Euro BCV (Bs.)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={rates.bcvEur}
                  onChange={(e) =>
                    setRates({ ...rates, bcvEur: parseAmountInput(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-extrabold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">USDT (Bs.)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={rates.usdt}
                  onChange={(e) =>
                    setRates({ ...rates, usdt: parseAmountInput(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-extrabold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>
            </div>

            <button
              onClick={async () => {
                await saveUserCloudData({ rates });
                setShowRatesModal(false);
                notify('Tasas actualizadas');
              }}
              className="w-full py-2.5 rounded-xl text-white text-xs font-extrabold"
              style={{ backgroundColor: theme.accentPrimary }}
            >
              Guardar Tasas
            </button>
          </div>
        </div>
      )}

      {/* MODAL PROGRAMAR PAGO */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="rounded-3xl max-w-md w-full p-6 shadow-2xl border"
            style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold">Programar Pago</h3>
              <button
                onClick={() => setShowPayModal(false)}
                className="p-1.5 rounded-xl"
                style={{ backgroundColor: theme.bgCard }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateScheduledPayment} className="space-y-4">
              <input
                type="text"
                required
                value={payForm.title}
                onChange={(e) => setPayForm({ ...payForm, title: e.target.value })}
                placeholder="Concepto del pago"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={payForm.rawAmount}
                  onChange={(e) => setPayForm({ ...payForm, rawAmount: e.target.value })}
                  placeholder="Monto ($)"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-bold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
                <input
                  type="date"
                  required
                  value={payForm.dueDate}
                  onChange={(e) => setPayForm({ ...payForm, dueDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs font-bold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-2xl text-white text-sm font-extrabold"
                style={{ backgroundColor: theme.accentPrimary }}
              >
                Guardar Recordatorio
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NUEVO PAGO COMPARTIDO */}
      {showSharedModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="rounded-3xl max-w-md w-full p-6 shadow-2xl border"
            style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold">Nuevo Pago Compartido (50/50)</h3>
              <button
                onClick={() => setShowSharedModal(false)}
                className="p-1.5 rounded-xl"
                style={{ backgroundColor: theme.bgCard }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSharedBill} className="space-y-4">
              <input
                type="text"
                required
                value={sharedForm.title}
                onChange={(e) => setSharedForm({ ...sharedForm, title: e.target.value })}
                placeholder="Ej. Alquiler / Mercado / Internet"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border"
                style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={sharedForm.rawTotalUSD}
                  onChange={(e) => setSharedForm({ ...sharedForm, rawTotalUSD: e.target.value })}
                  placeholder="Monto Total ($)"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-bold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
                <input
                  type="date"
                  required
                  value={sharedForm.dueDate}
                  onChange={(e) => setSharedForm({ ...sharedForm, dueDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs font-bold border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-2xl text-white text-sm font-extrabold"
                style={{ backgroundColor: theme.accentAlert }}
              >
                Compartir con {userProfile.linkedPartnerName}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL VINCULAR PAREJA */}
      {showPartnerLinkModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="rounded-3xl max-w-md w-full p-6 shadow-2xl border space-y-4"
            style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Vincular Pareja</h3>
              <button
                onClick={() => setShowPartnerLinkModal(false)}
                className="p-1.5 rounded-xl"
                style={{ backgroundColor: theme.bgCard }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl space-y-1" style={{ backgroundColor: theme.bgCard }}>
              <p className="text-[11px]" style={{ color: theme.mutedText }}>
                Tu Código Único (envíaselo a tu pareja):
              </p>
              <div className="flex items-center justify-between">
                <span className="font-mono text-lg font-black">{userProfile.partnerCode}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(userProfile.partnerCode);
                    notify('Código copiado');
                  }}
                  className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg"
                  style={{ backgroundColor: theme.bgMain }}
                >
                  <Copy className="w-3.5 h-3.5" /> Copiar
                </button>
              </div>
            </div>

            {userProfile.linkedPartnerUid ? (
              <p className="text-xs font-bold" style={{ color: theme.accentPrimary }}>
                ✓ Ya estás vinculado mutuamente con {userProfile.linkedPartnerName}.
              </p>
            ) : (
              <form onSubmit={handleLinkPartnerByCode} className="space-y-3">
                <input
                  type="text"
                  required
                  value={partnerCodeInput}
                  onChange={(e) => setPartnerCodeInput(e.target.value.toUpperCase())}
                  placeholder="Código de tu pareja (ej. MAR-412)"
                  className="w-full px-3.5 py-2.5 rounded-xl font-mono text-sm font-bold uppercase border"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                />
                <button
                  type="submit"
                  className="w-full py-3 rounded-2xl text-white text-xs font-extrabold"
                  style={{ backgroundColor: theme.accentPrimary }}
                >
                  Vincular Ahora
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL NOTIFICACIONES */}
      {showNotifDrawer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="rounded-3xl max-w-md w-full p-6 shadow-2xl border space-y-4"
            style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Próximos Vencimientos</h3>
              <button
                onClick={() => setShowNotifDrawer(false)}
                className="p-1.5 rounded-xl"
                style={{ backgroundColor: theme.bgCard }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {upcomingNotifications.map((n) => (
                <div
                  key={n.id}
                  className="p-3 rounded-2xl border text-xs flex items-center justify-between"
                  style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}
                >
                  <div>
                    <p className="font-bold">{n.title}</p>
                    <p style={{ color: theme.mutedText }}>{n.label}</p>
                  </div>
                  <span className="font-extrabold">{formatUSD(n.amountUSD)}</span>
                </div>
              ))}
              {upcomingNotifications.length === 0 && (
                <p className="text-xs text-center py-6" style={{ color: theme.mutedText }}>
                  No tienes pagos próximos a vencer.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL INSTALACIÓN EN TELÉFONO */}
      {showInstallModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="rounded-3xl max-w-md w-full p-6 shadow-2xl border space-y-3"
            style={{ backgroundColor: theme.bgMain, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Instalar Liquidao en tu Teléfono</h3>
              <button
                onClick={() => setShowInstallModal(false)}
                className="p-1.5 rounded-xl"
                style={{ backgroundColor: theme.bgCard }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs">
              <strong>Android (Chrome):</strong> Toca los 3 puntos (⋮) → <em>“Instalar aplicación”</em>.
            </p>
            <p className="text-xs">
              <strong>iPhone (Safari):</strong> Toca <em>Compartir</em> → <em>“Añadir a pantalla de inicio”</em>.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
