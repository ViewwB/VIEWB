import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
    // Listen for command palette open event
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
    // Check if user is authenticated
    if (!authService.isAuthenticated()) {
      navigate('/signin');
      return;
    }

    // Load user and business data
    const currentUser = authService.getCurrentUser();
    const businessData = authService.getBusinessData();

    if (currentUser && businessData) {
      setUser(currentUser);
      setBusiness(businessData);

      // Generate dashboard configuration
      const config = generateDashboardConfig(
        businessData.type,
        currentUser.role,
        currentUser.permissions
      );
      setDashboardConfig(config);

      // Get business-specific modules
      const businessModules = getBusinessModules(businessData.type, currentUser.role);
      console.log('Available business modules:', businessModules);

      // Load business metrics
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
              {/* Command Palette Trigger */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCommandPaletteOpen(true)}
                className="hidden sm:flex items-center gap-2 text-gray-500 hover:text-gray-700 h-9"
              >
                <Search className="w-4 h-4" />
                <span className="text-xs sm:text-sm truncate">Search...</span>
              </Button>

              {/* Mobile search button */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCommandPaletteOpen(true)}
                className="sm:hidden h-10 w-10"
                aria-label="Search"
              >
                <Search className="w-4 h-4" />
              </Button>

              {/* Branch Switcher */}
              {canSwitchBranches && (
                <div className="hidden md:block">
                  <BranchSwitcher variant="header" />
                </div>
              )}

              {/* Notifications */}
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
            {/* Welcome Section */}
            <div className="mb-3 sm:mb-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-3">
                <div className="flex-1 min-w-0">
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 line-clamp-2 leading-tight">
                    Welcome back, {user.name}
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-600 mt-0.5 sm:mt-1 flex items-center gap-2 flex-wrap line-clamp-1">
                    <Calendar className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">
                      {new Date().toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5 truncate line-clamp-1">
                    Managing your {permissions.businessType.toLowerCase()} business
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-shrink-0 w-full sm:w-auto">
                  {/* Owner Analytics Button */}
                  {permissions.isOwner && (
                    <Link to={ROUTES.ownerAnalytics} className="flex-1 sm:flex-none">
                      <Button
                        variant="default"
                        size="default"
                        className="w-full sm:w-auto h-11 sm:h-12 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 px-4"
                      >
                        <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
                        <span className="truncate">Analytics</span>
                      </Button>
                    </Link>
                  )}

                  <div className="flex items-center gap-2 text-xs text-gray-500 justify-center sm:justify-start px-2 sm:px-3 py-1.5 sm:py-0 whitespace-nowrap">
                    <Clock className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate hidden sm:inline">Online now</span>
                  </div>
                </div>
              </div>
            </div>


            {/* Quick Stats Dashboard */}
            {permissions.hasPermission('view_basic_analytics') && (
              <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
                <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white border-0">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
                    <CardTitle className="text-xs sm:text-sm font-medium text-blue-100 line-clamp-1">Total Revenue</CardTitle>
                    <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-blue-200 flex-shrink-0" />
                  </CardHeader>
                  <CardContent className="p-3 sm:p-4 pt-0">
                    <div className="text-xl sm:text-2xl font-bold truncate overflow-wrap-anywhere">₹{metrics?.totalRevenue.toFixed(2) || '0.00'}</div>
                    <p className="text-xs text-blue-100 truncate mt-1 sm:mt-2 line-clamp-1">
                      {metrics?.monthlyGrowth ?
                        `${metrics.monthlyGrowth > 0 ? '+' : ''}${metrics.monthlyGrowth.toFixed(1)}% from last month` :
                        'Track your revenue growth'
                      }
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white border-0">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
                    <CardTitle className="text-xs sm:text-sm font-medium text-green-100 line-clamp-1">Active Orders</CardTitle>
                    <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-green-200 flex-shrink-0" />
                  </CardHeader>
                  <CardContent className="p-3 sm:p-4 pt-0">
                    <div className="text-xl sm:text-2xl font-bold truncate">0</div>
                    <p className="text-xs text-green-100 truncate mt-1 sm:mt-2 line-clamp-1">
                      No orders yet
                    </p>
                  </CardContent>
                </Card>

                {permissions.hasPermission('manage_team') ? (
                  <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white border-0">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
                      <CardTitle className="text-xs sm:text-sm font-medium text-purple-100 line-clamp-1">Team Members</CardTitle>
                      <Users className="h-4 w-4 sm:h-5 sm:w-5 text-purple-200 flex-shrink-0" />
                    </CardHeader>
                    <CardContent className="p-3 sm:p-4 pt-0">
                      <div className="text-xl sm:text-2xl font-bold truncate">{metrics?.teamMembers || 0}</div>
                      <p className="text-xs text-purple-100 truncate mt-1 sm:mt-2 line-clamp-1">
                        {metrics?.teamMembers ? 'Active team members' : 'No staff added yet'}
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white border-0">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
                      <CardTitle className="text-xs sm:text-sm font-medium text-purple-100 line-clamp-1">Customers</CardTitle>
                      <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-purple-200 flex-shrink-0" />
                    </CardHeader>
                    <CardContent className="p-3 sm:p-4 pt-0">
                      <div className="text-xl sm:text-2xl font-bold truncate">{metrics?.customerCount || 0}</div>
                      <p className="text-xs text-purple-100 truncate mt-1 sm:mt-2 line-clamp-1">
                        {metrics?.customerCount ? 'Total customers' : 'No customers yet'}
                      </p>
                    </CardContent>
                  </Card>
                )}

                {permissions.hasPermission('manage_team') ? (
                  <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white border-0">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
                      <CardTitle className="text-xs sm:text-sm font-medium text-orange-100 line-clamp-1">Active Tasks</CardTitle>
                      <UserCheck className="h-4 w-4 sm:h-5 sm:w-5 text-orange-200 flex-shrink-0" />
                    </CardHeader>
                    <CardContent className="p-3 sm:p-4 pt-0">
                      <div className="text-xl sm:text-2xl font-bold truncate">{metrics?.activeTasks || 0}</div>
                      <p className="text-xs text-orange-100 truncate mt-1 sm:mt-2 line-clamp-1">
                        {metrics?.activeTasks ? 'Pending completion' : 'No active tasks'}
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white border-0">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
                      <CardTitle className="text-xs sm:text-sm font-medium text-orange-100 line-clamp-1">Growth Rate</CardTitle>
                      <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-orange-200 flex-shrink-0" />
                    </CardHeader>
                    <CardContent className="p-3 sm:p-4 pt-0">
                      <div className="text-xl sm:text-2xl font-bold truncate">{metrics?.monthlyGrowth ? `${metrics.monthlyGrowth > 0 ? '+' : ''}${metrics.monthlyGrowth.toFixed(1)}%` : '0%'}</div>
                      <p className="text-xs text-orange-100 truncate mt-1 sm:mt-2 line-clamp-1">
                        {metrics?.monthlyGrowth ? 'Monthly growth rate' : 'Growth will appear here'}
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {/* Business-Specific Quick Actions */}
            <div className="mb-6 sm:mb-8 mt-8 sm:mt-10">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4 line-clamp-2">
                {getBusinessTypeConfig(business.type).name} Features
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {getBusinessModules(business.type, user.role)
                  .filter(m => m.id !== "sales-documents" && m.id !== "main-dashboard")
                  .slice(0, 4)
                  .map((module) => {
                  const IconComponent = getIconComponent(module.icon);
                  return (
                    <Link key={module.id} to={module.path}>
                      <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer group border-0 shadow-md aspect-square flex p-0">
                        <CardHeader className="p-3 sm:p-4 w-full">
                          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                            <div className={`w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-${getBusinessTypeConfig(business.type).primaryColor}-100 to-${getBusinessTypeConfig(business.type).primaryColor}-200 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0`}>
                              <IconComponent className={`w-5 h-5 sm:w-5 sm:h-5 text-${getBusinessTypeConfig(business.type).primaryColor}-600`} />
                            </div>
                            <div className="min-w-0">
                              <CardTitle className={`text-sm sm:text-base group-hover:text-${getBusinessTypeConfig(business.type).primaryColor}-600 transition-colors line-clamp-1`}>
                                {module.title}
                              </CardTitle>
                              <CardDescription className="text-xs sm:text-sm line-clamp-1">
                                {module.description}
                              </CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Manufacturer Production/Recipe Tabs (manufacturer only) */}
            {permissions.businessType === 'manufacturer' && (
              <div className="mb-6 sm:mb-8">
                <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4 line-clamp-2">Manufacturing</h2>
                <Tabs defaultValue="production" className="w-full">
                  <TabsList className="grid grid-cols-2 w-full gap-2">
                    <TabsTrigger value="production" className="h-9 sm:h-10 text-xs sm:text-sm">Production</TabsTrigger>
                    <TabsTrigger value="recipe" className="h-9 sm:h-10 text-xs sm:text-sm">Recipe</TabsTrigger>
                  </TabsList>
                  <TabsContent value="production">
                    <Card className="border-0 shadow-md">
                      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 p-3 sm:p-4">
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-sm sm:text-base line-clamp-1">Plan Production</CardTitle>
                          <CardDescription className="text-xs sm:text-sm line-clamp-1">Create production orders, assign staff, and estimate costs</CardDescription>
                        </div>
                        <Link to={ROUTES.manufacturerProduction} className="flex-shrink-0 w-full sm:w-auto">
                          <Button size="default" className="w-full sm:w-auto h-11 sm:h-12">Open Production</Button>
                        </Link>
                      </CardHeader>
                    </Card>
                  </TabsContent>
                  <TabsContent value="recipe">
                    <Card className="border-0 shadow-md">
                      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 p-3 sm:p-4">
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-sm sm:text-base line-clamp-1">Manage Recipes</CardTitle>
                          <CardDescription className="text-xs sm:text-sm line-clamp-1">Define material breakdowns and live unit costs</CardDescription>
                        </div>
                        <Link to={ROUTES.manufacturerRecipe} className="flex-shrink-0 w-full sm:w-auto">
                          <Button size="default" className="w-full sm:w-auto h-11 sm:h-12">Open Recipes</Button>
                        </Link>
                      </CardHeader>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>
            )}

            {/* Staff Management Quick Actions */}
            {(permissions.hasPermission('manage_team') || permissions.hasPermission('hrAndStaffAttendance')) && (
              <div className="mb-6 sm:mb-8 mt-8 sm:mt-10">
                <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4 line-clamp-2">Staff Management</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {permissions.hasPermission('manage_team') && (
                    <Link to={ROUTES.staff}>
                      <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer group border-0 shadow-md aspect-square flex p-0">
                        <CardHeader className="p-3 sm:p-4 w-full">
                          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-green-100 to-green-200 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                              <Users className="w-5 h-5 sm:w-5 sm:h-5 text-green-600" />
                            </div>
                            <div className="min-w-0">
                              <CardTitle className="text-sm sm:text-base group-hover:text-green-600 transition-colors line-clamp-1">
                                Staff Directory
                              </CardTitle>
                              <CardDescription className="text-xs sm:text-sm line-clamp-1">
                                Manage team members and roles
                              </CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                      </Card>
                    </Link>
                  )}

                  <Link to={ROUTES.staffAttendance}>
                    <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer group border-0 shadow-md aspect-square flex p-0">
                      <CardHeader className="p-3 sm:p-4 w-full">
                        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                            <Clock className="w-5 h-5 sm:w-5 sm:h-5 text-blue-600" />
                          </div>
                          <div className="min-w-0">
                            <CardTitle className="text-sm sm:text-base group-hover:text-blue-600 transition-colors line-clamp-1">
                              Attendance
                            </CardTitle>
                            <CardDescription className="text-xs sm:text-sm line-clamp-1">
                              Track check-ins and leave
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                    </Card>
                  </Link>

                  {permissions.hasPermission('performanceDashboard') && (
                    <Link to={ROUTES.staffLeaderboard}>
                      <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer group border-0 shadow-md aspect-square flex p-0">
                        <CardHeader className="p-3 sm:p-4 w-full">
                          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-yellow-100 to-yellow-200 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                              <Trophy className="w-5 h-5 sm:w-5 sm:h-5 text-yellow-600" />
                            </div>
                            <div className="min-w-0">
                              <CardTitle className="text-sm sm:text-base group-hover:text-yellow-600 transition-colors line-clamp-1">
                                Leaderboard
                              </CardTitle>
                              <CardDescription className="text-xs sm:text-sm line-clamp-1">
                                Performance rankings
                              </CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                      </Card>
                    </Link>
                  )}

                  <Link to={ROUTES.chat}>
                    <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer group border-0 shadow-md aspect-square flex p-0">
                      <CardHeader className="p-3 sm:p-4 w-full">
                        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-purple-100 to-purple-200 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                            <MessageCircle className="w-5 h-5 sm:w-5 sm:h-5 text-purple-600" />
                          </div>
                          <div className="min-w-0">
                            <CardTitle className="text-sm sm:text-base group-hover:text-purple-600 transition-colors line-clamp-1">
                              Team Chat
                            </CardTitle>
                            <CardDescription className="text-xs sm:text-sm line-clamp-1">
                              Internal communication
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                    </Card>
                  </Link>
                </div>
              </div>
            )}

            {/* Core Quick Actions */}
            {dashboardConfig && (
              <div className="mb-6 sm:mb-8 mt-8 sm:mt-10">
                <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4 line-clamp-2">Quick Actions</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {dashboardConfig.quickActions.map((module) => {
                    const IconComponent = getIconComponent(module.icon);
                    return (
                      <Link key={module.id} to={module.path}>
                        <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer group border-0 shadow-md aspect-square flex p-0">
                          <CardHeader className="p-3 sm:p-4 w-full">
                            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                                <IconComponent className="w-5 h-5 sm:w-5 sm:h-5 text-blue-600" />
                              </div>
                              <div className="min-w-0">
                                <CardTitle className="text-sm sm:text-base group-hover:text-blue-600 transition-colors line-clamp-1">
                                  {module.title}
                                </CardTitle>
                                <CardDescription className="text-xs sm:text-sm line-clamp-1">
                                  {module.description}
                                </CardDescription>
                              </div>
                            </div>
                          </CardHeader>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Recent Activity */}
            <Card className="shadow-md border-0">
              <CardHeader className="p-3 sm:p-4">
                <CardTitle className="flex items-center gap-2 line-clamp-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse flex-shrink-0"></div>
                  Recent Activity
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm line-clamp-1">
                  Latest updates and activities in your business
                </CardDescription>
              </CardHeader>
              <CardContent className="p-3 sm:p-4 pt-0">
                <div className="space-y-2 sm:space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-[12px] bg-blue-50 border border-blue-100">
                    <div className="w-9 h-9 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-gray-900 line-clamp-1">New order received</p>
                      <p className="text-xs text-gray-500 line-clamp-1">Recent order completed</p>
                    </div>
                    <div className="text-right flex-shrink-0 whitespace-nowrap">
                      <p className="text-xs text-gray-500">2 min ago</p>
                      <Badge variant="secondary" className="text-xs mt-0.5 inline-block">New</Badge>
                    </div>
                  </div>

                  {permissions.hasPermission('addEditDeleteProducts') && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-[12px] bg-green-50 border border-green-100">
                      <div className="w-9 h-9 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <Package className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-gray-900 line-clamp-1">Inventory updated</p>
                        <p className="text-xs text-gray-500 line-clamp-1">Products updated in inventory</p>
                      </div>
                      <div className="text-right flex-shrink-0 whitespace-nowrap">
                        <p className="text-xs text-gray-500">1 hour ago</p>
                        <Badge variant="outline" className="text-xs mt-0.5 inline-block">Inventory</Badge>
                      </div>
                    </div>
                  )}

                  {permissions.hasPermission('hrAndStaffAttendance') && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-[12px] bg-purple-50 border border-purple-100">
                      <div className="w-9 h-9 bg-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-gray-900 line-clamp-1">Team member joined</p>
                        <p className="text-xs text-gray-500 line-clamp-1">New team member added</p>
                      </div>
                      <div className="text-right flex-shrink-0 whitespace-nowrap">
                        <p className="text-xs text-gray-500">3 hours ago</p>
                        <Badge variant="outline" className="text-xs mt-0.5 inline-block">HR</Badge>
                      </div>
                    </div>
                  )}

                  {permissions.hasPermission('assignTasksOrRoutes') && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-[12px] bg-yellow-50 border border-yellow-100">
                      <div className="w-9 h-9 bg-yellow-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <UserCheck className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-gray-900 line-clamp-1">Task completed</p>
                        <p className="text-xs text-gray-500 line-clamp-1">Monthly report generated</p>
                      </div>
                      <div className="text-right flex-shrink-0 whitespace-nowrap">
                        <p className="text-xs text-gray-500">5 hours ago</p>
                        <Badge variant="outline" className="text-xs mt-0.5 inline-block">Tasks</Badge>
                      </div>
                    </div>
                  )}

                  {(permissions.hasPermission('financialReports') || permissions.userRole === 'sales_staff') && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-[12px] bg-indigo-50 border border-indigo-100">
                      <div className="w-9 h-9 bg-indigo-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-gray-900 line-clamp-1">Commission earned</p>
                        <p className="text-xs text-gray-500 line-clamp-1">Commission processed for sales team</p>
                      </div>
                      <div className="text-right flex-shrink-0 whitespace-nowrap">
                        <p className="text-xs text-gray-500">1 day ago</p>
                        <Badge variant="outline" className="text-xs mt-0.5 inline-block">Commission</Badge>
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
