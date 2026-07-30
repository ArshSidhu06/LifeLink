import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { MapPin, CheckCircle, User } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/DataState';

const Camps = () => {
  const { camps, rsvpCamp, loading, error, retryData } = useData();
  const { user, language } = useAuth();
  const [actionError, setActionError] = useState('');
  const [pendingCampId, setPendingCampId] = useState(null);
  const t = (en, hi) => (language === 'hi' ? hi : en);

  const handleRsvp = async (campId) => {
    setPendingCampId(campId);
    setActionError('');
    try {
      await rsvpCamp(campId, user.id);
    } catch (rsvpError) {
      setActionError(rsvpError.message);
    } finally {
      setPendingCampId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-12 pb-20 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-2">{t('Donation Camps', 'रक्तदान शिविर')}</h1>
          <p className="text-slate-500 dark:text-slate-400 font-bold">{t('Join a camp near you and make a difference.', 'अपने नजदीकी शिविर में शामिल हों और बदलाव लाएं।')}</p>
        </div>
      </div>

      {actionError && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{actionError}</div>}
      {loading ? <LoadingSkeleton label={t('Loading donation camps', 'रक्तदान शिविर लोड हो रहे हैं')} /> : error ? (
        <ErrorState message={error} onRetry={retryData} />
      ) : camps.length === 0 ? (
        <EmptyState title={t('No upcoming camps', 'कोई आगामी शिविर नहीं')} description={t('Check back soon for donation events in your area.', 'अपने क्षेत्र में रक्तदान कार्यक्रमों के लिए जल्द फिर देखें।')} />
      ) : <div className="grid md:grid-cols-2 gap-8">
        {camps.map(camp => {
          const isRSVPed = user && camp.rsvpDonorIds.includes(user.id);
          const campDate = new Date(camp.date);
          
          return (
            <div key={camp.id} className="group bg-white dark:bg-slate-900 rounded-[3rem] shadow-xl shadow-slate-200/20 dark:shadow-black/20 border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col sm:flex-row hover:border-red-500/20 transition-all">
              <div className="bg-red-600 text-white p-8 flex flex-col items-center justify-center min-w-[160px] relative overflow-hidden">
                <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10 blur-xl"></div>
                <span className="text-sm font-black uppercase tracking-[0.2em] mb-2">{campDate.toLocaleString('default', { month: 'short' })}</span>
                <span className="text-6xl font-black mb-2 group-hover:scale-110 transition-transform">{campDate.getDate()}</span>
                <span className="text-sm font-bold opacity-80">{campDate.getFullYear()}</span>
              </div>
              
              <div className="p-5 sm:p-8 lg:p-10 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-6 leading-tight group-hover:text-red-600 transition-colors">{camp.title}</h3>
                  <div className="space-y-4 mb-10">
                    <div className="flex items-start gap-3 text-slate-500 dark:text-slate-400 font-bold">
                      <MapPin size={20} className="text-red-500 shrink-0 mt-1" />
                      {camp.place}
                    </div>
                    <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 font-bold">
                      <div className="flex -space-x-2">
                        {[1, 2, 3].map(i => (
                          <div key={i} className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black">
                            <User size={12} />
                          </div>
                        ))}
                      </div>
                      <span className="text-sm">
                        <span className="text-slate-900 dark:text-white font-black">{camp.rsvpCount ?? camp.rsvpDonorIds.length}</span> {t('Donors Joined', 'रक्तदाता शामिल हुए')}
                      </span>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => handleRsvp(camp.id)}
                  disabled={!user || user.role !== 'donor' || isRSVPed || pendingCampId === camp.id || loading}
                  className={`w-full py-4 rounded-2xl font-black transition-all flex items-center justify-center gap-3 shadow-lg active:scale-95 ${
                    isRSVPed 
                      ? 'bg-green-500 text-white shadow-green-500/20' 
                      : user 
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 hover:bg-red-600 dark:hover:bg-red-600 dark:hover:text-white shadow-slate-950/20' 
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {pendingCampId === camp.id ? t('Saving…', 'सेव हो रहा है…') : isRSVPed ? (
                    <>
                      <CheckCircle size={20} />
                      {t('You\'re In!', 'आप शामिल हैं!')}
                    </>
                  ) : user ? (
                    user.role === 'donor'
                      ? t('RSVP Now', 'अभी शामिल हों')
                      : t('Donor account required', 'रक्तदाता खाते की आवश्यकता')
                  ) : (
                    t('Login to Join', 'शामिल होने के लिए लॉगिन करें')
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>}
    </div>
  );
};

export default Camps;
