import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const DataContext = createContext();

export const DataProvider = ({ children }) => {
  const [donors, setDonors] = useState([]);
  const [banks, setBanks] = useState([]);
  const [requests, setRequests] = useState([]);
  const [camps, setCamps] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id;
  const isAdmin = user?.role === 'admin';

  const refreshData = useCallback(async () => {
    try {
      const [
        nextDonors,
        nextBanks,
        nextRequests,
        nextCamps,
        nextNotifications,
        nextUsers,
        nextAnalytics
      ] = await Promise.all([
        api.getDonors(),
        api.getBanks(),
        api.getRequests(),
        api.getCamps(),
        api.getNotifications(userId),
        isAdmin ? api.getUsers() : Promise.resolve([]),
        isAdmin ? api.getAdminAnalytics() : Promise.resolve(null)
      ]);
      setDonors(nextDonors);
      setBanks(nextBanks);
      setRequests(nextRequests);
      setCamps(nextCamps);
      setNotifications(nextNotifications);
      setUsers(nextUsers);
      setAnalytics(nextAnalytics);
      setError('');
    } catch (loadError) {
      setError(loadError.message);
      throw loadError;
    } finally {
      setLoading(false);
    }
  }, [userId, isAdmin]);

  useEffect(() => {
    refreshData().catch((loadError) => setError(loadError.message));
  }, [refreshData]);

  useEffect(() => {
    if (!userId) return undefined;
    return api.subscribeNotifications(
      userId,
      (notification) => {
        setNotifications((current) => {
          const exists = current.some((item) => item.id === notification.id);
          return exists
            ? current.map((item) => item.id === notification.id ? notification : item)
            : [notification, ...current];
        });
      },
      (subscriptionError) => setError(subscriptionError.message)
    );
  }, [userId]);

  useEffect(() => {
    if (!userId) return undefined;
    return api.subscribeCamps(
      () => refreshData().catch((loadError) => setError(loadError.message)),
      (subscriptionError) => setError(subscriptionError.message)
    );
  }, [userId, refreshData]);

  useEffect(() => {
    if (!userId) return undefined;
    return api.subscribeRequests(
      () => refreshData().catch((loadError) => setError(loadError.message)),
      (subscriptionError) => setError(subscriptionError.message)
    );
  }, [userId, refreshData]);

  const runAction = async (action, successMessage) => {
    setLoading(true);
    try {
      const result = await action();
      await refreshData();
      showToast(successMessage);
      return result;
    } catch (actionError) {
      setError(actionError.message);
      showToast(actionError.message, 'error');
      throw actionError;
    } finally {
      setLoading(false);
    }
  };

  const retryData = async () => {
    try {
      await refreshData();
      showToast('Data refreshed.');
    } catch (loadError) {
      showToast(loadError.message, 'error');
    }
  };

  const value = {
    donors,
    banks,
    requests,
    camps,
    notifications,
    users,
    analytics,
    loading,
    error,
    refreshData,
    retryData,
    createRequest: (data) => runAction(() => api.createRequest(data), 'Blood request sent.'),
    updateRequest: (id, updates) => runAction(
      () => api.updateRequest(id, updates),
      updates.status === 'accepted' ? 'Request accepted.' : 'Request marked fulfilled.'
    ),
    updateBank: (userId, updates) => runAction(
      () => api.updateBank(userId, updates),
      'approved' in updates ? 'Bank approval updated.' : 'Blood stock updated.'
    ),
    createCamp: (data) => runAction(() => api.createCamp(data), 'Donation camp scheduled.'),
    rsvpCamp: (campId, userId) => runAction(() => api.rsvpCamp(campId, userId), 'Your camp RSVP is confirmed.'),
    markNotificationRead: (id) => runAction(() => api.markNotificationRead(id), 'Notification marked as read.'),
    clearNotifications: (userId) => runAction(() => api.clearNotifications(userId), 'Inbox marked as read.'),
    ignoreNotification: (id) => runAction(() => api.ignoreNotification(id), 'Request ignored.'),
    ignoreRequest: (id) => runAction(() => api.ignoreRequest(id), 'Request ignored.'),
    removeUser: (id) => runAction(() => api.removeUser(id), 'User account removed.')
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => useContext(DataContext);
