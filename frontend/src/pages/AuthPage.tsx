import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ShieldCheck,
  Layers,
  ArrowRight,
  Lock,
  Mail,
  User as UserIcon,
  AlertCircle,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store';
import { clearAuthError, loginUser, registerUser } from '../store/authSlice';
import { Button, Card, CardContent, Input, Badge } from '../components/ui/primitives';

export const AuthPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { loading, error } = useAppSelector((s) => s.auth);

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('analyst@morphui.dev');
  const [password, setPassword] = useState('DemoPass123!');
  const [role, setRole] = useState<'analyst' | 'viewer'>('analyst');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'login') {
      const res = await dispatch(loginUser({ email, password }));
      if (loginUser.fulfilled.match(res)) {
        navigate('/');
      }
    } else {
      const res = await dispatch(registerUser({ name, email, password, role }));
      if (registerUser.fulfilled.match(res)) {
        navigate('/');
      }
    }
  };

  const quickFillDemo = async (demoEmail: string, demoPassword: string) => {
    setTab('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    dispatch(clearAuthError());
    const res = await dispatch(loginUser({ email: demoEmail, password: demoPassword }));
    if (loginUser.fulfilled.match(res)) {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
      {/* Left Enterprise Brand Panel */}
      <div className="lg:w-1/2 border-b lg:border-b-0 lg:border-r border-[#263C31] bg-gradient-to-br from-[#0A120E] via-[#122019] to-[#0D1813] p-8 lg:p-14 flex flex-col justify-between text-[#F4EFE6]">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#EA4C2B]/20 border border-[#EA4C2B]/45 flex items-center justify-center">
              <Layers className="h-5 w-5 text-[#FF7A5C]" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-[#F4EFE6]">MorphUI</span>
              <span className="ml-2 rounded bg-[#EA4C2B]/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FF7256] border border-[#EA4C2B]/35">
                WebMorph
              </span>
            </div>
          </div>

          <div className="mt-12 max-w-lg">
            <Badge variant="accent" className="mb-4">
              <Sparkles className="h-3 w-3 text-[#FF7256]" /> Intent-Driven Adaptive Workspace
            </Badge>
            <h1 className="text-3xl lg:text-4xl font-semibold tracking-tight leading-tight text-[#F7F3EA]">
              Your workspace, reshaped around your intent.
            </h1>
            <p className="mt-4 text-sm lg:text-base text-[#B8B3A6] leading-relaxed">
              MorphUI dynamically selects, prioritizes, reorders, and configures real fintech
              analytics components based on your natural-language objective, workflow stage, device
              viewport, and personal overrides.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-lg">
            {[
              {
                title: '5 Adaptive Modes',
                desc: 'Overview, Investigation, Comparison, Monitoring & Reporting layouts.',
              },
              {
                title: 'Validated Component Registry',
                desc: 'Strict Zod JSON schemas — zero arbitrary AI HTML or JS execution.',
              },
              {
                title: 'Explainable Transformations',
                desc: 'Inspect exactly why widgets were prioritized or deprioritized.',
              },
              {
                title: 'Simulated Fintech Telemetry',
                desc: '156 interconnected transactions, 36 customers & 5 payment gateways.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[#263C31] bg-[#15241C]/80 p-3.5"
              >
                <p className="text-xs font-semibold text-[#F4EFE6]">{item.title}</p>
                <p className="mt-1 text-xs text-[#B2ADA0] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 flex items-center gap-2 text-xs text-[#A39E92]">
          <ShieldCheck className="h-4 w-4 text-[#7BC49D]" />
          <span>Demo sandbox environment — all payment records and gateways are simulated.</span>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              {tab === 'login' ? 'Sign in to MorphUI' : 'Create your workspace account'}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {tab === 'login'
                ? 'Access your adaptive fintech operations console.'
                : 'Start with role-based permissions and saved layouts.'}
            </p>
          </div>

          <div className="grid grid-cols-2 rounded-lg bg-muted/60 p-1">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                dispatch(clearAuthError());
              }}
              className={`rounded-md py-1.5 text-sm font-medium transition-colors ${
                tab === 'login'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                dispatch(clearAuthError());
              }}
              className={`rounded-md py-1.5 text-sm font-medium transition-colors ${
                tab === 'register'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Register
            </button>
          </div>

          <Card>
            <CardContent className="pt-5">
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {tab === 'register' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-medium mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <UserIcon className="h-4 w-4 text-muted-foreground absolute left-3 top-2.5" />
                      <Input
                        id="auth-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Jordan Lee"
                        required
                        className="pl-9"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-medium mb-1.5">
                    Work Email
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-muted-foreground absolute left-3 top-2.5" />
                    <Input
                      id="auth-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="analyst@morphui.dev"
                      required
                      className="pl-9"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-password" className="block text-xs font-medium mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-muted-foreground absolute left-3 top-2.5" />
                    <Input
                      id="auth-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="pl-9"
                    />
                  </div>
                </div>

                {tab === 'register' && (
                  <div>
                    <label htmlFor="auth-role" className="block text-xs font-medium mb-1.5">
                      Workspace Role
                    </label>
                    <select
                      id="auth-role"
                      value={role}
                      onChange={(e) => setRole(e.target.value as 'analyst' | 'viewer')}
                      className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      <option value="analyst">Analyst (Full adaptive & layout save access)</option>
                      <option value="viewer">Viewer (Read-only & exploration)</option>
                    </select>
                  </div>
                )}

                <Button type="submit" className="w-full" size="lg" disabled={loading}>
                  {loading
                    ? 'Authenticating...'
                    : tab === 'login'
                      ? 'Sign In to Workspace'
                      : 'Create Account'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* One-click Demo Accounts */}
          <div className="rounded-xl border border-border/80 bg-card/60 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                Quick Demo Accounts
              </span>
              <Badge variant="outline">Pre-seeded</Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => quickFillDemo('analyst@morphui.dev', 'DemoPass123!')}
                className="rounded-lg border border-border bg-background/70 px-2.5 py-2 text-left hover:border-[#EA4C2B]/65 transition-colors"
              >
                <div className="text-xs font-semibold">Analyst</div>
                <div className="text-[11px] text-muted-foreground truncate">analyst@morphui.dev</div>
              </button>
              <button
                type="button"
                onClick={() => quickFillDemo('admin@morphui.dev', 'AdminPass123!')}
                className="rounded-lg border border-border bg-background/70 px-2.5 py-2 text-left hover:border-[#EA4C2B]/65 transition-colors"
              >
                <div className="text-xs font-semibold">Admin</div>
                <div className="text-[11px] text-muted-foreground truncate">admin@morphui.dev</div>
              </button>
              <button
                type="button"
                onClick={() => quickFillDemo('viewer@morphui.dev', 'ViewerPass123!')}
                className="rounded-lg border border-border bg-background/70 px-2.5 py-2 text-left hover:border-[#EA4C2B]/65 transition-colors"
              >
                <div className="text-xs font-semibold">Viewer</div>
                <div className="text-[11px] text-muted-foreground truncate">viewer@morphui.dev</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
