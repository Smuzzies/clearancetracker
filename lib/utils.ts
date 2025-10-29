export function calculateDaysUntilDue(lastVettingDate: string): number {
  const lastVetting = new Date(lastVettingDate);
  const dueDate = new Date(lastVetting);
  dueDate.setFullYear(dueDate.getFullYear() + 5);
  
  const today = new Date();
  const diffTime = dueDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays;
}

export function getStatusColor(daysUntilDue: number): string {
  if (daysUntilDue < 0) return 'bg-red-100 text-red-800';
  if (daysUntilDue < 90) return 'bg-yellow-100 text-yellow-800';
  return 'bg-green-100 text-green-800';
}

export function getStatusText(daysUntilDue: number): string {
  if (daysUntilDue < 0) return 'Overdue';
  if (daysUntilDue < 90) return 'Due Soon';
  return 'Current';
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

export function calculateReinvestigationDueDate(lastVettingDate: string): string {
  const lastVetting = new Date(lastVettingDate);
  const dueDate = new Date(lastVetting);
  dueDate.setFullYear(dueDate.getFullYear() + 5);
  return dueDate.toISOString().split('T')[0];
}
