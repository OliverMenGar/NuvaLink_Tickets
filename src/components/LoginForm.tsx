import React, { useState } from 'react';
import { LogIn, Loader2 } from 'lucide-react';
import type { UserRole } from '../types';
import { validateEpicorLogin } from '../services/epicorAuth';

interface LoginFormProps {
  onLogin: (username: string, role: UserRole) => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const newErrors: { username?: string; password?: string } = {};
    if (!username.trim()) {
      newErrors.username = 'Usuario requerido';
    }
    if (!password.trim()) {
      newErrors.password = 'Contraseña requerida';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);

    const userClean = username.trim();
    const userUpper = userClean.toUpperCase();

    // Valida contra el servicio de Epicor (igual que simulador-nomina)
    const result = await validateEpicorLogin(userClean, password);

    if (!result.ok) {
      setServerError(result.error ?? 'Error al iniciar sesión');
      setIsSubmitting(false);
      return;
    }

    // El rol se determina por usuario: solo OJEAN es admin
    const role: UserRole = userUpper === 'OJEAN' ? 'admin' : 'requester';

    setIsSubmitting(false);
    onLogin(userUpper === 'OJEAN' ? 'OJEAN' : userClean, role);
  };

  return (
    <div className="login-original-wrapper">
      {/* Exacto fondo original de Simulador de Nómina */}
      <div className="mainBackground">
        <div className="gradient" />
      </div>

      <div className="login-original-container">
        <div className="login-original-card">
          {/* CardHeader exacto */}
          <div className="login-original-card-header">
            <img
              src="/imgs/Epicor.webp"
              alt="Logo Epicor"
              className="login-original-logo"
            />
          </div>

          {/* CardContent exacto */}
          <div className="login-original-card-content">
            <form id="login-form" onSubmit={handleSubmit} noValidate>
              <div className="login-original-field-group">
                <div className="login-original-field">
                  <label htmlFor="username" className="login-original-label">
                    Usuario
                  </label>
                  <input
                    id="username"
                    name="username"
                    placeholder="MBAPPE"
                    className={`login-original-input ${errors.username ? 'invalid' : ''}`}
                    value={username}
                    onChange={(e) => {
                      setServerError(null);
                      setUsername(e.target.value);
                      if (errors.username) {
                        setErrors((prev) => ({ ...prev, username: undefined }));
                      }
                    }}
                    autoComplete="username"
                  />
                  {errors.username && (
                    <span className="login-original-error">{errors.username}</span>
                  )}
                </div>

                <div className="login-original-field">
                  <label htmlFor="password" className="login-original-label">
                    Contraseña
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="contra••••"
                    className={`login-original-input ${errors.password ? 'invalid' : ''}`}
                    value={password}
                    onChange={(e) => {
                      setServerError(null);
                      setPassword(e.target.value);
                      if (errors.password) {
                        setErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    autoComplete="current-password"
                  />
                  {errors.password && (
                    <span className="login-original-error">{errors.password}</span>
                  )}
                  {serverError && (
                    <p className="login-original-server-error">{serverError}</p>
                  )}
                </div>
              </div>
            </form>
          </div>

          {/* CardFooter exacto */}
          <div className="login-original-card-footer">
            <button
              type="submit"
              form="login-form"
              className="login-original-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  Entrando
                  <Loader2 size={16} className="spin-icon" />
                </>
              ) : (
                <>
                  Entrar
                  <LogIn size={16} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
