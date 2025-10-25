import { Dialog, DialogContent, DialogHeader, DialogBody, DialogFooter, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ExpenseSchema, ExpenseCategoryEnum, type ExpenseInput } from '@/lib/validators/expense';
import { useAddExpense } from '@/hooks/useExpense';
import { useToast } from '@/hooks/use-toast';

export default function AddExpenseModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const { register, handleSubmit, formState: { errors }, reset } = useForm<ExpenseInput>({ resolver: zodResolver(ExpenseSchema), defaultValues: { amount: 0 } as any });
  const addMutation = useAddExpense();

  const onSubmit = (data: ExpenseInput) => {
    addMutation.mutate(data, {
      onSuccess: () => { toast({ title: 'Expense added' }); reset(); onClose(); },
      onError: () => { toast({ title: 'Failed to add expense', variant: 'destructive' }); }
    });
  };

  return (
    <Dialog open={open} onOpenChange={(v)=>{ if(!v) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Expense</DialogTitle>
          <DialogDescription>Record an outgoing payment.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-1.5">
              <Label>Amount</Label>
              <Input type="number" step="0.01" {...register('amount', { valueAsNumber: true })} />
              {errors.amount && <p className="form-field-error">{errors.amount.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <select {...register('category')} className="h-11 px-3 rounded-lg border border-input bg-background w-full focus:outline-none focus:ring-2 focus:ring-primary/30">
                {ExpenseCategoryEnum.options.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.category && <p className="form-field-error">{errors.category.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Description (optional)</Label>
              <Input {...register('description')} />
            </div>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="flex-1 sm:flex-none">Cancel</Button>
          <Button type="submit" onClick={handleSubmit(onSubmit)} disabled={addMutation.isPending} className="flex-1 sm:flex-none">
            {addMutation.isPending ? 'Saving...' : 'Add Expense'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
