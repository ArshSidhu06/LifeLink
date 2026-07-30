import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, Droplets, MapPin, Search, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import heroImage from '../assets/hero.png';
import { ErrorState, LoadingSkeleton } from '../components/DataState';

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const Home = () => {
  const [city, setCity] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const navigate = useNavigate();
  const { language, user } = useAuth();
  const { donors, banks, requests, loading, error, retryData } = useData();
  const canSearchBlood = !user || user.role === 'seeker';

  const t = (en, hi) => (language === 'hi' ? hi : en);

  const handleSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams({ city: city.trim(), group: bloodGroup });
    navigate(`/search?${params.toString()}`);
  };

  const stats = [
    { value: donors.filter((donor) => donor.isAvailable).length, label: t('Available donors', 'उपलब्ध रक्तदाता'), icon: Users },
    { value: banks.filter((bank) => bank.approved).length, label: t('Verified banks', 'सत्यापित बैंक'), icon: ShieldCheck },
    { value: requests.filter((request) => ['open', 'notified'].includes(request.status)).length, label: t('Open requests', 'खुले अनुरोध'), icon: Activity }
  ];

  return (
    <div className="home-page pb-12">
      <section className="home-hero relative isolate flex min-h-[480px] items-end overflow-hidden rounded-2xl bg-slate-950 sm:min-h-[560px]">
        <img
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
          src={heroImage}
          alt="A blood donation collection bag prepared for transfusion"
          fetchPriority="high"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/90 via-slate-950/55 to-slate-950/10" />
        <div className="max-w-3xl px-6 pb-10 pt-20 text-white sm:px-10 sm:pb-14 lg:px-14">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold tracking-wide text-white backdrop-blur-sm">
            <Droplets size={15} className="text-red-300" />
            {t('A faster way to find the right match', 'सही रक्त खोजने का तेज़ तरीका')}
          </div>
          <h1 className="max-w-2xl text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-6xl" style={{ fontFamily: 'Newsreader, Georgia, serif' }}>
            {t('When every minute matters,', 'जब हर पल कीमती हो,')}
            <span className="mt-1 block text-red-200">{t('find blood nearby.', 'पास में रक्त खोजें।')}</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-200 sm:text-lg">
            {t('Connect with available donors and verified blood banks in your city.', 'अपने शहर में उपलब्ध रक्तदाताओं और सत्यापित ब्लड बैंकों से जुड़ें।')}
          </p>
          <Link to="/camps" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-white hover:text-red-200">
            {t('Explore donation camps', 'रक्तदान शिविर देखें')} <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {canSearchBlood && <section className="relative z-10 mx-auto -mt-7 max-w-5xl px-3 sm:px-6" aria-label={t('Find blood', 'रक्त खोजें')}>
        <form onSubmit={handleSearch} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900 sm:grid-cols-[1fr_0.7fr_auto] sm:p-4">
          <label className="flex min-h-14 items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 focus-within:border-red-500 dark:border-slate-700 dark:bg-slate-800">
            <MapPin size={19} className="shrink-0 text-red-600" />
            <span className="sr-only">{t('City', 'शहर')}</span>
            <input
              type="text"
              placeholder={t('Enter your city', 'अपने शहर का नाम लिखें')}
              className="w-full bg-transparent text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              required
            />
          </label>
          <label className="flex min-h-14 items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 focus-within:border-red-500 dark:border-slate-700 dark:bg-slate-800">
            <Droplets size={19} className="shrink-0 text-red-600" />
            <span className="sr-only">{t('Blood group', 'रक्त समूह')}</span>
            <select
              className="w-full cursor-pointer bg-transparent text-sm font-medium text-slate-700 outline-none dark:text-slate-200"
              value={bloodGroup}
              onChange={(event) => setBloodGroup(event.target.value)}
              required
            >
              <option value="">{t('Blood group', 'रक्त समूह')}</option>
              {bloodGroups.map((group) => <option key={group} value={group}>{group}</option>)}
            </select>
          </label>
          <button type="submit" className="flex min-h-14 items-center justify-center gap-2 rounded-lg bg-red-600 px-6 text-sm font-bold text-white hover:bg-red-700">
            <Search size={18} /> {t('Search availability', 'उपलब्धता खोजें')}
          </button>
        </form>
      </section>}

      <section className="mx-auto mt-12 grid max-w-5xl grid-cols-1 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-700 dark:border-slate-700 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {loading ? (
          <div className="col-span-full py-4"><LoadingSkeleton label={t('Loading availability statistics', 'उपलब्धता के आंकड़े लोड हो रहे हैं')} /></div>
        ) : error ? (
          <div className="col-span-full py-4"><ErrorState message={error} onRetry={retryData} /></div>
        ) : stats.map(({ value, label, icon: Icon }) => (
          <div key={label} className="flex items-center gap-4 px-5 py-5 sm:justify-center sm:px-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300"><Icon size={19} /></span>
            <div>
              <div className="text-2xl font-bold leading-none text-slate-900 dark:text-white">{value}</div>
              <div className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</div>
            </div>
          </div>
        ))}
      </section>

      <section className="mx-auto mt-14 max-w-5xl">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-red-700">{t('How it works', 'कैसे काम करता है')}</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">{t('Help starts with a match', 'मदद की शुरुआत सही मेल से')}</h2>
          </div>
          {canSearchBlood && (
            <Link to="/search" className="hidden items-center gap-1 text-sm font-bold text-red-700 hover:text-red-800 sm:inline-flex dark:text-red-300">
              {t('Find a match', 'रक्त खोजें')} <ArrowRight size={16} />
            </Link>
          )}
        </div>
        <div className="grid gap-0 border-y border-slate-200 dark:border-slate-700 sm:grid-cols-3 sm:divide-x sm:divide-slate-200 dark:sm:divide-slate-700">
          {[
            { number: '01', title: t('Share what you need', 'अपनी ज़रूरत बताएं'), detail: t('Choose a city and blood group to see nearby availability.', 'पास की उपलब्धता देखने के लिए शहर और रक्त समूह चुनें।') },
            { number: '02', title: t('Choose a verified match', 'सत्यापित विकल्प चुनें'), detail: t('Compare eligible donors and blood bank stock in one place.', 'पात्र रक्तदाताओं और ब्लड बैंक स्टॉक की तुलना करें।') },
            { number: '03', title: t('Coordinate directly', 'सीधे संपर्क करें'), detail: t('Send a request and follow its status from your account.', 'अनुरोध भेजें और अपने खाते से उसकी स्थिति देखें।') }
          ].map((step) => (
            <article key={step.number} className="py-6 sm:px-6">
              <div className="text-xs font-bold text-red-700 dark:text-red-300">{step.number}</div>
              <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{step.detail}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Home;