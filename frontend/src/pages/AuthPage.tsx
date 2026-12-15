// src/pages/AuthPage.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/auth';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError('');
    setPassword('');
  };

  const handleSubmit = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (isLogin) {
        const data = await authApi.login(email, password);
        localStorage.setItem('token', data.access_token);
        navigate('/dashboard');
      } else {
        await authApi.register(email, password);
        const data = await authApi.login(email, password);
        localStorage.setItem('token', data.access_token);
        navigate('/dashboard');
      }
    } catch (err: any) {
      if (isLogin) {
        setError('Неверный email или пароль');
      } else {
        if (err.response?.status === 409) {
          setError('Пользователь с таким email уже существует');
        } else {
          setError('Ошибка при регистрации. Проверьте данные.');
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas p-4 font-sans">
      <div className="max-w-md w-full bg-surface rounded-xl shadow-sm border border-line p-8 transition-all duration-300">

        {/* Заголовок меняется в зависимости от режима */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-ink">
            {isLogin ? 'Вход в систему' : 'Регистрация'}
          </h1>
          <p className="text-muted mt-2 text-sm">
            {isLogin
              ? 'Введите свои данные для доступа к базе данных'
              : 'Создайте аккаунт для работы с системой'}
          </p>
        </div>

        {/* Блок ошибки */}
        {error && (
          <div className="mb-4 p-3 bg-danger-soft border border-danger/20 text-danger text-sm rounded-lg animate-pulse">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border border-line bg-surface text-ink rounded-lg focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-all"
              placeholder="admin@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1">Пароль</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-line bg-surface text-ink rounded-lg focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-all"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-accent hover:bg-accent-hover text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-70 flex justify-center items-center"
          >
            {isLoading
              ? 'Подождите...'
              : (isLogin ? 'Войти' : 'Зарегистрироваться')}
          </button>
        </form>

        {/* Переключатель режимов */}
        <p className="mt-6 text-center text-sm text-muted">
          {isLogin ? 'Нет аккаунта? ' : 'Уже есть аккаунт? '}
          <button
            type="button"
            onClick={toggleMode}
            className="text-accent hover:underline font-medium focus:outline-none"
          >
            {isLogin ? 'Зарегистрироваться' : 'Войти'}
          </button>
        </p>
      </div>
    </div>
  );
}
