import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const employees = sqliteTable('employees', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  employeeId: text('employee_id').notNull().unique(),
  name: text('name').notNull(),
  clearanceType: text('clearance_type').notNull(),
  lastVettingDate: text('last_vetting_date').notNull(),
  nbisInitiated: integer('nbis_initiated', { mode: 'boolean' }).notNull().default(false),
  fs86Submitted: text('fs86_submitted').notNull().default('No'),
  followUpSent: text('follow_up_sent'),
  followUpStatus: text('follow_up_status').notNull().default('Open'),
  notes: text('notes'),
  lastUpdated: text('last_updated').notNull(),
  createdAt: text('created_at').notNull(),
});

export type Employee = typeof employees.$inferSelect;
export type NewEmployee = typeof employees.$inferInsert;
