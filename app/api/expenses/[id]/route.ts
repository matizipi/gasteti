import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import Expense from '@/models/Expense';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await dbConnect();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: 'ID de gasto inválido' }, { status: 400 });
    }

    const body = await request.json();

    const parsedAmount = Number(body.amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ success: false, error: 'El monto total debe ser un número mayor a 0' }, { status: 400 });
    }

    const category = typeof body.category === 'string' ? body.category.trim() : '';
    if (!category) {
      return NextResponse.json({ success: false, error: 'La categoría es obligatoria' }, { status: 400 });
    }

    const paidBy = typeof body.paidBy === 'string' ? body.paidBy.trim() : '';
    if (!paidBy) {
      return NextResponse.json({ success: false, error: 'Debes indicar quién pagó el gasto' }, { status: 400 });
    }

    const parsedDate = new Date(body.date);
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json({ success: false, error: 'La fecha ingresada no es válida' }, { status: 400 });
    }

    const parsedPersonalAmount = body.personalAmount !== undefined && body.personalAmount !== null && body.personalAmount !== ''
      ? Number(body.personalAmount)
      : 0;
    if (!Number.isFinite(parsedPersonalAmount) || parsedPersonalAmount < 0 || parsedPersonalAmount > parsedAmount) {
      return NextResponse.json({ success: false, error: 'El monto personal debe estar entre 0 y el monto total' }, { status: 400 });
    }

    const personalFor = parsedPersonalAmount > 0 && typeof body.personalFor === 'string'
      ? body.personalFor.trim()
      : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const editComment = typeof body.editComment === 'string' ? body.editComment.trim().slice(0, 300) : '';

    const updateData = {
      amount: parsedAmount,
      category,
      paidBy,
      date: parsedDate,
      description,
      personalAmount: parsedPersonalAmount,
      personalFor,
      editComment,
      editedAt: new Date(),
    };

    const updatedExpense = await Expense.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updatedExpense) {
      return NextResponse.json({ success: false, error: 'Expense not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updatedExpense }, { status: 200 });
  } catch {
    return NextResponse.json({ success: false, error: 'Failed to update expense' }, { status: 400 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await dbConnect();
    const { id } = await params;

    const deletedExpense = await Expense.findByIdAndDelete(id);

    if (!deletedExpense) {
      return NextResponse.json({ success: false, error: 'Expense not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: {} }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to delete expense' }, { status: 400 });
  }
}
