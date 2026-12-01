"use client";

import { ShoppingCart, Film, Home, Zap, Utensils, Tag, Trash2, Pencil, MessageSquareText } from 'lucide-react';
import './components.css';

export interface Expense {
  _id: string;
  amount: number;
  category: string;
  date: string;
  paidBy: string;
  description?: string;
  personalAmount?: number;
  personalFor?: string;
  editComment?: string;
  editedAt?: string;
  createdAt?: string;
}

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'Supermercado': return { icon: ShoppingCart, color: '#ffb7b2' };
    case 'Cine': return { icon: Film, color: '#b5ead7' };
    case 'Alquiler': return { icon: Home, color: '#c7ceea' };
    case 'Servicios': return { icon: Zap, color: '#e2f0cb' };
    case 'Salidas': return { icon: Utensils, color: '#ffdac1' };
    default: return { icon: Tag, color: '#f0e6f0' };
  }
};

export default function ExpenseList({
  expenses,
  onDelete,
  onEdit,
  categoryNumbers,
}: {
  expenses: Expense[];
  onDelete?: (id: string) => void;
  onEdit?: (expense: Expense) => void;
  categoryNumbers?: Record<string, number>;
}) {
  if (expenses.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
        No hay gastos para este mes. ¡Qué ahorro! 💸
      </div>
    );
  }

  return (
    <div className="expense-list">
      {expenses.map(expense => {
        const { icon: Icon, color } = getCategoryIcon(expense.category);
        const date = new Date(expense.date).toLocaleDateString('es-AR', {
          day: '2-digit',
          month: 'short'
        });

        const hasEditComment = Boolean(expense.editComment && expense.editComment.trim().length > 0);
        const isEdited = Boolean(expense.editedAt) || hasEditComment;
        const categoryNumber = categoryNumbers?.[expense._id] ?? 1;
        const displayCategory = categoryNumber > 1 ? `${expense.category} ${categoryNumber}` : expense.category;

        return (
          <div key={expense._id} className="expense-item card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px' }}>
            <div style={{ backgroundColor: color, padding: '12px', borderRadius: '16px', color: 'white', flexShrink: 0 }}>
              <Icon size={24} />
            </div>
            
            <div style={{ flex: 1, minWidth: 0 }}>
              <h4 style={{ margin: 0, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {displayCategory}
                {(expense.personalAmount ?? 0) > 0 && (
                  <span style={{ fontSize: '0.7rem', background: '#ffe4e1', color: 'var(--danger)', padding: '2px 8px', borderRadius: '10px' }}>
                    Incluye ${expense.personalAmount} de {expense.personalFor}
                  </span>
                )}
                {isEdited && !hasEditComment && (
                  <span className="edited-badge">Editado</span>
                )}
              </h4>
              
              {expense.description && (
                <div style={{ fontSize: '0.9rem', color: 'var(--text-main)', margin: '4px 0', fontStyle: 'italic' }}>
                  &ldquo;{expense.description}&rdquo;
                </div>
              )}

              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                {date} • Pagó: <strong>{expense.paidBy}</strong>
              </div>

              {hasEditComment && (
                <div className="edit-comment-box">
                  <MessageSquareText size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>Editado: &ldquo;{expense.editComment}&rdquo;</span>
                </div>
              )}
            </div>
            
            <div className="expense-right">
              <div className="expense-amount">
                ${expense.amount.toFixed(2)}
              </div>
              {(onEdit || onDelete) && (
                <div className="expense-actions">
                  {onEdit && (
                    <button
                      type="button"
                      onClick={() => onEdit(expense)}
                      className="icon-action-btn edit"
                      aria-label="Editar gasto"
                      title="Editar gasto"
                    >
                      <Pencil size={18} />
                    </button>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(expense._id)}
                      className="icon-action-btn delete"
                      aria-label="Eliminar gasto"
                      title="Eliminar gasto"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
