import { createContext, useContext, useEffect, useState } from 'react';
import { fetchProfile, login as apiLogin, register as apiRegister } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setReady(true);
      return;
    }
    fetchProfile()
      .then(({ data }) => setUser({ email: data.email, role: data.role }))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setReady(true));
  }, []);

  const signIn = async (email, password, mode) => {
    if (mode === 'register') {
      await apiRegister(email, password);
    }
    const { data } = await apiLogin(email, password);
    localStorage.setItem('token', data.token);
    setUser({ email: data.email, role: data.role });
  };

  const signOut = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, ready, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
