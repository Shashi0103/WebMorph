import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ArrowLeftRight,
  Users,
  BarChart3,
  FileText,
  History,
  Bookmark,
  Sliders,
  Settings,
  Layers,
  Bell,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Building2,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store';
import { logout, updatePreferencesThunk } from '../../store/authSlice';
import { Badge, SimulatedDataBadge } from '../ui/primitives';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, key: 'dashboard' },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight, key: 'transactions' },
  { to: '/customers', label: 'Customers', icon: Users, key: 'customers' },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, key: 'analytics' },
  { to: '/reports', label: 'Reports', icon: FileText, key: 'reports' },
  { to: '/history', label: 'Workflow History', icon: History, key: 'history' },
  { to: '/saved-layouts', label: 'Saved Layouts', icon: Bookmark, key: 'saved-layouts' },
  { to: '/preferences', label: 'Preferences', icon: Sliders, key: 'preferences' },
  { to: '/settings', label: 'Settings', icon: Settings, key: 'settings' },
];

const WORKSPACES = ['Global Payments Ops', 'EMEA Risk Desk', 'APAC Revenue Hub'];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppSelector((s) => s.auth.user);
  const { mode, navigationFocus, viewport } = useAppSelector((s) => s.workspace);
  const activity = useAppSelector((s) => s.analytics.activity);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [workspaceName, setWorkspaceName] = useState(WORKSPACES[0]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const currentTheme = user?.preferences?.theme || 'dark';

  const currentPage =
    NAV_ITEMS.find((n) => n.to === location.pathname)?.label || 'Workspace';

  const toggleTheme = async () => {
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('morphui_theme', nextTheme);
    await dispatch(updatePreferencesThunk({ theme: nextTheme }));
  };

  const handleSignOut = () => {
    dispatch(logout());
    navigate('/login');
  };

  const renderNavLinks = () => (
    <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto" aria-label="Primary navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isRecommended = navigationFocus === item.key && location.pathname === '/';
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#EA4C2B]/15 text-[#FF7A5C] border border-[#EA4C2B]/40'
                  : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground border border-transparent'
              }`
            }
          >
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {isRecommended && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#EA4C2B]"
                title="Prioritized by current adaptive mode"
              />
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-border/80 bg-card/50 shrink-0">
        <div className="p-4 border-b border-border/70">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-[#EA4C2B]/18 border border-[#EA4C2B]/45 flex items-center justify-center">
              <Layers className="h-4 w-4 text-[#FF7A5C]" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">MorphUI</div>
              <div className="text-[10px] text-muted-foreground leading-tight">
                Reshaped around your intent
              </div>
            </div>
          </div>

          <div className="mt-3">
            <label htmlFor="ws-switcher" className="sr-only">
              Switch workspace
            </label>
            <div className="relative flex items-center">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
              <select
                id="ws-switcher"
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                className="w-full h-8 rounded-lg border border-border bg-background/70 pl-8 pr-2 text-xs font-medium text-foreground"
              >
                {WORKSPACES.map((ws) => (
                  <option key={ws} value={ws}>
                    {ws}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {renderNavLinks()}

        <div className="p-3 border-t border-border/70 space-y-2">
          <div className="rounded-lg bg-muted/40 border border-border/60 p-2.5 text-[11px] text-muted-foreground">
            <div className="flex items-center justify-between font-medium text-foreground">
              <span>Viewport Profile</span>
              <span className="capitalize text-[#FF7A5C]">{viewport}</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span>Role</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-card border-r border-border flex flex-col h-full">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-primary" />
                <span className="font-bold">MorphUI</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNavLinks()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="sticky top-0 z-30 h-14 border-b border-border/80 bg-background/85 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 rounded-lg border border-border hover:bg-muted"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="hidden sm:inline truncate">{workspaceName}</span>
                <ChevronRight className="h-3 w-3 hidden sm:inline" />
                <span className="text-foreground font-medium truncate">{currentPage}</span>
              </div>
              <h1 className="text-sm sm:text-base font-semibold tracking-tight truncate">
                {currentPage}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SimulatedDataBadge />

            <Badge variant="accent" className="hidden sm:inline-flex capitalize">
              Mode: {mode}
            </Badge>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifs((v) => !v);
                  setShowProfile(false);
                }}
                aria-label="Notifications"
                className="relative h-8 w-8 rounded-lg border border-border/80 flex items-center justify-center hover:bg-muted/60"
              >
                <Bell className="h-4 w-4" />
                {activity.some((a) => a.severity === 'critical') && (
                  <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#EA4C2B]" />
                )}
              </button>

              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-card shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-border/60">
                    <span className="text-xs font-semibold">Recent Payment Alerts</span>
                    <SimulatedDataBadge />
                  </div>
                  <div className="mt-2 space-y-2 max-h-64 overflow-y-auto">
                    {activity.slice(0, 5).map((ev) => (
                      <div key={ev.id} className="text-xs border-b border-border/40 pb-1.5 last:border-0">
                        <div className="font-medium text-foreground">{ev.title}</div>
                        <div className="text-[11px] text-muted-foreground">{ev.detail}</div>
                      </div>
                    ))}
                    {activity.length === 0 && (
                      <div className="text-xs text-muted-foreground py-2">No recent alerts.</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${currentTheme === 'dark' ? 'light' : 'dark'} theme`}
              className="h-8 w-8 rounded-lg border border-border/80 flex items-center justify-center hover:bg-muted/60"
            >
              {currentTheme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowProfile((v) => !v);
                  setShowNotifs(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-border/80 px-2.5 py-1 hover:bg-muted/60"
              >
                <div className="h-6 w-6 rounded-full bg-[#EA4C2B]/20 border border-[#EA4C2B]/40 text-[#FF8468] flex items-center justify-center text-xs font-bold">
                  {user?.name?.slice(0, 1).toUpperCase() || 'M'}
                </div>
                <span className="hidden md:inline text-xs font-medium">{user?.name}</span>
              </button>

              {showProfile && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-card shadow-lg p-2 z-50 text-xs">
                  <div className="px-2 py-1.5 border-b border-border/60">
                    <div className="font-semibold text-foreground">{user?.name}</div>
                    <div className="text-[11px] text-muted-foreground truncate">{user?.email}</div>
                    <Badge variant="outline" className="mt-1 capitalize">
                      {user?.role}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfile(false);
                      navigate('/preferences');
                    }}
                    className="w-full text-left px-2 py-1.5 mt-1 rounded-md hover:bg-muted flex items-center gap-2"
                  >
                    <Sliders className="h-3.5 w-3.5" /> Preferences & Accessibility
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full text-left px-2 py-1.5 rounded-md hover:bg-destructive/15 text-destructive flex items-center gap-2"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Body */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto space-y-5">
          {children}
        </main>
      </div>
    </div>
  );
};
