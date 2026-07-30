import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { Bell, Clock, MessageSquare, CheckCircle2, XCircle } from 'lucide-react';
import { checkEligibility } from '../utils/eligibility';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/DataState';

const Notifications = () => {
  const { user, language } = useAuth();
  const { notifications, donors, markNotificationRead, clearNotifications, updateRequest, ignoreNotification, loading, error, retryData } = useData();
  const navigate = useNavigate();
  const [actionError, setActionError] = useState('');
  const [submittingNotificationId, setSubmittingNotificationId] = useState(null);
  const t = (en, hi) => (language === 'hi' ? hi : en);

  if (!user) return <Navigate to="/login" replace />;

  const userNotifications = notifications.filter(n => n.userId === user?.id);
  const donor = user?.role === 'donor' ? donors.find((item) => item.userId === user.id) : null;
  const donorEligible = user.role !== 'donor' || Boolean(donor && checkEligibility(donor.lastDonationDate).eligible);

  const handleRequestResponse = async (notification, response) => {
    setActionError('');
    setSubmittingNotificationId(notification.id);
    try {
      if (response === 'accepted') {
        await updateRequest(notification.requestId, { status: 'accepted' });
      } else {
        await ignoreNotification(notification.id);
      }
    } catch (responseError) {
      setActionError(responseError.message);
    } finally {
      setSubmittingNotificationId(null);
    }
  };

  const handleMarkRead = async (notification) => {
    setActionError('');
    try {
      await markNotificationRead(notification.id);
      navigate(notification.requestId ? (user.role === 'seeker' ? '/my-requests' : '/notifications') : '/search');
    } catch (readError) {
      setActionError(readError.message);
    }
  };

  const handleClearAll = async () => {
    if (!user) return;
    setActionError('');
    try {
      await clearNotifications(user.id);
    } catch (clearError) {
      setActionError(clearError.message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-20 animate-fade-in">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-2 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-red-600 flex items-center justify-center text-white shadow-lg shadow-red-500/20">
              <Bell size={28} />
            </div>
            {t('Inbox', 'सूचनाएं')}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-bold">{t('Stay updated on urgent requests.', 'जरूरी अनुरोधों पर अपडेट रहें।')}</p>
        </div>
        <button
          onClick={handleClearAll}
          disabled={userNotifications.length === 0 || loading}
          className="text-sm font-black text-red-600 hover:text-red-700 uppercase tracking-widest px-6 py-3 bg-red-50 dark:bg-red-500/10 rounded-xl transition-all disabled:opacity-40"
        >
          {t('Clear All', 'सब साफ करें')}
        </button>
      </div>

      {loading ? <LoadingSkeleton label={t('Loading notifications', 'सूचनाएं लोड हो रही हैं')} /> : error ? (
        <ErrorState message={error} onRetry={retryData} />
      ) : <div className="space-y-6">
        {actionError && (
          <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {actionError}
          </div>
        )}
        {userNotifications.length > 0 ? userNotifications.map(notif => (
          <div 
            key={notif.id} 
            className={`group p-8 rounded-[2.5rem] shadow-xl border transition-all ${
              notif.read 
                ? 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 opacity-60' 
                : 'bg-white dark:bg-slate-900 border-red-500/20 ring-1 ring-red-500/10 shadow-red-500/5'
            }`}
          >
            <div className="flex flex-col sm:flex-row gap-8">
              <div className={`w-16 h-16 rounded-3xl flex items-center justify-center shrink-0 shadow-lg transition-transform group-hover:scale-110 ${
                notif.read ? 'bg-slate-100 dark:bg-slate-800 text-slate-400' : 'bg-red-600 text-white shadow-red-500/20'
              }`}>
                {notif.read ? <CheckCircle2 size={32} /> : <MessageSquare size={32} />}
              </div>
              <div className="flex-1">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-4">
                  <h4 className={`text-xl font-black ${notif.read ? 'text-slate-700 dark:text-slate-300' : 'text-slate-900 dark:text-white'}`}>
                    {notif.message}
                  </h4>
                  <div className="text-[10px] font-black text-slate-400 dark:text-slate-500 flex items-center gap-2 uppercase tracking-widest bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-full whitespace-nowrap">
                    <Clock size={12} />
                    {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                <p className="text-slate-500 dark:text-slate-400 font-bold leading-relaxed mb-8 max-w-2xl">
                  {t('A new urgent request has been posted that matches your blood group in your city. Your quick response can save a life.', 'आपके शहर में आपके रक्त समूह से मेल खाने वाला एक नया तत्काल अनुरोध पोस्ट किया गया है। आपकी त्वरित प्रतिक्रिया एक जीवन बचा सकती है।')}
                </p>
                {!notif.read && notif.requestId && ['donor', 'bank'].includes(user.role) && (
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => handleRequestResponse(notif, 'accepted')}
                      disabled={notif.responseStatus !== 'pending' || !donorEligible || submittingNotificationId === notif.id}
                      className="flex min-h-11 items-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-xs font-black uppercase tracking-widest text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <CheckCircle2 size={16} /> {t('Accept request', 'अनुरोध स्वीकारें')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRequestResponse(notif, 'ignored')}
                      disabled={notif.responseStatus !== 'pending' || submittingNotificationId === notif.id}
                      className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-xs font-black uppercase tracking-widest text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <XCircle size={16} /> {t('Ignore', 'अनदेखा करें')}
                    </button>
                    {user.role === 'donor' && !donorEligible && (
                      <p className="w-full text-sm font-bold text-amber-700 dark:text-amber-300">
                        {t('You are not currently eligible to donate.', 'आप अभी रक्तदान के लिए पात्र नहीं हैं।')}
                      </p>
                    )}
                  </div>
                )}
                {!notif.read && !(notif.requestId && ['donor', 'bank'].includes(user.role)) && (
                  <button
                    onClick={() => handleMarkRead(notif)}
                    disabled={loading}
                    className="px-8 py-3 bg-red-600 text-white text-xs font-black uppercase tracking-widest rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-500/20 active:scale-95"
                  >
                    {t('Take Action', 'कार्रवाई करें')}
                  </button>
                )}
              </div>
            </div>
          </div>
        )) : (
          <EmptyState title={t('All caught up!', 'सब ठीक है!')} description={t('No new notifications for you.', 'आपके लिए कोई नई सूचना नहीं है।')} />
        )}
      </div>}
    </div>
  );
};

export default Notifications;
