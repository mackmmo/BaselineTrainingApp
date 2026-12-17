import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';

// Django owns the login cookie. Keep credentials out of React state and browser storage.
export function useAuth() {
  const [username, setUsername] = useState(undefined);
  const [signupCodeRequired, setSignupCodeRequired] = useState(false);
  const [isCheckingLogin, setCheckingLogin] = useState(true);
  const [isSubmitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  async function checkLogin() {
    setCheckingLogin(true);
    setAuthError('');
    try {
      const account = await api('auth/');
      setUsername(account.user);
      setSignupCodeRequired(account.signup_code_required);
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setCheckingLogin(false);
    }
  }

  useEffect(() => {
    void checkLogin();
  }, []);

  async function authenticate(credentials) {
    setSubmitting(true);
    setAuthError('');
    try {
      const account = await api('auth/', 'POST', credentials);
      setUsername(account.user);
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function signOut() {
    // Keep the current account mounted if Django rejects the sign-out request.
    await api('auth/', 'DELETE');
    setUsername(null);
  }

  return {
    username,
    signupCodeRequired,
    isCheckingLogin,
    isSubmitting,
    authError,
    checkLogin,
    authenticate,
    signOut,
    clearAuthError: () => setAuthError(''),
  };
}
