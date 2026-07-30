import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { ShieldCheck, Users, Activity, Droplets, AlertCircle } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/DataState';

const AdminDashboard = () => {
  const { donors, banks, requests, users, analytics, updateBank, removeUser, loading, error, retryData } = useData();
  const { user: currentUser, language } = useAuth();
  const [actionError, setActionError] = useState('');
  const t = (en, hi) => (language === 'hi' ? hi : en);

  const stockData = analytics?.stockByGroup ?? [];
  const requestStatusData = analytics?.requestStatus ?? [];
  const statusColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];

  const COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#71717a'];

  const handleApprove = async (bankId) => {
    setActionError('');
    try {
      await updateBank(bankId, { approved: true });
    } catch (actionFailure) {
      setActionError(actionFailure.message);
    }
  };

  const handleRemove = async (account) => {
    if (!window.confirm(t(`Remove ${account.name || account.email}'s account?`, `क्या ${account.name || account.email} का खाता हटाएं?`))) return;
    setActionError('');
    try {
      await removeUser(account.id);
    } catch (actionFailure) {
      setActionError(actionFailure.message);
    }
  };

  if (loading) return <LoadingSkeleton label={t('Loading admin analytics', 'व्यवस्थापक विश्लेषण लोड हो रहा है')} />;
  if (error) return <ErrorState message={error} onRetry={retryData} />;

  return (
    <div className="max-w-7xl mx-auto space-y-12 pb-20 animate-fade-in">
      {actionError && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{actionError}</div>}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-2 flex items-center gap-3">
            <div className="w-12 h-12 rounded-[1.5rem] bg-red-600 flex items-center justify-center text-white shadow-lg shadow-red-500/20">
              <ShieldCheck size={28} />
            </div>
            {t('Admin Command Center', 'एडमिन कमांड सेंटर')}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-bold">{t('System-wide analytics and oversight.', 'सिस्टम-व्यापी विश्लेषण और निरीक्षण।')}</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {[
          { icon: Users, label: 'Total Donors', val: donors.length, color: 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-300' },
          { icon: Activity, label: 'Active Requests', val: requests.filter(r => ['open', 'notified'].includes(r.status)).length, color: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300' },
          { icon: Droplets, label: 'Verified Banks', val: banks.filter(b => b.approved).length, color: 'bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-300' },
          { icon: AlertCircle, label: 'Total Accounts', val: users.length, color: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-950/40 dark:text-yellow-300' }
        ].map((stat, i) => (
          <div key={i} className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-xl border border-slate-100 dark:border-slate-800 group hover:-translate-y-1 transition-all">
            <div className="flex items-center gap-6">
              <div className={`w-16 h-16 rounded-3xl flex items-center justify-center transition-transform group-hover:scale-110 ${stat.color}`}>
                <stat.icon size={32} />
              </div>
              <div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{t(stat.label, stat.label)}</div>
                <div className="text-3xl font-black text-slate-900 dark:text-white">{stat.val}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {banks.some(bank => !bank.approved) ? (
        <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 text-lg font-black text-slate-900 dark:text-white">{t('Pending bank approvals', 'लंबित बैंक अनुमोदन')}</h3>
          <div className="space-y-3">
            {banks.filter(bank => !bank.approved).map(bank => (
              <div key={bank.userId} className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-slate-800">
                <div>
                  <div className="font-black text-slate-900 dark:text-white">{bank.name}</div>
                  <div className="text-sm text-slate-500">{bank.city}</div>
                </div>
                <button
                  onClick={() => handleApprove(bank.userId)}
                  disabled={loading}
                  className="rounded-xl bg-green-600 px-5 py-2.5 text-sm font-black text-white hover:bg-green-700"
                >
                  {t('Approve', 'अनुमोदित करें')}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : <EmptyState title={t('No pending bank approvals', 'लंबित बैंक अनुमोदन नहीं हैं')} />}

      {users.length > 0 && (
        <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 text-lg font-black text-slate-900 dark:text-white">{t('User accounts', 'उपयोगकर्ता खाते')}</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map((account) => (
              <div key={account.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="truncate font-black text-slate-900 dark:text-white">{account.name || account.email}</div>
                  <div className="text-sm text-slate-500">{account.email} · {account.role}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(account)}
                  disabled={loading || account.id === currentUser?.id}
                  className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-black text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-900 dark:hover:bg-red-950/30"
                >
                  {t('Remove user', 'उपयोगकर्ता हटाएं')}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
      {users.length === 0 && <EmptyState title={t('No user accounts found', 'कोई उपयोगकर्ता खाता नहीं मिला')} />}

      <div className="grid lg:grid-cols-2 gap-10">
        {/* Stock Chart */}
        <div className="bg-white dark:bg-slate-900 p-5 sm:p-8 lg:p-10 rounded-[3rem] shadow-xl border border-slate-100 dark:border-slate-800">
          <h3 className="text-2xl font-black mb-10 dark:text-white">{t('Inventory Distribution', 'इन्वेंट्री वितरण')}</h3>
          {stockData.length === 0 ? <EmptyState title={t('No inventory data yet', 'अभी कोई इन्वेंट्री डेटा नहीं है')} /> : <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis 
                  dataKey="group" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontWeight: 900, fontSize: 12}}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontWeight: 900, fontSize: 12}}
                />
                <Tooltip 
                  cursor={{fill: '#f1f5f9', opacity: 0.5}}
                  contentStyle={{
                    borderRadius: '24px', 
                    border: 'none', 
                    boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.25)',
                    padding: '20px',
                    fontWeight: 900
                  }}
                />
                <Bar dataKey="units" radius={[12, 12, 0, 0]} barSize={40}>
                  {stockData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>}
        </div>

        {/* Request Distribution */}
        <div className="bg-white dark:bg-slate-900 p-5 sm:p-8 lg:p-10 rounded-[3rem] shadow-xl border border-slate-100 dark:border-slate-800">
          <h3 className="text-2xl font-black mb-10 dark:text-white">{t('Request Lifecycle', 'अनुरोध जीवनचक्र')}</h3>
          {requestStatusData.length === 0 ? <EmptyState title={t('No request data yet', 'अभी कोई अनुरोध डेटा नहीं है')} /> : <div className="h-[400px] flex flex-col items-center justify-center">
            <div className="w-full h-full max-h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={requestStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={120}
                    paddingAngle={10}
                    dataKey="value"
                    stroke="none"
                  >
                    {requestStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={statusColors[index]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{
                      borderRadius: '24px', 
                      border: 'none', 
                      boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.25)',
                      padding: '20px',
                      fontWeight: 900
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-8 mt-10">
              {requestStatusData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full shadow-lg" style={{backgroundColor: statusColors[index]}}></div>
                  <span className="text-sm font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest">{t(entry.name, entry.name)}</span>
                </div>
              ))}
            </div>
          </div>}
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        <section className="rounded-[3rem] border border-slate-100 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-8 text-2xl font-black text-slate-900 dark:text-white">{t('Requests per month', 'मासिक अनुरोध')}</h3>
          {(analytics?.requestsByMonth?.length ?? 0) === 0 ? <EmptyState title={t('No requests to chart yet', 'चार्ट के लिए अभी कोई अनुरोध नहीं')} /> : <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.requestsByMonth ?? []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="requests" fill="#ef4444" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>}
        </section>
        <section className="rounded-[3rem] border border-slate-100 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-8 text-2xl font-black text-slate-900 dark:text-white">{t('Demand vs supply (units)', 'मांग बनाम उपलब्ध स्टॉक')}</h3>
          {(analytics?.demandVsSupply?.length ?? 0) === 0 ? <EmptyState title={t('No demand or supply data yet', 'अभी मांग या आपूर्ति डेटा नहीं है')} /> : <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.demandVsSupply ?? []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="group" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="requested_units" name={t('Requested units (12 months)', 'अनुरोधित इकाइयां (12 महीने)')} fill="#ef4444" radius={[6, 6, 0, 0]} />
                <Bar dataKey="available_units" name={t('Available stock', 'उपलब्ध स्टॉक')} fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>}
        </section>
      </div>
    </div>
  );
};

export default AdminDashboard;
