'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Lock, User, Eye, EyeOff } from 'lucide-react';

export default function LoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) throw new Error('Credenciales inválidas');

      router.push('/');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Usuario o contraseña incorrectos');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative max-w-md w-full p-8 bg-[#0F0F12] rounded-2xl border border-zinc-800 shadow-2xl"
    >
      <h2 className="text-2xl font-bold text-white mb-2 text-center">Acceso JHOMOFIT</h2>
      <p className="text-xs text-zinc-400 text-center mb-6">Plataforma local del entrenador</p>

      <form onSubmit={handleLogin} className="space-y-4">
        <div className="relative">
          <User className="absolute left-3 top-3 text-zinc-400" size={20} />
          <input
            type="text"
            placeholder="Usuario"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full pl-10 p-3 bg-zinc-900 border border-zinc-700 rounded-lg text-white focus:ring-2 focus:ring-[#FF5722] outline-none"
          />
        </div>

        <div className="relative">
          <Lock className="absolute left-3 top-3 text-zinc-400" size={20} />
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="Contraseña"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full pl-10 pr-10 p-3 bg-zinc-900 border border-zinc-700 rounded-lg text-white focus:ring-2 focus:ring-[#FF5722] outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-3 text-zinc-400"
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>

        {error && <p className="text-[#FF5722] text-sm text-center">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full p-3 bg-[#FF5722] text-white font-bold rounded-lg hover:bg-[#FA541C] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? 'Verificando...' : 'Iniciar Sesión'}
        </button>
      </form>
    </motion.div>
  );
}
