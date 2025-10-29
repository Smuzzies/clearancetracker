# CTR - Clearance Tracker

Security clearance reinvestigation management system for tracking employee clearances and ensuring timely reinvestigations.

## Features

- 📊 Dashboard with all employee clearances
- 🚦 Color-coded status indicators (Red: Overdue, Yellow: Due Soon, Green: Current)
- 📅 Auto-calculates reinvestigation due dates (5 years from last vetting)
- ✏️ Add, edit, and delete employee records
- 📝 Track FS-86 submissions and follow-ups
- 🔍 NBIS status tracking
- 💾 SQLite database (no external database needed)

## Getting Started

### Prerequisites

- Node.js 22+ (use nvm to switch: `nvm use 22`)
- pnpm

### Installation

1. Install dependencies:
```bash
pnpm install
```

2. Run database migrations:
```bash
pnpm exec tsx db/migrate.ts
```

3. Start the development server:
```bash
pnpm run dev
```

Or directly with the script:
```bash
./dev.sh
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Database

The application uses SQLite with Drizzle ORM. The database file is `sqlite.db` in the root directory.

### Employee Schema

- **Employee ID**: Unique identifier
- **Name**: Employee name
- **Clearance Type**: Secret, Top Secret, TS/SCI
- **Last Vetting Date**: Date of last background check
- **Reinvestigation Due Date**: Auto-calculated (Last Vetting + 5 years)
- **NBIS Initiated**: Yes/No
- **FS-86 Submitted**: Yes/No/Expired
- **Follow-Up Sent**: Date of follow-up
- **Follow-Up Status**: Open/Completed/Escalated
- **Notes**: Additional notes

## Status Colors

- 🔴 **Red (Overdue)**: Past due date
- 🟡 **Yellow (Due Soon)**: Less than 90 days until due
- 🟢 **Green (Current)**: More than 90 days until due

## Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm start` - Start production server
- `pnpm db:generate` - Generate database migrations
- `pnpm db:studio` - Open Drizzle Studio

## Project Structure

```
clearancetracker/
├── app/
│   ├── api/employees/       # REST API endpoints
│   ├── globals.css          # Global styles
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Main dashboard
├── db/
│   ├── schema.ts            # Database schema
│   ├── index.ts             # DB connection
│   └── migrate.ts           # Migration runner
├── lib/
│   └── utils.ts             # Helper functions
├── drizzle/                 # Generated migrations
├── sqlite.db                # SQLite database
└── notes.txt                # Project requirements
```

## Future Enhancements

- [ ] Microsoft 365 OAuth authentication
- [ ] Search and filtering
- [ ] Export to Excel/CSV
- [ ] Dashboard statistics/charts
- [ ] Email reminders for due dates
- [ ] Import from DISS Subject Report

## License

ISC
