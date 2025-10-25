import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import KPICard from '@/components/account/KPICard';
import PendingSalesTable from '@/components/account/PendingSalesTable';
import ExpenseList from '@/components/account/ExpenseList';
import AddExpenseModal from '@/components/account/AddExpenseModal';
import { useSaleInvoices } from '@/hooks/useSaleInvoice';
import { useExpenses } from '@/hooks/useExpense';
import { useState, useMemo } from 'react';

export default function AccountPage() {
  const { data: invoices, refetch: refetchInvoices } = useSaleInvoices();
  const { data: expenses } = useExpenses();
  const [open, setOpen] = useState(false);

  const totals = useMemo(() => {
    const receivable = (invoices || []).filter(i => i.paymentStatus === 'Pending').reduce((s, i) => s + (i.totalAmount || 0), 0);
    const paid = (expenses || []).reduce((s, e) => s + (e.amount || 0), 0);
    return { receivable, paid };
  }, [invoices, expenses]);

  return (
    <div className="min-h-screen bg-gray-50 pb-12 safe-bottom">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 truncate">Account</h2>
          <Button size="default" className="w-full sm:w-auto" onClick={()=>setOpen(true)}>Add Expense</Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-2 gap-3 sm:gap-4 md:gap-6 mb-8">
          <KPICard title="Amount to be RECEIVED" amount={totals.receivable} accent="green" />
          <KPICard title="Amount to be PAID" amount={totals.paid} accent="red" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
          <Card className="shadow-md border-0">
            <CardHeader>
              <CardTitle className="text-lg sm:text-xl">Receivables</CardTitle>
            </CardHeader>
            <CardContent>
              <PendingSalesTable onChanged={()=>refetchInvoices()} />
            </CardContent>
          </Card>
          <Card className="shadow-md border-0">
            <CardHeader>
              <CardTitle className="text-lg sm:text-xl">Expenses</CardTitle>
            </CardHeader>
            <CardContent>
              <ExpenseList />
            </CardContent>
          </Card>
        </div>

        <AddExpenseModal open={open} onClose={()=>setOpen(false)} />
      </div>
    </div>
  );
}
