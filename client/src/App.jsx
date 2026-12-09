import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import ProblemsPage from './pages/ProblemsPage';
import ContestsPage from './pages/ContestsPage';
import SubmissionsPage from './pages/SubmissionsPage';
import LoginPage from './pages/LoginPage';

function Shell() {
  const { user, signOut } = useAuth();

  return (
    <div className="app">
      <aside className="rail">
        <NavLink to="/" className="brand">
          <div className="mark">ОС</div>
          <div>
            <strong>Онлайн-судья</strong>
            <span>олимпиады по программированию</span>
          </div>
        </NavLink>
        <nav className="nav">
          <NavLink to="/" end>Задачи</NavLink>
          <NavLink to="/contests">Олимпиады</NavLink>
          <NavLink to="/submissions">Решения</NavLink>
        </nav>
        <div className="rail-user">
          {user ? (
            <>
              <div>{user.email}</div>
              <div style={{ color: '#c9bfb2', margin: '4px 0 8px' }}>
                {user.role === 'admin' ? 'администратор' : 'участник'}
              </div>
              <button type="button" onClick={signOut}>Выйти</button>
            </>
          ) : (
            <NavLink to="/login">Войти</NavLink>
          )}
        </div>
      </aside>
      <main className="stage">
        <Routes>
          <Route path="/" element={<ProblemsPage />} />
          <Route path="/contests" element={<ContestsPage />} />
          <Route path="/submissions" element={<SubmissionsPage />} />
          <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
