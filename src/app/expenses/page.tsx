'use client';

import React, { useState } from 'react';
import {
  Receipt,
  Plus,
  Trash2,
  TrendingDown,
  Calendar,
  X,
  CreditCard,
  IndianRupee,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { useCafeStore } from '@/lib/store/cafe-store';
import { ExpenseCategory, PaymentMethod } from '@/types';
import { formatCurrency, formatDateTime } from '@/lib/utils';

export default function ExpensesPage() {
  const { expenses, addExpense, deleteExpense } = useCafeStore();
  const [showAddModal, setShowAddModal] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('ingredients');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paidTo, setPaidTo] = useState('');
  const [notes, setNotes] = useState('');

  const totalExpenseSum = expenses.reduce((sum, e) => sum + e.amount, 0);

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !amount) return;

    addExpense({
      title,
      amount: parseFloat(amount) || 0,
      category,
      payment_method: paymentMethod,
      paid_to: paidTo,
      notes,
      expense_date: new Date().toISOString().split('T')[0],
    });

    setTitle('');
    setAmount('');
    setPaidTo('');
    setNotes('');
    setShowAddModal(false);
  };

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6 select-none">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-2 border-b border-[#E3E7DF]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1A2E05]">
            Daily Operational Expenses & Daybook
          </h1>
          <p className="text-xs text-[#656D5E]">
            Record petty cash outflows, utility payments, dairy restocks, and maintenance bills
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="primary" size="sm" onClick={() => setShowAddModal(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Record Expense
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-[#E3E7DF] bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-[#656D5E] uppercase tracking-wider">
              Total Recorded Outflows
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
              <TrendingDown className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-700">
              {formatCurrency(totalExpenseSum)}
            </div>
            <p className="text-[11px] text-[#656D5E] mt-1">{expenses.length} entries recorded</p>
          </CardContent>
        </Card>
      </div>

      {/* Expenses Table */}
      <Card className="border-[#E3E7DF] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs whitespace-nowrap">
            <thead>
              <tr className="border-b border-[#E3E7DF] bg-[#FFF8EC]/70 text-[#656D5E] font-semibold uppercase tracking-wider whitespace-nowrap">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Expense Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Paid To</th>
                <th className="py-3 px-4">Payment Mode</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-4 text-center text-zinc-400 whitespace-normal">
                    No operational expenses recorded yet. Click &quot;Record Expense&quot; above to log an outflow.
                  </td>
                </tr>
              ) : (
                expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#FFF8EC]/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-[#656D5E]">{exp.expense_date}</td>

                    <td className="py-3 px-4">
                      <span className="font-bold text-[#1A2E05] block">{exp.title}</span>
                      {exp.notes && <span className="text-[10px] text-zinc-400">{exp.notes}</span>}
                    </td>

                    <td className="py-3 px-4">
                      <Badge variant="outline" className="capitalize text-[10px]">
                        {exp.category}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-zinc-700">{exp.paid_to || '-'}</td>

                    <td className="py-3 px-4 uppercase font-semibold text-[#656D5E]">
                      {exp.payment_method || 'cash'}
                    </td>

                    <td className="py-3 px-4 font-mono font-bold text-sm text-[#1A2E05]">
                      {formatCurrency(exp.amount)}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteExpense(exp.id)}
                        className="h-7 px-2 text-zinc-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Expense Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleCreateExpense}
            className="bg-white rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E3E7DF]">
              <h3 className="font-bold text-sm text-[#1A2E05]">Record New Expense</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-zinc-400 hover:text-[#656D5E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 block mb-1">Expense Title *</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Milk & Dairy Daily Delivery"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Amount (₹) *</label>
                  <Input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full h-10 px-3 bg-white border border-[#E3E7DF] rounded-lg text-xs"
                  >
                    <option value="ingredients">Ingredients & Dairy</option>
                    <option value="electricity">Electricity / Water</option>
                    <option value="rent">Shop Rent</option>
                    <option value="salary">Staff Salary</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="transportation">Transportation</option>
                    <option value="other">Other Outflow</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Paid To Vendor</label>
                  <Input
                    value={paidTo}
                    onChange={(e) => setPaidTo(e.target.value)}
                    placeholder="e.g. Local Dairy Vendor"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                    className="w-full h-10 px-3 bg-white border border-[#E3E7DF] rounded-lg text-xs"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI / QR</option>
                    <option value="card">Card</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">Notes</label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Voucher or receipt reference..."
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddModal(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Expense
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
