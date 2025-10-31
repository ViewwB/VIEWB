import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRawMaterials } from '@/hooks/useRawMaterial';
import { useProducts } from '@/hooks/useProduct';
import { useRecipes } from '@/hooks/useRecipe';
import { useAddProductionPlan, useProductionPlans } from '@/hooks/useProductionPlan';
import BackButton from '@/components/BackButton';
import { Plus, Factory, TrendingUp, CheckCircle, Clock } from 'lucide-react';

export default function ProductionPage() {
  const { data: products } = useProducts();
  const { data: recipes } = useRecipes();
  const { data: materials } = useRawMaterials();
  const { data: plans } = useProductionPlans();
  const addPlan = useAddProductionPlan();

  const [recipeId, setRecipeId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [assignees, setAssignees] = useState<string[]>([]);
  const [assigneeInput, setAssigneeInput] = useState('');
  const [misc, setMisc] = useState(false);

  const selectedRecipe = useMemo(() => (recipes || []).find(r => r.id === recipeId), [recipes, recipeId]);
  const productId = selectedRecipe?.productId || '';

  const computed = useMemo(() => {
    if (!selectedRecipe) return { base: 0, total: 0, rows: [] as { materialId: string; name: string; required: number; unit: string; unitCost: number; cost: number; available: number; ok: boolean }[] };
    const mats = materials || [];
    const rows = (selectedRecipe.breakdown || []).map(b => {
      const mat = mats.find(m => m.id === b.materialId);
      const required = (b.quantity || 0) * (quantity || 0);
      const available = mat?.quantity ?? 0;
      const unitCost = mat?.unitPrice ?? b.unitCost ?? 0;
      const cost = unitCost * required;
      return { materialId: b.materialId, name: mat?.name || b.materialId, required, unit: mat?.unit || 'pcs', unitCost, cost, available, ok: available >= required };
    });
    const base = rows.reduce((s, r) => s + r.cost, 0);
    const total = misc ? base * 1.075 : base;
    return { base, total, rows };
  }, [selectedRecipe, materials, quantity, misc]);

  const addAssignee = () => {
    const v = assigneeInput.trim();
    if (!v) return;
    if (!assignees.includes(v)) setAssignees(prev => [...prev, v]);
    setAssigneeInput('');
  };
  const removeAssignee = (name: string) => setAssignees(prev => prev.filter(a => a !== name));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || !startDate || quantity <= 0) return;
    const safeEnd = endDate || startDate;
    const assignee = assignees.join(', ');
    await addPlan.mutateAsync({ productId, quantity, startDate, endDate: safeEnd, assignee } as any);
    setRecipeId(''); setQuantity(1); setStartDate(''); setEndDate(''); setAssignees([]); setMisc(false);
  };

  const plansArray = plans || [];
  const plannedOrders = plansArray.filter(p => p.status === 'planned').length;
  const ongoingOrders = plansArray.filter(p => p.status === 'ongoing').length;
  const completedOrders = plansArray.filter(p => p.status === 'completed').length;
  const delayedOrders = plansArray.filter(p => p.status === 'delayed').length;

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
        
        {/* Header Section */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 leading-tight mb-2">
                Production Planner
              </h1>
              <p className="text-sm sm:text-base text-gray-600">
                Schedule and manage production batches and orders
              </p>
            </div>

            <Button className="h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-6 flex items-center gap-2 flex-shrink-0 font-medium">
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">New Plan</span>
              <span className="sm:hidden">New</span>
            </Button>
          </div>
        </div>

        {/* Summary Bar - 2×2 Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-blue-700 mb-2 line-clamp-1">Planned Orders</p>
                  <div className="text-2xl sm:text-3xl font-bold text-blue-900">{plannedOrders}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-200 flex items-center justify-center flex-shrink-0">
                  <Factory className="h-5 w-5 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-yellow-700 mb-2 line-clamp-1">Ongoing</p>
                  <div className="text-2xl sm:text-3xl font-bold text-yellow-900">{ongoingOrders}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-yellow-200 flex items-center justify-center flex-shrink-0">
                  <Clock className="h-5 w-5 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-green-700 mb-2 line-clamp-1">Completed</p>
                  <div className="text-2xl sm:text-3xl font-bold text-green-900">{completedOrders}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-green-200 flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-red-700 mb-2 line-clamp-1">Delayed</p>
                  <div className="text-2xl sm:text-3xl font-bold text-red-900">{delayedOrders}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-red-200 flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="h-5 w-5 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Form Section */}
        <Card className="rounded-2xl shadow-sm border-gray-200 bg-white mb-6 sm:mb-8">
          <CardHeader className="border-b border-gray-200">
            <CardTitle className="text-lg sm:text-xl font-bold text-gray-900">Create New Production Plan</CardTitle>
            <CardDescription className="text-sm">Fill in the details to schedule a new production order</CardDescription>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <form onSubmit={submit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                <div>
                  <Label htmlFor="recipe" className="text-sm font-semibold text-gray-900 mb-2 block">Recipe</Label>
                  <Select value={recipeId} onValueChange={setRecipeId}>
                    <SelectTrigger id="recipe" className="h-11 rounded-lg border-gray-300">
                      <SelectValue placeholder="Select recipe" />
                    </SelectTrigger>
                    <SelectContent>
                      {(recipes || []).map(r => {
                        const prodName = (products || []).find(p => p.id === r.productId)?.name || r.productId;
                        return <SelectItem key={r.id} value={r.id}>{prodName}</SelectItem>;
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="quantity" className="text-sm font-semibold text-gray-900 mb-2 block">Quantity to Produce</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={e => setQuantity(Number(e.target.value))}
                    className="h-11 rounded-lg border-gray-300"
                  />
                </div>
                <div>
                  <Label htmlFor="startDate" className="text-sm font-semibold text-gray-900 mb-2 block">Start Date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="h-11 rounded-lg border-gray-300"
                  />
                </div>
                <div>
                  <Label htmlFor="endDate" className="text-sm font-semibold text-gray-900 mb-2 block">End Date (optional)</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="h-11 rounded-lg border-gray-300"
                  />
                </div>
              </div>

              <div>
                <Label className="text-sm font-semibold text-gray-900 mb-2 block">Assigned Staff (optional)</Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    value={assigneeInput}
                    onChange={e => setAssigneeInput(e.target.value)}
                    placeholder="Type a name and press Add"
                    className="h-11 rounded-lg border-gray-300 flex-1"
                  />
                  <Button type="button" variant="outline" onClick={addAssignee} className="h-11 rounded-lg font-medium">
                    Add
                  </Button>
                </div>
                {assignees.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {assignees.map(a => (
                      <Badge key={a} variant="outline" className="px-3 py-1 rounded-lg text-xs bg-gray-50">
                        {a}
                        <button
                          type="button"
                          onClick={() => removeAssignee(a)}
                          className="ml-2 text-gray-500 hover:text-gray-700"
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="misc"
                  type="checkbox"
                  checked={misc}
                  onChange={e => setMisc(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <Label htmlFor="misc" className="text-sm font-medium text-gray-700">Add 7.5% miscellaneous cost</Label>
              </div>

              {selectedRecipe && (
                <div className="border border-gray-200 rounded-xl p-4 sm:p-6 bg-gray-50">
                  <div className="font-semibold text-gray-900 mb-3">Recipe Breakdown</div>
                  <div className="text-sm text-gray-600 mb-4">
                    Product: <span className="font-medium">{(products || []).find(p => p.id === selectedRecipe.productId)?.name || selectedRecipe.productId}</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-white border-b border-gray-200">
                          <th className="px-3 sm:px-4 py-3 text-left font-semibold text-gray-900">Material</th>
                          <th className="px-3 sm:px-4 py-3 text-right font-semibold text-gray-900">Required</th>
                          <th className="px-3 sm:px-4 py-3 text-right font-semibold text-gray-900">Unit Cost</th>
                          <th className="px-3 sm:px-4 py-3 text-right font-semibold text-gray-900">Line Cost</th>
                          <th className="px-3 sm:px-4 py-3 text-left font-semibold text-gray-900">Availability</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {computed.rows.map(r => (
                          <tr key={r.materialId} className="hover:bg-white/50 transition-colors">
                            <td className="px-3 sm:px-4 py-3 text-sm text-gray-900">{r.name}</td>
                            <td className="px-3 sm:px-4 py-3 text-right text-sm text-gray-900">{r.required.toFixed(2)} {r.unit}</td>
                            <td className="px-3 sm:px-4 py-3 text-right text-sm text-gray-900">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(r.unitCost)}</td>
                            <td className="px-3 sm:px-4 py-3 text-right text-sm text-gray-900 font-medium">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(r.cost)}</td>
                            <td className="px-3 sm:px-4 py-3 text-sm">{r.ok ? <span className="text-green-600 font-medium">In stock ({r.available})</span> : <span className="text-red-600 font-medium">Shortfall ({r.available} / {r.required.toFixed(2)})</span>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-end gap-4 sm:gap-8 mt-4 pt-4 border-t border-gray-200 text-sm">
                    <div>
                      <span className="text-gray-600">Base cost:</span>
                      <span className="ml-2 font-semibold text-gray-900">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(computed.base)}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Total cost:</span>
                      <span className="ml-2 font-semibold text-gray-900">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(computed.total)}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4 border-t border-gray-200">
                <div className="text-sm sm:text-base">
                  <span className="text-gray-600">Total Production Cost:</span>
                  <span className="ml-2 font-bold text-gray-900 text-lg">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(computed.total)}</span>
                </div>
                <Button
                  type="submit"
                  disabled={!selectedRecipe || !startDate || addPlan.isPending}
                  className="h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-6 font-medium disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                >
                  {addPlan.isPending ? 'Saving...' : 'Create Production Order'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Production Plans List */}
        <Card className="rounded-2xl shadow-sm border-gray-200 bg-white">
          <CardHeader className="border-b border-gray-200">
            <CardTitle className="text-lg sm:text-xl font-bold text-gray-900">Production Plans</CardTitle>
            <CardDescription className="text-sm">View and manage all production orders</CardDescription>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            {plansArray.length === 0 ? (
              <div className="text-center py-12">
                <Factory className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-600 font-medium mb-1">No production plans yet</p>
                <p className="text-sm text-gray-500">Create your first production order to get started</p>
              </div>
            ) : (
              <div className="hidden md:block">
                <div className="overflow-x-auto rounded-xl border border-gray-200">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-4 sm:px-6 py-3 text-left font-semibold text-gray-900">Product</th>
                        <th className="px-4 sm:px-6 py-3 text-right font-semibold text-gray-900">Quantity</th>
                        <th className="px-4 sm:px-6 py-3 text-right font-semibold text-gray-900">Total Cost</th>
                        <th className="px-4 sm:px-6 py-3 text-left font-semibold text-gray-900">Dates</th>
                        <th className="px-4 sm:px-6 py-3 text-left font-semibold text-gray-900">Assignee</th>
                        <th className="px-4 sm:px-6 py-3 text-left font-semibold text-gray-900">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {plansArray.map(pl => (
                        <tr key={pl.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-4 sm:px-6 py-4 text-gray-900 font-medium truncate">{(products || []).find(p => p.id === pl.productId)?.name || pl.productId}</td>
                          <td className="px-4 sm:px-6 py-4 text-right text-gray-900">{pl.quantity}</td>
                          <td className="px-4 sm:px-6 py-4 text-right text-gray-900 font-medium">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(pl.batchCost || 0)}</td>
                          <td className="px-4 sm:px-6 py-4 text-gray-600 text-sm">{pl.startDate} → {pl.endDate}</td>
                          <td className="px-4 sm:px-6 py-4 text-gray-600 text-sm line-clamp-1">{pl.assignee || '-'}</td>
                          <td className="px-4 sm:px-6 py-4">
                            <Badge className={`rounded-lg text-xs font-medium ${
                              pl.status === 'completed' ? 'bg-green-100 text-green-800' :
                              pl.status === 'ongoing' ? 'bg-yellow-100 text-yellow-800' :
                              pl.status === 'delayed' ? 'bg-red-100 text-red-800' :
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {pl.status.charAt(0).toUpperCase() + pl.status.slice(1)}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile view */}
                <div className="md:hidden space-y-4">
                  {plansArray.map(pl => (
                    <Card key={pl.id} className="rounded-2xl shadow-sm border-gray-200 bg-white hover:shadow-md transition-all">
                      <CardContent className="p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-3 mb-4">
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-gray-900 truncate mb-1">{(products || []).find(p => p.id === pl.productId)?.name || pl.productId}</div>
                            <Badge className={`rounded-lg text-xs font-medium inline-block ${
                              pl.status === 'completed' ? 'bg-green-100 text-green-800' :
                              pl.status === 'ongoing' ? 'bg-yellow-100 text-yellow-800' :
                              pl.status === 'delayed' ? 'bg-red-100 text-red-800' :
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {pl.status.charAt(0).toUpperCase() + pl.status.slice(1)}
                            </Badge>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                          <div>
                            <div className="text-xs text-gray-500 mb-1">Quantity</div>
                            <div className="font-semibold text-gray-900">{pl.quantity}</div>
                          </div>
                          <div>
                            <div className="text-xs text-gray-500 mb-1">Total Cost</div>
                            <div className="font-semibold text-gray-900">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(pl.batchCost || 0)}</div>
                          </div>
                          <div>
                            <div className="text-xs text-gray-500 mb-1">Dates</div>
                            <div className="text-xs text-gray-600">{pl.startDate} → {pl.endDate}</div>
                          </div>
                          <div>
                            <div className="text-xs text-gray-500 mb-1">Assignee</div>
                            <div className="text-xs text-gray-600 line-clamp-1">{pl.assignee || '-'}</div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
