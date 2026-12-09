import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createSubmission, deleteSubmission, fetchContests, fetchProblems, fetchSubmissions, updateSubmission } from '../api';
import { useAuth } from '../auth';

const statusText = { pending: 'на проверке', accepted: 'зачтено', rejected: 'отклонено' };

export default function SubmissionsPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [problems, setProblems] = useState([]);
  const [contests, setContests] = useState([]);
  const [form, setForm] = useState({ problemId: '', contestId: '', language: 'python', source: '' });
  const [error, setError] = useState('');

  const load = () => {
    if (!user) return;
    fetchSubmissions().then(({ data }) => setRows(data)).catch((err) => setError(err.message));
  };

  useEffect(() => {
    fetchProblems().then(({ data }) => {
      setProblems(data);
      setForm((prev) => ({ ...prev, problemId: prev.problemId || data[0]?.id || '' }));
    }).catch((err) => setError(err.message));
    fetchContests().then(({ data }) => setContests(data)).catch(() => {});
  }, []);

  useEffect(load, [user]);

  const send = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await createSubmission({
        problemId: form.problemId,
        contestId: form.contestId || undefined,
        language: form.language,
        source: form.source
      });
      setForm((prev) => ({ ...prev, source: '' }));
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const verdict = async (id, status) => {
    setError('');
    try {
      await updateSubmission(id, { status, comment: status === 'accepted' ? 'Зачтено' : 'Нужно исправить' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    setError('');
    try {
      await deleteSubmission(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!user) {
    return (
      <>
        <div className="stage-head">
          <div>
            <h1>Решения</h1>
            <p className="lede">Отправка решения доступна после входа.</p>
          </div>
        </div>
        <section className="panel">
          <p>Войдите, чтобы отправить программу и увидеть свои отправки. Администратор на этой странице ставит вердикт.</p>
          <Link to="/login">Перейти ко входу</Link>
        </section>
      </>
    );
  }

  return (
    <>
      <div className="stage-head">
        <div>
          <h1>Решения</h1>
          <p className="lede">
            {user.role === 'admin' ? 'Все отправки участников. Вердикт ставит администратор.' : 'Ваши отправки. Пока вердикт не выставлен, решение можно удалить.'}
          </p>
        </div>
      </div>
      {error && <div className="banner">{error}</div>}
      <form className="panel form" onSubmit={send} style={{ marginBottom: 18 }}>
        <h2>Новая отправка</h2>
        <div className="row">
          <label>Задача
            <select value={form.problemId} onChange={(e) => setForm({ ...form, problemId: e.target.value })}>
              {problems.map((problem) => <option key={problem.id} value={problem.id}>{problem.title}</option>)}
            </select>
          </label>
          <label>Олимпиада
            <select value={form.contestId} onChange={(e) => setForm({ ...form, contestId: e.target.value })}>
              <option value="">Вне тура</option>
              {contests.map((contest) => <option key={contest.id} value={contest.id}>{contest.title}</option>)}
            </select>
          </label>
          <label>Язык
            <select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
              <option value="python">Python</option>
              <option value="cpp">C++</option>
              <option value="java">Java</option>
            </select>
          </label>
        </div>
        <label>Текст решения<textarea value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} required /></label>
        <button className="btn" type="submit">Отправить</button>
      </form>
      <div className="list">
        {rows.length === 0 && <p>Решений пока нет.</p>}
        {rows.map((row) => (
          <article className="panel" key={row.id}>
            <div className="stage-head" style={{ marginBottom: 8 }}>
              <h2 style={{ fontSize: 24 }}>{row.problemId?.title || 'Задача'}</h2>
              <span className={`pill ${row.status}`}>{statusText[row.status] || row.status}</span>
            </div>
            <div className="meta">
              <span>{row.language}</span>
              {row.userId?.email && <span>{row.userId.email}</span>}
              {row.contestId?.title && <span>{row.contestId.title}</span>}
            </div>
            <pre className="sample">{row.source}</pre>
            {row.comment && <p>{row.comment}</p>}
            <div className="row">
              {user.role === 'admin' && row.status === 'pending' && (
                <>
                  <button className="btn" type="button" onClick={() => verdict(row.id, 'accepted')}>Зачесть</button>
                  <button className="btn ghost" type="button" onClick={() => verdict(row.id, 'rejected')}>Отклонить</button>
                </>
              )}
              <button className="btn warn" type="button" onClick={() => remove(row.id)}>Удалить</button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
