import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
  Archive
} from 'lucide-react';
import { usePermissions } from '@/lib/permissions';
import { dataManager } from '@/lib/data-manager';
import BackButton from '@/components/BackButton';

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

// Products are now loaded from data manager - no mock data

export default function Products() {
  const permissions = usePermissions();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    // Load products from data manager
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
  
  if (!permissions.hasPermission('addEditDeleteProducts') && !permissions.hasPermission('view_orders')) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Access Restricted</h3>
            <p className="text-gray-500">You don't have permission to manage products.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const canEdit = permissions.hasPermission('addEditDeleteProducts');
  
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ['all', ...Array.from(new Set(products.map(p => p.category)))];
  
  const getStatusBadge = (product: Product) => {
    if (product.status === 'out_of_stock' || product.stock === 0) {
      return <Badge variant="destructive" className="text-xs">Out of Stock</Badge>;
    }
    if (product.stock <= product.minStock) {
      return <Badge variant="secondary" className="text-xs bg-yellow-100 text-yellow-800">Low Stock</Badge>;
    }
    if (product.status === 'inactive') {
      return <Badge variant="secondary" className="text-xs">Inactive</Badge>;
    }
    return <Badge variant="default" className="text-xs bg-green-100 text-green-800">Active</Badge>;
  };

  return (
    <div className="container-responsive pb-sticky">
      {/* Header Section */}
      <div className="mb-6 sm:mb-8">
        <BackButton className="mb-4" />
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">Products & Catalog</h1>
            <p className="text-sm sm:text-base text-gray-600">
              Manage your product catalog and inventory efficiently
            </p>
          </div>

          {canEdit && (
            <Button className="h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-6 flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </Button>
          )}
        </div>
      </div>

      {/* Product Summary Cards - 2x2 on mobile, 4x1 on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 sm:mb-8">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 pt-4 px-4">
            <div className="flex-1">
              <CardTitle className="text-xs sm:text-sm font-medium text-blue-700 mb-1">Total Products</CardTitle>
              <div className="text-lg sm:text-2xl font-bold text-blue-900 mb-1">{products.length}</div>
              <p className="text-xs text-blue-600">
                {products.filter(p => p.status === 'active').length} active
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-200 flex items-center justify-center flex-shrink-0">
              <Package className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-200 rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 pt-4 px-4">
            <div className="flex-1">
              <CardTitle className="text-xs sm:text-sm font-medium text-yellow-700 mb-1">Low Stock</CardTitle>
              <div className="text-lg sm:text-2xl font-bold text-yellow-900 mb-1">
                {products.filter(p => p.stock <= p.minStock && p.stock > 0).length}
              </div>
              <p className="text-xs text-yellow-600">Need restocking</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-yellow-200 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
            </div>
          </CardHeader>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 pt-4 px-4">
            <div className="flex-1">
              <CardTitle className="text-xs sm:text-sm font-medium text-red-700 mb-1">Out of Stock</CardTitle>
              <div className="text-lg sm:text-2xl font-bold text-red-900 mb-1">
                {products.filter(p => p.stock === 0).length}
              </div>
              <p className="text-xs text-red-600">Needs attention</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-red-200 flex items-center justify-center flex-shrink-0">
              <Archive className="h-5 w-5 text-red-600" />
            </div>
          </CardHeader>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 pt-4 px-4">
            <div className="flex-1">
              <CardTitle className="text-xs sm:text-sm font-medium text-green-700 mb-1">Total Value</CardTitle>
              <div className="text-lg sm:text-2xl font-bold text-green-900 mb-1">
                ₹{(products.reduce((acc, p) => acc + (p.price * p.stock), 0) / 100000).toFixed(1)}L
              </div>
              <p className="text-xs text-green-600">Inventory value</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-green-200 flex items-center justify-center flex-shrink-0">
              <BarChart3 className="h-5 w-5 text-green-600" />
            </div>
          </CardHeader>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Product Catalog</CardTitle>
          <CardDescription>Search and filter your products</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search products by name or SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <div className="flex gap-2">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {categories.map(category => (
                  <option key={category} value={category}>
                    {category === 'all' ? 'All Categories' : category}
                  </option>
                ))}
              </select>
              
              <Button variant="outline" size="sm">
                <Filter className="w-4 h-4 mr-2" />
                More Filters
              </Button>
            </div>
          </div>

          {/* Products Table */}
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-900">Product</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900">SKU</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900">Category</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900">Price</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900">Stock</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-4 px-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gray-200 rounded-lg flex items-center justify-center">
                          <Package className="w-5 h-5 text-gray-500" />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{product.name}</div>
                          <div className="text-sm text-gray-500">Updated {product.lastUpdated}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-sm text-gray-900 font-mono">{product.sku}</td>
                    <td className="py-4 px-4 text-sm text-gray-900">{product.category}</td>
                    <td className="py-4 px-4 text-sm text-gray-900 font-medium">₹{product.price.toLocaleString()}</td>
                    <td className="py-4 px-4 text-sm">
                      <div className="flex items-center space-x-2">
                        <span className={`font-medium ${product.stock <= product.minStock ? 'text-red-600' : 'text-gray-900'}`}>
                          {product.stock}
                        </span>
                        {product.stock <= product.minStock && product.stock > 0 && (
                          <AlertTriangle className="w-4 h-4 text-yellow-500" />
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4">{getStatusBadge(product)}</td>
                    <td className="py-4 px-4">
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm">
                          <Eye className="w-4 h-4" />
                        </Button>
                        {canEdit && (
                          <>
                            <Button variant="ghost" size="sm">
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredProducts.length === 0 && (
            <div className="text-center py-12">
              <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No products found</h3>
              <p className="text-gray-500 mb-4">
                {searchTerm || selectedCategory !== 'all' 
                  ? 'Try adjusting your search or filter criteria.' 
                  : 'Start by adding your first product to the catalog.'
                }
              </p>
              {canEdit && (
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Product
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
