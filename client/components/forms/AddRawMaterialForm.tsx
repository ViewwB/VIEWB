import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RawMaterialSchema, type RawMaterialInput } from '@/lib/validators/rawMaterial';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAddRawMaterial } from '@/hooks/useRawMaterial';

const unitOptions = [
  { value: 'pcs', label: 'Pieces' },
  { value: 'gm', label: 'Grams' },
  { value: 'kg', label: 'Kilograms' },
  { value: 'ml', label: 'Milliliters' },
  { value: 'ltr', label: 'Liters' }
];

export default function AddRawMaterialForm({ onSuccess }: { onSuccess?: () => void }) {
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<RawMaterialInput>({
    resolver: zodResolver(RawMaterialSchema),
    defaultValues: { unit: 'pcs' as any }
  });
  const quantity = watch('quantity');
  const totalPrice = watch('totalPrice');
  const unitPrice = useMemo(() => {
    if (!quantity || !totalPrice) return 0;
    if (quantity <= 0) return 0;
    return Number((totalPrice / quantity).toFixed(4));
  }, [quantity, totalPrice]);

  useEffect(() => {
    setValue('unitPrice' as any, unitPrice);
  }, [unitPrice, setValue]);

  const addMutation = useAddRawMaterial();

  const onSubmit = (data: RawMaterialInput) => {
    addMutation.mutate(data, { onSuccess: () => onSuccess?.() });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-1.5">
        <Label>Product name</Label>
        <Input {...register('name')} placeholder="e.g., Sugar" />
        {errors.name && <p className="form-field-error">{errors.name.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label>Category</Label>
        <Input {...register('category')} placeholder="e.g., Sweeteners" />
        {errors.category && <p className="form-field-error">{errors.category.message}</p>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="space-y-1.5">
          <Label>Quantity</Label>
          <Input type="number" step="0.0001" {...register('quantity', { valueAsNumber: true })} placeholder="e.g., 500" />
          {errors.quantity && <p className="form-field-error">{errors.quantity.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label>Unit</Label>
          <select {...register('unit')} className="h-11 px-3 rounded-lg border border-input bg-background w-full focus:outline-none focus:ring-2 focus:ring-primary/30">
            {unitOptions.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="space-y-1.5">
          <Label>Total price paid</Label>
          <Input type="number" step="0.01" {...register('totalPrice', { valueAsNumber: true })} placeholder="e.g., 2500" />
          {errors.totalPrice && <p className="form-field-error">{errors.totalPrice.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label>Price per unit (auto)</Label>
          <Input value={unitPrice} disabled />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="space-y-1.5">
          <Label>Warehouse (optional)</Label>
          <Input {...register('warehouse')} placeholder="e.g., Main Warehouse" />
        </div>
        <div className="space-y-1.5">
          <Label>Expiry (optional)</Label>
          <Input type="date" {...register('expiry')} />
        </div>
      </div>
      <div className="pt-4">
        <Button type="submit" className="w-full" disabled={addMutation.isPending}>
          {addMutation.isPending ? 'Saving...' : 'Add Raw Material'}
        </Button>
      </div>
    </form>
  );
}
