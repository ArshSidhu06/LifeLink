import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';
import { useToast } from './ToastContext';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const language = 'en';
  const [theme, setTheme] = useState('light');
  const { showToast } = useToast();

  useEffect(() => {
    let unsubscribe;
    try {
      unsubscribe = api.subscribeAuthChanges((userId) => {
        if (!userId) {
          setUser(null);
          setLoading(false);
          return;
        }
        api.getProfile(userId)
          .then((profile) => {
            setUser(profile);
            setError('');
          })
          .catch((authError) => setError(authError.message));
      });
      api.getCurrentUser()
        .then((currentUser) => setUser(currentUser))
        .catch((authError) => setError(authError.message))
        .finally(() => setLoading(false));
    } catch (authError) {
      setError(authError.message);
      setLoading(false);
    }

    return () => unsubscribe?.();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
  };

  const login = async (email, password) => {
    const signedInUser = await api.login(email, password);
    setError('');
    setUser(signedInUser);
    showToast('Signed in successfully.');
    return signedInUser;
  };

  const register = async (account) => {
    const result = await api.register(account);
    if (result.profile) {
      setError('');
      setUser(result.profile);
      showToast('Account created successfully.');
    } else if (result.requiresEmailConfirmation) {
      showToast('Supabase email confirmation is enabled. Disable Confirm email to sign in immediately after registration.', 'error');
    }
    return result;
  };

  const logout = async () => {
    await api.logout();
    setUser(null);
    showToast('Signed out.');
  };

  return (
    <AuthContext.Provider value={{ 
      user, login, register, logout, loading, error,
      language,
      theme, toggleTheme 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
