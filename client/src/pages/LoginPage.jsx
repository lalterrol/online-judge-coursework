import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setPending(true);
    try {
      await signIn(email, password, mode);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="auth-wrap" style={{ minHeight: 'auto', padding: '48px 0' }}>
    <div className="auth-card card">
      <h1>{mode === 'login' ? 'Вход' : 'Регистрация'}</h1>
      <p className="lede">Первая учётная запись в пустой базе становится администратором.</p>
      <form className="form" onSubmit={submit} style={{ marginTop: 18 }}>
        <label>
          Почта
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Пароль
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
        </label>
        {error && <div className="banner">{error}</div>}
        <button className="btn" type="submit" disabled={pending}>
          {pending ? 'Отправка…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
        </button>
        <button
          className="linkish"
          type="button"
          onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
        >
          {mode === 'login' ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти'}
        </button>
      </form>
    </div>
    </div>
  );
}
