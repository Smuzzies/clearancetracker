import { NextResponse } from 'next/server';
import { db } from '@/db';
import { employees } from '@/db/schema';
import { desc } from 'drizzle-orm';

export async function GET() {
  try {
    const allEmployees = await db.select().from(employees).orderBy(desc(employees.lastUpdated));
    return NextResponse.json(allEmployees);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch employees' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const now = new Date().toISOString();
    
    const newEmployee = await db.insert(employees).values({
      ...body,
      lastUpdated: now,
      createdAt: now,
    }).returning();

    return NextResponse.json(newEmployee[0], { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create employee' }, { status: 500 });
  }
}
