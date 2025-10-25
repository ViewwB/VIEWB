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
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center">
            <div className="flex items-center justify-center mb-3">
              <AlertTriangle className="w-5 h-5 text-gray-500 mr-2" />
              <h3 className="text-lg font-medium text-gray-900">Access Restricted</h3>
            </div>
            <p className="text-gray-500">You don't have permission to access inventory management.</p>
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
    <div className="container-responsive pb-sticky">
      {/* Header Section */}
      <div className="mb-6 sm:mb-8">
        <BackButton className="mb-4" />
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">Inventory Management</h1>
            <p className="text-sm sm:text-base text-gray-600">
              Manage products, stock levels, and inventory alerts
            </p>
          </div>

          <Button className="h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-6 flex items-center gap-2">
            <Plus className="w-4 h-4" />
            <span>Add Item</span>
          </Button>
        </div>
      </div>

      {/* Filter/Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search by name or SKU..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 h-10 rounded-lg"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="all">All Categories</option>
          {categories.map(category => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>

        <Button variant="outline" size="sm" className="h-10 rounded-lg">
          <Filter className="w-4 h-4 mr-2" />
          <span className="hidden sm:inline">Filters</span>
        </Button>
      </div>

      {/* Alerts */}
      {(lowStockCount > 0 || outOfStockCount > 0 || expiryAlerts.length > 0) && (
        <div className="space-y-3 mb-6">
          {outOfStockCount > 0 && (
            <Alert className="border-red-200 bg-red-50 rounded-lg">
              <AlertDescription>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-red-800 text-sm">
                    {outOfStockCount} product(s) out of stock
                  </span>
                  <Button variant="outline" size="sm" className="text-red-600 border-red-200 h-8">
                    Restock
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}
          {lowStockCount > 0 && (
            <Alert className="border-orange-200 bg-orange-50 rounded-lg">
              <AlertDescription>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-orange-800 text-sm">
                    {lowStockCount} product(s) running low
                  </span>
                  <Button variant="outline" size="sm" className="text-orange-600 border-orange-200 h-8">
                    Review
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}
          {expiryAlerts.length > 0 && (
            <Alert className="border-yellow-200 bg-yellow-50 rounded-lg">
              <AlertDescription>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-yellow-800 text-sm">
                    {expiryAlerts.length} batch(es) expiring soon
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-yellow-600 border-yellow-200 h-8"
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

      {/* Inventory Summary - 2x2 on mobile, 4x1 on tablet/desktop */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 sm:mb-8">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex flex-col">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-xs sm:text-sm font-medium text-blue-700 mb-1">Total Items</p>
                <div className="text-lg sm:text-2xl font-bold text-blue-900 mb-1">{products.length}</div>
                <p className="text-xs text-blue-600">In inventory</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-blue-200 flex items-center justify-center flex-shrink-0">
                <Package className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex flex-col">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-xs sm:text-sm font-medium text-green-700 mb-1">In Stock</p>
                <div className="text-lg sm:text-2xl font-bold text-green-900 mb-1">{products.filter(p => p.stock > p.minStock).length}</div>
                <p className="text-xs text-green-600">Adequate stock</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-green-200 flex items-center justify-center flex-shrink-0">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex flex-col">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-xs sm:text-sm font-medium text-orange-700 mb-1">Low Stock</p>
                <div className="text-lg sm:text-2xl font-bold text-orange-900 mb-1">{lowStockCount}</div>
                <p className="text-xs text-orange-600">Need restock</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-orange-200 flex items-center justify-center flex-shrink-0">
                <TrendingDown className="h-5 w-5 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex flex-col">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-xs sm:text-sm font-medium text-red-700 mb-1">Out of Stock</p>
                <div className="text-lg sm:text-2xl font-bold text-red-900 mb-1">{outOfStockCount}</div>
                <p className="text-xs text-red-600">Urgent action</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-red-200 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="products" className="space-y-6">
        <TabsList className="grid grid-cols-3 gap-2 mb-6">
          <TabsTrigger value="products" className="text-xs sm:text-sm">All Products</TabsTrigger>
          <TabsTrigger value="lowstock" className="text-xs sm:text-sm">Low Stock ({lowStockCount})</TabsTrigger>
          <TabsTrigger value="outofstock" className="text-xs sm:text-sm">Out of Stock ({outOfStockCount})</TabsTrigger>
        </TabsList>

        {/* All Products Tab */}
        <TabsContent value="products">
          <Card>
            <CardHeader>
              <CardTitle>Product Inventory</CardTitle>
              <CardDescription>Manage your product catalog and stock levels</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Filters row */}
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-6">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="Search products by name or SKU..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full sm:w-48 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Categories</option>
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              {/* Product Table (desktop/tablet) */}
              <div className="table-enhanced overflow-x-auto hidden md:block">
                <table className="w-full text-sm">
                  <thead className="sticky top-0">
                    <tr>
                      <th className="px-4 py-2 text-left">Name</th>
                      <th className="px-4 py-2 text-left">SKU</th>
                      <th className="px-4 py-2 text-left">Category</th>
                      <th className="px-4 py-2 text-left">Price</th>
                      <th className="px-4 py-2 text-left">Stock</th>
                      <th className="px-4 py-2 text-left">Status</th>
                      <th className="px-4 py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => (
                      <tr key={product.id}>
                        <td className="px-4 py-2 font-medium">{product.name}</td>
                        <td className="px-4 py-2 text-gray-600">{product.sku}</td>
                        <td className="px-4 py-2 text-gray-600">{product.category}</td>
                        <td className="px-4 py-2">{formatCurrency(product.price)}</td>
                        <td className={"px-4 py-2 font-medium " + getStockStatusColor(product.stock, product.minStock)}>{product.stock}</td>
                        <td className="px-4 py-2"><Badge className={getStatusColor(product.status)}>{product.status.replace('_',' ')}</Badge></td>
                        <td className="px-4 py-2">
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" size="sm"><Eye className="w-4 h-4 mr-2" /> View</Button>
                            <Button variant="outline" size="sm"><Edit className="w-4 h-4 mr-2" /> Edit</Button>
                            <Button variant="outline" size="sm"><BarChart3 className="w-4 h-4 mr-2" /> Analytics</Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile card list */}
              <div className="md:hidden space-y-3">
                {filteredProducts.map((product) => (
                  <div key={product.id} className="product-card">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">{product.name}</div>
                        <div className="text-xs text-gray-500">SKU: {product.sku} • {product.category}</div>
                      </div>
                      <Badge className={getStatusColor(product.status)}>{product.status.replace('_',' ')}</Badge>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <div className="text-gray-500">Price</div>
                        <div className="font-medium">{formatCurrency(product.price)}</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Stock</div>
                        <div className={"font-medium " + getStockStatusColor(product.stock, product.minStock)}>{product.stock}</div>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button variant="outline" className="flex-1">View</Button>
                      <Button variant="outline" className="flex-1">Edit</Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Empty state */}
              {filteredProducts.length === 0 && (
                <div className="text-center py-10">
                  <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p className="font-medium">No products found</p>
                  <p className="text-sm text-gray-500 mb-4">Start by adding a product or importing your catalog</p>
                  <div className="flex items-center justify-center gap-2">
                    <Button><Plus className="w-4 h-4 mr-2" /> Add Product</Button>
                    <SmartImportButton onImport={() => { /* no-op */ }} variant="outline" size="default" />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Low Stock Tab */}
        <TabsContent value="lowstock">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-orange-600" />
                Low Stock Products
              </CardTitle>
              <CardDescription>Products that need restocking</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {products.filter(p => p.stock <= p.minStock && p.stock > 0).map((product) => (
                  <div key={product.id} className="flex items-center justify-between p-4 rounded-lg border border-orange-200 bg-orange-50">
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-sm text-gray-600">Current: {product.stock} • Minimum: {product.minStock}</p>
                    </div>
                    <Button variant="outline" size="sm">Restock</Button>
                  </div>
                ))}

                {products.filter(p => p.stock <= p.minStock && p.stock > 0).length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-300" />
                    <p>All products are adequately stocked</p>
                    <p className="text-sm">No low stock alerts at this time</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Out of Stock Tab */}
        <TabsContent value="outofstock">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                Out of Stock Products
              </CardTitle>
              <CardDescription>Products that are completely out of stock</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {products.filter(p => p.stock === 0).map((product) => (
                  <div key={product.id} className="flex items-center justify-between p-4 rounded-lg border border-red-200 bg-red-50">
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-sm text-gray-600">SKU: {product.sku} • Last updated: {product.lastUpdated}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">Deactivate</Button>
                      <Button size="sm" className="bg-red-600 hover:bg-red-700">Urgent Restock</Button>
                    </div>
                  </div>
                ))}

                {products.filter(p => p.stock === 0).length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-300" />
                    <p>No products are out of stock</p>
                    <p className="text-sm">All products have available inventory</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Sticky mobile action bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden px-4 pb-[env(safe-area-inset-bottom)] pt-2 bg-white/95 backdrop-blur border-t shadow-lg">
        <div className="flex gap-2">
          <Button className="flex-1"><Plus className="w-4 h-4 mr-2" /> Add Product</Button>
          <Button variant="outline" className="flex-1" onClick={() => (window.location.href = '/dashboard/inventory-batches')}>
            <Calendar className="w-4 h-4 mr-2" /> Batches
          </Button>
        </div>
      </div>
    </div>
  );
}
