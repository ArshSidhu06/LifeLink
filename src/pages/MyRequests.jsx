import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { Clock, CheckCircle2, User, Building2, Phone } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/DataState';

const MyRequests = () => {
  const { requests, donors, banks, updateRequest, loading, error, retryData } = useData();
  const { user, language } = useAuth();
  const [actionError, setActionError] = useState('');
  const [fulfillingRequestId, setFulfillingRequestId] = useState(null);
  const t = (en, hi) => (language === 'hi' ? hi : en);

  const myRequests = requests.filter(r => r.seekerId === user?.id);

  const getTargetName = (req) => {
    if (req.targetType === 'donor') {
      return donors.find(d => d.userId === req.targetId)?.name || 'Donor';
    }
    return banks.find(b => b.userId === req.targetId)?.name || 'Blood Bank';
  };

  const getTargetPhone = (req) => {
    if (req.donorPhone) return req.donorPhone;
    if (req.targetType === 'donor') {
      return req.donorPhone;
    }
    return banks.find(b => b.userId === req.targetId)?.phone;
  };

  const markFulfilled = async (requestId) => {
    setActionError('');
    setFulfillingRequestId(requestId);
    try {
      await updateRequest(requestId, { status: 'fulfilled' });
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setFulfillingRequestId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-12 pb-20 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-2">{t('My Blood Requests', 'मेरे रक्त अनुरोध')}</h1>
          <p className="text-slate-500 dark:text-slate-400 font-bold">{t('Track the status of your sent requests.', 'अपने भेजे गए अनुरोधों की स्थिति ट्रैक करें।')}</p>
        </div>
      </div>

      {actionError && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{actionError}</div>}
      {loading ? <LoadingSkeleton label={t('Loading your requests', 'आपके अनुरोध लोड हो रहे हैं')} /> : error ? (
        <ErrorState message={error} onRetry={retryData} />
      ) : myRequests.length > 0 ? (
        <div className="space-y-8">
          {myRequests.map(req => (
            <div key={req.id} className="bg-white dark:bg-slate-900 rounded-[3rem] shadow-2xl shadow-slate-200/50 dark:shadow-black/50 border border-slate-100 dark:border-slate-800 overflow-hidden group">
              <div className="p-8 border-b border-slate-50 dark:border-slate-800/50 flex flex-col sm:flex-row justify-between items-center gap-6 bg-slate-50/50 dark:bg-slate-800/20">
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 bg-white dark:bg-slate-800 rounded-3xl flex items-center justify-center text-red-600 font-black text-2xl shadow-lg group-hover:scale-110 transition-transform">
                    {req.bloodGroup}
                  </div>
                  <div>
                    <div className="text-xl font-black text-slate-900 dark:text-white mb-1">{req.units} Units Needed</div>
                    <div className="text-xs font-black text-slate-400 dark:text-slate-500 flex items-center gap-2 uppercase tracking-widest">
                      {req.targetType === 'donor' ? <User size={14} className="text-blue-500" /> : <Building2 size={14} className="text-blue-500" />}
                      {t('To', 'को')}: {getTargetName(req)}
                    </div>
                  </div>
                </div>
                <div className={`px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm ${
                  req.status === 'accepted' ? 'bg-green-500/10 text-green-600 border border-green-500/20' : 
                  ['open', 'notified'].includes(req.status) ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20' : 'bg-slate-500/10 text-slate-600 border border-slate-500/20'
                }`}>
                  {req.status}
                </div>
              </div>

              <div className="p-5 sm:p-8 lg:p-10">
                <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 mb-10 uppercase tracking-[0.2em]">{t('Request Timeline', 'अनुरोध समयरेखा')}</h4>
                <div className="space-y-10 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100 dark:before:bg-slate-800">
                  {req.timeline.map((event, idx) => (
                    <div key={idx} className="flex gap-8 relative">
                      <div className={`w-6 h-6 rounded-full z-10 flex items-center justify-center border-4 border-white dark:border-slate-900 shadow-lg ${
                        idx === req.timeline.length - 1 ? 'bg-red-600 ring-8 ring-red-500/10' : 'bg-slate-200 dark:bg-slate-700'
                      }`}>
                        {idx === req.timeline.length - 1 ? (
                          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                        ) : (
                          <CheckCircle2 size={12} className="text-white" />
                        )}
                      </div>
                      <div>
                        <div className="font-black text-slate-900 dark:text-white text-lg mb-1">{t(event.message, event.message)}</div>
                        <div className="text-sm font-bold text-slate-400 flex items-center gap-2">
                          <Clock size={14} />
                          {new Date(event.time).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {req.status === 'accepted' && (
                <div className="p-8 bg-green-500/5 dark:bg-green-500/10 border-t border-green-500/10 flex flex-col sm:flex-row items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-green-500 flex items-center justify-center text-white shadow-lg shadow-green-500/20">
                      <Phone size={24} />
                    </div>
                    <div>
                      <div className="font-black text-green-700 dark:text-green-400">{t('Donor Contact Available!', 'रक्तदाता का संपर्क उपलब्ध है!')}</div>
                      <div className="text-sm font-bold text-green-600/70">
                        {req.donorPhone || getTargetName(req)}
                      </div>
                    </div>
                  </div>
                  {getTargetPhone(req) ? (
                    <a
                      href={`tel:${getTargetPhone(req)}`}
                      className="w-full sm:w-auto bg-green-500 text-white px-10 py-4 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-green-600 transition-all shadow-xl shadow-green-500/20 active:scale-95"
                    >
                      <Phone size={20} /> {t('Call donor', 'रक्तदाता को कॉल करें')}
                    </a>
                  ) : (
                    <p className="text-sm font-bold text-amber-700 dark:text-amber-300">
                      {t('The donor has not added a phone number.', 'रक्तदाता ने फ़ोन नंबर नहीं जोड़ा है।')}
                    </p>
                  )}
                  <button
                    onClick={() => markFulfilled(req.id)}
                    disabled={fulfillingRequestId === req.id || loading}
                    className="w-full sm:w-auto border border-green-600 px-6 py-3 rounded-xl text-sm font-black text-green-700 hover:bg-green-600 hover:text-white transition-colors"
                  >
                    {fulfillingRequestId === req.id ? t('Saving…', 'सेव हो रहा है…') : t('Mark fulfilled', 'पूरा हुआ चिह्नित करें')}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title={t('No requests found', 'कोई अनुरोध नहीं मिला')} description={t('You haven\'t made any requests yet.', 'आपने अभी तक कोई अनुरोध नहीं किया है।')} />
      )}
    </div>
  );
};

export default MyRequests;
