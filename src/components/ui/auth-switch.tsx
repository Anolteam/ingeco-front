import { useState, type FormEvent } from 'react';
import type {
  ForgotPasswordDTO,
  ForgotPasswordResponse,
  LoginCredentialsDTO,
  RegisterUserDTO,
  ResetPasswordDTO,
  TypeProfil,
} from '../../types/auth';

export interface AuthSwitchProps {
  onLogin?: (credentials: LoginCredentialsDTO) => Promise<void> | void;
  onRegister?: (data: RegisterUserDTO) => Promise<void> | void;
  onForgotPassword?: (
    dto: ForgotPasswordDTO,
  ) => Promise<ForgotPasswordResponse> | ForgotPasswordResponse | void;
  onResetPassword?: (dto: ResetPasswordDTO) => Promise<void> | void;
  onOpenPrivacyPolicy?: () => void;
  loading?: boolean;
  error?: string | null;
  successMessage?: string | null;
  defaultSignUp?: boolean;
  onModeChange?: (isSignUp: boolean) => void;
}

type RecoveryStep = 'none' | 'forgot' | 'reset';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthSwitch({
  onLogin,
  onRegister,
  onForgotPassword,
  onResetPassword,
  onOpenPrivacyPolicy,
  loading = false,
  error = null,
  successMessage = null,
  defaultSignUp = false,
  onModeChange,
}: AuthSwitchProps) {
  const [isSignUp, setIsSignUp] = useState(defaultSignUp);
  const [recoveryStep, setRecoveryStep] = useState<RecoveryStep>('none');
  const [localError, setLocalError] = useState<string | null>(null);
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);

  // Sign-in form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Password recovery state
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetPasswordValue, setResetPasswordValue] = useState('');

  // Sign-up form state
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [typeProfil, setTypeProfil] = useState<Exclude<TypeProfil, 'admin'>>('usager');
  const [consentementRgpd, setConsentementRgpd] = useState(false);

  const activeError = localError ?? error;
  const activeSuccess = successMessage ?? localSuccess;

  const switchMode = (nextIsSignUp: boolean) => {
    setIsSignUp(nextIsSignUp);
    setRecoveryStep('none');
    setLocalError(null);
    setLocalSuccess(null);
    onModeChange?.(nextIsSignUp);
  };

  const openForgotFlow = () => {
    setRecoveryStep('forgot');
    setLocalError(null);
    setLocalSuccess(null);
    onModeChange?.(false);
  };

  const returnToLogin = () => {
    setRecoveryStep('none');
    setLocalError(null);
    setLocalSuccess(null);
    onModeChange?.(false);
  };

  const handleSignInSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    setLocalSuccess(null);

    const normalizedEmail = loginEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setLocalError('Veuillez saisir une adresse email valide.');
      return;
    }
    if (!loginPassword) {
      setLocalError('Veuillez saisir votre mot de passe.');
      return;
    }

    if (onLogin) {
      try {
        await onLogin({ email: normalizedEmail, mot_de_passe: loginPassword });
      } catch {
        // Error state is handled by the parent / hook via the error prop
      }
    }
  };

  const handleForgotSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    setLocalSuccess(null);

    const normalizedEmail = recoveryEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setLocalError('Veuillez saisir une adresse email valide.');
      return;
    }

    if (onForgotPassword) {
      try {
        const response = await onForgotPassword({ email: normalizedEmail });
        if (response?.reset_token) {
          setResetToken(response.reset_token);
          setLocalSuccess(
            response.message || 'Un jeton de réinitialisation a été pré-rempli ci-dessous.',
          );
        } else {
          setLocalSuccess(
            response?.message ||
              'Si un compte existe pour cet email, un jeton de réinitialisation a été généré.',
          );
        }
        setRecoveryStep('reset');
      } catch {
        // Error state is handled by the parent / hook via the error prop
      }
    } else {
      setRecoveryStep('reset');
    }
  };

  const handleResetSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    setLocalSuccess(null);

    const trimmedToken = resetToken.trim();
    if (!trimmedToken) {
      setLocalError('Veuillez saisir le jeton de réinitialisation.');
      return;
    }
    if (resetPasswordValue.length < 8) {
      setLocalError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    if (onResetPassword) {
      try {
        await onResetPassword({
          token: trimmedToken,
          new_password: resetPasswordValue,
        });
        setResetToken('');
        setResetPasswordValue('');
        setRecoveryEmail('');
        setLocalSuccess('Mot de passe réinitialisé avec succès. Vous pouvez vous connecter.');
        setRecoveryStep('none');
      } catch {
        // Error state is handled by the parent / hook via the error prop
      }
    } else {
      setResetToken('');
      setResetPasswordValue('');
      setRecoveryEmail('');
      setLocalSuccess('Mot de passe réinitialisé avec succès. Vous pouvez vous connecter.');
      setRecoveryStep('none');
    }
  };

  const handleSignUpSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    setLocalSuccess(null);

    const trimmedPrenom = prenom.trim();
    const trimmedNom = nom.trim();
    const normalizedEmail = registerEmail.trim().toLowerCase();

    if (!trimmedPrenom || !trimmedNom) {
      setLocalError('Veuillez renseigner votre prénom et votre nom.');
      return;
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setLocalError('Veuillez saisir une adresse email valide.');
      return;
    }
    if (registerPassword.length < 8) {
      setLocalError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (!consentementRgpd) {
      setLocalError(
        'Vous devez accepter la politique de confidentialité (RGPD) pour créer un compte.',
      );
      return;
    }

    if (onRegister) {
      try {
        await onRegister({
          prenom: trimmedPrenom,
          nom: trimmedNom,
          email: normalizedEmail,
          mot_de_passe: registerPassword,
          type_profil: typeProfil,
          consentement_rgpd: consentementRgpd,
        });
        setRegisterPassword('');
        setConsentementRgpd(false);
        setRecoveryStep('none');
        setIsSignUp(false);
        onModeChange?.(false);
      } catch {
        // Error state is handled by the parent / hook via the error prop
      }
    }
  };

  const signInFormTitle =
    recoveryStep === 'forgot'
      ? 'Mot de passe oublié'
      : recoveryStep === 'reset'
        ? 'Réinitialiser le mot de passe'
        : 'Connexion';

  const handleLeftFormSubmit =
    recoveryStep === 'forgot'
      ? handleForgotSubmit
      : recoveryStep === 'reset'
        ? handleResetSubmit
        : handleSignInSubmit;

  return (
    <div className="auth-switch">
      <style>{`
        .auth-switch,
        .auth-switch * {
          box-sizing: border-box;
        }

        .auth-switch {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          min-height: 100vh;
          width: 100%;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px;
        }

        .auth-switch .auth-container {
          position: relative;
          width: 100%;
          max-width: 920px;
          min-height: 640px;
          background: #ffffff;
          border-radius: 20px;
          box-shadow: 0 25px 50px rgba(0, 0, 0, 0.2);
          overflow: hidden;
        }

        .auth-switch .forms-container {
          position: absolute;
          width: 100%;
          height: 100%;
          top: 0;
          left: 0;
        }

        .auth-switch .signin-signup {
          position: absolute;
          top: 50%;
          transform: translate(-50%, -50%);
          left: 75%;
          width: 50%;
          transition: 1s 0.7s ease-in-out;
          display: grid;
          grid-template-columns: 1fr;
          z-index: 5;
        }

        .auth-switch form {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          padding: 0 3.5rem;
          transition: all 0.2s 0.7s;
          overflow: hidden;
          grid-column: 1 / 2;
          grid-row: 1 / 2;
        }

        .auth-switch form.sign-up-form {
          opacity: 0;
          z-index: 1;
          pointer-events: none;
        }

        .auth-switch form.sign-in-form {
          z-index: 2;
          pointer-events: all;
        }

        .auth-switch .title {
          font-size: 2rem;
          color: #334155;
          margin-bottom: 10px;
          font-weight: 700;
        }

        .auth-switch .feedback-banner {
          max-width: 380px;
          width: 100%;
          padding: 10px 14px;
          border-radius: 12px;
          font-size: 0.85rem;
          margin-bottom: 8px;
          text-align: center;
        }

        .auth-switch .feedback-error {
          background-color: #fff1f2;
          color: #be123c;
          border: 1px solid #fecdd3;
        }

        .auth-switch .feedback-success {
          background-color: #f0fdfa;
          color: #0f766e;
          border: 1px solid #99f6e4;
        }

        .auth-switch .input-field {
          max-width: 380px;
          width: 100%;
          background-color: #f1f5f9;
          margin: 7px 0;
          height: 50px;
          border-radius: 50px;
          display: grid;
          grid-template-columns: 48px 1fr;
          align-items: center;
          padding: 0 14px 0 6px;
          position: relative;
          transition: 0.3s;
        }

        .auth-switch .input-field:focus-within {
          background-color: #e2e8f0;
          box-shadow: 0 0 0 2px #667eea;
        }

        .auth-switch .input-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748b;
        }

        .auth-switch .input-field input,
        .auth-switch .input-field select {
          background: none;
          outline: none;
          border: none;
          line-height: 1.2;
          font-weight: 500;
          font-size: 0.95rem;
          color: #1e293b;
          width: 100%;
        }

        .auth-switch .input-field input::placeholder {
          color: #94a3b8;
          font-weight: 400;
        }

        .auth-switch .name-row {
          max-width: 380px;
          width: 100%;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }

        .auth-switch .rgpd-field {
          max-width: 380px;
          width: 100%;
          margin: 6px 0 4px;
          padding: 0 6px;
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 0.85rem;
          line-height: 1.35;
          color: #334155;
        }

        .auth-switch .rgpd-field input[type='checkbox'] {
          margin-top: 2px;
          width: 16px;
          height: 16px;
          flex-shrink: 0;
          accent-color: #667eea;
          cursor: pointer;
        }

        .auth-switch .rgpd-field label {
          cursor: pointer;
        }

        .auth-switch .text-link-btn {
          background: none;
          border: none;
          padding: 2px 4px;
          color: #4f46e5;
          font-size: 0.85rem;
          font-weight: 600;
          text-decoration: underline;
          cursor: pointer;
          border-radius: 4px;
        }

        .auth-switch .rgpd-field .text-link-btn {
          padding: 0;
          font-size: inherit;
          text-align: left;
        }

        .auth-switch .text-link-btn:hover {
          color: #3730a3;
        }

        .auth-switch .text-link-btn:focus-visible {
          outline: 2px solid #4f46e5;
          outline-offset: 2px;
        }

        .auth-switch .recovery-actions {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 12px;
          margin: 4px 0 6px;
        }

        .auth-switch .auth-btn {
          min-width: 170px;
          width: auto;
          padding: 0 24px;
          background-color: #667eea;
          border: none;
          outline: none;
          height: 46px;
          border-radius: 46px;
          color: #fff;
          text-transform: uppercase;
          font-weight: 600;
          margin: 10px 0;
          cursor: pointer;
          transition: 0.3s;
          font-size: 0.875rem;
        }

        .auth-switch .auth-btn:hover:not(:disabled) {
          background-color: #5568d3;
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
        }

        .auth-switch .auth-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .auth-switch .panels-container {
          position: absolute;
          height: 100%;
          width: 100%;
          top: 0;
          left: 0;
          display: grid;
          grid-template-columns: repeat(2, 1fr);
        }

        .auth-switch .panel {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          justify-content: space-around;
          text-align: center;
          z-index: 6;
        }

        .auth-switch .left-panel {
          pointer-events: all;
          padding: 3rem 17% 2rem 12%;
        }

        .auth-switch .right-panel {
          pointer-events: none;
          padding: 3rem 12% 2rem 17%;
        }

        .auth-switch .panel .content {
          color: #fff;
          transition: transform 0.9s ease-in-out;
          transition-delay: 0.6s;
        }

        .auth-switch .panel h3 {
          font-weight: 600;
          line-height: 1.2;
          font-size: 1.5rem;
          margin-bottom: 10px;
        }

        .auth-switch .panel p {
          font-size: 0.95rem;
          padding: 0.7rem 0;
        }

        .auth-switch .auth-btn.transparent {
          margin: 0;
          background: none;
          border: 2px solid #fff;
          width: 145px;
          height: 41px;
          font-weight: 600;
          font-size: 0.8rem;
        }

        .auth-switch .auth-btn.transparent:hover:not(:disabled) {
          background: rgba(255, 255, 255, 0.12);
          transform: translateY(-2px);
        }

        .auth-switch .right-panel .content {
          transform: translateX(800px);
        }

        .auth-switch .auth-container.sign-up-mode:before {
          transform: translate(100%, -50%);
          right: 52%;
        }

        .auth-switch .auth-container.sign-up-mode .left-panel .content {
          transform: translateX(-800px);
        }

        .auth-switch .auth-container.sign-up-mode .signin-signup {
          left: 25%;
        }

        .auth-switch .auth-container.sign-up-mode form.sign-up-form {
          opacity: 1;
          z-index: 2;
          pointer-events: all;
        }

        .auth-switch .auth-container.sign-up-mode form.sign-in-form {
          opacity: 0;
          z-index: 1;
          pointer-events: none;
        }

        .auth-switch .auth-container.sign-up-mode .right-panel .content {
          transform: translateX(0%);
        }

        .auth-switch .auth-container.sign-up-mode .left-panel {
          pointer-events: none;
        }

        .auth-switch .auth-container.sign-up-mode .right-panel {
          pointer-events: all;
        }

        .auth-switch .auth-container:before {
          content: "";
          position: absolute;
          height: 2000px;
          width: 2000px;
          top: -10%;
          right: 48%;
          transform: translateY(-50%);
          background: linear-gradient(-45deg, #667eea 0%, #764ba2 100%);
          transition: 1.8s ease-in-out;
          border-radius: 50%;
          z-index: 6;
        }

        .auth-switch .social-text {
          padding: 0.5rem 0;
          font-size: 0.9rem;
          color: #64748b;
        }

        .auth-switch .social-media {
          display: flex;
          justify-content: center;
          gap: 14px;
        }

        .auth-switch .social-icon {
          height: 42px;
          width: 42px;
          display: flex;
          justify-content: center;
          align-items: center;
          background: #fff;
          border: 1px solid #cbd5e1;
          border-radius: 50%;
          color: #667eea;
          transition: 0.3s;
          cursor: pointer;
        }

        .auth-switch .social-icon:hover {
          border-color: #764ba2;
          transform: translateY(-3px);
          box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
        }

        @media (max-width: 870px) {
          .auth-switch .auth-container {
            min-height: 860px;
            height: 100vh;
          }
          .auth-switch .signin-signup {
            width: 100%;
            top: 95%;
            transform: translate(-50%, -100%);
            transition: 1s 0.8s ease-in-out;
          }
          .auth-switch .signin-signup,
          .auth-switch .auth-container.sign-up-mode .signin-signup {
            left: 50%;
          }
          .auth-switch .panels-container {
            grid-template-columns: 1fr;
            grid-template-rows: 1fr 2fr 1fr;
          }
          .auth-switch .panel {
            flex-direction: row;
            justify-content: space-around;
            align-items: center;
            padding: 2rem 8%;
            grid-column: 1 / 2;
          }
          .auth-switch .right-panel {
            grid-row: 3 / 4;
          }
          .auth-switch .left-panel {
            grid-row: 1 / 2;
          }
          .auth-switch .panel .content {
            padding-right: 15%;
            transition: transform 0.9s ease-in-out;
            transition-delay: 0.8s;
          }
          .auth-switch .panel h3 {
            font-size: 1.2rem;
          }
          .auth-switch .panel p {
            font-size: 0.75rem;
            padding: 0.4rem 0;
          }
          .auth-switch .auth-btn.transparent {
            width: 120px;
            height: 36px;
            font-size: 0.75rem;
          }
          .auth-switch .auth-container:before {
            width: 1500px;
            height: 1500px;
            transform: translateX(-50%);
            left: 30%;
            bottom: 68%;
            right: initial;
            top: initial;
            transition: 2s ease-in-out;
          }
          .auth-switch .auth-container.sign-up-mode:before {
            transform: translate(-50%, 100%);
            bottom: 32%;
            right: initial;
          }
          .auth-switch .auth-container.sign-up-mode .left-panel .content {
            transform: translateY(-300px);
          }
          .auth-switch .auth-container.sign-up-mode .right-panel .content {
            transform: translateY(0px);
          }
          .auth-switch .right-panel .content {
            transform: translateY(300px);
          }
          .auth-switch .auth-container.sign-up-mode .signin-signup {
            top: 4%;
            transform: translate(-50%, 0);
          }
        }

        @media (max-width: 570px) {
          .auth-switch form {
            padding: 0 1.25rem;
          }
          .auth-switch .name-row {
            grid-template-columns: 1fr;
            gap: 0;
          }
          .auth-switch .panel .content {
            padding: 0.5rem 1rem;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .auth-switch *,
          .auth-switch *:before {
            transition: none !important;
          }
        }
      `}</style>

      <div className={isSignUp ? 'auth-container sign-up-mode' : 'auth-container'}>
        <div className="forms-container">
          <div className="signin-signup">
            <form
              className="sign-in-form"
              onSubmit={handleLeftFormSubmit}
              noValidate
              aria-hidden={isSignUp}
              inert={isSignUp}
            >
              <h2 className="title">{signInFormTitle}</h2>

              {!isSignUp && activeError && (
                <div className="feedback-banner feedback-error" role="alert">
                  {activeError}
                </div>
              )}

              {!isSignUp && activeSuccess && !activeError && (
                <div className="feedback-banner feedback-success" role="status" aria-live="polite">
                  {activeSuccess}
                </div>
              )}

              {recoveryStep === 'none' && (
                <>
                  <div className="input-field">
                    <span className="input-icon" aria-hidden="true">
                      <MailIcon />
                    </span>
                    <label htmlFor="signin-email" className="sr-only">
                      Email de connexion
                    </label>
                    <input
                      id="signin-email"
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="Email"
                      autoComplete="email"
                      required
                    />
                  </div>

                  <div className="input-field">
                    <span className="input-icon" aria-hidden="true">
                      <LockIcon />
                    </span>
                    <label htmlFor="signin-password" className="sr-only">
                      Mot de passe de connexion
                    </label>
                    <input
                      id="signin-password"
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Mot de passe"
                      autoComplete="current-password"
                      required
                    />
                  </div>

                  <button type="button" className="text-link-btn" onClick={openForgotFlow}>
                    Mot de passe oublié ?
                  </button>

                  <button type="submit" className="auth-btn" disabled={loading}>
                    {loading ? 'Connexion...' : 'Se connecter'}
                  </button>

                  <p className="social-text">Ou se connecter avec</p>
                  <div className="social-media">
                    <SocialIcons mode="connexion" />
                  </div>
                </>
              )}

              {recoveryStep === 'forgot' && (
                <>
                  <div className="input-field">
                    <span className="input-icon" aria-hidden="true">
                      <MailIcon />
                    </span>
                    <label htmlFor="forgot-email" className="sr-only">
                      Email de récupération
                    </label>
                    <input
                      id="forgot-email"
                      type="email"
                      value={recoveryEmail}
                      onChange={(e) => setRecoveryEmail(e.target.value)}
                      placeholder="Email de votre compte"
                      autoComplete="email"
                      required
                    />
                  </div>

                  <button type="submit" className="auth-btn" disabled={loading}>
                    {loading ? 'Envoi...' : 'Recevoir un jeton'}
                  </button>

                  <div className="recovery-actions">
                    <button
                      type="button"
                      className="text-link-btn"
                      onClick={() => {
                        setLocalError(null);
                        setLocalSuccess(null);
                        setRecoveryStep('reset');
                      }}
                    >
                      J&apos;ai déjà un jeton
                    </button>
                    <button type="button" className="text-link-btn" onClick={returnToLogin}>
                      Retour à la connexion
                    </button>
                  </div>
                </>
              )}

              {recoveryStep === 'reset' && (
                <>
                  <div className="input-field">
                    <span className="input-icon" aria-hidden="true">
                      <KeyIcon />
                    </span>
                    <label htmlFor="reset-token" className="sr-only">
                      Jeton de réinitialisation
                    </label>
                    <input
                      id="reset-token"
                      type="text"
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder="Jeton de réinitialisation"
                      autoComplete="one-time-code"
                      required
                    />
                  </div>

                  <div className="input-field">
                    <span className="input-icon" aria-hidden="true">
                      <LockIcon />
                    </span>
                    <label htmlFor="reset-password" className="sr-only">
                      Nouveau mot de passe
                    </label>
                    <input
                      id="reset-password"
                      type="password"
                      value={resetPasswordValue}
                      onChange={(e) => setResetPasswordValue(e.target.value)}
                      placeholder="Nouveau mot de passe (8 car. min.)"
                      autoComplete="new-password"
                      required
                    />
                  </div>

                  <button type="submit" className="auth-btn" disabled={loading}>
                    {loading ? 'Réinitialisation...' : 'Réinitialiser le mot de passe'}
                  </button>

                  <div className="recovery-actions">
                    <button type="button" className="text-link-btn" onClick={returnToLogin}>
                      Retour à la connexion
                    </button>
                  </div>
                </>
              )}
            </form>

            <form
              className="sign-up-form"
              onSubmit={handleSignUpSubmit}
              noValidate
              aria-hidden={!isSignUp}
              inert={!isSignUp}
            >
              <h2 className="title">Inscription</h2>

              {isSignUp && activeError && (
                <div className="feedback-banner feedback-error" role="alert">
                  {activeError}
                </div>
              )}

              {isSignUp && activeSuccess && !activeError && (
                <div className="feedback-banner feedback-success" role="status" aria-live="polite">
                  {activeSuccess}
                </div>
              )}

              <div className="name-row">
                <div className="input-field">
                  <span className="input-icon" aria-hidden="true">
                    <UserIcon />
                  </span>
                  <label htmlFor="signup-prenom" className="sr-only">
                    Prénom
                  </label>
                  <input
                    id="signup-prenom"
                    type="text"
                    value={prenom}
                    onChange={(e) => setPrenom(e.target.value)}
                    placeholder="Prénom"
                    autoComplete="given-name"
                    required
                  />
                </div>

                <div className="input-field">
                  <span className="input-icon" aria-hidden="true">
                    <UserIcon />
                  </span>
                  <label htmlFor="signup-nom" className="sr-only">
                    Nom
                  </label>
                  <input
                    id="signup-nom"
                    type="text"
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    placeholder="Nom"
                    autoComplete="family-name"
                    required
                  />
                </div>
              </div>

              <div className="input-field">
                <span className="input-icon" aria-hidden="true">
                  <MailIcon />
                </span>
                <label htmlFor="signup-email" className="sr-only">
                  Email d&apos;inscription
                </label>
                <input
                  id="signup-email"
                  type="email"
                  value={registerEmail}
                  onChange={(e) => setRegisterEmail(e.target.value)}
                  placeholder="Email"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="input-field">
                <span className="input-icon" aria-hidden="true">
                  <LockIcon />
                </span>
                <label htmlFor="signup-password" className="sr-only">
                  Mot de passe d&apos;inscription
                </label>
                <input
                  id="signup-password"
                  type="password"
                  value={registerPassword}
                  onChange={(e) => setRegisterPassword(e.target.value)}
                  placeholder="Mot de passe (8 car. min.)"
                  autoComplete="new-password"
                  required
                />
              </div>

              <div className="input-field">
                <span className="input-icon" aria-hidden="true">
                  <BadgeIcon />
                </span>
                <label htmlFor="signup-profil" className="sr-only">
                  Type de profil
                </label>
                <select
                  id="signup-profil"
                  value={typeProfil}
                  onChange={(e) =>
                    setTypeProfil(e.target.value as Exclude<TypeProfil, 'admin'>)
                  }
                >
                  <option value="usager">Usager</option>
                  <option value="chauffeur">Chauffeur</option>
                  <option value="partenaire">Partenaire</option>
                </select>
              </div>

              <div className="rgpd-field">
                <input
                  id="signup-rgpd"
                  type="checkbox"
                  checked={consentementRgpd}
                  onChange={(e) => setConsentementRgpd(e.target.checked)}
                  aria-label="J'accepte la politique de confidentialité (RGPD)"
                  required
                />
                <span>
                  <label htmlFor="signup-rgpd">J&apos;accepte la </label>
                  <button
                    type="button"
                    className="text-link-btn"
                    onClick={() => onOpenPrivacyPolicy?.()}
                  >
                    politique de confidentialité (RGPD)
                  </button>
                </span>
              </div>

              <button type="submit" className="auth-btn" disabled={loading}>
                {loading ? 'Inscription...' : "S'inscrire"}
              </button>

              <p className="social-text">Ou s&apos;inscrire avec</p>
              <div className="social-media">
                <SocialIcons mode="inscription" />
              </div>
            </form>
          </div>
        </div>

        <div className="panels-container">
          <div className="panel left-panel" aria-hidden={isSignUp} inert={isSignUp}>
            <div className="content">
              <h3>Nouveau ici ?</h3>
              <p>
                Rejoignez INGECO CONNECT et accédez à tous les services du territoire en quelques
                secondes.
              </p>
              <button
                type="button"
                className="auth-btn transparent"
                onClick={() => switchMode(true)}
              >
                Créer un compte
              </button>
            </div>
          </div>

          <div className="panel right-panel" aria-hidden={!isSignUp} inert={!isSignUp}>
            <div className="content">
              <h3>Déjà inscrit ?</h3>
              <p>Bon retour ! Connectez-vous pour retrouver votre espace personnel.</p>
              <button
                type="button"
                className="auth-btn transparent"
                onClick={() => switchMode(false)}
              >
                Se connecter
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MailIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function BadgeIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="18" height="14" x="3" y="5" rx="2" />
      <circle cx="9" cy="12" r="2" />
      <path d="M15 10h3" />
      <path d="M15 14h3" />
    </svg>
  );
}

function KeyIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="7.5" cy="15.5" r="5.5" />
      <path d="m21 2-9.6 9.6" />
      <path d="m15.5 7.5 3 3L22 7l-3-3" />
    </svg>
  );
}

function SocialIcons({ mode }: { mode: string }) {
  return (
    <>
      <button type="button" className="social-icon" aria-label={`${mode} avec Google`}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
      </button>
      <button type="button" className="social-icon" aria-label={`${mode} avec Facebook`}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="#1877F2"
          aria-hidden="true"
        >
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      </button>
      <button type="button" className="social-icon" aria-label={`${mode} avec X`}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="#1DA1F2"
          aria-hidden="true"
        >
          <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
        </svg>
      </button>
      <button type="button" className="social-icon" aria-label={`${mode} avec LinkedIn`}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="#0A66C2"
          aria-hidden="true"
        >
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      </button>
    </>
  );
}

export default AuthSwitch;
