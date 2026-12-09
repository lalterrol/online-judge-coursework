import { useEffect, useState } from 'react';
import { createContest, deleteContest, fetchContests, fetchProblems, updateContest } from '../api';
import { useAuth } from '../auth';

const empty = { title: '', description: '', startsAt: '', endsAt: '', problemIds: [] };

const toLocal = (value) => {
  if (!value) return '';
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const formatRange = (contest) => {
  const start = new Date(contest.startsAt);
  const end = new Date(contest.endsAt);
  return `${start.toLocaleString('ru-RU')} – ${end.toLocaleString('ru-RU')}`;
};

export default function ContestsPage() {
  const { user } = useAuth();
  const admin = user?.role === 'admin';
  const [contests, setContests] = useState([]);
  const [problems, setProblems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    fetchContests().then(({ data }) => setContests(data)).catch((err) => setError(err.message));
    fetchProblems().then(({ data }) => setProblems(data)).catch(() => {});
  };

  useEffect(load, []);

  const toggleProblem = (id) => {
    setForm((prev) => ({
      ...prev,
      problemIds: prev.problemIds.includes(id)
        ? prev.problemIds.filter((item) => item !== id)
        : [...prev.problemIds, id]
    }));
  };

  const save = async (event) => {
    event.preventDefault();
    setError('');
    const body = {
      title: form.title,
      description: form.description,
      startsAt: new Date(form.startsAt).toISOString(),
      endsAt: new Date(form.endsAt).toISOString(),
      problemIds: form.problemIds
    };
    try {
      if (editingId) {
        await updateContest(editingId, body);
      } else {
        await createContest(body);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(empty);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const startEdit = (contest) => {
    setEditingId(contest.id);
    setShowForm(true);
    setForm({
      title: contest.title,
      description: contest.description,
      startsAt: toLocal(contest.startsAt),
      endsAt: toLocal(contest.endsAt),
      problemIds: (contest.problemIds || []).map((problem) => problem.id || problem)
    });
  };

  const remove = async (id) => {
    setError('');
    try {
      await deleteContest(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <div className="stage-head">
        <div>
          <h1>Олимпиады</h1>
          <p className="lede">Тур собирает несколько задач и интервал проведения.</p>
        </div>
        {admin && <button className="btn" type="button" onClick={() => { setShowForm(true); setEditingId(null); setForm(empty); }}>Новый тур</button>}
      </div>
      {error && <div className="banner">{error}</div>}
      {showForm && admin && (
        <form className="panel form" onSubmit={save} style={{ marginBottom: 18 }}>
          <h2>{editingId ? 'Правка тура' : 'Новый тур'}</h2>
          <label>Название<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></label>
          <label>Описание<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required /></label>
          <div className="row">
            <label>Начало<input type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} required /></label>
            <label>Окончание<input type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} required /></label>
          </div>
          <div className="list">
            {problems.map((problem) => (
              <label className="check" key={problem.id}>
                <input type="checkbox" checked={form.problemIds.includes(problem.id)} onChange={() => toggleProblem(problem.id)} />
                {problem.title}
              </label>
            ))}
          </div>
          <div className="row">
            <button className="btn" type="submit">Сохранить</button>
            <button className="btn ghost" type="button" onClick={() => setShowForm(false)}>Отмена</button>
          </div>
        </form>
      )}
      <div className="list">
        {contests.length === 0 && <p>Туров пока нет.</p>}
        {contests.map((contest) => (
          <article className="panel" key={contest.id}>
            <h2>{contest.title}</h2>
            <p className="meta">{formatRange(contest)}</p>
            <p>{contest.description}</p>
            <div className="tags">
              {(contest.problemIds || []).map((problem) => (
                <span className="tag" key={problem.id || problem}>{(problem.title) || 'задача'}</span>
              ))}
            </div>
            {admin && (
              <div className="row">
                <button className="btn ghost" type="button" onClick={() => startEdit(contest)}>Править</button>
                <button className="btn warn" type="button" onClick={() => remove(contest.id)}>Удалить</button>
              </div>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
