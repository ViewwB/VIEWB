import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Package,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
  BarChart3,
  AlertTriangle,
  CheckCircle,
  Archive,
  TrendingDown,
  Calendar,
  Warehouse,
  Settings,
  MoreHorizontal,
  Download,
  Upload,
  Loader2,
  RefreshCw,
  StickyNote,
  Clock,
  Star,
  X,
  Check,
  Undo2,
  FileText,
  Tag
} from 'lucide-react';
import { usePermissions } from '@/lib/permissions';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/lib/routes';
import { dataManager } from '@/lib/data-manager';
import { inventoryService } from '@/lib/inventory-service';
import { formatCurrency } from '@/lib/business-data';
import BackButton from '@/components/BackButton';
import { useEnhancedToast } from '@/components/EnhancedToast';
import { usePageShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { useBulkSelection } from '@/hooks/use-bulk-selection';
import { SmartImportButton } from '@/components/import/SmartImportButton';
import SmartImportModal from '@/components/import/SmartImportModal';
import AddProductForm from '@/components/forms/AddProductForm';
import AddRawMaterialForm from '@/components/forms/AddRawMaterialForm';
import { rawMaterialRepository } from '@/services/indexeddb/repositories/rawMaterialRepository';
import type { RawMaterial } from '@/lib/validators/rawMaterial';
import { Link } from 'react-router-dom';
import BarcodeScanner from '@/components/BarcodeScanner';
import QuickAddProductModal from '@/components/QuickAddProductModal';

interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  stock: number;
  minStock: number;
  status: 'active' | 'inactive' | 'out_of_stock';
  lastUpdated: string;
  tags?: string[];
  notes?: string;
  starred?: boolean;
}

interface BulkAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  action: (items: Product[]) => void;
  requiresConfirm?: boolean;
  variant?: 'default' | 'destructive';
}

interface Filter {
  id: string;
  label: string;
  value: any;
  type: 'select' | 'range' | 'boolean';
  options?: { label: string; value: any }[];
}

const sampleProducts: Product[] = [];

export default function InventoryEnhanced() {
  const permissions = usePermissions();
  const enhancedToast = useEnhancedToast();
  
  // State management
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [isLoading, setIsLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTab, setSelectedTab] = useState('all');
  const [recentItems, setRecentItems] = useState<string[]>([]);
  const [undoStack, setUndoStack] = useState<{ action: string; data: any }[]>([]);
  const [autoSaving, setAutoSaving] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; product: Product } | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importSource, setImportSource] = useState<'image'|'file'>('file');
  const [headerSticky, setHeaderSticky] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [addTab, setAddTab] = useState<'finished'|'raw'>(() => (sessionStorage.getItem('inventory_add_tab') as 'finished'|'raw') || 'finished');
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);

  // Scanner and quick add
  const [scannerOpen, setScannerOpen] = useState(false);
  const [pendingBarcode, setPendingBarcode] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [pendingUpdates, setPendingUpdates] = useState<{ id: string; name: string; qty: number }[]>([]);

  // Enhanced state
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);
  const [expiryAlerts, setExpiryAlerts] = useState<any[]>([]);
  const [quickFilters, setQuickFilters] = useState({
    starred: false,
    lowStock: false,
    outOfStock: false,
    recentlyUpdated: false
  });

  // Advanced filters state
  const [advancedFilters, setAdvancedFilters] = useState({
    priceRange: { min: 0, max: 10000 },
    stockRange: { min: 0, max: 1000 },
    dateRange: { start: '', end: '' },
    tags: [] as string[]
  });

  // Initialize keyboard shortcuts
  usePageShortcuts('inventory');

  // Filtered and sorted products
  const filteredProducts = useMemo(() => {
    let filtered = products.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           product.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
      const matchesStatus = selectedStatus === 'all' || product.status === selectedStatus;
      
      // Quick filters
      const matchesStarred = !quickFilters.starred || product.starred;
      const matchesLowStock = !quickFilters.lowStock || product.stock <= product.minStock;
      const matchesOutOfStock = !quickFilters.outOfStock || product.stock === 0;
      const matchesRecentlyUpdated = !quickFilters.recentlyUpdated || 
        new Date(product.lastUpdated) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      // Advanced filters
      const matchesPriceRange = product.price >= advancedFilters.priceRange.min && 
                               product.price <= advancedFilters.priceRange.max;
      const matchesStockRange = product.stock >= advancedFilters.stockRange.min && 
                               product.stock <= advancedFilters.stockRange.max;
      
      return matchesSearch && matchesCategory && matchesStatus && matchesStarred && 
             matchesLowStock && matchesOutOfStock && matchesRecentlyUpdated && 
             matchesPriceRange && matchesStockRange;
    });

    // Sort by starred first, then by name
    return filtered.sort((a, b) => {
      if (a.starred && !b.starred) return -1;
      if (!a.starred && b.starred) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [products, searchTerm, selectedCategory, selectedStatus, quickFilters, advancedFilters]);

  // Bulk selection callback (memoized to prevent unnecessary re-renders)
  const handleSelectionChange = useCallback((selectedIds: string[], selectedItems: any[]) => {
    console.log('Selection changed:', selectedIds, selectedItems);
  }, []);

  // Bulk selection
  const bulkSelection = useBulkSelection({
    items: filteredProducts,
    getItemId: (item) => item.id,
    onSelectionChange: handleSelectionChange
  });

  useEffect(() => {
    // Load data from inventory service (only once on mount)
    setLowStockProducts(inventoryService.getLowStockProducts());
    setExpiryAlerts(inventoryService.getExpiryAlerts(false));

    // Load products from data manager
    try {
      const loaded = dataManager.getAllProducts().map(p => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        category: p.category,
        price: p.price,
        stock: p.stock,
        minStock: p.lowStockThreshold || 10,
        status: p.isActive ? (p.stock > 0 ? 'active' as const : 'out_of_stock' as const) : 'inactive' as const,
        lastUpdated: new Date().toISOString()
      }));
      setProducts(loaded);
    } catch {
      setProducts([]);
    }

    // Load recent items (only once on mount)
    const stored = localStorage.getItem('recent_inventory_items');
    if (stored) {
      setRecentItems(JSON.parse(stored));
    }

    // Load raw materials from IndexedDB
    rawMaterialRepository.getAll().then(setRawMaterials).catch(() => setRawMaterials([]));
  }, []); // Run only once on mount

  const navigate = useNavigate();

  useEffect(() => {
    // Setup event listeners for custom events
    const handleAddNewProduct = () => {
      navigate(ROUTES.products);
    };

    const handleSelectAll = () => {
      bulkSelection.toggleAll();
    };

    const handleScroll = () => {
      const scrolled = window.scrollY > 100;
      setHeaderSticky(scrolled);
    };

    window.addEventListener('addNewProduct', handleAddNewProduct);
    window.addEventListener('selectAll', handleSelectAll);
    window.addEventListener('scroll', handleScroll);

    return () => {
      window.removeEventListener('addNewProduct', handleAddNewProduct);
      window.removeEventListener('selectAll', handleSelectAll);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []); // Run only once on mount, don't include bulkSelection as dependency

  // Categories and statistics
  const categories = Array.from(new Set(products.map(p => p.category)));
  const lowStockCount = products.filter(p => p.stock <= p.minStock).length;
  const outOfStockCount = products.filter(p => p.stock === 0).length;
  const totalValue = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const starredCount = products.filter(p => p.starred).length;

  // Action handlers
  const handleViewProduct = useCallback((product: Product) => {
    // Add to recent items
    const newRecent = [product.id, ...recentItems.filter(id => id !== product.id)].slice(0, 10);
    setRecentItems(newRecent);
    localStorage.setItem('recent_inventory_items', JSON.stringify(newRecent));
    
    enhancedToast.info('Product Viewed', `Viewing details for ${product.name}`);
  }, [recentItems]);

  const handleToggleStar = useCallback((product: Product) => {
    setProducts(prev => prev.map(p => 
      p.id === product.id ? { ...p, starred: !p.starred } : p
    ));
    
    enhancedToast.success(
      `${product.starred ? 'Removed from' : 'Added to'} favorites`,
      product.name,
      [{
        label: 'Undo',
        action: () => handleToggleStar(product)
      }]
    );
  }, []);

  const handleBulkAction = useCallback(async (action: string, selectedItems: Product[]) => {
    setIsLoading(true);
    
    try {
      switch (action) {
        case 'star':
          setProducts(prev => prev.map(p => 
            selectedItems.find(s => s.id === p.id) ? { ...p, starred: true } : p
          ));
          enhancedToast.bulkAction(selectedItems.length, 'starred');
          break;
          
        case 'unstar':
          setProducts(prev => prev.map(p => 
            selectedItems.find(s => s.id === p.id) ? { ...p, starred: false } : p
          ));
          enhancedToast.bulkAction(selectedItems.length, 'unstarred');
          break;
          
        case 'activate':
          setProducts(prev => prev.map(p => 
            selectedItems.find(s => s.id === p.id) ? { ...p, status: 'active' as const } : p
          ));
          enhancedToast.bulkAction(selectedItems.length, 'activated');
          break;
          
        case 'deactivate':
          setProducts(prev => prev.map(p => 
            selectedItems.find(s => s.id === p.id) ? { ...p, status: 'inactive' as const } : p
          ));
          enhancedToast.bulkAction(selectedItems.length, 'deactivated');
          break;
          
        case 'delete':
          if (window.confirm(`Delete ${selectedItems.length} products permanently?`)) {
            const deletedIds = selectedItems.map(p => p.id);
            setProducts(prev => prev.filter(p => !deletedIds.includes(p.id)));
            enhancedToast.bulkAction(selectedItems.length, 'deleted');
          }
          break;
          
        case 'export':
          // Simulate export
          await new Promise(resolve => setTimeout(resolve, 1000));
          enhancedToast.success('Export Complete', `${selectedItems.length} products exported to CSV`);
          break;
      }
      
      bulkSelection.deselectAll();
    } catch (error) {
      enhancedToast.error('Action Failed', 'Please try again');
    } finally {
      setIsLoading(false);
    }
  }, [bulkSelection]);

  // Bulk actions configuration
  const bulkActions: BulkAction[] = [
    {
      id: 'star',
      label: 'Add to Favorites',
      icon: <Star className="w-4 h-4" />,
      action: (items) => handleBulkAction('star', items)
    },
    {
      id: 'unstar',
      label: 'Remove from Favorites',
      icon: <Star className="w-4 h-4" />,
      action: (items) => handleBulkAction('unstar', items)
    },
    {
      id: 'activate',
      label: 'Activate',
      icon: <CheckCircle className="w-4 h-4" />,
      action: (items) => handleBulkAction('activate', items)
    },
    {
      id: 'deactivate',
      label: 'Deactivate',
      icon: <Archive className="w-4 h-4" />,
      action: (items) => handleBulkAction('deactivate', items)
    },
    {
      id: 'export',
      label: 'Export Selected',
      icon: <Download className="w-4 h-4" />,
      action: (items) => handleBulkAction('export', items)
    },
    {
      id: 'delete',
      label: 'Delete',
      icon: <Trash2 className="w-4 h-4" />,
      action: (items) => handleBulkAction('delete', items),
      variant: 'destructive',
      requiresConfirm: true
    }
  ];

  // Helper functions
  const getStatusColor = (status: Product['status']) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'inactive': return 'bg-gray-100 text-gray-800';
      case 'out_of_stock': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStockStatusColor = (stock: number, minStock: number) => {
    if (stock === 0) return 'text-red-600';
    if (stock <= minStock) return 'text-orange-600';
    return 'text-green-600';
  };

  const clearAllFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setSelectedStatus('all');
    setQuickFilters({
      starred: false,
      lowStock: false,
      outOfStock: false,
      recentlyUpdated: false
    });
    setAdvancedFilters({
      priceRange: { min: 0, max: 10000 },
      stockRange: { min: 0, max: 1000 },
      dateRange: { start: '', end: '' },
      tags: []
    });
  };

  // Permission check
  if (!permissions.hasPermission('addEditDeleteProducts')) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Access Restricted</h3>
            <p className="text-gray-500">You don't have permission to access inventory management.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const hasActiveFilters = searchTerm || selectedCategory !== 'all' || selectedStatus !== 'all' ||
    Object.values(quickFilters).some(Boolean) || 
    advancedFilters.priceRange.min > 0 || advancedFilters.priceRange.max < 10000 ||
    advancedFilters.stockRange.min > 0 || advancedFilters.stockRange.max < 1000;

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 space-y-6 pb-24 safe-bottom text-[15px] md:text-[16px] overflow-x-hidden">
      {/* Enhanced Header with Back Button */}
      <div className={`bg-white border rounded-xl p-5 sm:p-6 transition-all ${headerSticky ? 'sticky top-4 z-40 shadow-lg' : ''}`}>
        <div className="flex flex-col gap-4">
          <BackButton />
          
          <div className="flex flex-col sm:flex-row sm:justify-between items-start gap-3 sm:gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-lg flex items-center justify-center">
                  <Package className="w-7 h-7 text-white" />
                </div>
                Inventory Management
                {autoSaving && (
                  <div className="flex items-center gap-2 text-sm text-blue-600">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </div>
                )}
              </h1>
              <div className="text-gray-600 mt-1 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm">
                <span>Manage products, stock levels, and inventory alerts</span>
                <Badge variant="outline" className="text-xs">
                  {filteredProducts.length} of {products.length} products
                </Badge>
                {hasActiveFilters && (
                  <Button
                    variant="ghost"
                    size="default"
                    onClick={clearAllFilters}
                    className="text-blue-600 hover:text-blue-700 text-base"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Clear filters
                  </Button>
                )}
              </div>
            </div>
            
            <div className="w-full grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center sm:justify-end">
              {undoStack.length > 0 && (
                <Button variant="outline" size="default" className="text-base">
                  <Undo2 className="w-4 h-4 mr-2" />
                  Undo
                </Button>
              )}

              <Button size="default" variant="outline" className="rounded-full whitespace-nowrap w-full sm:w-auto text-base" onClick={() => window.location.href = '/dashboard/inventory-batches'}>
                <Calendar className="w-5 h-5 mr-2" />
                Batch Tracking
              </Button>

              <SmartImportButton onImport={(t)=>{ setImportSource(t); setShowImport(true); }} />

              <Button
                variant="outline"
                size="default"
                className="rounded-full whitespace-nowrap text-base"
                onClick={() => setShowFilters(!showFilters)}
                data-filter-toggle
              >
                <Filter className="w-5 h-5 mr-2" />
                Filters
              </Button>

              <Button size="lg" className="w-full sm:w-auto text-base" onClick={() => { setAddTab('finished'); setShowAddDialog(true); }}>
                <Plus className="w-5 h-5 mr-2" />
                Add Product
              </Button>
              {permissions.hasPermission('addEditDeleteProducts') && (
                <Button size="lg" className="w-full sm:w-auto text-base" onClick={() => setScannerOpen(true)}>
                  Scan Products
                </Button>
              )}
            </div>
          </div>

          {/* Search and Quick Filters */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-stretch sm:items-center">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                placeholder="Search products by name, SKU, or tags... (Press '/' to focus)"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-11 h-12 text-base rounded-lg"
              />
            </div>

            {/* Quick Filter Chips */}
            <div className="chip-row">
              <Button
                variant={quickFilters.starred ? 'default' : 'outline'}
                size="default"
                className="h-11 px-4 rounded-full whitespace-nowrap text-sm"
                onClick={() => setQuickFilters(prev => ({ ...prev, starred: !prev.starred }))}
              >
                <Star className="w-4 h-4 mr-1" />
                Starred ({starredCount})
              </Button>

              <Button
                variant={quickFilters.lowStock ? 'default' : 'outline'}
                size="default"
                className="h-11 px-4 rounded-full whitespace-nowrap text-sm"
                onClick={() => setQuickFilters(prev => ({ ...prev, lowStock: !prev.lowStock }))}
              >
                <TrendingDown className="w-4 h-4 mr-1" />
                Low Stock ({lowStockCount})
              </Button>

              <Button
                variant={quickFilters.outOfStock ? 'default' : 'outline'}
                size="default"
                className="h-11 px-4 rounded-full whitespace-nowrap text-sm"
                onClick={() => setQuickFilters(prev => ({ ...prev, outOfStock: !prev.outOfStock }))}
              >
                <AlertTriangle className="w-4 h-4 mr-1" />
                Out of Stock ({outOfStockCount})
              </Button>
            </div>
          </div>

          {/* Advanced Filters Panel */}
          {showFilters && (
            <Card className="border-dashed">
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Category</label>
                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Categories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {categories.map(category => (
                          <SelectItem key={category} value={category}>{category}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium mb-2 block">Status</label>
                    <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium mb-2 block">Price Range (₹)</label>
                    <div className="flex gap-2">
                      <Input 
                        type="number" 
                        placeholder="Min" 
                        value={advancedFilters.priceRange.min} 
                        onChange={(e) => setAdvancedFilters(prev => ({
                          ...prev,
                          priceRange: { ...prev.priceRange, min: Number(e.target.value) }
                        }))}
                      />
                      <Input 
                        type="number" 
                        placeholder="Max" 
                        value={advancedFilters.priceRange.max} 
                        onChange={(e) => setAdvancedFilters(prev => ({
                          ...prev,
                          priceRange: { ...prev.priceRange, max: Number(e.target.value) }
                        }))}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium mb-2 block">Stock Range</label>
                    <div className="flex gap-2">
                      <Input 
                        type="number" 
                        placeholder="Min" 
                        value={advancedFilters.stockRange.min} 
                        onChange={(e) => setAdvancedFilters(prev => ({
                          ...prev,
                          stockRange: { ...prev.stockRange, min: Number(e.target.value) }
                        }))}
                      />
                      <Input 
                        type="number" 
                        placeholder="Max" 
                        value={advancedFilters.stockRange.max} 
                        onChange={(e) => setAdvancedFilters(prev => ({
                          ...prev,
                          stockRange: { ...prev.stockRange, max: Number(e.target.value) }
                        }))}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Enhanced Alerts */}
      {(lowStockCount > 0 || outOfStockCount > 0 || expiryAlerts.length > 0) && (
        <div className="space-y-4">
          {outOfStockCount > 0 && (
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-red-800">
                    {outOfStockCount} product(s) are out of stock!
                  </span>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="text-red-600 border-red-200"
                      onClick={() => setQuickFilters(prev => ({ ...prev, outOfStock: true }))}
                    >
                      View Products
                    </Button>
                    <Button variant="outline" size="sm" className="text-red-600 border-red-200">
                      Bulk Restock
                    </Button>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}
          
          {lowStockCount > outOfStockCount && (
            <Alert className="border-orange-200 bg-orange-50">
              <TrendingDown className="h-4 w-4 text-orange-600" />
              <AlertDescription>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-orange-800">
                    {lowStockCount - outOfStockCount} product(s) are running low on stock
                  </span>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="text-orange-600 border-orange-200"
                      onClick={() => setQuickFilters(prev => ({ ...prev, lowStock: true }))}
                    >
                      Review Stock
                    </Button>
                    <Button variant="outline" size="sm" className="text-orange-600 border-orange-200">
                      Generate Purchase Orders
                    </Button>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {expiryAlerts.length > 0 && (
            <Alert className="border-yellow-200 bg-yellow-50">
              <Calendar className="h-4 w-4 text-yellow-600" />
              <AlertDescription>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-yellow-800">
                    {expiryAlerts.length} product batch(es) are expiring soon
                  </span>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-yellow-600 border-yellow-200"
                    onClick={() => window.location.href = '/dashboard/inventory-batches'}
                  >
                    View Batches
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      {/* Quick scopes (mobile-first) */}
      <div className="mt-2">
        <Tabs
          value={selectedTab}
          onValueChange={(v)=>{
            setSelectedTab(v);
            setQuickFilters({
              starred: v === 'starred',
              lowStock: v === 'low',
              outOfStock: v === 'oos',
              recentlyUpdated: v === 'recent'
            });
          }}
        >
          <TabsList className="w-full grid grid-cols-2 gap-2 sm:inline-flex p-2 rounded-lg">
            <TabsTrigger value="all" className="px-4 py-2 text-base rounded-md">All</TabsTrigger>
            <TabsTrigger value="starred" className="px-4 py-2 text-base rounded-md">Favorites</TabsTrigger>
            <TabsTrigger value="low" className="px-4 py-2 text-base rounded-md">Low Stock</TabsTrigger>
            <TabsTrigger value="oos" className="px-4 py-2 text-base rounded-md">Out of Stock</TabsTrigger>
            <TabsTrigger value="recent" className="px-4 py-2 text-base rounded-md">Recent</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Enhanced Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setSelectedTab('all')}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Products</p>
                <p className="text-2xl font-bold mt-3">{products.length}</p>
                <p className="text-xs text-gray-500 mt-2">
                  {filteredProducts.length} filtered
                </p>
              </div>
              <Package className="w-10 h-10 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setQuickFilters(prev => ({ ...prev, lowStock: true }))}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Low Stock</p>
                <p className="text-2xl font-bold mt-3 text-orange-600">{lowStockCount}</p>
                <p className="text-xs text-gray-500 mt-2">
                  Needs attention
                </p>
              </div>
              <TrendingDown className="w-10 h-10 text-orange-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setQuickFilters(prev => ({ ...prev, outOfStock: true }))}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Out of Stock</p>
                <p className="text-2xl font-bold mt-3 text-red-600">{outOfStockCount}</p>
                <p className="text-xs text-gray-500 mt-2">
                  Urgent restocking
                </p>
              </div>
              <AlertTriangle className="w-10 h-10 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Value</p>
                <p className="text-2xl font-bold mt-3">{formatCurrency(totalValue)}</p>
                <p className="text-xs text-gray-500 mt-2">
                  Inventory worth
                </p>
              </div>
              <Warehouse className="w-10 h-10 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Items Quick Access */}
      {recentItems.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Recently Viewed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2 overflow-x-auto scrollbar-thin pb-2">
              {recentItems.slice(0, 5).map(id => {
                const product = products.find(p => p.id === id);
                if (!product) return null;
                
                return (
                  <Button
                    key={id}
                    variant="outline"
                    size="default"
                    onClick={() => handleViewProduct(product)}
                    className="whitespace-nowrap text-base"
                  >
                    <Package className="w-3 h-3 mr-1" />
                    {product.name}
                  </Button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Bulk Selection Bar */}
      {bulkSelection.selectedItems.length > 0 && (
        <Card className="border-blue-200 bg-blue-50 fixed bottom-4 left-4 right-4 z-40 sm:static sm:bottom-auto sm:left-auto sm:right-auto">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-blue-600" />
                  <span className="font-medium text-blue-900">
                    {bulkSelection.selectedItems.length} item{bulkSelection.selectedItems.length > 1 ? 's' : ''} selected
                  </span>
                </div>
                
                <div className="flex gap-2">
                  {bulkActions.map(action => (
                    <Button
                      key={action.id}
                      variant={action.variant === 'destructive' ? 'destructive' : 'outline'}
                      size="sm"
                      onClick={() => action.action(bulkSelection.selectedItems)}
                      disabled={isLoading}
                    >
                      {action.icon}
                      <span className="ml-1">{action.label}</span>
                    </Button>
                  ))}
                </div>
              </div>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={bulkSelection.deselectAll}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pending Stock Updates from Scanner */}
      {pendingUpdates.length > 0 && (
        <Card className="border-0 shadow-md">
          <CardHeader className="pb-4">
            <CardTitle>Pending Stock Updates</CardTitle>
            <CardDescription>Edit quantities and apply</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              {pendingUpdates.map((u, idx) => (
                <div key={u.id} className="flex items-center gap-3">
                  <div className="flex-1 truncate">{u.name}</div>
                  <Input type="number" min={1} value={u.qty} onChange={(e)=>{
                    const v = Math.max(1, Number(e.target.value||1));
                    setPendingUpdates(prev => prev.map((it,i)=> i===idx?{...it, qty:v}:it));
                  }} className="w-24" />
                  <Button variant="ghost" size="sm" onClick={()=> setPendingUpdates(prev => prev.filter((_,i)=>i!==idx))}>Remove</Button>
                </div>
              ))}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={()=> setPendingUpdates([])}>Clear</Button>
                <Button onClick={() => {
                  const all = dataManager.getAllProducts();
                  pendingUpdates.forEach(u => {
                    const p = all.find(pp => pp.id === u.id);
                    if (p) {
                      dataManager.updateProduct(p.id, { stock: (p.stock || 0) + u.qty });
                    }
                  });
                  try {
                    const loaded = dataManager.getAllProducts().map(p => ({
                      id: p.id,
                      name: p.name,
                      sku: p.sku,
                      category: p.category,
                      price: p.price,
                      stock: p.stock,
                      minStock: p.lowStockThreshold || 10,
                      status: p.isActive ? (p.stock > 0 ? 'active' as const : 'out_of_stock' as const) : 'inactive' as const,
                      lastUpdated: new Date().toISOString()
                    }));
                    setProducts(loaded);
                  } catch {}
                  setPendingUpdates([]);
                  enhancedToast.success('Inventory Updated', 'Applied scanned stock updates');
                }}>Apply Updates</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Enhanced Product List */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between gap-4 flex-wrap md:items-center">
            <div>
              <CardTitle className="flex items-center gap-2">
                Product Inventory
                {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              </CardTitle>
              <CardDescription>
                Manage your product catalog and stock levels
              </CardDescription>
            </div>
            
            <div className="flex items-center gap-3 flex-wrap justify-end">
              <SmartImportButton onImport={(t)=>{ setImportSource(t); setShowImport(true); }} />
              <Button variant="outline" size="default" className="text-base">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
              <Button variant="outline" size="default" className="text-base">
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
          
          {/* Select All Checkbox */}
          <div className="flex items-center gap-3 pt-2">
            <input
              type="checkbox"
              checked={bulkSelection.isAllSelected}
              ref={(el) => {
                if (el) el.indeterminate = bulkSelection.isPartiallySelected;
              }}
              onChange={() => bulkSelection.toggleAll()}
              className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-base text-gray-600">
              Select all ({filteredProducts.length} products)
            </span>
            <Badge variant="outline" className="text-xs ml-auto">
              Ctrl+A
            </Badge>
          </div>
        </CardHeader>
        
        <CardContent className="p-0">
          {/* Products List */}
          <div className="space-y-4">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-lg border transition-all hover:shadow-md ${
                  bulkSelection.isSelected(product) ? 'bg-blue-50 border-blue-200' : 'hover:bg-gray-50'
                }`}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setContextMenu({ x: e.clientX, y: e.clientY, product });
                }}
              >
                <div className="flex items-center gap-4">
                  {/* Selection Checkbox */}
                  <input
                    type="checkbox"
                    checked={bulkSelection.isSelected(product)}
                    onChange={() => bulkSelection.toggleItem(product)}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  
                  {/* Product Icon */}
                  <div className={`w-14 h-14 rounded-lg flex items-center justify-center relative ${
                    product.status === 'out_of_stock' ? 'bg-red-100 text-red-600' :
                    product.stock <= product.minStock ? 'bg-orange-100 text-orange-600' :
                    'bg-green-100 text-green-600'
                  }`}>
                    <Package className="w-7 h-7" />
                    {product.starred && (
                      <Star className="w-3 h-3 absolute -top-1 -right-1 text-yellow-500 fill-current" />
                    )}
                  </div>
                  
                  {/* Product Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1 text-base">
                      <p className="font-medium truncate">{product.name}</p>
                      {product.starred && (
                        <Star className="w-4 h-4 text-yellow-500 fill-current flex-shrink-0" />
                      )}
                    </div>

                    <p className="text-sm text-gray-500 mb-2">
                      SKU: {product.sku} • Category: {product.category}
                      {product.notes && (
                        <>
                          <StickyNote className="w-3 h-3 inline mx-1" />
                          {product.notes}
                        </>
                      )}
                    </p>
                    
                    <div className="flex items-center gap-4 flex-wrap text-base">
                      <span className="text-sm font-medium">
                        Price: {formatCurrency(product.price)}
                      </span>
                      <span className={`text-sm font-medium ${getStockStatusColor(product.stock, product.minStock)}`}>
                        Stock: {product.stock} units
                      </span>
                      <span className="text-sm font-medium">
                        Value: {formatCurrency(product.price * product.stock)}
                      </span>
                      <Badge className={getStatusColor(product.status)}>
                        {product.status.replace('_', ' ')}
                      </Badge>
                      
                      {product.tags && product.tags.length > 0 && (
                        <div className="flex gap-1">
                          {product.tags.slice(0, 2).map(tag => (
                            <Badge key={tag} variant="outline" className="text-xs">
                              <Tag className="w-2 h-2 mr-1" />
                              {tag}
                            </Badge>
                          ))}
                          {product.tags.length > 2 && (
                            <Badge variant="outline" className="text-xs">
                              +{product.tags.length - 2}
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex items-center gap-2 mt-3 sm:mt-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleStar(product)}
                  >
                    <Star className={`w-4 h-4 ${product.starred ? 'text-yellow-500 fill-current' : 'text-gray-400'}`} />
                  </Button>

                  <Button
                    variant="outline"
                    size="default"
                    className="text-base"
                    onClick={() => handleViewProduct(product)}
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    View
                  </Button>

                  <Button variant="outline" size="default" className="text-base">
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>

                  <Button variant="outline" size="default" className="text-base">
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}

            {filteredProducts.length === 0 && (
              <div className="text-center py-16 text-gray-500">
                <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center border">
                  <Package className="w-12 h-12 text-indigo-400" />
                </div>
                <h3 className="text-lg font-medium mb-3">
                  {hasActiveFilters ? 'No products match your filters' : 'No products yet'}
                </h3>
                <p className="text-sm mb-8">
                  {hasActiveFilters
                    ? 'Try adjusting your search or filters'
                    : 'Add products to track stock levels and total value'
                  }
                </p>
                {hasActiveFilters ? (
                  <Button onClick={clearAllFilters}>
                    <X className="w-4 h-4 mr-2" />
                    Clear all filters
                  </Button>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <Button size="lg" className="w-full sm:w-auto text-base" onClick={() => { setAddTab('finished'); setShowAddDialog(true); }}>
                      <Plus className="w-5 h-5 mr-2" />
                      Add Product
                    </Button>
                    <SmartImportButton onImport={(t)=>{ setImportSource(t); setShowImport(true); }} />
                  </div>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Raw Material Inventory */}
      {permissions.businessType !== 'retailer' && (
      <Card className="mt-8">
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between gap-4 flex-wrap md:items-center">
            <div>
              <CardTitle className="flex items-center gap-2">
                Raw Material Inventory
              </CardTitle>
              <CardDescription>
                Track raw materials with quantities and unit costs
              </CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/dashboard/manufacturer/raw-material-inventory">
                <Button variant="outline" size="default" className="text-base">
                  Manage
                </Button>
              </Link>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-5">
            {rawMaterials.map((rm) => (
              <div key={rm.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-5 rounded-lg border transition-all hover:shadow-md hover:bg-gray-50 gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate">{rm.name}</p>
                  <p className="text-sm text-gray-500">
                    Category: {rm.category} • Unit: {rm.unit} • Qty: {rm.quantity}
                    {rm.warehouse && ` • Warehouse: ${rm.warehouse}`}
                    {rm.expiry && ` • Expiry: ${rm.expiry}`}
                  </p>
                </div>
                <div className="flex items-center gap-6">
                  <span className="text-sm font-medium">Unit Cost: {formatCurrency(rm.unitPrice || 0)}</span>
                  <span className="text-sm text-gray-500">Total: {formatCurrency((rm.unitPrice || 0) * rm.quantity)}</span>
                </div>
              </div>
            ))}

            {rawMaterials.length === 0 && (
              <div className="text-center py-16 text-gray-500">
                <Warehouse className="w-16 h-16 mx-auto mb-6 text-gray-300" />
                <h3 className="text-lg font-medium mb-3">No raw materials found</h3>
                <p className="text-sm mb-8">Add raw materials to start tracking stock and costs</p>
                <div className="flex gap-4 justify-center">
                  <Button onClick={() => { setAddTab('raw'); setShowAddDialog(true); }}>
                    <Plus className="w-5 h-5 mr-2" />
                    Add Raw Material
                  </Button>
                  <Link to="/dashboard/manufacturer/raw-material-inventory">
                    <Button variant="outline">Open Raw Materials</Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      )}

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="fixed bg-white border rounded-lg shadow-lg z-50 py-2 min-w-40"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onBlur={() => setContextMenu(null)}
          tabIndex={-1}
        >
          <button 
            className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2"
            onClick={() => {
              handleViewProduct(contextMenu.product);
              setContextMenu(null);
            }}
          >
            <Eye className="w-4 h-4" />
            View Details
          </button>
          <button 
            className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2"
            onClick={() => {
              setContextMenu(null);
            }}
          >
            <Edit className="w-4 h-4" />
            Edit Product
          </button>
          <button 
            className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2"
            onClick={() => {
              handleToggleStar(contextMenu.product);
              setContextMenu(null);
            }}
          >
            <Star className="w-4 h-4" />
            {contextMenu.product.starred ? 'Remove from' : 'Add to'} Favorites
          </button>
          <hr className="my-1" />
          <button 
            className="w-full text-left px-4 py-2 hover:bg-gray-100 text-red-600 flex items-center gap-2"
            onClick={() => {
              setContextMenu(null);
            }}
          >
            <Trash2 className="w-4 h-4" />
            Delete Product
          </button>
        </div>
      )}

      {/* Click outside to close context menu */}
      {contextMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setContextMenu(null)}
        />
      )}

      {/* Smart Import Modal */}
      {showImport && (
        <SmartImportModal open={showImport} onClose={()=>setShowImport(false)} module={"inventory_products"} />
      )}

      {/* Add Product/Raw Material Dialog with Tabs */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Inventory Item</DialogTitle>
            <DialogDescription>Choose what you want to add and fill in details. Unit costs auto-calculate.</DialogDescription>
          </DialogHeader>
          <Tabs value={addTab} onValueChange={(v)=>{ sessionStorage.setItem('inventory_add_tab', v); setAddTab(v as any); }} className="mt-4">
            <TabsList className="grid grid-cols-2 w-full mb-4">
              <TabsTrigger value="finished">Finished Product</TabsTrigger>
              {permissions.businessType !== 'retailer' && (
                <TabsTrigger value="raw">Raw Material</TabsTrigger>
              )}
            </TabsList>
            <TabsContent value="finished" className="mt-4">
              <div className="px-2 sm:px-4">
                <AddProductForm onSuccess={()=>setShowAddDialog(false)} />
              </div>
            </TabsContent>
            {permissions.businessType !== 'retailer' && (
              <TabsContent value="raw" className="mt-4">
                <div className="px-2 sm:px-4">
                  <AddRawMaterialForm onSuccess={async ()=>{ setShowAddDialog(false); try { const list = await rawMaterialRepository.getAll(); setRawMaterials(list); } catch { /* ignore */ } }} />
                </div>
              </TabsContent>
            )}
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Scanner Overlay */}
      {scannerOpen && (
        <BarcodeScanner
          open={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onBarcode={async (code: string) => {
            const all = dataManager.getAllProducts();
            const match = all.find(p => (p.sku || '').trim() === code.trim());
            if (match) {
              setPendingUpdates(prev => (prev.find(p => p.id === match.id) ? prev : [...prev, { id: match.id, name: match.name, qty: 1 }]));
              if (navigator.vibrate) navigator.vibrate(30);
              enhancedToast.info('Scanned', `${match.name} ready for update`);
              return true;
            }
            setPendingBarcode(code);
            setQuickAddOpen(true);
            enhancedToast.warning('No product found', 'Create product or scan again');
            return false;
          }}
          title="Scan Products"
        />
      )}

      {/* Quick Add Product for unknown scans */}
      <QuickAddProductModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        barcode={pendingBarcode}
        onCreated={(p) => {
          setPendingUpdates(prev => (prev.find(x=>x.id===p.id) ? prev : [...prev, { id: p.id, name: p.name, qty: 1 }]));
          enhancedToast.success('Product Created', `${p.name} added to updates`);
        }}
      />

    </div>
  );
}
