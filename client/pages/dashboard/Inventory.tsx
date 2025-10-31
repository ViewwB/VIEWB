import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Package, 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Eye, 
  BarChart3,
  AlertTriangle,
  CheckCircle,
  TrendingDown,
  Calendar,
  Warehouse
} from 'lucide-react';
import { usePermissions } from '@/lib/permissions';
import { inventoryService } from '@/lib/inventory-service';
import { formatCurrency } from '@/lib/business-data';
import { dataManager } from '@/lib/data-manager';
import BackButton from '@/components/BackButton';
import { SmartImportButton } from '@/components/import/SmartImportButton';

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
}

export default function Inventory() {
  const permissions = usePermissions();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    const loadedProducts = dataManager.getAllProducts().map(p => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      category: p.category,
      price: p.price,
      stock: p.stock,
      minStock: p.lowStockThreshold || 10,
      status: p.isActive ? (p.stock > 0 ? 'active' : 'out_of_stock') : 'inactive',
      lastUpdated: new Date().toISOString().split('T')[0]
    }));
    setProducts(loadedProducts);
  }, []);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);
  const [expiryAlerts, setExpiryAlerts] = useState<any[]>([]);

  useEffect(() => {
    setLowStockProducts(inventoryService.getLowStockProducts());
    setExpiryAlerts(inventoryService.getExpiryAlerts(false));
  }, []);

  if (!permissions.hasPermission('addEditDeleteProducts')) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-8">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6 text-gray-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Access Restricted</h3>
            </div>
            <p className="text-gray-600">You don't have permission to access inventory management.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = Array.from(new Set(products.map(p => p.category)));
  const lowStockCount = products.filter(p => p.stock <= p.minStock).length;
  const outOfStockCount = products.filter(p => p.stock === 0).length;
  const totalValue = products.reduce((sum, p) => sum + (p.stock * p.price), 0);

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

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
        
        {/* Header Section */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 leading-tight mb-2">
                Inventory Management
              </h1>
              <p className="text-sm sm:text-base text-gray-600">
                Manage products, stock levels, and inventory alerts
              </p>
            </div>

            <Button className="h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-6 flex items-center gap-2 flex-shrink-0 font-medium">
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">Add Item</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </div>
        </div>

        {/* Filter/Search Bar */}
        <div className="flex flex-col gap-3 mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 flex-shrink-0" />
              <Input
                placeholder="Search by name or SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-11 rounded-lg border-gray-300 text-sm"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-11 px-4 border border-gray-300 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white flex-shrink-0"
            >
              <option value="all">All Categories</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

            <Button variant="outline" className="h-11 rounded-lg font-medium flex-shrink-0">
              <Filter className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Filters</span>
            </Button>
          </div>
        </div>

        {/* Alerts */}
        {(lowStockCount > 0 || outOfStockCount > 0 || expiryAlerts.length > 0) && (
          <div className="space-y-3 mb-6 sm:mb-8">
            {outOfStockCount > 0 && (
              <Alert className="border-red-200 bg-red-50 rounded-xl">
                <AlertDescription>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-red-800 text-sm">
                      {outOfStockCount} product(s) out of stock
                    </span>
                    <Button variant="outline" size="sm" className="text-red-600 border-red-200 h-9 rounded-lg">
                      Restock
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            )}
            {lowStockCount > 0 && (
              <Alert className="border-orange-200 bg-orange-50 rounded-xl">
                <AlertDescription>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-orange-800 text-sm">
                      {lowStockCount} product(s) running low
                    </span>
                    <Button variant="outline" size="sm" className="text-orange-600 border-orange-200 h-9 rounded-lg">
                      Review
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            )}
            {expiryAlerts.length > 0 && (
              <Alert className="border-yellow-200 bg-yellow-50 rounded-xl">
                <AlertDescription>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-yellow-800 text-sm">
                      {expiryAlerts.length} batch(es) expiring soon
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-yellow-600 border-yellow-200 h-9 rounded-lg"
                      onClick={() => window.location.href = '/dashboard/inventory-batches'}
                    >
                      View
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}

        {/* Inventory Summary - 2×2 Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6 flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-blue-700 mb-2 line-clamp-1">Total Items</p>
                  <div className="text-2xl sm:text-3xl font-bold text-blue-900 mb-1">{products.length}</div>
                  <p className="text-xs text-blue-600 line-clamp-1">In inventory</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-200 flex items-center justify-center flex-shrink-0">
                  <Package className="h-5 w-5 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6 flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-green-700 mb-2 line-clamp-1">In Stock</p>
                  <div className="text-2xl sm:text-3xl font-bold text-green-900 mb-1">{products.filter(p => p.stock > p.minStock).length}</div>
                  <p className="text-xs text-green-600 line-clamp-1">Adequate stock</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-green-200 flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6 flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-orange-700 mb-2 line-clamp-1">Low Stock</p>
                  <div className="text-2xl sm:text-3xl font-bold text-orange-900 mb-1">{lowStockCount}</div>
                  <p className="text-xs text-orange-600 line-clamp-1">Need restock</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-orange-200 flex items-center justify-center flex-shrink-0">
                  <TrendingDown className="h-5 w-5 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6 flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-red-700 mb-2 line-clamp-1">Out of Stock</p>
                  <div className="text-2xl sm:text-3xl font-bold text-red-900 mb-1">{outOfStockCount}</div>
                  <p className="text-xs text-red-600 line-clamp-1">Urgent action</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-red-200 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="products" className="space-y-6">
          <TabsList className="grid grid-cols-3 gap-2 mb-6 w-full">
            <TabsTrigger value="products" className="text-xs sm:text-sm font-medium">All Products</TabsTrigger>
            <TabsTrigger value="lowstock" className="text-xs sm:text-sm font-medium">Low Stock ({lowStockCount})</TabsTrigger>
            <TabsTrigger value="outofstock" className="text-xs sm:text-sm font-medium">Out of Stock ({outOfStockCount})</TabsTrigger>
          </TabsList>

          {/* All Products Tab */}
          <TabsContent value="products">
            {/* Product Table (desktop/tablet) */}
            <div className="hidden md:block rounded-2xl shadow-sm border border-gray-200 overflow-hidden bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 sm:px-6 py-3 text-left font-semibold text-gray-900">Name</th>
                      <th className="px-4 sm:px-6 py-3 text-left font-semibold text-gray-900">SKU</th>
                      <th className="px-4 sm:px-6 py-3 text-left font-semibold text-gray-900">Category</th>
                      <th className="px-4 sm:px-6 py-3 text-left font-semibold text-gray-900">Price</th>
                      <th className="px-4 sm:px-6 py-3 text-left font-semibold text-gray-900">Stock</th>
                      <th className="px-4 sm:px-6 py-3 text-left font-semibold text-gray-900">Status</th>
                      <th className="px-4 sm:px-6 py-3 text-right font-semibold text-gray-900">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredProducts.map((product) => (
                      <tr key={product.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-4 sm:px-6 py-4 font-medium text-gray-900 truncate">{product.name}</td>
                        <td className="px-4 sm:px-6 py-4 text-gray-600 font-mono text-xs">{product.sku}</td>
                        <td className="px-4 sm:px-6 py-4 text-gray-600 text-sm">{product.category}</td>
                        <td className="px-4 sm:px-6 py-4 font-medium text-gray-900">{formatCurrency(product.price)}</td>
                        <td className={"px-4 sm:px-6 py-4 font-semibold " + getStockStatusColor(product.stock, product.minStock)}>{product.stock}</td>
                        <td className="px-4 sm:px-6 py-4"><Badge className={getStatusColor(product.status)}>{product.status.replace('_',' ')}</Badge></td>
                        <td className="px-4 sm:px-6 py-4">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="sm" className="h-9 px-2 rounded-lg hover:bg-gray-100"><Eye className="w-4 h-4" /></Button>
                            <Button variant="ghost" size="sm" className="h-9 px-2 rounded-lg hover:bg-gray-100"><Edit className="w-4 h-4" /></Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredProducts.length === 0 && (
                <div className="p-12 text-center">
                  <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="font-medium text-gray-900 mb-1">No products found</p>
                  <p className="text-sm text-gray-600">Try adjusting your search or filters</p>
                </div>
              )}
            </div>

            {/* Mobile card list */}
            <div className="md:hidden space-y-3">
              {filteredProducts.map((product) => (
                <Card key={product.id} className="rounded-2xl shadow-sm border-gray-200 hover:shadow-md transition-all bg-white">
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-gray-900 truncate text-sm sm:text-base">{product.name}</div>
                        <div className="text-xs text-gray-500 truncate mt-1">SKU: {product.sku} • {product.category}</div>
                      </div>
                      <Badge className={getStatusColor(product.status) + " flex-shrink-0 text-xs"}>{product.status.replace('_',' ')}</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Price</div>
                        <div className="text-sm font-semibold text-gray-900">{formatCurrency(product.price)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Stock</div>
                        <div className={"text-sm font-semibold " + getStockStatusColor(product.stock, product.minStock)}>{product.stock}</div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1 h-10 rounded-lg text-xs font-medium"><Eye className="w-3 h-3 mr-1" /> View</Button>
                      <Button variant="outline" size="sm" className="flex-1 h-10 rounded-lg text-xs font-medium"><Edit className="w-3 h-3 mr-1" /> Edit</Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {filteredProducts.length === 0 && (
                <Card className="rounded-2xl shadow-sm border-gray-200 bg-white">
                  <CardContent className="p-8 sm:p-12 text-center">
                    <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p className="font-medium text-gray-900 mb-1">No products found</p>
                    <p className="text-sm text-gray-600 mb-6">Start by adding a product to your inventory</p>
                    <Button className="bg-blue-600 hover:bg-blue-700 rounded-lg h-10">
                      <Plus className="w-4 h-4 mr-2" /> Add Product
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Low Stock Tab */}
          <TabsContent value="lowstock">
            <Card className="rounded-2xl shadow-sm border-gray-200 bg-white">
              <CardHeader className="border-b border-gray-200">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingDown className="w-5 h-5 text-orange-600" />
                  Low Stock Products
                </CardTitle>
                <CardDescription>Products that need restocking</CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-3">
                  {products.filter(p => p.stock <= p.minStock && p.stock > 0).map((product) => (
                    <div key={product.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-xl border border-orange-200 bg-orange-50">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 text-sm sm:text-base truncate">{product.name}</p>
                        <p className="text-xs sm:text-sm text-gray-600 mt-1">Current: {product.stock} • Minimum: {product.minStock}</p>
                      </div>
                      <Button variant="outline" size="sm" className="h-10 rounded-lg font-medium flex-shrink-0">Restock</Button>
                    </div>
                  ))}

                  {products.filter(p => p.stock <= p.minStock && p.stock > 0).length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-300" />
                      <p className="font-medium text-gray-900 mb-1">All products are adequately stocked</p>
                      <p className="text-sm text-gray-600">No low stock alerts at this time</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Out of Stock Tab */}
          <TabsContent value="outofstock">
            <Card className="rounded-2xl shadow-sm border-gray-200 bg-white">
              <CardHeader className="border-b border-gray-200">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                  Out of Stock Products
                </CardTitle>
                <CardDescription>Products that are completely out of stock</CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-3">
                  {products.filter(p => p.stock === 0).map((product) => (
                    <div key={product.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-xl border border-red-200 bg-red-50">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 text-sm sm:text-base truncate">{product.name}</p>
                        <p className="text-xs sm:text-sm text-gray-600 mt-1">SKU: {product.sku} • Last updated: {product.lastUpdated}</p>
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <Button variant="outline" size="sm" className="h-10 rounded-lg font-medium">Deactivate</Button>
                        <Button size="sm" className="bg-red-600 hover:bg-red-700 h-10 rounded-lg font-medium">Urgent Restock</Button>
                      </div>
                    </div>
                  ))}

                  {products.filter(p => p.stock === 0).length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-300" />
                      <p className="font-medium text-gray-900 mb-1">No products are out of stock</p>
                      <p className="text-sm text-gray-600">All products have available inventory</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Sticky mobile action bar */}
        <div className="fixed bottom-0 inset-x-0 z-40 md:hidden px-4 pb-[env(safe-area-inset-bottom)] pt-3 bg-white/95 backdrop-blur border-t border-gray-200 shadow-lg">
          <div className="max-w-7xl mx-auto flex gap-2">
            <Button className="flex-1 h-12 rounded-lg font-medium"><Plus className="w-4 h-4 mr-2" /> Add Product</Button>
            <Button variant="outline" className="flex-1 h-12 rounded-lg font-medium" onClick={() => (window.location.href = '/dashboard/inventory-batches')}>
              <Calendar className="w-4 h-4 mr-2" /> Batches
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
