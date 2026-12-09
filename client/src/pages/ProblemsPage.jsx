import { useEffect, useState } from 'react';
import { createProblem, deleteProblem, fetchProblems, updateProblem } from '../api';
import { useAuth } from '../auth';

const empty = { title: '', description: '', difficulty: 'easy', points: 100, tags: '' };

const label = { easy: 'лёгкая', medium: 'средняя', hard: 'сложная' };

export default function ProblemsPage() {
  const { user } = useAuth();
  const admin = user?.role === 'admin';
  const [problems, setProblems] = useState([]);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState(null);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    fetchProblems(query)
      .then(({ data }) => {
        if (ignore) return;
        setProblems(data);
        setCurrent((prev) => data.find((item) => item.id === prev?.id) || data[0] || null);
      })
      .catch((err) => { if (!ignore) setError(err.message); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [query]);

  const openCreate = () => {
    setEditing(true);
    setForm(empty);
    setCurrent(null);
  };

  const openEdit = () => {
    if (!current) return;
    setEditing(true);
    setForm({
      title: current.title,
      description: current.description,
      difficulty: current.difficulty,
      points: current.points,
      tags: (current.tags || []).join(', ')
    });
  };

  const save = async (event) => {
    event.preventDefault();
    setError('');
    const body = {
      title: form.title,
      description: form.description,
      difficulty: form.difficulty,
      points: Number(form.points) || 100,
      tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean)
    };
    try {
      if (current && form.title === current.title && editing && current.id) {
        const { data } = await updateProblem(current.id, { ...current, ...body, tests: current.tests });
        setProblems((prev) => prev.map((item) => (item.id === data.id ? data : item)));
        setCurrent(data);
      } else if (current?.id && editing) {
        const { data } = await updateProblem(current.id, { ...body, tests: current.tests, limits: current.limits });
        setProblems((prev) => prev.map((item) => (item.id === data.id ? data : item)));
        setCurrent(data);
      } else {
        const { data } = await createProblem(body);
        setProblems((prev) => [data, ...prev]);
        setCurrent(data);
      }
      setEditing(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async () => {
    if (!current) return;
    setError('');
    try {
      await deleteProblem(current.id);
      const next = problems.filter((item) => item.id !== current.id);
      setProblems(next);
      setCurrent(next[0] || null);
      setEditing(false);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <div className="stage-head">
        <div>
          <h1>Задачи</h1>
          <p className="lede">Условия, теги и открытые тесты банка олимпиады.</p>
        </div>
        {admin && <button className="btn" type="button" onClick={openCreate}>Новая задача</button>}
      </div>
      {error && <div className="banner">{error}</div>}
      <div className="grid">
        <div>
          <input className="search" placeholder="Поиск по названию и тексту" value={search} onChange={(e) => setSearch(e.target.value)} />
          {loading && <p>Загрузка…</p>}
          {!loading && problems.length === 0 && <p>Задачи не найдены.</p>}
          <div className="list">
            {problems.map((problem) => (
              <button
                key={problem.id}
                type="button"
                className={current?.id === problem.id && !editing ? 'item selected' : 'item'}
                onClick={() => { setCurrent(problem); setEditing(false); }}
              >
                <h3>{problem.title}</h3>
                <div className="meta">
                  <span className={`pill ${problem.difficulty}`}>{label[problem.difficulty] || problem.difficulty}</span>
                  <span>{problem.points} баллов</span>
                </div>
              </button>
            ))}
          </div>
        </div>
        <section className="panel">
          {editing ? (
            <form className="form" onSubmit={save}>
              <h2>{current ? 'Правка задачи' : 'Новая задача'}</h2>
              <label>Название<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></label>
              <label>Условие<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required /></label>
              <div className="row">
                <label>Сложность
                  <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                    <option value="easy">Лёгкая</option>
                    <option value="medium">Средняя</option>
                    <option value="hard">Сложная</option>
                  </select>
                </label>
                <label>Баллы<input type="number" min="0" value={form.points} onChange={(e) => setForm({ ...form, points: e.target.value })} /></label>
              </div>
              <label>Теги через запятую<input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} /></label>
              <div className="row">
                <button className="btn" type="submit">Сохранить</button>
                <button className="btn ghost" type="button" onClick={() => setEditing(false)}>Отмена</button>
              </div>
            </form>
          ) : current ? (
            <>
              <h2>{current.title}</h2>
              <div className="meta">
                <span className={`pill ${current.difficulty}`}>{label[current.difficulty]}</span>
                <span>{current.points} баллов</span>
                <span>время {current.limits?.time || 1} с</span>
                <span>память {current.limits?.memory || 256} МБ</span>
              </div>
              <p>{current.description}</p>
              <div className="tags">{(current.tags || []).map((tag) => <span className="tag" key={tag}>#{tag}</span>)}</div>
              {(current.tests || []).filter((test) => test.isSample).map((test) => (
                <pre className="sample" key={test.id || test.input}>{`вход: ${test.input}\nвыход: ${test.output}`}</pre>
              ))}
              {admin && (
                <div className="row" style={{ marginTop: 16 }}>
                  <button className="btn ghost" type="button" onClick={openEdit}>Править</button>
                  <button className="btn warn" type="button" onClick={remove}>Удалить</button>
                </div>
              )}
            </>
          ) : (
            <p>Выберите задачу слева или создайте новую.</p>
          )}
        </section>
      </div>
    </>
  );
}
