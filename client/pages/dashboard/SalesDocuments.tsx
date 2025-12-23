import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import {
  Plus,
  Search,
  FileText,
  Download,
  Eye,
  Trash2,
  Calendar,
  DollarSign,
  Filter,
  SortAsc,
  SortDesc,
  MoreHorizontal,
  Clock,
  CheckCircle,
  AlertCircle,
  Shield
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import { useToast } from '@/hooks/use-toast';
import { invoiceService, Invoice, InvoiceData } from '@/lib/invoice-service';
import EmptyState from '@/components/EmptyState';
import { usePermissions } from '@/lib/permissions';

const SalesDocuments: React.FC = () => {
  const { toast } = useToast();
  const permissions = usePermissions();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [drafts, setDrafts] = useState<InvoiceData[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [sortField, setSortField] = useState<'date' | 'amount' | 'customer'>('date');
  const [isLoading, setIsLoading] = useState(true);
  const [kpiData, setKpiData] = useState({
    totalSales: 0,
    pendingAmount: 0,
    paidCount: 0,
    overdueCount: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    try {
      const invoiceList = invoiceService.getInvoices();
      setInvoices(invoiceList);
      setDrafts(invoiceService.getDrafts() || []);

      // Calculate KPI data with error handling
      try {
        setKpiData({
          totalSales: invoiceService.getTotalSales() || 0,
          pendingAmount: invoiceService.getTotalPendingAmount() || 0,
          paidCount: invoiceService.getPaidInvoicesCount() || 0,
          overdueCount: invoiceService.getOverdueInvoicesCount() || 0
        });
      } catch (kpiError) {
        console.error('Error calculating KPI data:', kpiError);
        setKpiData({
          totalSales: 0,
          pendingAmount: 0,
          paidCount: 0,
          overdueCount: 0
        });
      }
    } catch (error) {
      console.error('Error loading sales documents:', error);
      toast({
        title: "Error",
        description: "Failed to load sales documents",
        variant: "destructive"
      });
      setInvoices([]);
      setDrafts([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadInvoice = async (invoice: Invoice) => {
    try {
      await invoiceService.downloadInvoice(invoice);
      toast({
        title: "Success",
        description: "Invoice downloaded successfully",
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download invoice",
        variant: "destructive"
      });
    }
  };

  const handleDeleteInvoice = async (invoiceId: string) => {
    try {
      invoiceService.deleteInvoice(invoiceId);
      loadData();
      toast({
        title: "Success",
        description: "Invoice deleted successfully",
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete invoice",
        variant: "destructive"
      });
    }
  };

  const handleDeleteDraft = async (draftIndex: number) => {
    try {
      invoiceService.deleteDraft(draftIndex);
      loadData();
      toast({
        title: "Success",
        description: "Draft deleted successfully",
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete draft",
        variant: "destructive"
      });
    }
  };

  const filteredInvoices = invoices
    .filter(invoice => {
      const matchesSearch = 
        invoice.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        invoice.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        invoice.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      let comparison = 0;
      
      switch (sortField) {
        case 'date':
          comparison = new Date(a.invoiceDate).getTime() - new Date(b.invoiceDate).getTime();
          break;
        case 'amount':
          comparison = a.total - b.total;
          break;
        case 'customer':
          comparison = a.customerName.localeCompare(b.customerName);
          break;
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'overdue':
        return <AlertCircle className="w-4 h-4 text-red-600" />;
      default:
        return <Clock className="w-4 h-4 text-yellow-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const statusColors = {
      paid: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      overdue: 'bg-red-100 text-red-800'
    };

    return (
      <Badge className={statusColors[status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  if (!permissions.hasPermission('viewAddEditOrders')) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-8">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <Shield className="h-12 w-12 mx-auto mb-4 text-red-500" />
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Access Denied</h2>
            <p className="text-gray-600">
              You don't have permission to view sales documents.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded-lg w-1/4"></div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-32 bg-gray-200 rounded-2xl"></div>
              ))}
            </div>
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-24 bg-gray-200 rounded-2xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">

        {/* Back Navigation */}
        <div className="mb-6">
          <BackButton />
        </div>

        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 leading-tight mb-2">
                Sales &amp; Invoices
              </h1>
              <p className="text-sm sm:text-base text-gray-600">
                Manage invoices and track payment status
              </p>
            </div>

            <Button className="h-12 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 text-white rounded-xl px-6 flex items-center gap-2 flex-shrink-0 font-medium transition-all duration-200 transform hover:scale-105 active:scale-95">
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">New Invoice</span>
              <span className="sm:hidden">New</span>
            </Button>
          </div>
        </div>

        {/* KPI Strip - 2×2 on mobile, 4×1 on desktop */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
          <Card className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-green-700 mb-2 line-clamp-1">Total Sales</p>
                  <div className="text-2xl sm:text-3xl font-bold text-green-900 line-clamp-1">₹{kpiData.totalSales.toFixed(2)}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-green-200 flex items-center justify-center flex-shrink-0">
                  <DollarSign className="w-5 h-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-yellow-700 mb-2 line-clamp-1">Pending Amount</p>
                  <div className="text-2xl sm:text-3xl font-bold text-yellow-900 line-clamp-1">₹{kpiData.pendingAmount.toFixed(2)}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-yellow-200 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-5 h-5 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-blue-700 mb-2 line-clamp-1">Paid Invoices</p>
                  <div className="text-2xl sm:text-3xl font-bold text-blue-900">{kpiData.paidCount}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-200 flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-red-700 mb-2 line-clamp-1">Overdue</p>
                  <div className="text-2xl sm:text-3xl font-bold text-red-900">{kpiData.overdueCount}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-red-200 flex items-center justify-center flex-shrink-0">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="invoices" className="space-y-6">
          <TabsList className="grid w-full grid-cols-1 gap-2">
            <TabsTrigger value="invoices" className="font-medium">Invoices ({invoices.length})</TabsTrigger>
          </TabsList>

          {/* Invoices Tab */}
          <TabsContent value="invoices" className="space-y-6">
            {/* Filters and Search */}
            <Card className="rounded-2xl shadow-sm border-gray-200 bg-white">
              <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="Search invoices by customer, invoice number, or description..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 h-11 rounded-lg border-gray-300 text-sm"
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="h-11 rounded-lg border-gray-300 text-sm font-medium">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="overdue">Overdue</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={sortField} onValueChange={(value) => setSortField(value as any)}>
                      <SelectTrigger className="h-11 rounded-lg border-gray-300 text-sm font-medium">
                        <SelectValue placeholder="Sort by" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="date">Date</SelectItem>
                        <SelectItem value="amount">Amount</SelectItem>
                        <SelectItem value="customer">Customer</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-11 rounded-lg hover:bg-gray-100 active:bg-gray-200 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 transform hover:scale-105 active:scale-95"
                      onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                    >
                      {sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Invoices List */}
            {filteredInvoices.length === 0 ? (
              <Card className="rounded-2xl shadow-sm border-gray-200 bg-white">
                <CardContent className="p-12 sm:p-16 text-center">
                  <div className="bg-gray-50 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
                    <FileText className="w-12 h-12 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">No invoices found</h3>
                  <p className="text-gray-600 mb-6 max-w-md mx-auto text-sm">
                    {searchQuery || statusFilter !== 'all'
                      ? "No invoices match your current filters. Try adjusting your search criteria."
                      : "Start generating professional invoices for your sales. Create your first invoice to get started."
                    }
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredInvoices.map((invoice) => (
                  <Card key={invoice.id} className="rounded-2xl shadow-sm border-gray-200 hover:shadow-md transition-all bg-white">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-3">
                            {getStatusIcon(invoice.status)}
                            <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">
                              {invoice.invoiceNumber}
                            </h3>
                            {getStatusBadge(invoice.status)}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-xs sm:text-sm mb-3">
                            <div className="min-w-0">
                              <span className="font-semibold text-gray-600">Customer:</span>
                              <p className="text-gray-900 truncate">{invoice.customerName}</p>
                            </div>
                            <div className="min-w-0">
                              <span className="font-semibold text-gray-600">Date:</span>
                              <p className="text-gray-900">{new Date(invoice.invoiceDate).toLocaleDateString()}</p>
                            </div>
                            <div className="min-w-0">
                              <span className="font-semibold text-gray-600">Amount:</span>
                              <p className="text-gray-900 font-semibold">₹{invoice.total.toFixed(2)}</p>
                            </div>
                            <div className="min-w-0">
                              <span className="font-semibold text-gray-600">Balance:</span>
                              <p className={`font-semibold ${invoice.balance === 0 ? 'text-green-600' : 'text-red-600'}`}>
                                ₹{invoice.balance.toFixed(2)}
                              </p>
                            </div>
                          </div>
                          {invoice.description && (
                            <p className="text-xs sm:text-sm text-gray-600 line-clamp-2">{invoice.description}</p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 lg:flex-nowrap">
                          <Link to={`/dashboard/sales-documents/invoice/${invoice.id}`}>
                            <Button variant="outline" size="sm" className="h-10 rounded-lg font-medium hover:bg-blue-50 hover:border-blue-300 active:bg-blue-100 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 transform hover:scale-105 active:scale-95">
                              <Eye className="w-4 h-4 mr-2" />
                              <span className="hidden sm:inline">View</span>
                            </Button>
                          </Link>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadInvoice(invoice)}
                            className="h-10 rounded-lg font-medium hover:bg-green-50 hover:border-green-300 active:bg-green-100 focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all duration-200 transform hover:scale-105 active:scale-95"
                          >
                            <Download className="w-4 h-4 mr-2" />
                            <span className="hidden sm:inline">Download</span>
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50 hover:border-red-300 active:bg-red-100 h-10 rounded-lg font-medium focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-all duration-200 transform hover:scale-105 active:scale-95">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-2xl">
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Invoice</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete invoice {invoice.invoiceNumber}? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel className="rounded-lg hover:bg-gray-100 active:bg-gray-200 transition-all duration-200">Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteInvoice(invoice.id)}
                                  className="bg-red-600 hover:bg-red-700 active:bg-red-800 focus:ring-2 focus:ring-red-500 focus:ring-offset-2 rounded-lg transition-all duration-200 transform hover:scale-105 active:scale-95"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default SalesDocuments;
