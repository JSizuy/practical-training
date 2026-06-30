import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:8080/api';

function App() {
  // Состояния для авторизации и регистрации через реальную СУБД
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' или 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [secretCode, setSecretCode] = useState(''); // Спец. код для роли ADMIN
  const [role, setRole] = useState('user'); // 'user' (USER) или 'admin' (ADMIN)

  // Справочники из БД
  const [leagues, setLeagues] = useState([]);
  const [teams, setTeams] = useState([]);
  const [stadiums, setStadiums] = useState([]);

  // Фильтры турнирной таблицы
  const [selectedLeagueId, setSelectedLeagueId] = useState('');
  const [filterDate, setFilterDate] = useState('2026-06-26');
  const [tableData, setTableData] = useState([]);

  // Состояния для CRUD администратора
  const [newTeam, setNewTeam] = useState('');
  const [newLeague, setNewLeague] = useState({ name: '', country: '' });
  const [newStadium, setNewStadium] = useState({ name: '', city: '', capacity: 30000 });
  const [newMatch, setNewMatch] = useState({
    season: '2025/2026', matchDate: '2026-06-25', stadiumId: '', leagueId: '',
    homeTeamId: '', awayTeamId: '', homeScore: '0', awayScore: '0'
  });

  const [editLeagueId, setEditLeagueId] = useState('');
  const [editLeagueData, setEditLeagueData] = useState({ name: '', country: '' });
  const [editTeamId, setEditTeamId] = useState('');
  const [editTeamName, setEditTeamName] = useState('');

  const loadDictionaries = async () => {
    try {
      const [leaguesRes, teamsRes, stadiumsRes] = await Promise.all([
        axios.get(`${API_BASE}/leagues`),
        axios.get(`${API_BASE}/teams`),
        axios.get(`${API_BASE}/stadiums`)
      ]);
      setLeagues(leaguesRes.data);
      setTeams(teamsRes.data);
      setStadiums(stadiumsRes.data);

      if (leaguesRes.data.length > 0 && !selectedLeagueId) {
        setSelectedLeagueId(leaguesRes.data[0].id.toString());
      }
    } catch (error) {
      console.error("Ошибка загрузки данных конфигурации ИС", error);
    }
  };

  useEffect(() => {
    if (isLoggedIn) {
      loadDictionaries();
    }
  }, [isLoggedIn]);

  // Интеграция реальной авторизации и регистрации через эндпоинты контроллера
  const handleAuth = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return alert('Заполните обязательные поля!');

    if (authMode === 'register') {
      try {
        await axios.post(`${API_BASE}/auth/register`, null, {
          params: {
            username: username.trim(),
            password: password.trim(),
            secretCode: secretCode.trim()
          }
        });
        alert('Регистрация успешна! Пароль захеширован алгоритмом SHA-256. Теперь войдите в систему.');
        setAuthMode('login');
        setPassword('');
        setSecretCode('');
      } catch (error) {
        alert(error.response?.data || 'Ошибка при регистрации. Возможно, юзернейм занят.');
      }
    } else {
      try {
        const response = await axios.post(`${API_BASE}/auth/login`, null, {
          params: {
            username: username.trim(),
            password: password.trim()
          }
        });
        const loggedInUser = response.data; // Объект User из базы данных

        const userRole = loggedInUser.role.toLowerCase();

        setRole(userRole);
        setIsLoggedIn(true);
        alert(`Вход выполнен успешно! Ваша роль: ${userRole === 'admin' ? 'Администратор' : 'Пользователь'}`);
      } catch (error) {
        alert(error.response?.data || 'Неверный юзернейм или пароль!');
      }
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUsername('');
    setPassword('');
    setSecretCode('');
  };

  // Расчет таблицы
  const fetchTournamentTable = async () => {
    if (!selectedLeagueId) return alert('Выберите лигу для расчета!');
    try {
      const response = await axios.get(`${API_BASE}/tournament-table`, {
        params: { leagueId: selectedLeagueId, date: filterDate }
      });
      setTableData(response.data);
    } catch (error) {
      alert('Ошибка при расчете таблицы: ' + (error.response?.data?.message || error.message));
    }
  };

  // Валидация сезона по регулярному выражению
  const handleAddMatch = async (e) => {
    e.preventDefault();
    const seasonPattern = /^\d{4}\/\d{4}$/;
    if (!seasonPattern.test(newMatch.season)) {
      alert('Ошибка валидации: Поле "Сезон" должно быть в формате ГГГГ/ГГГГ (например, 2025/2026)!');
      return;
    }
    if (newMatch.homeTeamId === newMatch.awayTeamId) {
      return alert('Клуб не может играть сам с собой!');
    }
    try {
      const payload = {
        ...newMatch,
        stadiumId: parseInt(newMatch.stadiumId),
        leagueId: parseInt(newMatch.leagueId),
        homeTeamId: parseInt(newMatch.homeTeamId),
        awayTeamId: parseInt(newMatch.awayTeamId),
        homeScore: parseInt(newMatch.homeScore),
        awayScore: parseInt(newMatch.awayScore)
      };
      await axios.post(`${API_BASE}/matches`, payload);
      alert('Матч успешно сохранен в БД!');
      if (selectedLeagueId === newMatch.leagueId) fetchTournamentTable();
    } catch (error) {
      alert('Ошибка сохранения матча: ' + error.message);
    }
  };

  const handleAddLeague = async (e) => {
    e.preventDefault();
    await axios.post(`${API_BASE}/leagues?name=${newLeague.name}&country=${newLeague.country}`);
    setNewLeague({ name: '', country: '' });
    loadDictionaries();
  };

  const handleAddTeam = async (e) => {
    e.preventDefault();
    await axios.post(`${API_BASE}/teams?name=${newTeam}`);
    setNewTeam('');
    loadDictionaries();
  };

  const handleAddStadium = async (e) => {
    e.preventDefault();
    await axios.post(`${API_BASE}/stadiums`, newStadium);
    setNewStadium({ name: '', city: '', capacity: 30000 });
    alert('Stadium зарегистрирован в ИС!');
    loadDictionaries();
  };

  const handleDelete = async (type, id) => {
    if (!window.confirm('Удалить элемент из БД?')) return;
    try {
      await axios.delete(`${API_BASE}/${type}/${id}`);
      loadDictionaries();
    } catch (error) {
      alert('Ошибка удаления. Возможно, объект связан с существующими матчами.');
    }
  };

  const handleUpdateLeague = async (e) => {
    e.preventDefault();
    await axios.put(`${API_BASE}/leagues/${editLeagueId}?name=${editLeagueData.name}&country=${editLeagueData.country}`);
    setEditLeagueId('');
    loadDictionaries();
  };

  const handleUpdateTeam = async (e) => {
    e.preventDefault();
    await axios.put(`${API_BASE}/teams/${editTeamId}?name=${editTeamName}`);
    setEditTeamId('');
    loadDictionaries();
  };

  // Форма регистрации или входа в аккаунт
  if (!isLoggedIn) {
    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-md border border-slate-200">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-extrabold text-slate-900">
                {authMode === 'login' ? 'Авторизация в ИС' : 'Создание аккаунта'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">Система спортивных турниров</p>
            </div>
            <form onSubmit={handleAuth} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Username (Имя пользователя)</label>
                <input type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="Введите ваш username" className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Пароль</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium" required />
              </div>

              {authMode === 'register' && (
                  <div className="p-3 bg-red-50 rounded-lg border border-red-100">
                    <label className="block text-xs font-bold text-red-700 mb-1">Спец. код для получения прав ADMIN (опционально)</label>
                    <input
                        type="text"
                        value={secretCode}
                        onChange={e => setSecretCode(e.target.value)}
                        placeholder="Впишите код или оставьте пустым"
                        className="w-full border border-red-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
              )}

              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm py-2 rounded-lg transition-colors shadow-sm">
                {authMode === 'login' ? 'Проверить по БД и войти' : 'Зарегистрировать профиль'}
              </button>
            </form>
            <div className="text-center mt-4 text-xs">
              {authMode === 'login' ? (
                  <p className="text-slate-500">Впервые в системе? <button onClick={() => setAuthMode('register')} className="text-blue-600 font-bold hover:underline">Создать аккаунт</button></p>
              ) : (
                  <p className="text-slate-500">Уже зарегистрированы? <button onClick={() => setAuthMode('login')} className="text-blue-600 font-bold hover:underline">Вернуться ко входу</button></p>
              )}
            </div>
            {authMode === 'register' && (
                <div className="mt-3 text-center text-[10px] text-slate-400 italic">
                  При вводе кода <span className="font-bold text-slate-600">123123</span> аккаунт получит роль ADMIN.
                </div>
            )}
          </div>
        </div>
    );
  }

  // Интерфейс приложения
  return (
      <div className="min-h-screen bg-slate-50 text-slate-800 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">

          {/* Панель пользователя сверху */}
          <div className="flex justify-end items-center gap-4 mb-6">
            <div className="text-xs text-slate-500 bg-white border px-3 py-1.5 rounded-xl shadow-sm">
              Сеанс: <span className="font-bold text-slate-800">{username}</span> ({role === 'admin' ? '🛡️ Администратор' : '🌐 Пользователь'})
            </div>
            <button onClick={handleLogout} className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs px-3 py-1.5 rounded-xl transition-all shadow-sm">
              Выйти ➔
            </button>
          </div>

          <header className="text-center mb-8">
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Информационная Система Спортивных Лиг</h1>
            <p className="mt-2 text-sm text-slate-500">Динамический расчет турнирных таблиц и конфигурация ИС</p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Турнирная таблица */}
            <div className={`${role === 'admin' ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white rounded-2xl shadow-sm border border-slate-100 p-6`}>
              <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">Турнирные таблицы лиг</h2>

              <div className="flex flex-wrap items-end gap-4 p-4 bg-slate-50 rounded-xl mb-6">
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Выберите Лигу</label>
                  <select value={selectedLeagueId} onChange={e => setSelectedLeagueId(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">-- Выберите лигу из БД --</option>
                    {leagues.map(l => <option key={l.id} value={l.id}>{l.name} ({l.country})</option>)}
                  </select>
                </div>
                <div className="flex-1 min-w-[150px]">
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Контрольная Дата</label>
                  <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none" />
                </div>
                <button onClick={fetchTournamentTable} className="bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-6 py-2 rounded-lg transition-colors">Рассчитать</button>
              </div>

              {tableData.length > 0 ? (
                  <div className="overflow-x-auto rounded-xl border border-slate-100">
                    <table className="w-full text-sm text-left text-slate-600">
                      <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b">
                      <tr>
                        <th className="px-4 py-3">Команда</th>
                        <th className="px-3 py-3 text-center">Игры</th>
                        <th className="px-3 py-3 text-center text-emerald-600">В</th>
                        <th className="px-3 py-3 text-center text-amber-600">Н</th>
                        <th className="px-3 py-3 text-center text-rose-600">П</th>
                        <th className="px-3 py-3 text-center">Мячи</th>
                        <th className="px-4 py-3 text-center">Очки</th>
                      </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                      {tableData.map((row, index) => (
                          <tr key={index} className="hover:bg-slate-50/50">
                            <td className="px-4 py-3 font-semibold text-slate-900">{row.teamName}</td>
                            <td className="px-3 py-3 text-center font-medium">{row.gamesPlayed}</td>
                            <td className="px-3 py-3 text-center text-emerald-600 font-medium">{row.wins}</td>
                            <td className="px-3 py-3 text-center text-amber-600 font-medium">{row.draws}</td>
                            <td className="px-3 py-3 text-center text-rose-600 font-medium">{row.losses}</td>
                            <td className="px-3 py-3 text-center font-mono text-xs text-slate-400">{row.goalsScored}:{row.goalsConceded}</td>
                            <td className="px-4 py-3 text-center">
                              <span className="bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 rounded-full text-xs">{row.points}</span>
                            </td>
                          </tr>
                      ))}
                      </tbody>
                    </table>
                  </div>
              ) : (
                  <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                    <p className="text-slate-400 text-sm italic">Система ожидает расчета. Выберите параметры фильтрации.</p>
                  </div>
              )}
            </div>

            {/* Панель администратора */}
            {role === 'admin' && (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col gap-6">
                  <h2 className="text-xl font-bold text-red-600 flex items-center gap-2">Управление БД (CRUD)</h2>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <h3 className="text-xs font-bold uppercase text-slate-400 mb-2">Управление Лигами</h3>
                    {editLeagueId ? (
                        <form onSubmit={handleUpdateLeague} className="flex flex-col gap-2">
                          <input type="text" placeholder="Новое название" value={editLeagueData.name} onChange={e => setEditLeagueData({...editLeagueData, name: e.target.value})} required className="w-full bg-white border rounded-lg px-2 py-1 text-xs" />
                          <input type="text" placeholder="Новая страна" value={editLeagueData.country} onChange={e => setEditLeagueData({...editLeagueData, country: e.target.value})} className="w-full bg-white border rounded-lg px-2 py-1 text-xs" />
                          <div className="flex gap-1">
                            <button type="submit" className="flex-1 bg-amber-500 text-white text-[10px] py-1 rounded font-bold">Сохранить</button>
                            <button type="button" onClick={() => setEditLeagueId('')} className="flex-1 bg-slate-300 text-slate-700 text-[10px] py-1 rounded">Отмена</button>
                          </div>
                        </form>
                    ) : (
                        <form onSubmit={handleAddLeague} className="flex flex-col gap-2">
                          <input type="text" placeholder="Название лиги" value={newLeague.name} onChange={e => setNewLeague({...newLeague, name: e.target.value})} required className="w-full bg-white border rounded-lg px-2 py-1 text-xs" />
                          <input type="text" placeholder="Страна" value={newLeague.country} onChange={e => setNewLeague({...newLeague, country: e.target.value})} className="w-full bg-white border rounded-lg px-2 py-1 text-xs" />
                          <button type="submit" className="w-full bg-slate-800 text-white text-[10px] py-1 rounded font-bold hover:bg-slate-900">Создать лигу</button>
                        </form>
                    )}
                    <div className="max-h-24 overflow-y-auto mt-2 text-[11px] divide-y bg-white border rounded-lg p-1">
                      {leagues.map(l => (
                          <div key={l.id} className="flex justify-between items-center py-1 px-1">
                            <span>{l.name}</span>
                            <div className="flex gap-1">
                              <button onClick={() => { setEditLeagueId(l.id); setEditLeagueData({name: l.name, country: l.country}); }} className="text-amber-600 hover:underline">Ред.</button>
                              <button onClick={() => handleDelete('leagues', l.id)} className="text-red-600 hover:underline">Удал.</button>
                            </div>
                          </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <h3 className="text-xs font-bold uppercase text-slate-400 mb-2">Управление Командами</h3>
                    {editTeamId ? (
                        <form onSubmit={handleUpdateTeam} className="flex gap-2">
                          <input type="text" value={editTeamName} onChange={e => setEditTeamName(e.target.value)} required className="flex-1 bg-white border rounded-lg px-2 py-1 text-xs" />
                          <button type="submit" className="bg-amber-500 text-white text-[10px] px-2 rounded font-bold">ОК</button>
                          <button type="button" onClick={() => setEditTeamId('')} className="bg-slate-300 text-xs px-2 rounded">X</button>
                        </form>
                    ) : (
                        <form onSubmit={handleAddTeam} className="flex gap-2">
                          <input type="text" placeholder="Название клуба" value={newTeam} onChange={e => setNewTeam(e.target.value)} required className="flex-1 bg-white border rounded-lg px-2 py-1 text-xs" />
                          <button type="submit" className="bg-slate-800 text-white text-[10px] px-3 rounded font-bold hover:bg-slate-900">Создать</button>
                        </form>
                    )}
                    <div className="max-h-24 overflow-y-auto mt-2 text-[11px] divide-y bg-white border rounded-lg p-1">
                      {teams.map(t => (
                          <div key={t.id} className="flex justify-between items-center py-1 px-1">
                            <span>{t.name}</span>
                            <div className="flex gap-1">
                              <button onClick={() => { setEditTeamId(t.id); setEditTeamName(t.name); }} className="text-amber-600 hover:underline">Ред.</button>
                              <button onClick={() => handleDelete('teams', t.id)} className="text-red-600 hover:underline">Удал.</button>
                            </div>
                          </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <h3 className="text-xs font-bold uppercase text-slate-400 mb-2">Управление Стадионами</h3>
                    <form onSubmit={handleAddStadium} className="flex flex-col gap-2">
                      <input type="text" placeholder="Название арены (Самара Арена)" value={newStadium.name} onChange={e => setNewStadium({...newStadium, name: e.target.value})} required className="w-full bg-white border rounded-lg px-2 py-1 text-xs" />
                      <input type="text" placeholder="Город" value={newStadium.city} onChange={e => setNewStadium({...newStadium, city: e.target.value})} required className="w-full bg-white border rounded-lg px-2 py-1 text-xs" />
                      <button type="submit" className="w-full bg-slate-800 text-white text-[10px] py-1 rounded font-bold hover:bg-slate-900">Добавить стадион в БД</button>
                    </form>
                    <div className="max-h-20 overflow-y-auto mt-2 text-[11px] divide-y bg-white border rounded-lg p-1">
                      {stadiums.map(s => (
                          <div key={s.id} className="flex justify-between items-center py-1 px-1">
                            <span>{s.name} ({s.city})</span>
                            <button onClick={() => handleDelete('stadiums', s.id)} className="text-red-600 hover:underline">Удал.</button>
                          </div>
                      ))}
                    </div>
                  </div>

                  <form onSubmit={handleAddMatch} className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex flex-col gap-2">
                    <h3 className="text-xs font-bold uppercase text-slate-400">Внести результат матча</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] text-slate-400 uppercase font-bold">Сезон (ГГГГ/ГГГГ)</label>
                        <input type="text" value={newMatch.season} onChange={e => setNewMatch({...newMatch, season: e.target.value})} required className="w-full bg-white border rounded-lg px-2 py-1 text-xs font-semibold" placeholder="2025/2026" />
                      </div>
                      <div>
                        <label className="block text-[9px] text-slate-400 uppercase font-bold">Дата матча</label>
                        <input type="date" value={newMatch.matchDate} onChange={e => setNewMatch({...newMatch, matchDate: e.target.value})} required className="w-full bg-white border rounded-lg px-2 py-1 text-xs" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[9px] text-slate-400 uppercase font-bold">Лига</label>
                      <select value={newMatch.leagueId} onChange={e => setNewMatch({...newMatch, leagueId: e.target.value})} className="w-full bg-white border rounded-lg px-2 py-1 text-xs" required>
                        <option value="">-- Выберите лигу --</option>
                        {leagues.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] text-slate-400 uppercase font-bold">Стадион проведения</label>
                      <select value={newMatch.stadiumId} onChange={e => setNewMatch({...newMatch, stadiumId: e.target.value})} className="w-full bg-white border rounded-lg px-2 py-1 text-xs" required>
                        <option value="">-- Выберите стадион --</option>
                        {stadiums.map(s => <option key={s.id} value={s.id}>{s.name} ({s.city})</option>)}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2 p-2 bg-blue-50/50 rounded-lg border border-blue-100">
                      <div>
                        <label className="block text-[9px] text-blue-600 uppercase font-bold">Хозяева</label>
                        <select value={newMatch.homeTeamId} onChange={e => setNewMatch({...newMatch, homeTeamId: e.target.value})} className="w-full bg-white border rounded-lg px-1 py-1 text-xs" required>
                          <option value="">-- Выбрать --</option>
                          {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] text-blue-600 uppercase font-bold">Голы</label>
                        <input type="number" min="0" value={newMatch.homeScore} onChange={e => setNewMatch({...newMatch, homeScore: e.target.value})} required className="w-full bg-white border rounded-lg px-2 py-1 text-xs" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 p-2 bg-amber-50/50 rounded-lg border border-amber-100">
                      <div>
                        <label className="block text-[9px] text-amber-600 uppercase font-bold">Гости</label>
                        <select value={newMatch.awayTeamId} onChange={e => setNewMatch({...newMatch, awayTeamId: e.target.value})} className="w-full bg-white border rounded-lg px-1 py-1 text-xs" required>
                          <option value="">-- Выбрать --</option>
                          {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] text-amber-600 uppercase font-bold">Голы</label>
                        <input type="number" min="0" value={newMatch.awayScore} onChange={e => setNewMatch({...newMatch, awayScore: e.target.value})} required className="w-full bg-white border rounded-lg px-2 py-1 text-xs" />
                      </div>
                    </div>

                    <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 rounded-lg transition-colors shadow-sm mt-1">
                      Записать матч в историю
                    </button>
                  </form>
                </div>
            )}

          </div>
        </div>
      </div>
  );
}

export default App;