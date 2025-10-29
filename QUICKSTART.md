# Quick Start Guide

## Running the Application

Simply run:

```bash
pnpm run dev
```

Then open your browser to: **http://localhost:3000**

## What You'll See

- A dashboard with a table to track employee clearances
- Color-coded status indicators:
  - 🔴 **Red**: Overdue reinvestigation
  - 🟡 **Yellow**: Due within 90 days
  - 🟢 **Green**: More than 90 days remaining
- An "Add Employee" button to add new records

## Adding Your First Employee

1. Click "Add Employee" button
2. Fill in the form:
   - **Employee ID**: E001 (or any unique ID)
   - **Name**: John Doe
   - **Clearance Type**: Select from dropdown (Secret, Top Secret, TS/SCI)
   - **Last Vetting Date**: Pick a date
   - **Other fields**: Optional for now
3. Click "Create"

The system will automatically:
- Calculate the reinvestigation due date (5 years from last vetting)
- Calculate days until due
- Assign a color status (Red/Yellow/Green)

## Troubleshooting

If you see "Node.js version" error:
```bash
./dev.sh
```

This automatically switches to Node.js 22.

## Requirements

- Node.js 22+ (automatically handled by dev script)
- pnpm (package manager)

## Notes

- The database file `sqlite.db` is created automatically on first run
- All data is stored locally - no cloud database needed
- Perfect for offline use
