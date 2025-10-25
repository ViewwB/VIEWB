import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  PieChart,
  LogOut,
  Menu,
  X,
  Crown,
  User,
  ChevronRight,
  TrendingUp,
  Calendar,
  Clock,
  Package,
  Users,
  UserCheck,
  Trophy,
  HelpCircle,
  MessageCircle,
  Search,
  Dot,
} from 'lucide-react';
import CommandPalette from '@/components/CommandPalette';
import { useGlobalShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { DashboardConfig } from '@shared/types';
import { DashboardShimmer } from '@/components/ui/shimmer';
import { usePermissions } from '@/lib/permissions';
import { generateDashboardConfig, getIconComponent, DASHBOARD_MODULES } from '@/lib/dashboard-config';
import { getBusinessModules, getBusinessTypeConfig } from '@/lib/business-modules';
import { authService, AuthUser, Business } from '@/lib/auth-service';
import { dataManager, BusinessMetrics } from '@/lib/data-manager';
import { useBranchContext } from '@/lib/use-branch-context';
import BranchSwitcher from '@/components/BranchSwitcher';
import NotificationsInbox from '@/components/NotificationsInbox';
import { planService } from '@/lib/plan-service';
import { PremiumBadge } from '@/components/PremiumGate';

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dashboardConfig, setDashboardConfig] = useState<DashboardConfig | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [metrics, setMetrics] = useState<BusinessMetrics | null>(null);

  const permissions = usePermissions();
  const { canSwitchBranches } = useBranchContext();
  const isPremium = planService.isPremiumUser();

  // Initialize global shortcuts
  useGlobalShortcuts();

  useEffect(() => {
    const handleOpenCommandPalette = () => setCommandPaletteOpen(true);
    const handleGlobalEscape = () => setCommandPaletteOpen(false);

    window.addEventListener('openCommandPalette', handleOpenCommandPalette);
    window.addEventListener('globalEscape', handleGlobalEscape);

    return () => {
      window.removeEventListener('openCommandPalette', handleOpenCommandPalette);
      window.removeEventListener('globalEscape', handleGlobalEscape);
    };
  }, []);

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      navigate('/signin');
      return;
    }

    const currentUser = authService.getCurrentUser();
    const businessData = authService.getBusinessData();

    if (currentUser && businessData) {
      setUser(currentUser);
      setBusiness(businessData);

      const config = generateDashboardConfig(
        businessData.type,
        currentUser.role,
        currentUser.permissions
      );
      setDashboardConfig(config);

      const businessModules = getBusinessModules(businessData.type, currentUser.role);
      console.log('Available business modules:', businessModules);

      const businessMetrics = dataManager.getBusinessMetrics();
      setMetrics(businessMetrics);
    } else {
      navigate('/signin');
      return;
    }

    setIsLoading(false);
  }, [navigate]);

  const handleLogout = async () => {
    await authService.logout();
    navigate('/');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto p-6">
          <DashboardShimmer />
        </div>
      </div>
    );
  }

  if (!user || !business || !dashboardConfig) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">
      {/* Header */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-50 safe-top h-14 flex items-center">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 w-full">
          <div className="flex justify-between items-center h-full max-w-full">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden h-10 w-10 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-primary/30 transition-all active:scale-[.99]"
                aria-label="Toggle sidebar"
              >
                {sidebarOpen ? <X className="w-4 h-4 sm:w-5 sm:h-5" /> : <Menu className="w-4 h-4 sm:w-5 sm:h-5" />}
              </button>

              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                  <PieChart className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </div>
                <span className="text-sm sm:text-base font-semibold text-gray-900 truncate max-w-[calc(100vw-140px)] sm:max-w-xs line-clamp-1">
                  {business.name}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCommandPaletteOpen(true)}
                className="hidden sm:flex items-center gap-2 text-gray-500 hover:text-gray-700 h-9"
              >
                <Search className="w-4 h-4" />
                <span className="text-xs sm:text-sm truncate">Search...</span>
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCommandPaletteOpen(true)}
                className="sm:hidden h-10 w-10"
                aria-label="Search"
              >
                <Search className="w-4 h-4" />
              </Button>

              {canSwitchBranches && (
                <div className="hidden md:block">
                  <BranchSwitcher variant="header" />
                </div>
              )}

              <div className="shrink-0"><NotificationsInbox /></div>

              <div className="hidden sm:flex items-center gap-2">
                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center flex-shrink-0">
                  {permissions.isOwner ? <Crown className="w-3 h-3 sm:w-4 sm:h-4 text-yellow-600" /> : <User className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600" />}
                </div>
                <div className="text-right min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">{user.name}</p>
                  <p className="text-xs text-gray-500 truncate">{permissions.userRole}</p>
                </div>
              </div>

              <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Logout" className="h-10 w-10">
                <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 transition-transform duration-300 ease-in-out lg:transition-none`}>
          <div className="h-full flex flex-col">
            <div className="p-3 sm:p-4 border-b">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="capitalize text-xs truncate">
                  {permissions.businessType}
                </Badge>
                <Badge variant={permissions.isOwner ? 'default' : 'secondary'} className="text-xs truncate">
                  {permissions.userRole}
                </Badge>
              </div>
            </div>
            
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {/* Business-specific modules */}
              <div className="mb-3">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1">
                  {getBusinessTypeConfig(business.type).name}
                </h3>
                {getBusinessModules(business.type, user.role).slice(0, 5).map((module) => {
                  const IconComponent = getIconComponent(module.icon);
                  return (
                    <Link
                      key={module.id}
                      to={module.path}
                      className="flex items-center gap-2 px-2 py-2 rounded-lg text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors group"
                    >
                      <IconComponent className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs sm:text-sm font-medium truncate">{module.title}</span>
                      <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    </Link>
                  );
                })}
              </div>

              {/* Staff Management Section */}
              {(permissions.hasPermission('manage_team') || permissions.hasPermission('hrAndStaffAttendance')) && (
                <div className="mb-3">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1">
                    Staff Management
                  </h3>

                  {permissions.hasPermission('manage_team') && (
                    <Link
                      to={ROUTES.staff}
                      className="flex items-center gap-2 px-2 py-2 rounded-lg text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors group"
                    >
                      <Users className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs sm:text-sm font-medium truncate">Staff Directory</span>
                      <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    </Link>
                  )}

                  {(permissions.hasPermission('financialReports') || permissions.userRole === 'sales_staff') && (
                    <Link
                      to={ROUTES.staffCommission}
                      className="flex items-center gap-2 px-2 py-2 rounded-lg text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors group"
                    >
                      <Package className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs sm:text-sm font-medium truncate">Sales Commission</span>
                      <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    </Link>
                  )}

                  <Link
                    to={ROUTES.staffAttendance}
                    className="flex items-center gap-2 px-2 py-2 rounded-lg text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors group"
                  >
                    <Clock className="w-4 h-4 flex-shrink-0" />
                    <span className="text-xs sm:text-sm font-medium truncate">Staff Attendance</span>
                    <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </Link>

                  {permissions.hasPermission('performanceDashboard') && (
                    <Link
                    to={isPremium ? ROUTES.staffLeaderboard : "#"}
                    onClick={(e) => { if (!isPremium) e.preventDefault(); }}
                    aria-disabled={!isPremium}
                    className={`flex items-center gap-2 px-2 py-2 rounded-lg transition-colors group ${!isPremium ? 'text-gray-400 cursor-not-allowed' : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'}`}
                  >
                    <Trophy className="w-4 h-4 flex-shrink-0" />
                    <span className="text-xs sm:text-sm font-medium truncate flex items-center gap-1">
                      Staff Leaderboard
                      {!isPremium && <Crown className="w-3 h-3 text-yellow-600 flex-shrink-0" aria-label="Premium" />}
                    </span>
                    <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </Link>
                  )}

                  <Link
                    to={isPremium ? ROUTES.tasksAssignment : "#"}
                    onClick={(e) => { if (!isPremium) e.preventDefault(); }}
                    aria-disabled={!isPremium}
                    className={`flex items-center gap-2 px-2 py-2 rounded-lg transition-colors group ${!isPremium ? 'text-gray-400 cursor-not-allowed' : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'}`}
                  >
                    <UserCheck className="w-4 h-4 flex-shrink-0" />
                    <span className="text-xs sm:text-sm font-medium truncate flex items-center gap-1">
                      Task Assignment
                      {!isPremium && <Crown className="w-3 h-3 text-yellow-600 flex-shrink-0" aria-label="Premium" />}
                    </span>
                    <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </Link>

                  <Link
                    to={isPremium ? ROUTES.staffSupport : "#"}
                    onClick={(e) => { if (!isPremium) e.preventDefault(); }}
                    aria-disabled={!isPremium}
                    className={`flex items-center gap-2 px-2 py-2 rounded-lg transition-colors group ${!isPremium ? 'text-gray-400 cursor-not-allowed' : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'}`}
                  >
                    <HelpCircle className="w-4 h-4 flex-shrink-0" />
                    <span className="text-xs sm:text-sm font-medium truncate flex items-center gap-1">
                      Support Tickets
                      {!isPremium && <Crown className="w-3 h-3 text-yellow-600 flex-shrink-0" aria-label="Premium" />}
                    </span>
                    <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </Link>

                  <Link
                    to={ROUTES.chat}
                    className="flex items-center gap-2 px-2 py-2 rounded-lg text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors group"
                  >
                    <MessageCircle className="w-4 h-4 flex-shrink-0" />
                    <span className="text-xs sm:text-sm font-medium truncate">Internal Chat</span>
                    <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </Link>

                  {permissions.hasPermission('performanceDashboard') && (
                    <Link
                      to={ROUTES.staffPerformance}
                      className="flex items-center gap-2 px-2 py-2 rounded-lg text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors group"
                    >
                      <TrendingUp className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs sm:text-sm font-medium truncate">Performance Reports</span>
                      <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    </Link>
                  )}
                </div>
              )}

              {/* Core modules */}
              {dashboardConfig && (
                <div>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1">
                    Core Features
                  </h3>
                  {dashboardConfig.primaryWidgets.map((module) => {
                    const IconComponent = getIconComponent(module.icon);
                    return (
                      <Link
                        key={module.id}
                        to={module.path}
                        className="flex items-center gap-2 px-2 py-2 rounded-lg text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors group"
                      >
                        <IconComponent className="w-4 h-4 flex-shrink-0" />
                        <span className="text-xs sm:text-sm font-medium truncate">{module.title}</span>
                        <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                      </Link>
                    );
                  })}
                  <Link
                    to={ROUTES.account}
                    className="flex items-center gap-2 px-2 py-2 rounded-lg text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors group"
                  >
                    <PieChart className="w-4 h-4 flex-shrink-0" />
                    <span className="text-xs sm:text-sm font-medium truncate">Account</span>
                    <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </Link>
                </div>
              )}
            </nav>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 lg:ml-0 safe-bottom">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
            
            {/* 1. HEADER SECTION */}
            <div className="mb-6 sm:mb-8">
              {/* Greeting & Date */}
              <div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 leading-tight mb-1">
                  Welcome back, {user.name}
                </h1>
                <div className="flex items-center gap-2 text-sm sm:text-base text-gray-600 mb-3">
                  <Calendar className="w-4 h-4 flex-shrink-0" />
                  <span>
                    {new Date().toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </span>
                </div>
              </div>

              {/* Quick Status Pill */}
              <div className="flex items-center gap-2 bg-gray-100 rounded-full px-4 py-2 w-fit">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs sm:text-sm text-gray-700 font-medium">Online now</span>
                </div>
                <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
                <span className="text-xs sm:text-sm text-gray-600 capitalize">{permissions.businessType} Mode</span>
              </div>
            </div>

            {/* 2. KPI OVERVIEW */}
            {permissions.hasPermission('view_basic_analytics') && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4 mb-6 sm:mb-8">
                {/* Total Revenue */}
                <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200">
                  <CardHeader className="pb-2 p-3 sm:p-4">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-xs sm:text-sm font-semibold text-gray-700">Total Revenue</CardTitle>
                      <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                        <TrendingUp className="w-4 h-4 text-blue-600" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 sm:p-4 pt-0">
                    <div className="text-2xl sm:text-3xl font-bold text-gray-900 truncate mb-1">₹{metrics?.totalRevenue.toFixed(2) || '0.00'}</div>
                    <p className="text-xs text-gray-600 line-clamp-1">
                      {metrics?.monthlyGrowth ?
                        `${metrics.monthlyGrowth > 0 ? '+' : ''}${metrics.monthlyGrowth.toFixed(1)}% from last month` :
                        'Track your revenue growth'
                      }
                    </p>
                  </CardContent>
                </Card>

                {/* Active Orders */}
                <Card className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200">
                  <CardHeader className="pb-2 p-3 sm:p-4">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-xs sm:text-sm font-semibold text-gray-700">Active Orders</CardTitle>
                      <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                        <Package className="w-4 h-4 text-green-600" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 sm:p-4 pt-0">
                    <div className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">0</div>
                    <p className="text-xs text-gray-600 line-clamp-1">No orders yet</p>
                  </CardContent>
                </Card>

                {/* Team/Customers */}
                {permissions.hasPermission('manage_team') ? (
                  <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200">
                    <CardHeader className="pb-2 p-3 sm:p-4">
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-xs sm:text-sm font-semibold text-gray-700">Team Members</CardTitle>
                        <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center">
                          <Users className="w-4 h-4 text-purple-600" />
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-3 sm:p-4 pt-0">
                      <div className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">{metrics?.teamMembers || 0}</div>
                      <p className="text-xs text-gray-600 line-clamp-1">{metrics?.teamMembers ? 'Active team members' : 'No staff added yet'}</p>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200">
                    <CardHeader className="pb-2 p-3 sm:p-4">
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-xs sm:text-sm font-semibold text-gray-700">Customers</CardTitle>
                        <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center">
                          <Users className="w-4 h-4 text-purple-600" />
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-3 sm:p-4 pt-0">
                      <div className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">{metrics?.customerCount || 0}</div>
                      <p className="text-xs text-gray-600 line-clamp-1">{metrics?.customerCount ? 'Total customers' : 'No customers yet'}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Tasks/Growth */}
                {permissions.hasPermission('manage_team') ? (
                  <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200">
                    <CardHeader className="pb-2 p-3 sm:p-4">
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-xs sm:text-sm font-semibold text-gray-700">Active Tasks</CardTitle>
                        <div className="w-8 h-8 bg-orange-500/20 rounded-lg flex items-center justify-center">
                          <UserCheck className="w-4 h-4 text-orange-600" />
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-3 sm:p-4 pt-0">
                      <div className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">{metrics?.activeTasks || 0}</div>
                      <p className="text-xs text-gray-600 line-clamp-1">{metrics?.activeTasks ? 'Pending completion' : 'No active tasks'}</p>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200">
                    <CardHeader className="pb-2 p-3 sm:p-4">
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-xs sm:text-sm font-semibold text-gray-700">Growth Rate</CardTitle>
                        <div className="w-8 h-8 bg-orange-500/20 rounded-lg flex items-center justify-center">
                          <TrendingUp className="w-4 h-4 text-orange-600" />
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-3 sm:p-4 pt-0">
                      <div className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">{metrics?.monthlyGrowth ? `${metrics.monthlyGrowth > 0 ? '+' : ''}${metrics.monthlyGrowth.toFixed(1)}%` : '0%'}</div>
                      <p className="text-xs text-gray-600 line-clamp-1">{metrics?.monthlyGrowth ? 'Monthly growth rate' : 'Growth will appear here'}</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {/* 3. ACTION BAR */}
            <div className="flex flex-wrap gap-3 mb-8 items-center">
              {permissions.isOwner && (
                <Link to={ROUTES.ownerAnalytics}>
                  <Button
                    variant="default"
                    className="h-12 px-6 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 rounded-full text-white font-medium"
                  >
                    <TrendingUp className="w-5 h-5 mr-2" />
                    Analytics
                  </Button>
                </Link>
              )}

              {permissions.businessType === 'manufacturer' && (
                <Link to={ROUTES.manufacturerProduction}>
                  <Button
                    variant="outline"
                    className="h-12 px-6 rounded-full font-medium"
                  >
                    <Package className="w-5 h-5 mr-2" />
                    Start Production
                  </Button>
                </Link>
              )}

              <Link to={ROUTES.newSale}>
                <Button
                  variant="outline"
                  className="h-12 px-6 rounded-full font-medium"
                >
                  <TrendingUp className="w-5 h-5 mr-2" />
                  Add Sale
                </Button>
              </Link>
            </div>

            {/* 4. FEATURE CARDS (Core Modules) */}
            <div className="mb-8">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4">Core Modules</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4">
                {getBusinessModules(business.type, user.role)
                  .filter(m => m.id !== "sales-documents" && m.id !== "main-dashboard")
                  .slice(0, 4)
                  .map((module) => {
                    const IconComponent = getIconComponent(module.icon);
                    return (
                      <Link key={module.id} to={module.path}>
                        <Card className="h-full hover:shadow-md transition-all duration-200 cursor-pointer group border-0 bg-white">
                          <CardHeader className="p-4 flex flex-col items-start h-full">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                              <IconComponent className="w-5 h-5 text-blue-600" />
                            </div>
                            <CardTitle className="text-sm font-semibold text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors">
                              {module.title}
                            </CardTitle>
                            <CardDescription className="text-xs text-gray-600 line-clamp-1 mt-1">
                              {module.description}
                            </CardDescription>
                          </CardHeader>
                        </Card>
                      </Link>
                    );
                  })}

                {permissions.hasPermission('manage_team') && (
                  <Link to={ROUTES.staff}>
                    <Card className="h-full hover:shadow-md transition-all duration-200 cursor-pointer group border-0 bg-white">
                      <CardHeader className="p-4 flex flex-col items-start h-full">
                        <div className="w-10 h-10 bg-gradient-to-br from-green-100 to-green-200 rounded-xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                          <Users className="w-5 h-5 text-green-600" />
                        </div>
                        <CardTitle className="text-sm font-semibold text-gray-900 line-clamp-2 group-hover:text-green-600 transition-colors">
                          Staff Directory
                        </CardTitle>
                        <CardDescription className="text-xs text-gray-600 line-clamp-1 mt-1">
                          Manage team members
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  </Link>
                )}

                <Link to={ROUTES.staffAttendance}>
                  <Card className="h-full hover:shadow-md transition-all duration-200 cursor-pointer group border-0 bg-white">
                    <CardHeader className="p-4 flex flex-col items-start h-full">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-200 rounded-xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <Clock className="w-5 h-5 text-blue-600" />
                      </div>
                      <CardTitle className="text-sm font-semibold text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors">
                        Attendance
                      </CardTitle>
                      <CardDescription className="text-xs text-gray-600 line-clamp-1 mt-1">
                        Track check-ins
                      </CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              </div>
            </div>

            {/* 5. QUICK ACTIONS (Horizontal Scrollable Strip) */}
            {dashboardConfig && dashboardConfig.quickActions.length > 0 && (
              <div className="mb-8">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
                <div className="overflow-x-auto pb-2">
                  <div className="flex gap-2 sm:gap-3 min-w-min">
                    {dashboardConfig.quickActions.map((module) => {
                      const IconComponent = getIconComponent(module.icon);
                      return (
                        <Link key={module.id} to={module.path}>
                          <div className="flex flex-col items-center gap-2 w-24 sm:w-28 p-3 rounded-xl bg-white border border-gray-200 hover:shadow-md transition-all duration-200 cursor-pointer group">
                            <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                              <IconComponent className="w-6 h-6 text-blue-600" />
                            </div>
                            <span className="text-xs font-medium text-gray-900 text-center line-clamp-2">
                              {module.title}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 6. RECENT ACTIVITY (Timeline Style) */}
            <Card className="shadow-sm border-0 bg-white">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <CardTitle className="text-lg font-bold text-gray-900">Recent Activity</CardTitle>
                </div>
                <CardDescription className="text-sm text-gray-600 mt-1">
                  Latest updates and activities in your business
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="space-y-0 border-l-2 border-gray-200 pl-6 ml-4 py-4 px-4 sm:px-6">
                  {/* New order */}
                  <div className="relative mb-6 pb-2">
                    <div className="absolute -left-9 top-1 w-5 h-5 bg-blue-500 border-4 border-white rounded-full shadow-md"></div>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-gray-900">New order received</p>
                          <p className="text-xs text-gray-600 mt-0.5">Recent order completed</p>
                        </div>
                        <div className="text-right flex-shrink-0 whitespace-nowrap">
                          <Badge variant="secondary" className="text-xs">New</Badge>
                          <p className="text-xs text-gray-500 mt-1">2 min ago</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Inventory */}
                  {permissions.hasPermission('addEditDeleteProducts') && (
                    <div className="relative mb-6 pb-2">
                      <div className="absolute -left-9 top-1 w-5 h-5 bg-green-500 border-4 border-white rounded-full shadow-md"></div>
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3 sm:p-4">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm text-gray-900">Inventory updated</p>
                            <p className="text-xs text-gray-600 mt-0.5">Products updated in inventory</p>
                          </div>
                          <div className="text-right flex-shrink-0 whitespace-nowrap">
                            <Badge variant="outline" className="text-xs">Inventory</Badge>
                            <p className="text-xs text-gray-500 mt-1">1h ago</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Team member */}
                  {permissions.hasPermission('hrAndStaffAttendance') && (
                    <div className="relative mb-6 pb-2">
                      <div className="absolute -left-9 top-1 w-5 h-5 bg-purple-500 border-4 border-white rounded-full shadow-md"></div>
                      <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 sm:p-4">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm text-gray-900">Team member joined</p>
                            <p className="text-xs text-gray-600 mt-0.5">New team member added</p>
                          </div>
                          <div className="text-right flex-shrink-0 whitespace-nowrap">
                            <Badge variant="outline" className="text-xs">HR</Badge>
                            <p className="text-xs text-gray-500 mt-1">3h ago</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Task */}
                  {permissions.hasPermission('assignTasksOrRoutes') && (
                    <div className="relative mb-6 pb-2">
                      <div className="absolute -left-9 top-1 w-5 h-5 bg-yellow-500 border-4 border-white rounded-full shadow-md"></div>
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 sm:p-4">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm text-gray-900">Task completed</p>
                            <p className="text-xs text-gray-600 mt-0.5">Monthly report generated</p>
                          </div>
                          <div className="text-right flex-shrink-0 whitespace-nowrap">
                            <Badge variant="outline" className="text-xs">Tasks</Badge>
                            <p className="text-xs text-gray-500 mt-1">5h ago</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Commission */}
                  {(permissions.hasPermission('financialReports') || permissions.userRole === 'sales_staff') && (
                    <div className="relative">
                      <div className="absolute -left-9 top-1 w-5 h-5 bg-indigo-500 border-4 border-white rounded-full shadow-md"></div>
                      <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 sm:p-4">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm text-gray-900">Commission earned</p>
                            <p className="text-xs text-gray-600 mt-0.5">Commission processed for sales team</p>
                          </div>
                          <div className="text-right flex-shrink-0 whitespace-nowrap">
                            <Badge variant="outline" className="text-xs">Commission</Badge>
                            <p className="text-xs text-gray-500 mt-1">1d ago</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Command Palette */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />
    </div>
  );
}
