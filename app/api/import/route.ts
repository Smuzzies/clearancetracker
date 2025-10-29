import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { db } from '@/db';
import { employees } from '@/db/schema';
import { eq } from 'drizzle-orm';

function parseExcelDate(excelDate: number | string): string {
  if (typeof excelDate === 'string') {
    const cleaned = excelDate.replace(/\s+/g, '');
    if (cleaned.match(/^\d{4}\/\d{2}\/\d{2}$/)) {
      const [year, month, day] = cleaned.split('/');
      return `${year}-${month}-${day}`;
    }
    return cleaned;
  }
  
  if (typeof excelDate === 'number') {
    const date = XLSX.SSF.parse_date_code(excelDate);
    return `${date.y}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
  }
  
  return '';
}

function mapClearanceType(eligibility: string, access: string): string {
  if (!eligibility && !access) return 'Secret';
  
  const value = (eligibility || access).toLowerCase();
  
  if (value.includes('sci') || value.includes('top secret')) return 'TS/SCI';
  if (value.includes('top')) return 'Top Secret';
  return 'Secret';
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    const imported: any[] = [];
    const errors: any[] = [];
    const skipped: any[] = [];

    for (let i = 0; i < data.length; i++) {
      const row: any = data[i];
      
      try {
        const lastName = row['LAST NAME']?.toString().trim();
        const firstName = row['FIRST NAME']?.toString().trim();
        const edipi = row['EDIPI']?.toString().trim().replace(/\s+/g, '');
        
        if (!lastName || !firstName || !edipi) {
          skipped.push({ row: i + 2, reason: 'Missing required fields', data: row });
          continue;
        }

        const eligDate = row['ELGB DATE'] || row['INV CLOSE DATE'];
        const lastVettingDate = eligDate ? parseExcelDate(eligDate) : null;
        
        if (!lastVettingDate) {
          skipped.push({ row: i + 2, reason: 'No valid vetting date found', name: `${firstName} ${lastName}` });
          continue;
        }

        const clearanceType = mapClearanceType(
          row['ELIGIBILIT Y']?.toString() || row['ELIGIBILITY']?.toString() || '',
          row['ACCESS']?.toString() || ''
        );

        const nbisStatus = row['NBIS']?.toString().toLowerCase() || '';
        const nbisInitiated = nbisStatus.includes('launch') || nbisStatus.includes('yes');

        const employeeData = {
          employeeId: edipi,
          name: `${firstName} ${lastName}`,
          clearanceType: clearanceType,
          lastVettingDate: lastVettingDate,
          nbisInitiated: nbisInitiated,
          fs86Submitted: nbisInitiated ? 'Yes' : 'No',
          followUpSent: null,
          followUpStatus: 'Open',
          notes: `Imported from Subject Report - CV Status: ${row['CV STATUS'] || 'Unknown'}`,
        };

        const existing = await db.select().from(employees).where(eq(employees.employeeId, edipi)).limit(1);
        
        if (existing.length > 0) {
          skipped.push({ row: i + 2, reason: 'Employee already exists', name: employeeData.name });
          continue;
        }

        const result = await db.insert(employees).values({
          ...employeeData,
          lastUpdated: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        }).returning();

        imported.push(result[0]);
      } catch (error) {
        errors.push({ row: i + 2, error: error instanceof Error ? error.message : 'Unknown error', data: row });
      }
    }

    return NextResponse.json({
      success: true,
      imported: imported.length,
      skipped: skipped.length,
      errors: errors.length,
      details: {
        imported: imported.slice(0, 5),
        skipped: skipped.slice(0, 5),
        errors: errors.slice(0, 5),
      }
    });

  } catch (error) {
    console.error('Import error:', error);
    return NextResponse.json(
      { error: 'Failed to import file', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
