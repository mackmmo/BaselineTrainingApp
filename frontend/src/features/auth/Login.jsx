import React, { useState } from 'react';
import { AppAlert, AppButton, AppInput, AppLabel } from '../../components/app-ui.jsx';

export function Login({ auth }) {
  const [isRegistering, setRegistering] = useState(false);
  const { authError, isSubmitting, signupCodeRequired, authenticate, clearAuthError } = auth;

  function submitCredentials(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    return authenticate({
      username: fields.get('username'),
      password: fields.get('password'),
      register: isRegistering,
      signup_code: fields.get('signup_code'),
    });
  }

  return (
    <main className="login">
      <section className="signin">
        <div className="brand">
          <img src="/baseline-logo.png" alt="Baseline" />
          <span>TRAINING</span>
        </div>
        <h1>{isRegistering ? 'Create account' : 'Sign in'}</h1>
        {authError && <AppAlert>{authError}</AppAlert>}
        <form onSubmit={submitCredentials}>
          <AppLabel>
            Username
            <AppInput name="username" autoComplete="username" required maxLength={150} />
          </AppLabel>
          <AppLabel>
            Password
            <AppInput
              name="password"
              type="password"
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              required
              minLength={isRegistering ? 8 : 1}
            />
          </AppLabel>
          {isRegistering && signupCodeRequired && (
            <AppLabel>
              Signup code
              <AppInput name="signup_code" type="password" autoComplete="off" required />
            </AppLabel>
          )}
          <AppButton className="primary" disabled={isSubmitting}>
            {isSubmitting ? 'Please wait…' : isRegistering ? 'Create account' : 'Sign in'}
          </AppButton>
        </form>
        <AppButton
          className="text-button"
          disabled={isSubmitting}
          onClick={() => {
            setRegistering(!isRegistering);
            clearAuthError();
          }}
        >
          {isRegistering ? 'Sign in' : 'Create account'}
        </AppButton>
      </section>
    </main>
  );
}
