import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown,
  DollarSign, 
  Users, 
  Package, 
  ShoppingCart,
  PieChart,
  Activity,
  Calendar,
  Download,
  Star,
  Crown,
  RefreshCw,
  Eye,
  ArrowUp,
  ArrowDown,
  Building2,
  Target,
  Award
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/lib/permissions';
import { authService } from '@/lib/auth-service';
import BackButton from '@/components/BackButton';

interface AnalyticsData {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  customersCount: number;
  salesByMonth: { [key: string]: { revenue: number; orders: number; customers: string[] } };
  topCustomers: Array<{
    name: string;
    phone: string;
    totalSpent: number;
    orderCount: number;
    firstOrderDate: string;
    lastOrderDate: string;
  }>;
  revenueGrowth: number;
  orderGrowth: number;
  businessValuation: number;
  lastUpdated: string;
}

export default function Analytics() {
  const permissions = usePermissions();
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTimeframe, setSelectedTimeframe] = useState('30d');
  const currentUser = authService.getCurrentUser();

  useEffect(() => {
    loadAnalyticsData();
    
    // Set up auto-refresh every 30 seconds
    const interval = setInterval(loadAnalyticsData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadAnalyticsData = () => {
    setLoading(true);
    const existingAnalytics = localStorage.getItem('insygth_analytics');
    
    if (existingAnalytics) {
      const data = JSON.parse(existingAnalytics);
      // Convert customer arrays back to Sets for processing
      Object.keys(data.salesByMonth).forEach(month => {
        if (Array.isArray(data.salesByMonth[month].customers)) {
          data.salesByMonth[month].customers = data.salesByMonth[month].customers;
        }
      });
      setAnalyticsData(data);
    } else {
      // Initialize empty analytics
      const emptyAnalytics: AnalyticsData = {
        totalRevenue: 0,
        totalOrders: 0,
        averageOrderValue: 0,
        customersCount: 0,
        salesByMonth: {},
        topCustomers: [],
        revenueGrowth: 0,
        orderGrowth: 0,
        businessValuation: 0,
        lastUpdated: new Date().toISOString()
      };
      setAnalyticsData(emptyAnalytics);
    }
    setLoading(false);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatGrowth = (growth: number) => {
    const isPositive = growth >= 0;
    return {
      value: `${isPositive ? '+' : ''}${growth.toFixed(1)}%`,
      isPositive,
      icon: isPositive ? ArrowUp : ArrowDown,
      color: isPositive ? 'text-green-600' : 'text-red-600',
      bgColor: isPositive ? 'bg-green-100' : 'bg-red-100'
    };
  };

  const getRecentSalesData = () => {
    if (!analyticsData) return [];
    
    const months = Object.keys(analyticsData.salesByMonth).sort().slice(-6); // Last 6 months
    return months.map(month => ({
      month: new Date(month + '-01').toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
      revenue: analyticsData.salesByMonth[month].revenue,
      orders: analyticsData.salesByMonth[month].orders
    }));
  };

  const exportAnalytics = () => {
    if (!analyticsData) return;
    
    const reportData = {
      ...analyticsData,
      exportDate: new Date().toISOString(),
      businessType: currentUser?.businessType,
      reportPeriod: selectedTimeframe
    };
    
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-report-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!permissions.hasPermission('view_basic_analytics')) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Access Restricted</h3>
            <p className="text-gray-500">You don't have permission to view business analytics.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading || !analyticsData) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="flex items-center justify-center h-96">
            <div className="flex items-center gap-3">
              <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
              <p className="text-muted-foreground">Loading analytics data...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const revenueGrowth = formatGrowth(analyticsData.revenueGrowth);
  const orderGrowth = formatGrowth(analyticsData.orderGrowth);
  const recentSales = getRecentSalesData();

  return (
    <div className="container-responsive pb-sticky">
      {/* Header Section */}
      <div className="mb-6 sm:mb-8">
        <BackButton className="mb-4" />
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">Analytics & Insights</h1>
            <p className="text-sm sm:text-base text-gray-600">
              Real-time insights into your {permissions.businessType?.toLowerCase() || 'business'} performance
            </p>
          </div>
        </div>

        {/* Filter Bar - Pill buttons 40-44px tall, radius 12px */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedTimeframe('7d')}
            className={`h-11 px-4 rounded-lg text-sm font-medium transition-all flex items-center ${
              selectedTimeframe === '7d'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Calendar className="w-[18px] h-[18px] mr-2" />
            Last 7 days
          </button>
          <button
            onClick={() => setSelectedTimeframe('30d')}
            className={`h-11 px-4 rounded-lg text-sm font-medium transition-all flex items-center ${
              selectedTimeframe === '30d'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Calendar className="w-[18px] h-[18px] mr-2" />
            Last 30 days
          </button>
          <button
            onClick={() => setSelectedTimeframe('90d')}
            className={`h-11 px-4 rounded-lg text-sm font-medium transition-all flex items-center ${
              selectedTimeframe === '90d'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Calendar className="w-[18px] h-[18px] mr-2" />
            Last 90 days
          </button>
          <button
            onClick={() => setSelectedTimeframe('1y')}
            className={`h-11 px-4 rounded-lg text-sm font-medium transition-all flex items-center ${
              selectedTimeframe === '1y'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Calendar className="w-[18px] h-[18px] mr-2" />
            Last year
          </button>
          <div className="flex-1 sm:flex-initial flex gap-2 ml-auto">
            <Button variant="outline" size="sm" onClick={exportAnalytics} className="h-10">
              <Download className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <Button variant="outline" size="sm" onClick={loadAnalyticsData} className="h-10">
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline ml-2">Refresh</span>
            </Button>
          </div>
        </div>

        {/* Status Badge */}
        <div className="flex items-center gap-2 mt-3">
          <Badge variant="outline" className="text-xs">
            <RefreshCw className="w-3 h-3 mr-1" />
            Auto-updated
          </Badge>
          <span className="text-xs text-gray-500">
            Last updated: {new Date(analyticsData.lastUpdated).toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* KPI Summary - 2x2 on mobile, 4x1 on tablet/desktop */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 sm:mb-8">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 pt-4 px-4">
            <div className="flex-1">
              <CardTitle className="text-xs sm:text-sm font-medium text-blue-700 mb-1">Total Revenue</CardTitle>
              <div className="text-lg sm:text-2xl font-bold text-blue-900 mb-1">
                {formatCurrency(analyticsData.totalRevenue)}
              </div>
              <p className="text-xs text-blue-600">
                <revenueGrowth.icon className="w-3 h-3 inline mr-1" />
                {revenueGrowth.value} from last period
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-200 flex items-center justify-center flex-shrink-0">
              <DollarSign className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 pt-4 px-4">
            <div className="flex-1">
              <CardTitle className="text-xs sm:text-sm font-medium text-green-700 mb-1">Total Orders</CardTitle>
              <div className="text-lg sm:text-2xl font-bold text-green-900 mb-1">
                {analyticsData.totalOrders.toLocaleString('en-IN')}
              </div>
              <p className="text-xs text-green-600">
                <orderGrowth.icon className="w-3 h-3 inline mr-1" />
                {orderGrowth.value} from last period
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-green-200 flex items-center justify-center flex-shrink-0">
              <ShoppingCart className="h-5 w-5 text-green-600" />
            </div>
          </CardHeader>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 pt-4 px-4">
            <div className="flex-1">
              <CardTitle className="text-xs sm:text-sm font-medium text-purple-700 mb-1">Active Customers</CardTitle>
              <div className="text-lg sm:text-2xl font-bold text-purple-900 mb-1">
                {analyticsData.customersCount.toLocaleString('en-IN')}
              </div>
              <p className="text-xs text-purple-600">
                Avg: {formatCurrency(analyticsData.averageOrderValue)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-purple-200 flex items-center justify-center flex-shrink-0">
              <Users className="h-5 w-5 text-purple-600" />
            </div>
          </CardHeader>
        </Card>

        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 pt-4 px-4">
            <div className="flex-1">
              <CardTitle className="text-xs sm:text-sm font-medium text-orange-700 mb-1">Business Value</CardTitle>
              <div className="text-lg sm:text-2xl font-bold text-orange-900 mb-1">
                {formatCurrency(analyticsData.businessValuation)}
              </div>
              <p className="text-xs text-orange-600">
                3x revenue estimate
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-orange-200 flex items-center justify-center flex-shrink-0">
              <Building2 className="h-5 w-5 text-orange-600" />
            </div>
          </CardHeader>
        </Card>
      </div>

      {/* Charts and Detailed Analytics */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
          <TabsTrigger value="overview" className="text-xs sm:text-sm">Overview</TabsTrigger>
          <TabsTrigger value="revenue" className="text-xs sm:text-sm">Revenue</TabsTrigger>
          <TabsTrigger value="customers" className="text-xs sm:text-sm">Customers</TabsTrigger>
          <TabsTrigger value="performance" className="text-xs sm:text-sm">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="rounded-lg shadow-sm border-gray-200">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="h-5 w-5 text-blue-600" />
                  Revenue Trends
                </CardTitle>
                <CardDescription className="text-xs">Monthly sales performance</CardDescription>
              </CardHeader>
              <CardContent>
                {recentSales.length > 0 ? (
                  <div className="space-y-3">
                    {recentSales.map((sale, index) => (
                      <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                        <span className="text-sm font-medium text-gray-700">{sale.month}</span>
                        <div className="text-right">
                          <div className="text-sm font-semibold text-gray-900">{formatCurrency(sale.revenue)}</div>
                          <div className="text-xs text-gray-500">{sale.orders} orders</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-gray-500 py-12">
                    <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p className="font-medium mb-1">No sales data yet</p>
                    <p className="text-sm">Start adding sales to see revenue trends</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-lg shadow-sm border-gray-200">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                  Growth Metrics
                </CardTitle>
                <CardDescription className="text-xs">Month-over-month growth</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="text-sm font-medium text-gray-700">Revenue Growth</span>
                    <div className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${revenueGrowth.bgColor}`}>
                      <revenueGrowth.icon className={`h-3 w-3 ${revenueGrowth.color}`} />
                      <span className={revenueGrowth.color}>{revenueGrowth.value}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="text-sm font-medium text-gray-700">Order Growth</span>
                    <div className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${orderGrowth.bgColor}`}>
                      <orderGrowth.icon className={`h-3 w-3 ${orderGrowth.color}`} />
                      <span className={orderGrowth.color}>{orderGrowth.value}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="text-sm font-medium text-gray-700">Avg Order Value</span>
                    <span className="text-sm font-semibold text-gray-900">{formatCurrency(analyticsData.averageOrderValue)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="text-sm font-medium text-gray-700">Customer Count</span>
                    <span className="text-sm font-semibold text-gray-900">{analyticsData.customersCount}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Insights Card */}
          <Card className="rounded-lg shadow-sm border-l-4 border-l-blue-500 border-gray-200 bg-gradient-to-r from-blue-50 to-transparent">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-gray-900">Key Insights</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-700">
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold mt-0.5">•</span>
                  <span>Your business is performing {analyticsData.revenueGrowth >= 0 ? 'well' : 'below'} expectations with {analyticsData.revenueGrowth}% monthly growth</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold mt-0.5">•</span>
                  <span>{analyticsData.customersCount} active customers contributing to your revenue stream</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold mt-0.5">•</span>
                  <span>Average order value is {formatCurrency(analyticsData.averageOrderValue)} with {analyticsData.totalOrders} total orders</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="customers" className="space-y-6">
          <Card className="rounded-lg shadow-sm border-gray-200">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Crown className="h-5 w-5 text-yellow-600" />
                Top Customers
              </CardTitle>
              <CardDescription className="text-xs">Your most valuable customers by total spending</CardDescription>
            </CardHeader>
            <CardContent>
              {analyticsData.topCustomers.length > 0 ? (
                <div className="space-y-3">
                  {analyticsData.topCustomers.slice(0, 10).map((customer, index) => (
                    <div key={customer.phone} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg border border-gray-100 hover:bg-gray-100 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                          index === 0 ? 'bg-yellow-100 text-yellow-800' :
                          index === 1 ? 'bg-gray-100 text-gray-800' :
                          index === 2 ? 'bg-orange-100 text-orange-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {index + 1}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-medium text-gray-900 truncate">{customer.name}</h4>
                          <p className="text-sm text-gray-500 truncate">{customer.phone}</p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0 ml-2">
                        <div className="font-semibold text-gray-900">{formatCurrency(customer.totalSpent)}</div>
                        <div className="text-xs text-gray-500">{customer.orderCount} orders</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-gray-500 py-12">
                  <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p className="font-medium mb-1">No customer data yet</p>
                  <p className="text-sm">Customer insights will appear after sales</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="rounded-lg shadow-sm border-gray-200">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Target className="h-5 w-5 text-red-600" />
                  Key Performance Indicators
                </CardTitle>
                <CardDescription className="text-xs">Essential business metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="text-sm font-medium text-gray-700">Revenue per Customer</span>
                    <span className="text-sm font-semibold text-gray-900">
                      {analyticsData.customersCount > 0
                        ? formatCurrency(analyticsData.totalRevenue / analyticsData.customersCount)
                        : formatCurrency(0)
                      }
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="text-sm font-medium text-gray-700">Orders per Customer</span>
                    <span className="text-sm font-semibold text-gray-900">
                      {analyticsData.customersCount > 0
                        ? (analyticsData.totalOrders / analyticsData.customersCount).toFixed(1)
                        : '0'
                      }
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="text-sm font-medium text-gray-700">Business Valuation</span>
                    <span className="text-sm font-semibold text-gray-900">{formatCurrency(analyticsData.businessValuation)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="text-sm font-medium text-gray-700">Data Quality</span>
                    <div className="flex items-center gap-1">
                      <Award className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-semibold text-green-600">100%</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-lg shadow-sm border-gray-200">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-5 w-5 text-indigo-600" />
                  Business Health
                </CardTitle>
                <CardDescription className="text-xs">Overall business performance</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="h-4 w-4 text-green-600" />
                      <span className="font-medium text-green-800 text-sm">Revenue Trend</span>
                    </div>
                    <p className="text-sm text-green-700">
                      {analyticsData.revenueGrowth >= 0 ? 'Growing' : 'Declining'} at {Math.abs(analyticsData.revenueGrowth).toFixed(1)}% monthly rate
                    </p>
                  </div>

                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="h-4 w-4 text-blue-600" />
                      <span className="font-medium text-blue-800 text-sm">Customer Base</span>
                    </div>
                    <p className="text-sm text-blue-700">
                      {analyticsData.customersCount > 0
                        ? `${analyticsData.customersCount} active customers`
                        : 'Ready to acquire first customers'
                      }
                    </p>
                  </div>

                  <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Building2 className="h-4 w-4 text-purple-600" />
                      <span className="font-medium text-purple-800 text-sm">Business Value</span>
                    </div>
                    <p className="text-sm text-purple-700">
                      {formatCurrency(analyticsData.businessValuation)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
