import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { Package, Plus, AlertTriangle, Calendar, Users, Droplet, X } from 'lucide-react';
import { differenceInDays } from 'date-fns';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/DataState';

const BankDashboard = () => {
  const { user, language } = useAuth();
  const { banks, requests, updateRequest, updateBank, createCamp, ignoreRequest, loading, error, retryData } = useData();
  const [showAddBatch, setShowAddBatch] = useState(false);
  const [showAddCamp, setShowAddCamp] = useState(false);
  const [newBatch, setNewBatch] = useState({ group: 'B+', units: 1 });
  const [newCamp, setNewCamp] = useState({ title: '', date: '', place: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');

  const t = (en, hi) => (language === 'hi' ? hi : en);
  
  const bankData = banks.find(b => b.userId === user?.id);

  if (loading) return <LoadingSkeleton label={t('Loading bank dashboard', 'बैंक डैशबोर्ड लोड हो रहा है')} />;
  if (error) return <ErrorState message={error} onRetry={retryData} />;
  if (!bankData) return <EmptyState title={t('Bank profile not found', 'बैंक प्रोफ़ाइल नहीं मिली')} description={t('Please contact support to restore your bank profile.', 'बैंक प्रोफ़ाइल बहाल करने के लिए सहायता से संपर्क करें।')} />;

  const handleAddBatch = async (e) => {
    e.preventDefault();
    const units = Number(newBatch.units);
    if (!Number.isInteger(units) || units < 1) return;
    setIsSubmitting(true);
    setFormError('');
    try {
      const updatedBatches = [...bankData.batches, {
        ...newBatch,
        units,
        collectionDate: new Date().toISOString().slice(0, 10)
      }];
      await updateBank(user.id, { batches: updatedBatches });
      setShowAddBatch(false);
    } catch (submitError) {
      setFormError(submitError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddCamp = async (e) => {
    e.preventDefault();
    const today = new Date().toISOString().slice(0, 10);
    if (!newCamp.title.trim() || !newCamp.place.trim() || !newCamp.date || newCamp.date < today) return;
    setIsSubmitting(true);
    setFormError('');
    try {
      await createCamp({ ...newCamp, bankId: user.id });
      setNewCamp({ title: '', date: '', place: '' });
      setShowAddCamp(false);
    } catch (submitError) {
      setFormError(submitError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const runBankAction = async (action) => {
    setActionError('');
    try {
      await action();
    } catch (actionFailure) {
      setActionError(actionFailure.message);
    }
  };

  const incomingRequests = requests.filter(r => r.targetType === 'bank' && r.targetId === user.id);

  return (
    <div className="max-w-7xl mx-auto space-y-12 pb-20 animate-fade-in">
      {actionError && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{actionError}</div>}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-2">{bankData.name}</h1>
          <p className="text-slate-500 dark:text-slate-400 font-bold">{t('Inventory and Request Management', 'इन्वेंट्री और अनुरोध प्रबंधन')}</p>
          {!bankData.approved && (
            <p className="mt-3 inline-flex rounded-full bg-amber-100 px-4 py-2 text-xs font-black uppercase tracking-wide text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
              {t('Pending administrator approval', 'प्रशासक की मंज़ूरी लंबित')}
            </p>
          )}
        </div>
        <button 
          onClick={() => setShowAddBatch(true)}
          className="bg-red-600 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-3 hover:bg-red-700 transition-all shadow-xl shadow-red-500/20 active:scale-95"
        >
          <Plus size={24} /> {t('Add Stock', 'स्टॉक जोड़ें')}
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-10">
        {/* Stock Overview */}
        <div className="lg:col-span-2 space-y-10">
          <div className="bg-white dark:bg-slate-900 p-5 sm:p-8 lg:p-10 rounded-[3rem] shadow-xl border border-slate-100 dark:border-slate-800">
            <h3 className="text-2xl font-black mb-10 flex items-center gap-3 dark:text-white">
              <div className="w-10 h-10 rounded-2xl bg-red-500/10 flex items-center justify-center">
                <Package className="text-red-600" size={20} />
              </div>
              {t('Current Stock Inventory', 'वर्तमान स्टॉक इन्वेंट्री')}
            </h3>
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-6">
              {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(group => {
                const today = new Date().toISOString().slice(0, 10);
                const units = bankData.batches
                  .filter(b => b.group === group && b.expiresOn >= today)
                  .reduce((sum, b) => sum + parseInt(b.units), 0);
                const isLow = units < 5;
                return (
                  <div key={group} className={`group p-6 rounded-[2rem] border-2 transition-all ${
                    isLow 
                      ? 'bg-red-500/5 border-red-500/20 hover:border-red-500/40' 
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}>
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{group}</div>
                    <div className="flex items-baseline gap-1">
                      <span className={`text-3xl font-black ${isLow ? 'text-red-600' : 'text-slate-900 dark:text-white'}`}>
                        {units}
                      </span>
                      <span className="text-xs font-bold text-slate-400">units</span>
                    </div>
                    {isLow && (
                      <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 bg-red-600 text-white text-[10px] font-black rounded-full uppercase tracking-tighter">
                        <AlertTriangle size={10} /> {t('Low Stock', 'कम स्टॉक')}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Batches & Expiry */}
          <div className="bg-white dark:bg-slate-900 p-5 sm:p-8 lg:p-10 rounded-[3rem] shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden">
            <h3 className="text-2xl font-black mb-10 flex items-center gap-3 dark:text-white">
              <div className="w-10 h-10 rounded-2xl bg-yellow-500/10 flex items-center justify-center">
                <AlertTriangle className="text-yellow-600" size={20} />
              </div>
              {t('Batch Expiry Monitor', 'बैच समाप्ति मॉनिटर')}
            </h3>
            <div className="max-w-full overflow-x-auto">
              <table className="w-full min-w-[520px] text-left">
                <thead>
                  <tr className="text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100 dark:border-slate-800">
                    <th className="pb-6 font-black">{t('Group', 'समूह')}</th>
                    <th className="pb-6 font-black">{t('Units', 'इकाइयां')}</th>
                    <th className="pb-6 font-black">{t('Collected', 'संग्रहीत')}</th>
                    <th className="pb-6 font-black">{t('Days Left', 'दिन शेष')}</th>
                    <th className="pb-6 font-black">{t('Status', 'स्थिति')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                  {bankData.batches.length === 0 ? (
                    <tr><td colSpan="5" className="py-5"><EmptyState title={t('No blood batches yet', 'अभी कोई रक्त बैच नहीं है')} description={t('Add stock to start tracking expiry dates.', 'समाप्ति तिथियों को ट्रैक करने के लिए स्टॉक जोड़ें।')} /></td></tr>
                  ) : bankData.batches.map((batch, idx) => {
                    const expiryDate = new Date(`${batch.expiresOn}T00:00:00`);
                    const daysLeft = differenceInDays(expiryDate, new Date());
                    const isExpiring = daysLeft <= 5;
                    return (
                      <tr key={idx} className="group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-6 font-black text-red-600 text-lg">{batch.group}</td>
                        <td className="py-6 font-black text-slate-900 dark:text-white">{batch.units}</td>
                        <td className="py-6 font-bold text-slate-500 dark:text-slate-400">{batch.collectionDate}</td>
                        <td className="py-6 font-black text-slate-900 dark:text-white">{daysLeft} d</td>
                        <td className="py-6">
                          <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                            isExpiring 
                              ? 'bg-red-500/10 text-red-600 border-red-500/20' 
                              : 'bg-green-500/10 text-green-600 border-green-500/20'
                          }`}>
                            {daysLeft < 0 ? t('Expired', 'समाप्त') : isExpiring ? t('Expiring', 'समाप्त हो रहा है') : t('Safe', 'सुरक्षित')}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Requests Sidebar */}
        <div className="space-y-10">
          <div className="bg-white dark:bg-slate-900 p-5 sm:p-8 lg:p-10 rounded-[3rem] shadow-xl border border-slate-100 dark:border-slate-800">
            <h3 className="text-2xl font-black mb-8 flex items-center gap-3 dark:text-white">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                <Users className="text-blue-600" size={20} />
              </div>
              {t('Active Requests', 'सक्रिय अनुरोध')}
            </h3>
            <div className="space-y-6">
              {incomingRequests.length > 0 ? incomingRequests.map(req => (
                <div key={req.id} className="p-6 bg-slate-50 dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-800 hover:border-blue-500/20 transition-all">
                  <div className="flex justify-between items-start mb-6">
                    <div className="w-12 h-12 bg-red-600 rounded-2xl flex items-center justify-center text-white font-black text-lg">
                      {req.bloodGroup}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                      ['open', 'notified'].includes(req.status) ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' : 'bg-slate-500/10 text-slate-600 border-slate-500/20'
                    }`}>
                      {req.status}
                    </span>
                  </div>
                  <div className="mb-8">
                    <div className="text-sm font-black text-slate-900 dark:text-white mb-1">{req.units} Units Requested</div>
                    <div className="text-[10px] font-black text-red-500 uppercase tracking-widest">{req.urgency}</div>
                  </div>
                  {req.status === 'notified' && (
                    <div className="flex gap-3">
                      <button 
                        type="button"
                        disabled={loading}
                        onClick={() => runBankAction(() => updateRequest(req.id, { status: 'accepted', acceptedBy: user.id }))}
                        className="flex-1 bg-red-600 text-white py-3 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-red-700 transition-all active:scale-95 shadow-lg shadow-red-500/20"
                      >
                        Accept
                      </button>
                      <button 
                        type="button"
                        disabled={loading}
                        onClick={() => runBankAction(() => ignoreRequest(req.id))}
                        className="flex-1 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 py-3 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-300 dark:hover:bg-slate-600 transition-all"
                      >
                        Ignore
                      </button>
                    </div>
                  )}
                  {req.status === 'accepted' && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => runBankAction(() => updateRequest(req.id, { status: 'fulfilled' }))}
                      className="w-full bg-green-600 text-white py-3 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-green-700 transition-all"
                    >
                      {t('Mark fulfilled', 'पूरा हुआ चिह्नित करें')}
                    </button>
                  )}
                </div>
              )) : <EmptyState title={t('No pending requests', 'कोई लंबित अनुरोध नहीं')} />}
            </div>
          </div>

          <div className="bg-gradient-to-br from-slate-900 to-slate-950 p-5 sm:p-8 lg:p-10 rounded-[3rem] text-white shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-600 rounded-full -mr-16 -mt-16 blur-3xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
            <h3 className="text-2xl font-black mb-4 flex items-center gap-3">
              <Calendar className="text-red-500" />
              {t('New Camp', 'नया शिविर')}
            </h3>
            <p className="text-slate-400 font-bold text-sm mb-10 leading-relaxed">
              {t('Organize your next blood donation camp to boost community stock.', 'सामुदायिक स्टॉक बढ़ाने के लिए अपने अगले रक्तदान शिविर का आयोजन करें।')}
            </p>
            <button
              onClick={() => setShowAddCamp(true)}
              className="w-full bg-white text-slate-950 py-4 rounded-2xl font-black hover:bg-red-600 hover:text-white transition-all active:scale-95 shadow-xl"
            >
              {t('Schedule Now', 'अभी शेड्यूल करें')}
            </button>
          </div>
        </div>
      </div>

      {showAddCamp && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl dark:bg-slate-900 sm:p-8">
            <h2 className="mb-6 text-2xl font-bold text-slate-900 dark:text-white">{t('Schedule Donation Camp', 'रक्तदान शिविर शेड्यूल करें')}</h2>
            <form onSubmit={handleAddCamp} className="space-y-4">
              {formError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-bold text-red-700">{formError}</p>}
              <input
                className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-red-500 dark:border-slate-700 dark:bg-slate-800"
                placeholder={t('Camp title', 'शिविर का नाम')}
                value={newCamp.title}
                onChange={(e) => setNewCamp({ ...newCamp, title: e.target.value })}
                required
              />
              <input
                type="date"
                className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-red-500 dark:border-slate-700 dark:bg-slate-800"
                value={newCamp.date}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setNewCamp({ ...newCamp, date: e.target.value })}
                required
              />
              <input
                className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-red-500 dark:border-slate-700 dark:bg-slate-800"
                placeholder={t('Venue', 'स्थान')}
                value={newCamp.place}
                onChange={(e) => setNewCamp({ ...newCamp, place: e.target.value })}
                required
              />
              <div className="mt-8 flex gap-4">
                <button type="button" disabled={isSubmitting} onClick={() => setShowAddCamp(false)} className="flex-1 rounded-xl py-3 font-bold text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800">
                  {t('Cancel', 'रद्द करें')}
                </button>
                <button type="submit" disabled={isSubmitting} className="flex-1 rounded-xl bg-red-600 py-3 font-bold text-white hover:bg-red-700 disabled:opacity-50">
                  {isSubmitting ? t('Scheduling…', 'शेड्यूल हो रहा है…') : t('Schedule Camp', 'शिविर शेड्यूल करें')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Batch Modal */}
      {showAddBatch && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-stock-title"
            className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-8"
          >
            <div className="mb-8 flex items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-300">
                  <Droplet size={24} />
                </div>
                <div>
                  <h2 id="add-stock-title" className="text-2xl font-black text-slate-900 dark:text-white">
                    {t('Add blood stock', 'रक्त स्टॉक जोड़ें')}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {t('Choose a blood group and enter the number of units.', 'रक्त समूह चुनें और इकाइयों की संख्या दर्ज करें।')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label={t('Close dialog', 'डायलॉग बंद करें')}
                disabled={isSubmitting}
                onClick={() => setShowAddBatch(false)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddBatch} className="space-y-7">
              {formError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{formError}</p>}
              <fieldset>
                <legend className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-200">
                  {t('Blood group', 'रक्त समूह')}
                </legend>
                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(group => {
                    const selected = newBatch.group === group;
                    return (
                      <label
                        key={group}
                        className={`flex min-h-14 cursor-pointer items-center justify-center rounded-xl border-2 text-sm font-black transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-red-500 has-[:focus-visible]:ring-offset-2 dark:has-[:focus-visible]:ring-offset-slate-900 ${
                          selected
                            ? 'border-red-500 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-200'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-red-900 dark:hover:bg-red-950/20'
                        }`}
                      >
                        <input
                          type="radio"
                          name="blood-group"
                          value={group}
                          checked={selected}
                          onChange={(e) => setNewBatch({ ...newBatch, group: e.target.value })}
                          className="sr-only"
                        />
                        {group}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              <div>
                <label htmlFor="stock-units" className="mb-3 block text-sm font-bold text-slate-800 dark:text-slate-200">
                  {t('Number of units', 'इकाइयों की संख्या')}
                </label>
                <div className="relative">
                  <input
                    id="stock-units"
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    value={newBatch.units}
                    onChange={(e) => setNewBatch({ ...newBatch, units: e.target.value })}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-20 text-lg font-bold text-slate-900 outline-none transition focus:border-red-400 focus:ring-4 focus:ring-red-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-bold text-slate-400">
                    {t('units', 'इकाइयां')}
                  </span>
                </div>
              </div>
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setShowAddBatch(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-3 font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {t('Cancel', 'रद्द करें')}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 rounded-xl bg-red-600 py-3 font-bold text-white shadow-lg shadow-red-600/20 hover:bg-red-700 disabled:opacity-50"
                >
                  {isSubmitting ? t('Saving…', 'सेव हो रहा है…') : t('Add stock', 'स्टॉक जोड़ें')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BankDashboard;
