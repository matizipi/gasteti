"use client";

import { useState, useEffect, useRef, useId } from 'react';
import { ShoppingCart, Film, Home, Zap, Utensils, ChevronDown, ChevronUp, X } from 'lucide-react';
import type { Expense } from './ExpenseList';
import './components.css';

const CATEGORIES = [
  { id: 'Supermercado', icon: ShoppingCart, color: '#ffb7b2' },
  { id: 'Cine', icon: Film, color: '#b5ead7' },
  { id: 'Alquiler', icon: Home, color: '#c7ceea' },
  { id: 'Servicios', icon: Zap, color: '#e2f0cb' },
  { id: 'Salidas', icon: Utensils, color: '#ffdac1' },
];

interface EditExpenseModalProps {
  expense: Expense | null;
  onClose: () => void;
  onSaved: (updated: Expense) => void;
}

export default function EditExpenseModal({ expense, onClose, onSaved }: EditExpenseModalProps) {
  if (!expense) return null;
  return (
    <EditExpenseDialogContent
      key={expense._id}
      expense={expense}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function EditExpenseDialogContent({
  expense,
  onClose,
  onSaved,
}: {
  expense: Expense;
  onClose: () => void;
  onSaved: (updated: Expense) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formId = useId();
  const titleId = useId();
  const amountId = useId();
  const descId = useId();
  const dateId = useId();
  const personalSwitchId = useId();
  const personalAmountId = useId();
  const commentId = useId();
  const commentHintId = useId();

  const existingPersonal = expense.personalAmount ?? 0;
  const hasPersonal = existingPersonal > 0;
  const initialFullyPersonal = hasPersonal && Math.abs(existingPersonal - expense.amount) < 0.001;

  const [amount, setAmount] = useState(String(expense.amount));
  const [category, setCategory] = useState(expense.category);
  const [description, setDescription] = useState(expense.description || '');
  const [date, setDate] = useState(new Date(expense.date).toISOString().split('T')[0]);
  const [paidBy, setPaidBy] = useState(expense.paidBy);

  const [showAdvanced, setShowAdvanced] = useState(hasPersonal);
  const [isFullyPersonal, setIsFullyPersonal] = useState(initialFullyPersonal);
  const [personalAmount, setPersonalAmount] = useState(
    hasPersonal && !initialFullyPersonal ? String(existingPersonal) : ''
  );
  const [personalFor, setPersonalFor] = useState(expense.personalFor || 'Matu');

  const [editComment, setEditComment] = useState(expense.editComment || '');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  const parseAmount = (val: string) => Number(val.replace(',', '.'));

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const val = e.target.value.replace(/[^0-9.,]/g, '');
    setter(val);
    if (error) setError('');
  };

  const handleDialogClose = () => {
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedAmount = parseAmount(amount);
    if (!amount || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Ingresá un monto total válido mayor a 0.');
      return;
    }

    if (!date || Number.isNaN(new Date(date).getTime())) {
      setError('Ingresá una fecha válida.');
      return;
    }

    const finalPersonalAmount = isFullyPersonal
      ? parsedAmount
      : (personalAmount ? parseAmount(personalAmount) : 0);

    if (!Number.isFinite(finalPersonalAmount) || finalPersonalAmount < 0 || finalPersonalAmount > parsedAmount) {
      setError('El monto personal debe ser mayor o igual a 0 y no superar el monto total.');
      return;
    }

    const finalPersonalFor = (isFullyPersonal || finalPersonalAmount > 0) ? personalFor : '';

    setIsSubmitting(true);
    setError('');

    try {
      const res = await fetch(`/api/expenses/${expense._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parsedAmount,
          category,
          description,
          date: new Date(date),
          paidBy,
          personalAmount: finalPersonalAmount,
          personalFor: finalPersonalFor,
          editComment: editComment.trim(),
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'No se pudieron guardar los cambios.');
        return;
      }

      onSaved(json.data);
    } catch (err) {
      console.error('Error updating expense:', err);
      setError('Ocurrió un error de conexión al guardar los cambios.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="kawaii-dialog"
      aria-labelledby={titleId}
      onClose={handleDialogClose}
    >
      <div className="edit-modal-header">
        <h1 id={titleId} className="edit-modal-title">Editar Gasto</h1>
        <button
          type="button"
          className="close-btn"
          onClick={onClose}
          aria-label="Cerrar"
        >
          <X size={20} color="var(--text-muted)" />
        </button>
      </div>

      <form id={formId} onSubmit={handleSubmit} className="edit-modal-scroll expense-form">
        <div className="form-group">
          <label htmlFor={amountId}>Monto Total</label>
          <div className="amount-input-wrapper">
            <span className="currency-symbol">$</span>
            <input
              id={amountId}
              name="amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => handleAmountChange(e, setAmount)}
              placeholder="0.00"
              required
              autoFocus
              style={{ paddingLeft: '40px', fontSize: '1.35rem', fontWeight: 'bold' }}
            />
          </div>
        </div>

        <div className="form-group">
          <label>Categoría</label>
          <div className="category-grid">
            {CATEGORIES.map(cat => {
              const Icon = cat.icon;
              const isSelected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={isSelected}
                  className={`category-item category-btn ${isSelected ? 'selected' : ''}`}
                  onClick={() => setCategory(cat.id)}
                  style={{ backgroundColor: isSelected ? cat.color : '#faf7fa' }}
                >
                  <Icon size={22} color={isSelected ? '#fff' : 'var(--text-muted)'} />
                  <span>{cat.id}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor={descId}>Descripción (Opcional)</label>
          <input
            id={descId}
            name="description"
            type="text"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (error) setError('');
            }}
            placeholder="Ej: Compra mensual, Entradas Deadpool..."
          />
        </div>

        <div className="form-group">
          <label htmlFor={dateId}>Fecha</label>
          <input
            id={dateId}
            name="date"
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (error) setError('');
            }}
            required
          />
        </div>

        <div className="form-group">
          <label>¿Quién pagó el total?</label>
          <div className="user-toggle">
            <button
              type="button"
              aria-pressed={paidBy === 'Matu'}
              className={`toggle-btn ${paidBy === 'Matu' ? 'active' : ''}`}
              onClick={() => setPaidBy('Matu')}
            >
              Matu
            </button>
            <button
              type="button"
              aria-pressed={paidBy === 'Florcita'}
              className={`toggle-btn ${paidBy === 'Florcita' ? 'active' : ''}`}
              onClick={() => setPaidBy('Florcita')}
            >
              Florcita
            </button>
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <button
            type="button"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced(!showAdvanced)}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            Más detalles (Gasto personal)
          </button>

          {showAdvanced && (
            <div style={{ marginTop: '12px', padding: '16px', backgroundColor: '#faf7fa', borderRadius: '16px' }}>
              <div className="form-group" style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <label style={{ margin: 0, flex: 1, cursor: 'pointer' }} htmlFor={personalSwitchId}>
                  ¿Es un gasto 100% personal?
                </label>
                <button
                  id={personalSwitchId}
                  type="button"
                  role="switch"
                  aria-checked={isFullyPersonal}
                  className={`toggle-switch ${isFullyPersonal ? 'active' : ''}`}
                  style={{ border: 'none' }}
                  onClick={() => {
                    setIsFullyPersonal(!isFullyPersonal);
                    if (error) setError('');
                  }}
                >
                  <span className="toggle-switch-handle"></span>
                </button>
              </div>

              {!isFullyPersonal && (
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label htmlFor={personalAmountId}>Monto Personal Parcial (No se divide)</label>
                  <div className="amount-input-wrapper">
                    <span className="currency-symbol" style={{ fontSize: '1rem', left: '12px' }}>$</span>
                    <input
                      id={personalAmountId}
                      name="personalAmount"
                      type="text"
                      inputMode="decimal"
                      value={personalAmount}
                      onChange={(e) => handleAmountChange(e, setPersonalAmount)}
                      placeholder="0.00"
                      style={{ paddingLeft: '28px' }}
                    />
                  </div>
                </div>
              )}

              {(isFullyPersonal || parseAmount(personalAmount) > 0) && (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>¿Para quién es este monto personal?</label>
                  <div className="user-toggle">
                    <button
                      type="button"
                      aria-pressed={personalFor === 'Matu'}
                      className={`toggle-btn ${personalFor === 'Matu' ? 'active' : ''}`}
                      onClick={() => setPersonalFor('Matu')}
                    >
                      Matu
                    </button>
                    <button
                      type="button"
                      aria-pressed={personalFor === 'Florcita'}
                      className={`toggle-btn ${personalFor === 'Florcita' ? 'active' : ''}`}
                      onClick={() => setPersonalFor('Florcita')}
                    >
                      Florcita
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="form-group">
          <label htmlFor={commentId}>Motivo de la edición (Opcional)</label>
          <textarea
            id={commentId}
            name="editComment"
            className="edit-comment-textarea"
            rows={3}
            maxLength={300}
            value={editComment}
            onChange={(e) => setEditComment(e.target.value)}
            placeholder="Ej: Lo edité porque me equivoqué en el monto"
            aria-describedby={commentHintId}
          />
          <p id={commentHintId} style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '6px' }}>
            Se mostrará en el gasto para recordar por qué se modificó.
          </p>
        </div>

        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
      </form>

      <div className="edit-modal-footer">
        <button
          type="button"
          className="btn-cancel"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancelar
        </button>
        <button
          type="submit"
          form={formId}
          className="btn btn-primary"
          style={{ flex: 1 }}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Guardando...' : 'Guardar cambios'}
        </button>
      </div>
    </dialog>
  );
}
