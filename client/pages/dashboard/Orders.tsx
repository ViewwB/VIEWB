import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  ShoppingCart,
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Truck,
  Clock,
  CheckCircle,
  AlertCircle,
  Package,
  Calendar,
  ArrowRight
} from 'lucide-react';
import { usePermissions } from '@/lib/permissions';
import { dataManager } from '@/lib/data-manager';
import BackButton from '@/components/BackButton';

interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  items: number;
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  paymentStatus: 'pending' | 'paid' | 'failed';
  createdAt: string;
  updatedAt: string;
}

// Orders are now loaded from data manager - no mock data

export default function Orders() {
  const permissions = usePermissions();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    // Load orders from data manager
    const loadedOrders = dataManager.getAllOrders().map(o => ({
      id: o.id,
      orderNumber: o.orderNumber || `ORD-${o.id.slice(-6)}`,
      customerName: o.customerName,
      customerEmail: o.customerEmail || '',
      items: o.items?.length || 1,
      total: o.total,
      status: o.status,
      paymentStatus: o.paymentStatus || 'pending',
      createdAt: o.orderDate,
      updatedAt: o.updatedAt || o.orderDate
    }));
    setOrders(loadedOrders);
  }, []);
  
  if (!permissions.hasPermission('view_orders')) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Access Restricted</h3>
            <p className="text-gray-500">You don't have permission to view orders.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const canEdit = permissions.hasPermission('view_orders'); // All users with order view can edit order status
  
  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         order.customerEmail.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'all' || order.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  const statuses = ['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  
  const getStatusBadge = (status: Order['status']) => {
    const statusConfig = {
      pending: { variant: 'secondary' as const, icon: Clock, color: 'text-yellow-600' },
      processing: { variant: 'default' as const, icon: Package, color: 'text-blue-600' },
      shipped: { variant: 'default' as const, icon: Truck, color: 'text-purple-600' },
      delivered: { variant: 'default' as const, icon: CheckCircle, color: 'text-green-600' },
      cancelled: { variant: 'destructive' as const, icon: AlertCircle, color: 'text-red-600' }
    };
    
    const config = statusConfig[status];
    const Icon = config.icon;
    
    return (
      <Badge variant={config.variant} className="text-xs">
        <Icon className="w-3 h-3 mr-1" />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const getPaymentStatusBadge = (status: Order['paymentStatus']) => {
    const paymentConfig = {
      pending: { variant: 'secondary' as const, color: 'bg-yellow-100 text-yellow-800' },
      paid: { variant: 'default' as const, color: 'bg-green-100 text-green-800' },
      failed: { variant: 'destructive' as const, color: 'bg-red-100 text-red-800' }
    };
    
    const config = paymentConfig[status];
    
    return (
      <Badge variant={config.variant} className={`text-xs ${config.color}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="container-responsive pb-sticky">
      {/* Header Section */}
      <div className="mb-6 sm:mb-8">
        <BackButton className="mb-4" />
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">Orders & Transactions</h1>
            <p className="text-sm sm:text-base text-gray-600">
              Track and manage customer orders efficiently
            </p>
          </div>

          {canEdit && (
            <Button className="h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-6 flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>New Order</span>
            </Button>
          )}
        </div>
      </div>

      {/* Order Summary Cards - 2x2 on mobile, 4x1 on tablet/desktop */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 sm:mb-8">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 pt-4 px-4">
            <div className="flex-1">
              <CardTitle className="text-xs sm:text-sm font-medium text-blue-700 mb-1">Total Orders</CardTitle>
              <div className="text-lg sm:text-2xl font-bold text-blue-900 mb-1">{orders.length}</div>
              <p className="text-xs text-blue-600">This month</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-200 flex items-center justify-center flex-shrink-0">
              <ShoppingCart className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 pt-4 px-4">
            <div className="flex-1">
              <CardTitle className="text-xs sm:text-sm font-medium text-yellow-700 mb-1">Pending</CardTitle>
              <div className="text-lg sm:text-2xl font-bold text-yellow-900 mb-1">
                {orders.filter(o => o.status === 'pending').length}
              </div>
              <p className="text-xs text-yellow-600">Need attention</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-yellow-200 flex items-center justify-center flex-shrink-0">
              <Clock className="h-5 w-5 text-yellow-600" />
            </div>
          </CardHeader>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 pt-4 px-4">
            <div className="flex-1">
              <CardTitle className="text-xs sm:text-sm font-medium text-purple-700 mb-1">Processing</CardTitle>
              <div className="text-lg sm:text-2xl font-bold text-purple-900 mb-1">
                {orders.filter(o => o.status === 'processing').length}
              </div>
              <p className="text-xs text-purple-600">In progress</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-purple-200 flex items-center justify-center flex-shrink-0">
              <Package className="h-5 w-5 text-purple-600" />
            </div>
          </CardHeader>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 pt-4 px-4">
            <div className="flex-1">
              <CardTitle className="text-xs sm:text-sm font-medium text-green-700 mb-1">Revenue</CardTitle>
              <div className="text-lg sm:text-2xl font-bold text-green-900 mb-1">
                ₹{(orders.filter(o => o.paymentStatus === 'paid').reduce((acc, o) => acc + o.total, 0) / 1000).toFixed(0)}K
              </div>
              <p className="text-xs text-green-600">Paid orders</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-green-200 flex items-center justify-center flex-shrink-0">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
          </CardHeader>
        </Card>
      </div>

      {/* Search and Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search orders..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 h-10 rounded-lg"
          />
        </div>

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          {statuses.map(status => (
            <option key={status} value={status}>
              {status === 'all' ? 'All Status' : status.charAt(0).toUpperCase() + status.slice(1)}
            </option>
          ))}
        </select>

        <Button variant="outline" size="sm" className="h-10 rounded-lg">
          <Filter className="w-4 h-4 mr-2" />
          <span className="hidden sm:inline">More Filters</span>
        </Button>
      </div>

      {/* Orders List */}
      {filteredOrders.length > 0 ? (
        <div className="space-y-3 mb-6">
          {filteredOrders.map((order) => (
            <Card key={order.id} className="rounded-lg shadow-sm border-gray-200 hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="grid grid-cols-12 gap-4 items-center">
                  {/* Order Info - Left */}
                  <div className="col-span-12 sm:col-span-6">
                    <h4 className="font-semibold text-gray-900 text-sm sm:text-base truncate">
                      {order.orderNumber}
                    </h4>
                    <p className="text-xs sm:text-sm text-gray-600 truncate">
                      {order.customerName}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                      <Calendar className="w-3 h-3" />
                      {formatDate(order.createdAt)}
                    </div>
                  </div>

                  {/* Amount & Status - Middle */}
                  <div className="col-span-6 sm:col-span-3 flex flex-col items-end sm:items-center">
                    <div className="text-sm sm:text-base font-bold text-gray-900">
                      ₹{order.total.toLocaleString()}
                    </div>
                    <div className="flex gap-1.5 mt-1.5 flex-wrap justify-end sm:justify-center">
                      {getStatusBadge(order.status)}
                    </div>
                  </div>

                  {/* Actions - Right */}
                  <div className="col-span-6 sm:col-span-3 flex justify-end gap-1">
                    <Button variant="ghost" size="sm" className="h-8 px-2">
                      <Eye className="w-4 h-4" />
                    </Button>
                    {canEdit && (
                      <Button variant="ghost" size="sm" className="h-8 px-2">
                        <Edit className="w-4 h-4" />
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" className="h-8 px-2">
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="rounded-lg shadow-sm border-gray-200">
          <CardContent className="p-12 text-center">
            <ShoppingCart className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-1">No orders found</h3>
            <p className="text-sm text-gray-600 mb-6">
              {searchTerm || selectedStatus !== 'all'
                ? 'Try adjusting your search or filter criteria.'
                : 'Orders will appear here once customers start placing them.'
              }
            </p>
            {canEdit && (
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                Create Order
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
