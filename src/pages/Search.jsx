import React, { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { rankDonors } from '../utils/ranking';
import { getCompatibleGroups } from '../utils/compatibility';
import { checkEligibility } from '../utils/eligibility';
import { Search as SearchIcon, MapPin, Droplets, Shield, Info, AlertTriangle, Map as MapIcon, List } from 'lucide-react';
import MapComponent from '../components/MapComponent';
import { ErrorState, LoadingSkeleton } from '../components/DataState';

const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { donors, banks, createRequest, loading, error, retryData } = useData();
  const { user, language } = useAuth();
  
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [bloodGroup, setBloodGroup] = useState(searchParams.get('group') || '');
  const [urgency, setUrgency] = useState('urgent');
  const [units, setUnits] = useState('1');
  const [requestSent, setRequestSent] = useState(null);
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'map'
  const requestLock = useRef(false);
  const t = (en, hi) => (language === 'hi' ? hi : en);

  const compatibleGroups = bloodGroup ? getCompatibleGroups(bloodGroup) : [];
  const results = {
    donors: city && bloodGroup
      ? rankDonors(donors.filter(donor =>
        compatibleGroups.includes(donor.bloodGroup) &&
        donor.isAvailable &&
        donor.city?.toLowerCase() === city.trim().toLowerCase() &&
        checkEligibility(donor.lastDonationDate).eligible
      ), city)
      : [],
    banks: city && bloodGroup
      ? banks.filter(bank =>
        bank.city.toLowerCase() === city.trim().toLowerCase() &&
      bank.batches.some(batch =>
        compatibleGroups.includes(batch.group) &&
        batch.units > 0 &&
        batch.expiresOn >= new Date().toISOString().slice(0, 10)
      )
    )
    : []
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setSearchParams({ city: city.trim(), group: bloodGroup });
  };

  const handleRequest = async (type, id) => {
    if (!user) {
      setRequestMessage(t('Please sign in to send a blood request.', 'रक्त अनुरोध भेजने के लिए कृपया साइन इन करें।'));
      navigate('/login');
      return;
    }
    if (user.role !== 'seeker') {
      setRequestMessage(t('Only seeker accounts can create blood requests.', 'केवल सीकर खाते रक्त अनुरोध बना सकते हैं।'));
      return;
    }
    if (!Number.isInteger(Number(units)) || Number(units) < 1) {
      setRequestMessage(t('Enter a whole number of units greater than zero.', 'शून्य से अधिक पूर्ण इकाइयां दर्ज करें।'));
      return;
    }
    if (requestLock.current) return;

    requestLock.current = true;
    setRequestSubmitting(true);
    setRequestMessage('');
    try {
      await createRequest({
        bloodGroup,
        units: Number(units),
        city,
        urgency,
        targetId: id,
        targetType: type
      });
      setRequestSent(id);
      setTimeout(() => setRequestSent(null), 3000);
    } catch (requestError) {
      setRequestMessage(requestError.message);
    } finally {
      requestLock.current = false;
      setRequestSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-12 pb-20">
      {/* Search Header */}
      <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl shadow-slate-200/50 dark:shadow-black/50 border border-slate-100 dark:border-slate-800 animate-fade-in">
        <div className="mb-8">
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2">{t('Find Blood Donors', 'रक्तदाता खोजें')}</h1>
          <p className="text-slate-500 dark:text-slate-400">{t('Real-time availability and smart ranking.', 'रीयल-टाइम उपलब्धता और स्मार्ट रैंकिंग।')}</p>
          {bloodGroup && (
            <p className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">
              {t(
                `Showing donor groups compatible with a ${bloodGroup} recipient: ${compatibleGroups.join(', ')}.`,
                `${bloodGroup} प्राप्तकर्ता के लिए संगत रक्तदाता समूह: ${compatibleGroups.join(', ')}।`
              )}
            </p>
          )}
        </div>
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 flex items-center gap-4 px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 group focus-within:ring-2 focus-within:ring-red-500/20 focus-within:border-red-500 transition-all">
            <MapPin className="text-red-500" size={20} />
            <input 
              type="text" 
              placeholder={t('City', 'शहर')}
              className="w-full bg-transparent outline-none font-bold text-slate-900 dark:text-white"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
            />
          </div>
          <div className="flex-1 flex items-center gap-4 px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 group focus-within:ring-2 focus-within:ring-red-500/20 focus-within:border-red-500 transition-all">
            <Droplets className="text-red-500" size={20} />
            <select 
              className="w-full bg-transparent outline-none font-bold text-slate-900 dark:text-white cursor-pointer"
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              required
            >
              <option value="" className="dark:bg-slate-900">{t('Blood Group', 'रक्त समूह')}</option>
              {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(g => (
                <option key={g} value={g} className="dark:bg-slate-900">{g}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3 px-5 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            <AlertTriangle className="text-red-500" size={18} />
            <select
              aria-label={t('Urgency', 'तात्कालिकता')}
              className="w-full bg-transparent outline-none font-bold text-slate-900 dark:text-white cursor-pointer"
              value={urgency}
              onChange={(e) => setUrgency(e.target.value)}
            >
              <option value="normal">{t('Normal', 'सामान्य')}</option>
              <option value="urgent">{t('Urgent', 'जरूरी')}</option>
              <option value="critical">{t('Critical', 'अत्यावश्यक')}</option>
            </select>
          </div>
          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
            <span className="shrink-0 text-sm font-bold text-slate-600 dark:text-slate-300">{t('Units', 'इकाइयां')}</span>
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              aria-label={t('Units required', 'आवश्यक इकाइयां')}
              className="w-full min-w-0 bg-transparent font-bold text-slate-900 outline-none dark:text-white"
              value={units}
              onChange={(event) => setUnits(event.target.value)}
              required
            />
          </label>
          <button 
            type="submit"
            disabled={loading}
            className="bg-red-600 text-white px-10 py-4 rounded-2xl font-black hover:bg-red-700 transition-all shadow-lg shadow-red-500/20 active:scale-95 flex items-center justify-center gap-2"
          >
            <SearchIcon size={20} />
            {t('Search', 'खोजें')}
          </button>
        </form>
      </div>

      {requestMessage && (
        <div role="status" className="rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4 text-sm font-bold text-blue-800 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
          {requestMessage}
        </div>
      )}

      {loading ? <LoadingSkeleton label={t('Loading donor and bank availability', 'रक्तदाता और बैंक की उपलब्धता लोड हो रही है')} /> : error ? (
        <ErrorState message={error} onRetry={retryData} />
      ) : <div className="grid lg:grid-cols-3 gap-10">
        {/* Donor Results */}
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black flex items-center gap-3 text-slate-900 dark:text-white">
              <div className="w-10 h-10 rounded-2xl bg-red-500/10 flex items-center justify-center">
                <Droplets className="text-red-600" size={20} />
              </div>
              {t('Matching Donors', 'मैचिंग रक्तदाता')} 
              <span className="text-sm font-bold bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full text-slate-500">
                {results.donors.length}
              </span>
            </h2>
          </div>
          
          {results.donors.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-6">
              {results.donors.map((donor, idx) => (
                <div key={donor.userId} className="group bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-xl shadow-slate-200/20 dark:shadow-black/20 border border-slate-100 dark:border-slate-800 hover:border-red-500/30 transition-all relative overflow-hidden">
                  {idx < 3 && (
                    <div className="absolute top-0 right-0">
                      <div className="bg-red-600 text-white text-[10px] font-black px-4 py-1 rounded-bl-2xl uppercase tracking-widest shadow-lg">
                        {t('Best Match', 'सर्वश्रेष्ठ मैच')}
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-start gap-5 mb-8">
                    <div className="w-16 h-16 bg-red-600 rounded-3xl flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-red-500/20 group-hover:scale-110 transition-transform">
                      {donor.bloodGroup}
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-slate-900 dark:text-white mb-1">{donor.name}</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400 font-bold flex items-center gap-1.5">
                        <MapPin size={14} className="text-red-500" /> {donor.city}
                      </p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <div className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">{t('Response', 'प्रतिक्रिया')}</div>
                      <div className="text-lg font-black text-green-500">{donor.responseRate}%</div>
                    </div>
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <div className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">{t('Last Donation', 'पिछला दान')}</div>
                      <div className="text-sm font-black text-slate-900 dark:text-white truncate">{donor.lastDonationDate || 'First Time'}</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-8">
                    {donor.badges.map(badge => (
                      <span key={badge} className="bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest border border-blue-500/10">
                        {badge}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 dark:text-slate-600 mb-6 bg-slate-50 dark:bg-slate-800/50 px-4 py-2 rounded-full w-fit">
                    <Shield size={12} className="text-red-500" />
                    {t('Phone masked for privacy', 'गोपनीयता के लिए नंबर छिपा है')}
                  </div>

                  <button 
                    onClick={() => handleRequest('donor', donor.userId)}
                    disabled={requestSubmitting || requestSent === donor.userId}
                    className={`w-full py-4 rounded-2xl font-black transition-all shadow-lg active:scale-95 ${
                      requestSent === donor.userId 
                        ? 'bg-green-500 text-white shadow-green-500/20' 
                        : 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 hover:bg-red-600 dark:hover:bg-red-600 dark:hover:text-white shadow-slate-950/20'
                    }`}
                  >
                    {requestSent === donor.userId ? t('Request Sent!', 'अनुरोध भेजा गया!') : t('Request Blood', 'रक्त का अनुरोध')}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 p-8 sm:p-12 lg:p-20 rounded-[3rem] text-center border border-slate-100 dark:border-slate-800 shadow-xl">
              <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-[2rem] flex items-center justify-center mx-auto mb-8">
                <Info className="text-slate-300 dark:text-slate-600" size={40} />
              </div>
              <p className="text-xl font-black text-slate-900 dark:text-white mb-2">{t('No matches found', 'कोई मैच नहीं मिला')}</p>
              <p className="text-slate-500 dark:text-slate-400">{t('Try changing the city or blood group.', 'कृपया शहर या रक्त समूह बदलें।')}</p>
            </div>
          )}
        </div>

        {/* Bank Results */}
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black flex items-center gap-3 text-slate-900 dark:text-white">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                <MapPin className="text-blue-600" size={20} />
              </div>
              {t('Nearby Banks', 'नजदीकी बैंक')}
            </h2>
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl">
              <button 
                onClick={() => setViewMode('list')}
                aria-label={t('Show list view', 'सूची दृश्य दिखाएं')}
                title={t('List view', 'सूची दृश्य')}
                className={`p-2 rounded-xl transition-all ${viewMode === 'list' ? 'bg-white dark:bg-slate-700 shadow-lg text-red-600' : 'text-slate-500'}`}
              >
                <List size={20} />
              </button>
              <button 
                onClick={() => setViewMode('map')}
                aria-label={t('Show map view', 'मानचित्र दृश्य दिखाएं')}
                title={t('Map view', 'मानचित्र दृश्य')}
                className={`p-2 rounded-xl transition-all ${viewMode === 'map' ? 'bg-white dark:bg-slate-700 shadow-lg text-red-600' : 'text-slate-500'}`}
              >
                <MapIcon size={20} />
              </button>
            </div>
          </div>

          {results.banks.length > 0 ? (
            viewMode === 'map' ? (
              <div className="rounded-[2.5rem] overflow-hidden border-8 border-white dark:border-slate-900 shadow-2xl">
                <MapComponent 
                  banks={results.banks} 
                  center={results.banks.length > 0 ? [results.banks[0].lat, results.banks[0].lng] : null} 
                />
              </div>
            ) : (
              <div className="space-y-6">
                {results.banks.map(bank => (
                  <div key={bank.userId} className="group bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-xl shadow-slate-200/20 dark:shadow-black/20 border border-slate-100 dark:border-slate-800 hover:border-blue-500/30 transition-all">
                    <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">{bank.name}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 font-bold mb-6 flex items-start gap-2">
                      <MapPin size={16} className="text-blue-500 shrink-0 mt-0.5" />
                      {bank.address}
                    </p>
                    
                    <div className="flex flex-wrap gap-2 mb-8">
                      {bank.batches
                        .filter(b => b.units > 0 && b.expiresOn >= new Date().toISOString().slice(0, 10))
                        .map(batch => (
                          <div key={batch.group} className="bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-xl text-sm font-black border border-slate-100 dark:border-slate-800 group-hover:border-blue-500/10 transition-colors">
                            <span className="text-red-500">{batch.group}</span>
                            <span className="mx-2 text-slate-300 dark:text-slate-600">|</span>
                            <span className="text-slate-600 dark:text-slate-400">{batch.units}u</span>
                          </div>
                        ))}
                    </div>

                    <button 
                      onClick={() => handleRequest('bank', bank.userId)}
                      disabled={requestSubmitting || requestSent === bank.userId}
                      className={`w-full py-4 rounded-2xl font-black transition-all border-2 active:scale-95 ${
                        requestSent === bank.userId
                          ? 'bg-green-500 border-green-500 text-white shadow-lg shadow-green-500/20'
                          : 'border-slate-950 dark:border-white text-slate-950 dark:text-white hover:bg-slate-950 hover:text-white dark:hover:bg-white dark:hover:text-slate-950'
                      }`}
                    >
                      {requestSent === bank.userId ? t('Request Sent!', 'अनुरोध भेजा गया!') : t('Contact Bank', 'बैंक से संपर्क करें')}
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="bg-white dark:bg-slate-900 p-12 rounded-[2.5rem] text-center border border-slate-100 dark:border-slate-800 shadow-xl">
              <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <AlertTriangle className="text-slate-300 dark:text-slate-600" size={30} />
              </div>
              <p className="font-black text-slate-900 dark:text-white">{t('No banks nearby', 'आसपास कोई बैंक नहीं है')}</p>
            </div>
          )}
        </div>
      </div>}
    </div>
  );
};

export default Search;
