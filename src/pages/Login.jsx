import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, LogIn, Droplets, AlertTriangle, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isValidIndianPhone } from '../utils/validation';

const demoAccounts = [
  { role: 'seeker', label: 'Patient / Seeker', email: 'priya@example.com', color: 'text-purple-600' },
  { role: 'donor', label: 'Blood Donor', email: 'rahul@example.com', color: 'text-blue-600' },
  { role: 'bank', label: 'Blood Bank', email: 'bank@example.com', color: 'text-green-600' },
  { role: 'admin', label: 'Administrator', email: 'admin@lifelink.com', color: 'text-red-600' }
];
const demoPassword = 'password123';
const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

const getHomeForRole = (role) => ({
  donor: '/donor',
  bank: '/bank',
  admin: '/admin',
  seeker: '/my-requests'
}[role] || '/');

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mode, setMode] = useState('login');
  const [submitting, setSubmitting] = useState(false);
  const [account, setAccount] = useState({
    name: '',
    city: '',
    phone: '',
    role: 'seeker',
    bloodGroup: 'B+',
    bankName: '',
    address: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const { login, register, language } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const t = (en, hi) => (language === 'hi' ? hi : en);

  const signIn = async (accountEmail, accountPassword) => {
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const signedInUser = await login(accountEmail.trim(), accountPassword);
      navigate(getHomeForRole(signedInUser.role), { replace: true });
    } catch (loginError) {
      setError(loginError.message || t('Invalid email or password.', 'अमान्य ईमेल या पासवर्ड।'));
      showToast(loginError.message || t('Invalid email or password.', 'अमान्य ईमेल या पासवर्ड।'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (mode === 'login') {
      await signIn(email, password);
      return;
    }

    setError('');
    setNotice('');
    if (!isValidIndianPhone(account.phone)) {
      const validationMessage = t('Enter a valid Indian mobile number.', 'एक मान्य भारतीय मोबाइल नंबर दर्ज करें।');
      setError(validationMessage);
      showToast(validationMessage, 'error');
      return;
    }
    setSubmitting(true);
    try {
      const result = await register({ ...account, email, password });
      if (result.requiresEmailConfirmation) {
        const confirmationMessage = t(
          'Email confirmation is enabled in Supabase. Disable “Confirm email” in Authentication settings to sign in immediately after creating an account.',
          'Supabase में ईमेल पुष्टि चालू है। खाता बनाते ही साइन इन करने के लिए Authentication सेटिंग में “Confirm email” बंद करें।'
        );
        setNotice(confirmationMessage);
        showToast(confirmationMessage, 'error');
      } else if (result.profile) {
        navigate(getHomeForRole(result.profile.role), { replace: true });
      } else {
        const accountMessage = t('Account created. You can now sign in with your email and password.', 'खाता बन गया है। अब आप ईमेल और पासवर्ड से साइन इन कर सकते हैं।');
        setNotice(accountMessage);
        showToast(accountMessage);
      }
    } catch (registrationError) {
      setError(registrationError.message);
      showToast(registrationError.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = (account) => {
    setEmail(account.email);
    setPassword(demoPassword);
    signIn(account.email, demoPassword);
  };

  return (
    <div className="mx-auto max-w-5xl py-8 sm:py-14 animate-fade-in">
      <div className="grid overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-2xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/50 md:grid-cols-[0.85fr_1.15fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-10 text-white md:flex">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-red-600/30 blur-3xl" />
          <div className="relative">
            <div className="mb-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-600 shadow-lg shadow-red-950/30">
              <Droplets size={28} />
            </div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-red-300">LifeLink</p>
            <h1 className="mt-4 text-4xl font-semibold leading-tight" style={{ fontFamily: 'Newsreader, Georgia, serif' }}>
              {t('One connection can save a life.', 'एक जुड़ाव किसी की जान बचा सकता है।')}
            </h1>
            <p className="mt-5 max-w-sm text-sm leading-6 text-slate-300">
              {t('Sign in to find blood, respond to a request, or manage your blood bank.', 'रक्त खोजने, अनुरोध का जवाब देने या अपने ब्लड बैंक को प्रबंधित करने के लिए साइन इन करें।')}
            </p>
          </div>
          <p className="relative text-xs font-medium text-slate-400">Find blood. Give hope.</p>
        </aside>

        <section className="relative p-6 sm:p-10 lg:p-12" aria-labelledby="login-heading">
          <div className="absolute -right-16 -top-16 h-32 w-32 rounded-full bg-red-600 opacity-10 blur-3xl" />

          <div className="relative mb-8 text-center md:text-left">
            <h2 id="login-heading" className="text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              {mode === 'login' ? t('Welcome Back', 'स्वागत है') : t('Create your account', 'अपना खाता बनाएं')}
            </h2>
            <p className="mt-2 font-medium text-slate-500 dark:text-slate-400">
              {mode === 'login'
                ? t('Sign in to continue to LifeLink', 'लाइफलिंक पर जारी रखने के लिए साइन इन करें')
                : t('Join LifeLink as a seeker, donor, or blood bank.', 'सीकर, रक्तदाता या ब्लड बैंक के रूप में लाइफलिंक से जुड़ें।')}
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm font-bold text-red-600">
              <AlertTriangle size={20} />
              {error}
            </div>
          )}

          {notice && (
            <div role="status" className="mb-6 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm font-bold text-green-700 dark:text-green-300">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === 'register' && (
              <>
                <input
                  type="text"
                  autoComplete="name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 font-medium outline-none focus:border-red-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  placeholder={t('Full name', 'पूरा नाम')}
                  value={account.name}
                  onChange={(event) => setAccount({ ...account, name: event.target.value })}
                  required
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    pattern="(?:\\+91[\\s-]?)?[6-9][0-9]{9}"
                    title={t('Enter a valid Indian mobile number, optionally with +91.', '+91 सहित या बिना एक मान्य भारतीय मोबाइल नंबर दर्ज करें।')}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 font-medium outline-none focus:border-red-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder={t('Phone number', 'फ़ोन नंबर')}
                    value={account.phone}
                    onChange={(event) => setAccount({ ...account, phone: event.target.value })}
                    required
                  />
                  <input
                    type="text"
                    autoComplete="address-level2"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 font-medium outline-none focus:border-red-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder={t('City', 'शहर')}
                    value={account.city}
                    onChange={(event) => setAccount({ ...account, city: event.target.value })}
                    required
                  />
                </div>
                <select
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 font-medium outline-none focus:border-red-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  value={account.role}
                  onChange={(event) => setAccount({ ...account, role: event.target.value })}
                >
                  <option value="seeker">{t('Patient / Seeker', 'मरीज़ / सीकर')}</option>
                  <option value="donor">{t('Blood donor', 'रक्तदाता')}</option>
                  <option value="bank">{t('Blood bank', 'ब्लड बैंक')}</option>
                </select>
                {account.role === 'donor' && (
                  <select
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 font-medium outline-none focus:border-red-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    value={account.bloodGroup}
                    onChange={(event) => setAccount({ ...account, bloodGroup: event.target.value })}
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => (
                      <option key={group} value={group}>{group}</option>
                    ))}
                  </select>
                )}
                {account.role === 'bank' && (
                  <>
                    <input
                      type="text"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 font-medium outline-none focus:border-red-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      placeholder={t('Blood bank name', 'ब्लड बैंक का नाम')}
                      value={account.bankName}
                      onChange={(event) => setAccount({ ...account, bankName: event.target.value })}
                      required
                    />
                    <input
                      type="text"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 font-medium outline-none focus:border-red-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      placeholder={t('Address', 'पता')}
                      value={account.address}
                      onChange={(event) => setAccount({ ...account, address: event.target.value })}
                      required
                    />
                    <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
                      {t('Your bank listing stays hidden until an administrator approves it.', 'प्रशासक की मंज़ूरी तक आपका बैंक सार्वजनिक सूची में नहीं दिखेगा।')}
                    </p>
                  </>
                )}
              </>
            )}
            <div className="space-y-2">
              <label htmlFor="login-email" className="ml-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                {t('Email Address', 'ईमेल पता')}
              </label>
              <div className="relative">
                <Mail aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-4 font-medium outline-none transition focus:border-red-500 focus:ring-4 focus:ring-red-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="login-password" className="ml-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                {t('Password', 'पासवर्ड')}
              </label>
              <div className="relative">
                <Lock aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-12 font-medium outline-none transition focus:border-red-500 focus:ring-4 focus:ring-red-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={mode === 'register' ? 8 : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? t('Hide password', 'पासवर्ड छिपाएं') : t('Show password', 'पासवर्ड दिखाएं')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="group flex w-full items-center justify-center gap-3 rounded-xl bg-red-600 py-3.5 text-base font-bold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-700 active:scale-[0.99]"
            >
              <LogIn size={20} className="transition-transform group-hover:translate-x-1" />
              {submitting
                ? t('Please wait…', 'कृपया प्रतीक्षा करें…')
                : mode === 'login' ? t('Sign In', 'साइन इन करें') : t('Create account', 'खाता बनाएं')}
            </button>
          </form>

          <button
            type="button"
            className="mt-5 w-full text-sm font-bold text-red-600 hover:text-red-700"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
              setNotice('');
            }}
          >
            {mode === 'login'
              ? t('New to LifeLink? Create an account', 'लाइफलिंक पर नए हैं? खाता बनाएं')
              : t('Already registered? Sign in', 'पहले से खाता है? साइन इन करें')}
          </button>

          {mode === 'login' && isDemoMode && (
          <section aria-labelledby="demo-heading" className="mt-8 border-t border-slate-100 pt-6 dark:border-slate-800">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 id="demo-heading" className="text-sm font-extrabold text-slate-900 dark:text-white">
                {t('Try a demo account', 'डेमो खाता आज़माएं')}
              </h3>
              <span className="text-xs font-medium text-slate-500">{t('All roles', 'सभी भूमिकाएं')}</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {demoAccounts.map((account) => (
                <button
                  key={account.role}
                  type="button"
                  onClick={() => handleDemoLogin(account)}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-left transition hover:border-red-300 hover:bg-red-50/60 focus-visible:outline-red-500 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-red-800 dark:hover:bg-red-950/20"
                >
                  <span className="min-w-0">
                    <span className={`block text-sm font-bold ${account.color}`}>{account.label}</span>
                    <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{account.email}</span>
                  </span>
                  <ArrowRight aria-hidden="true" size={16} className="shrink-0 text-slate-400" />
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
              {t('Demo password for every account:', 'सभी डेमो खातों का पासवर्ड:')}{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">{demoPassword}</code>
            </p>
            <p className="mt-2 text-[11px] leading-4 text-slate-400">
              {t('Demo sign-in is stored in this browser. Use a secure backend before handling real accounts or personal data.', 'डेमो साइन-इन इसी ब्राउज़र में सेव होता है। वास्तविक खातों या निजी डेटा से पहले सुरक्षित बैकएंड जोड़ें।')}
            </p>
          </section>
          )}
        </section>
      </div>
    </div>
  );
};

export default Login;
