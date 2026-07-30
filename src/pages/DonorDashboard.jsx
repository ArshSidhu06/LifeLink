import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { checkEligibility } from '../utils/eligibility';
import { Calendar, Award, CheckCircle, Clock, Download, Droplets, Phone, MapPin } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/DataState';

const DonorDashboard = () => {
  const navigate = useNavigate();
  const { user, language } = useAuth();
  const { donors, requests, loading, error, retryData } = useData();
  
  const t = (en, hi) => (language === 'hi' ? hi : en);
  
  const donorData = donors.find(d => d.userId === user?.id);
  
  if (loading) return <LoadingSkeleton label={t('Loading donor dashboard', 'डोनर डैशबोर्ड लोड हो रहा है')} />;
  if (error) return <ErrorState message={error} onRetry={retryData} />;
  if (!donorData) return <EmptyState title={t('Donor profile not found', 'डोनर प्रोफ़ाइल नहीं मिली')} description={t('Please contact support to restore your donor profile.', 'डोनर प्रोफ़ाइल बहाल करने के लिए सहायता से संपर्क करें।')} />;

  const eligibility = checkEligibility(donorData.lastDonationDate);
  const acceptedRequests = requests.filter((request) =>
    request.acceptedBy === user.id && ['accepted', 'fulfilled'].includes(request.status)
  );

  const handlePrintCertificate = () => {
    window.print();
  };

  return (
    <div className="max-w-7xl mx-auto space-y-12 pb-20 animate-fade-in">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white mb-2">
            {t('Hello', 'नमस्ते')}, {user.name}!
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-bold text-lg">
            {t('Ready to save another life?', 'क्या आप एक और जीवन बचाने के लिए तैयार हैं?')}
          </p>
        </div>
        <div className="px-8 py-4 bg-red-600 rounded-3xl text-white font-black text-xl shadow-xl shadow-red-500/20 flex items-center gap-3">
          <Droplets size={24} />
          {t('Group', 'समूह')}: {donorData.bloodGroup}
        </div>
      </div>

      <section className="space-y-5" aria-labelledby="accepted-requests-heading">
        <div>
          <h2 id="accepted-requests-heading" className="text-2xl font-black text-slate-900 dark:text-white">
            {t('Accepted requests', 'स्वीकृत अनुरोध')}
          </h2>
          <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
            {t('Seeker contact details are available here after you accept a request.', 'अनुरोध स्वीकार करने के बाद सीकर की संपर्क जानकारी यहां मिलेगी।')}
          </p>
        </div>
        {acceptedRequests.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {acceptedRequests.map((request) => (
              <article key={request.id} className="rounded-2xl border border-green-200 bg-white p-6 shadow-sm dark:border-green-900 dark:bg-slate-900">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      {request.seekerName || t('Blood seeker', 'रक्त की आवश्यकता वाला व्यक्ति')}
                    </h3>
                    <p className="mt-1 text-sm font-bold text-slate-600 dark:text-slate-300">
                      {request.bloodGroup} · {request.units} {t('units', 'इकाइयां')} · {request.city}
                    </p>
                  </div>
                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-black capitalize text-green-800 dark:bg-green-950 dark:text-green-200">
                    {request.status}
                  </span>
                </div>
                {request.seekerCity && (
                  <p className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
                    <MapPin size={16} /> {request.seekerCity}
                  </p>
                )}
                {request.seekerPhone ? (
                  <a
                    href={`tel:${request.seekerPhone}`}
                    className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-green-600 px-4 py-3 font-bold text-white hover:bg-green-700"
                  >
                    <Phone size={17} /> {request.seekerPhone}
                  </a>
                ) : (
                  <p className="mt-5 text-sm font-semibold text-amber-700 dark:text-amber-300">
                    {t('The seeker has not added a phone number.', 'सीकर ने फ़ोन नंबर नहीं जोड़ा है।')}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title={t('No accepted requests yet', 'अभी कोई अनुरोध स्वीकार नहीं किया')}
            description={t('When you accept an eligible request, the seeker contact details will appear here.', 'पात्र अनुरोध स्वीकार करने पर सीकर की संपर्क जानकारी यहां दिखेगी।')}
          />
        )}
      </section>

      <div className="grid lg:grid-cols-3 gap-10">
        {/* Eligibility Card */}
        <div className="bg-white dark:bg-slate-900 p-5 sm:p-8 lg:p-10 rounded-[3rem] shadow-2xl shadow-slate-200/50 dark:shadow-black/50 border border-slate-100 dark:border-slate-800 flex flex-col items-center text-center relative overflow-hidden group">
          <div className={`absolute top-0 inset-x-0 h-2 ${eligibility.eligible ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
          
          <div className={`w-32 h-32 rounded-[2.5rem] flex items-center justify-center mb-8 border-8 transition-transform group-hover:scale-110 duration-500 ${
            eligibility.eligible ? 'border-green-500/10 bg-green-500/5' : 'border-yellow-500/10 bg-yellow-500/5'
          }`}>
            {eligibility.eligible ? (
              <CheckCircle className="text-green-500 w-16 h-16" />
            ) : (
              <Clock className="text-yellow-500 w-16 h-16" />
            )}
          </div>
          
          <h3 className="text-2xl font-black mb-4 dark:text-white">
            {eligibility.eligible ? t('You are Eligible!', 'आप पात्र हैं!') : t('Next Eligibility', 'अगली पात्रता')}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 font-bold leading-relaxed mb-10">
            {eligibility.eligible 
              ? t('You can donate blood today and help someone in need.', 'आप आज रक्तदान कर सकते हैं और किसी की मदद कर सकते हैं।')
              : t(`You can donate again in ${eligibility.daysLeft} days.`, `आप ${eligibility.daysLeft} दिनों में फिर से दान कर सकते हैं।`)}
          </p>
          
          {!eligibility.eligible && (
            <div className="w-full p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-800">
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{t('Return Date', 'वापसी की तारीख')}</div>
              <div className="text-xl font-black text-slate-900 dark:text-white">
                {eligibility.nextEligibleDate.toLocaleDateString()}
              </div>
            </div>
          )}
          
          {eligibility.eligible && (
            <button
              onClick={() => navigate('/camps')}
              className="w-full py-4 bg-green-500 text-white rounded-2xl font-black shadow-lg shadow-green-500/20 hover:bg-green-600 transition-all active:scale-95"
            >
              {t('Find a Camp', 'शिविर खोजें')}
            </button>
          )}
        </div>

        {/* Stats & Badges */}
        <div className="lg:col-span-2 space-y-10">
          {/* Badges */}
          <div className="bg-white dark:bg-slate-900 p-5 sm:p-8 lg:p-10 rounded-[3rem] shadow-xl border border-slate-100 dark:border-slate-800">
            <h3 className="text-2xl font-black mb-8 flex items-center gap-3 dark:text-white">
              <div className="w-10 h-10 rounded-2xl bg-yellow-500/10 flex items-center justify-center">
                <Award className="text-yellow-500" size={20} />
              </div>
              {t('Your Achievements', 'आपकी उपलब्धियां')}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              {donorData.badges.map(badge => (
                <div key={badge} className="group flex flex-col items-center gap-4 p-6 bg-yellow-500/5 rounded-[2rem] border border-yellow-500/10 hover:border-yellow-500/30 transition-all">
                  <div className="w-16 h-16 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <Award className="text-yellow-500" size={32} />
                  </div>
                  <span className="text-[10px] font-black text-yellow-700 dark:text-yellow-500 text-center uppercase tracking-widest">{badge}</span>
                </div>
              ))}
              <div className="flex flex-col items-center gap-4 p-6 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border-2 border-dashed border-slate-200 dark:border-slate-800 opacity-40">
                <div className="w-16 h-16 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center">
                  <Award className="text-slate-300" size={32} />
                </div>
                <span className="text-[10px] font-black text-slate-400 text-center uppercase tracking-widest">Locked</span>
              </div>
            </div>
          </div>

          {/* History */}
          <div className="bg-white dark:bg-slate-900 p-5 sm:p-8 lg:p-10 rounded-[3rem] shadow-xl border border-slate-100 dark:border-slate-800">
            <h3 className="text-2xl font-black mb-8 flex items-center gap-3 dark:text-white">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                <Calendar className="text-blue-500" size={20} />
              </div>
              {t('Donation History', 'दान का इतिहास')}
            </h3>
            <div className="space-y-4">
              {donorData.donations.map((donation, idx) => (
                <div key={idx} className="group flex flex-col sm:flex-row items-center justify-between p-6 bg-slate-50 dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-800 hover:border-red-500/20 transition-all">
                  <div className="flex items-center gap-6 mb-4 sm:mb-0">
                    <div className="w-14 h-14 bg-white dark:bg-slate-700 rounded-2xl flex items-center justify-center text-red-600 font-black text-xl shadow-md group-hover:scale-110 transition-transform">
                      {donorData.bloodGroup}
                    </div>
                    <div>
                      <div className="font-black text-slate-900 dark:text-white text-lg">{donation.location}</div>
                      <div className="text-sm font-bold text-slate-400 uppercase tracking-widest">{donation.date}</div>
                    </div>
                  </div>
                  <button 
                    onClick={handlePrintCertificate}
                    className="w-full sm:w-auto px-6 py-3 bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 rounded-xl font-black text-sm flex items-center justify-center gap-2 shadow-md hover:bg-blue-500 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white transition-all"
                  >
                    <Download size={18} />
                    {t('Certificate', 'प्रमाण पत्र')}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Printable Certificate (Hidden by default, shown during print) */}
      <div className="hidden print:block fixed inset-0 bg-white z-[100] p-20 text-center border-[20px] border-red-600">
        <div className="border-4 border-double border-red-600 p-10 h-full flex flex-col items-center justify-between">
          <Droplets className="text-red-600 w-20 h-20 mb-8" />
          <div>
            <h1 className="text-5xl font-serif font-bold text-gray-900 mb-4">Certificate of Appreciation</h1>
            <p className="text-xl text-gray-600">This is to certify that</p>
            <h2 className="text-4xl font-bold text-red-600 my-6 underline">{user.name}</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              has selflessly donated blood and contributed to saving a precious life. 
              We honor your heroic act and commitment to humanity.
            </p>
          </div>
          <div className="w-full flex justify-between mt-20 px-20">
            <div className="text-center border-t-2 border-gray-900 pt-2 w-48">
              <p className="font-bold">Date</p>
              <p>{new Date().toLocaleDateString()}</p>
            </div>
            <div className="text-center border-t-2 border-gray-900 pt-2 w-48">
              <p className="font-bold">Authorized Signatory</p>
              <p>LifeLink Team</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DonorDashboard;
