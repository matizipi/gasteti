"use client";

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowUpDown } from 'lucide-react';
import ExpenseList, { type Expense } from '@/components/ExpenseList';
import EditExpenseModal from '@/components/EditExpenseModal';

type SortOption = 'date' | 'category' | 'amount-desc' | 'amount-asc' | 'paidBy';

const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: 'date', label: 'Fecha' },
  { id: 'category', label: 'Categoría' },
  { id: 'amount-desc', label: 'Monto mayor' },
  { id: 'amount-asc', label: 'Monto menor' },
  { id: 'paidBy', label: 'Quién pagó' },
];

const compareChronological = (a: Expense, b: Expense) => {
  const dateDiff = new Date(a.date).getTime() - new Date(b.date).getTime();
  if (dateDiff !== 0) return dateDiff;
  const createdA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
  const createdB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
  if (createdA !== createdB) return createdA - createdB;
  return a._id.localeCompare(b._id);
};

function GastosContent() {
  const searchParams = useSearchParams();
  const view = searchParams.get('view') || 'current';
  
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1); // 1-12
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [expenseToDelete, setExpenseToDelete] = useState<string | null>(null);
  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('date');

  // If view is 'current', always force current month/year
  useEffect(() => {
    if (view === 'current') {
      const d = new Date();
      setSelectedMonth(d.getMonth() + 1);
      setSelectedYear(d.getFullYear());
    }
  }, [view]);

  useEffect(() => {
    async function fetchExpenses() {
      setLoading(true);
      try {
        const res = await fetch(`/api/expenses?month=${selectedMonth}&year=${selectedYear}`);
        const json = await res.json();
        if (json.success) {
          setExpenses(json.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchExpenses();
  }, [selectedMonth, selectedYear, view, refreshKey]);

  const requestDelete = (id: string) => {
    setExpenseToDelete(id);
  };

  const confirmDelete = async () => {
    if (!expenseToDelete) return;
    
    try {
      const res = await fetch(`/api/expenses/${expenseToDelete}`, { method: 'DELETE' });
      if (res.ok) {
        setExpenses(prev => prev.filter((exp) => exp._id !== expenseToDelete));
      }
    } catch (err) {
      console.error('Error deleting expense:', err);
    } finally {
      setExpenseToDelete(null);
    }
  };

  const categoryNumbers = useMemo(() => {
    const counts: Record<string, number> = {};
    const numbers: Record<string, number> = {};

    const chronological = [...expenses].sort(compareChronological);
    for (const exp of chronological) {
      const nextCount = (counts[exp.category] ?? 0) + 1;
      counts[exp.category] = nextCount;
      numbers[exp._id] = nextCount;
    }

    return numbers;
  }, [expenses]);

  const sortedExpenses = useMemo(() => {
    const list = [...expenses];
    switch (sortBy) {
      case 'category':
        return list.sort((a, b) => {
          const catDiff = a.category.localeCompare(b.category, 'es');
          if (catDiff !== 0) return catDiff;
          return (categoryNumbers[a._id] ?? 0) - (categoryNumbers[b._id] ?? 0);
        });
      case 'amount-desc':
        return list.sort((a, b) => {
          const diff = b.amount - a.amount;
          return diff !== 0 ? diff : compareChronological(b, a);
        });
      case 'amount-asc':
        return list.sort((a, b) => {
          const diff = a.amount - b.amount;
          return diff !== 0 ? diff : compareChronological(b, a);
        });
      case 'paidBy':
        return list.sort((a, b) => {
          const payerDiff = a.paidBy.localeCompare(b.paidBy, 'es');
          return payerDiff !== 0 ? payerDiff : compareChronological(b, a);
        });
      case 'date':
      default:
        return list.sort((a, b) => compareChronological(b, a));
    }
  }, [expenses, sortBy, categoryNumbers]);

  const totalGastado = expenses.reduce((acc, exp) => acc + exp.amount, 0);

  let matuNet = 0;
  const user1 = 'Matu';
  const user2 = 'Florcita';

  expenses.forEach((exp) => {
    const personal = exp.personalAmount || 0;
    const sharedAmount = exp.amount - personal;

    if (exp.paidBy === user1) {
      matuNet += sharedAmount / 2;
    } else if (exp.paidBy === user2) {
      matuNet -= sharedAmount / 2;
    }

    if (personal > 0) {
      if (exp.paidBy === user1 && exp.personalFor === user2) {
        matuNet += personal;
      } else if (exp.paidBy === user2 && exp.personalFor === user1) {
        matuNet -= personal;
      }
    }
  });

  let balanceText = "Están a mano 😊";
  let balanceAmount = 0;

  if (matuNet > 0) {
    balanceAmount = matuNet;
    balanceText = `${user2} le debe a ${user1}`;
  } else if (matuNet < 0) {
    balanceAmount = Math.abs(matuNet);
    balanceText = `${user1} le debe a ${user2}`;
  }

  const monthNames = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];

  return (
    <main className="container" style={{ paddingTop: '80px' }}>
      <h1 style={{ textAlign: 'center', margin: '0 0 20px 0', color: 'var(--primary)', fontSize: '2rem' }}>
        {view === 'current' ? 'Gastos del Mes' : 'Histórico de Gastos'}
      </h1>

      {view === 'history' && (
        <div className="card" style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
          <select 
            value={selectedMonth} 
            onChange={e => setSelectedMonth(Number(e.target.value))}
            style={{ width: 'auto', flex: 1 }}
          >
            {monthNames.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
          <select 
            value={selectedYear} 
            onChange={e => setSelectedYear(Number(e.target.value))}
            style={{ width: 'auto', flex: 1 }}
          >
            {[2024, 2025, 2026, 2027].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      )}

      <div className="card" style={{ textAlign: 'center', background: 'var(--secondary)', color: 'white', border: 'none', padding: '16px' }}>
        <h3 style={{ margin: 0, opacity: 0.9 }}>Total del Mes</h3>
        <div style={{ fontSize: '2.5rem', fontWeight: 800 }}>
          ${totalGastado.toFixed(2)}
        </div>
      </div>
      
      {totalGastado > 0 && (
        <div className="card" style={{ textAlign: 'center', background: 'white', border: '2px solid var(--primary)', padding: '16px', marginTop: '-12px', borderRadius: '16px' }}>
          <h4 style={{ margin: 0, color: 'var(--primary)', textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '1px' }}>Balance de Cuentas</h4>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '8px' }}>
            ${balanceAmount.toFixed(2)}
          </div>
          <div style={{ fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            {balanceText}
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '40px' }}>Cargando...</div>
      ) : (
        <>
          {expenses.length > 0 && (
            <div className="card sort-bar-card">
              <div className="sort-bar-label">
                <ArrowUpDown size={15} />
                <span>Ordenar por</span>
              </div>
              <div className="sort-pills" role="group" aria-label="Ordenar gastos">
                {SORT_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={sortBy === option.id}
                    className={`sort-pill ${sortBy === option.id ? 'active' : ''}`}
                    onClick={() => setSortBy(option.id)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <ExpenseList
            expenses={sortedExpenses}
            categoryNumbers={categoryNumbers}
            onDelete={requestDelete}
            onEdit={view === 'history' ? (expense) => setExpenseToEdit(expense) : undefined}
          />
        </>
      )}

      <EditExpenseModal
        expense={view === 'history' ? expenseToEdit : null}
        onClose={() => setExpenseToEdit(null)}
        onSaved={() => {
          setExpenseToEdit(null);
          setRefreshKey(prev => prev + 1);
        }}
      />

      {expenseToDelete && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>¿Eliminar gasto? 🥺</h3>
            <p>Se borrará este gasto permanentemente y el balance se recalculará automáticamente.</p>
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setExpenseToDelete(null)}>
                Mejor no
              </button>
              <button className="btn-confirm" onClick={confirmDelete}>
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function GastosPage() {
  return (
    <Suspense fallback={<div style={{ textAlign: 'center', marginTop: '40px', color: 'var(--primary)' }}>Cargando...</div>}>
      <GastosContent />
    </Suspense>
  );
}
