import { NextResponse } from 'next/server';
import { db } from '@/db';
import { employees } from '@/db/schema';

export async function DELETE() {
  try {
    await db.delete(employees);
    return NextResponse.json({ success: true, message: 'All data cleared successfully' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to clear data' }, { status: 500 });
  }
}
