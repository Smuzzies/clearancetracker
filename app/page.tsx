'use client';

import { useEffect, useState } from 'react';
import { calculateDaysUntilDue, getStatusText, formatDate, calculateReinvestigationDueDate } from '@/lib/utils';
import type { Employee } from '@/db/schema';

export default function Home() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);
  const [sortColumn, setSortColumn] = useState<string>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterClearance, setFilterClearance] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterNbis, setFilterNbis] = useState('');
  const [filterFs86, setFilterFs86] = useState('');
  const [filterFollowUp, setFilterFollowUp] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userIp, setUserIp] = useState<string>('Loading...');

  useEffect(() => {
    fetchEmployees();
    
    // Load theme preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    }

    // Fetch user IP address
    fetch('/api/ip')
      .then(res => res.json())
      .then(data => setUserIp(data.ip))
      .catch(() => setUserIp('Unknown'));
  }, []);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    if (!darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await fetch('/api/employees');
      const data = await response.json();
      setEmployees(data);
    } catch (error) {
      console.error('Failed to fetch employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this employee?')) return;

    try {
      await fetch(`/api/employees/${id}`, { method: 'DELETE' });
      fetchEmployees();
    } catch (error) {
      console.error('Failed to delete employee:', error);
    }
  };

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingEmployee(null);
  };

  const handleImport = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setImporting(true);
    setImportResult(null);

    const formData = new FormData(e.currentTarget);
    
    try {
      const response = await fetch('/api/import', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      setImportResult(result);
      
      if (result.success) {
        fetchEmployees();
      }
    } catch (error) {
      console.error('Import failed:', error);
      setImportResult({ error: 'Import failed', details: error instanceof Error ? error.message : 'Unknown error' });
    } finally {
      setImporting(false);
    }
  };

  const handleCloseImport = () => {
    setShowImport(false);
    setImportResult(null);
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setFilterClearance('');
    setFilterStatus('');
    setFilterNbis('');
    setFilterFs86('');
    setFilterFollowUp('');
  };

  const hasActiveFilters = searchQuery || filterClearance || filterStatus || filterNbis || filterFs86 || filterFollowUp;

  const handleClearData = async () => {
    if (!confirm('Are you sure you want to delete ALL employee data? This action cannot be undone.')) return;
    
    if (!confirm('This will permanently delete all records. Are you absolutely sure?')) return;

    try {
      const response = await fetch('/api/clear-data', { method: 'DELETE' });
      const result = await response.json();
      
      if (result.success) {
        fetchEmployees();
      } else {
        alert('Failed to clear data: ' + (result.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Failed to clear data:', error);
      alert('Failed to clear data. Please try again.');
    }
  };

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const filteredEmployees = employees.filter(employee => {
    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = (
        employee.employeeId.toLowerCase().includes(query) ||
        employee.name.toLowerCase().includes(query)
      );
      if (!matchesSearch) return false;
    }

    // Clearance filter
    if (filterClearance && employee.clearanceType !== filterClearance) {
      return false;
    }

    // Status filter
    if (filterStatus) {
      const daysUntilDue = calculateDaysUntilDue(employee.lastVettingDate);
      const status = daysUntilDue < 0 ? 'overdue' : daysUntilDue < 90 ? 'due-soon' : 'current';
      if (status !== filterStatus) return false;
    }

    // NBIS filter
    if (filterNbis) {
      const nbisValue = filterNbis === 'yes' ? true : false;
      if (employee.nbisInitiated !== nbisValue) return false;
    }

    // FS-86 filter
    if (filterFs86 && employee.fs86Submitted !== filterFs86) {
      return false;
    }

    // Follow-up filter
    if (filterFollowUp && employee.followUpStatus !== filterFollowUp) {
      return false;
    }

    return true;
  });

  const sortedEmployees = [...filteredEmployees].sort((a, b) => {
    let aValue: any;
    let bValue: any;

    switch (sortColumn) {
      case 'employeeId':
        aValue = a.employeeId;
        bValue = b.employeeId;
        break;
      case 'name':
        aValue = a.name.toLowerCase();
        bValue = b.name.toLowerCase();
        break;
      case 'clearanceType':
        aValue = a.clearanceType;
        bValue = b.clearanceType;
        break;
      case 'lastVettingDate':
        aValue = new Date(a.lastVettingDate).getTime();
        bValue = new Date(b.lastVettingDate).getTime();
        break;
      case 'dueDate':
        aValue = new Date(calculateReinvestigationDueDate(a.lastVettingDate)).getTime();
        bValue = new Date(calculateReinvestigationDueDate(b.lastVettingDate)).getTime();
        break;
      case 'daysUntilDue':
        aValue = calculateDaysUntilDue(a.lastVettingDate);
        bValue = calculateDaysUntilDue(b.lastVettingDate);
        break;
      case 'status':
        aValue = calculateDaysUntilDue(a.lastVettingDate);
        bValue = calculateDaysUntilDue(b.lastVettingDate);
        break;
      case 'nbisInitiated':
        aValue = a.nbisInitiated ? 1 : 0;
        bValue = b.nbisInitiated ? 1 : 0;
        break;
      case 'fs86Submitted':
        aValue = a.fs86Submitted;
        bValue = b.fs86Submitted;
        break;
      case 'followUpStatus':
        aValue = a.followUpStatus;
        bValue = b.followUpStatus;
        break;
      default:
        aValue = a.lastUpdated;
        bValue = b.lastUpdated;
    }

    if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const data = {
      employeeId: formData.get('employeeId') as string,
      name: formData.get('name') as string,
      clearanceType: formData.get('clearanceType') as string,
      lastVettingDate: formData.get('lastVettingDate') as string,
      nbisInitiated: formData.get('nbisInitiated') === 'true',
      fs86Submitted: formData.get('fs86Submitted') as string,
      followUpSent: formData.get('followUpSent') as string || null,
      followUpStatus: formData.get('followUpStatus') as string,
      notes: formData.get('notes') as string || null,
    };

    try {
      if (editingEmployee) {
        await fetch(`/api/employees/${editingEmployee.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
      } else {
        await fetch('/api/employees', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
      }
      fetchEmployees();
      handleCloseForm();
    } catch (error) {
      console.error('Failed to save employee:', error);
    }
  };

  const getStatusBadge = (daysUntilDue: number) => {
    const statusText = getStatusText(daysUntilDue);
    const badgeClass = daysUntilDue < 0 ? 'badge-danger' : daysUntilDue < 90 ? 'badge-warning' : 'badge-success';
    return <span className={`badge ${badgeClass}`}>{statusText}</span>;
  };

  const SortableHeader = ({ column, label }: { column: string; label: string }) => (
    <th 
      className="table-header-cell cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors select-none"
      onClick={() => handleSort(column)}
    >
      <div className="flex items-center justify-between">
        <span>{label}</span>
        {sortColumn === column && (
          <svg 
            className={`w-4 h-4 ml-1 transition-transform ${sortDirection === 'desc' ? 'rotate-180' : ''}`} 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
          </svg>
        )}
      </div>
    </th>
  );

  const stats = {
    total: filteredEmployees.length,
    overdue: filteredEmployees.filter(emp => calculateDaysUntilDue(emp.lastVettingDate) < 0).length,
    dueSoon: filteredEmployees.filter(emp => {
      const days = calculateDaysUntilDue(emp.lastVettingDate);
      return days >= 0 && days < 90;
    }).length,
    current: filteredEmployees.filter(emp => calculateDaysUntilDue(emp.lastVettingDate) >= 90).length,
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="loading-spinner w-12 h-12"></div>
          <p className="text-gray-600">Loading clearance data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="header">
        <div className="header-content">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <i className="fas fa-fingerprint text-3xl text-blue-600 dark:text-blue-400"></i>
              <div>
                <h1 className="page-title">Clearance Tracker</h1>
                <p className="page-subtitle">Security clearance reinvestigation management</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowForm(true)}
                className="btn btn-primary"
              >
                <i className="fas fa-user-plus mr-2"></i>
                Add Employee
              </button>
              <button
                onClick={() => setShowImport(true)}
                className="btn btn-secondary"
              >
                <i className="fas fa-file-excel mr-2"></i>
                Import Excel
              </button>
              <button
                onClick={handleClearData}
                className="btn btn-secondary text-red-600 hover:bg-red-50 dark:text-red-400"
                title="Clear all data"
              >
                <i className="fas fa-trash mr-2"></i>
                Clear Data
              </button>
              <button
                onClick={toggleDarkMode}
                className="btn btn-secondary"
                title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              >
                <i className={darkMode ? "fas fa-sun" : "fas fa-moon"}></i>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 w-full">
        <div className="card">
          <div className="p-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="flex items-center justify-center space-x-3">
                <i className="fas fa-users text-xl text-blue-600 dark:text-blue-300"></i>
                <div>
                  <p className="text-xs font-medium text-gray-600 dark:text-gray-400">Total</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.total}</p>
                </div>
              </div>

              <div className="flex items-center justify-center space-x-3">
                <i className="fas fa-exclamation-circle text-xl text-red-600 dark:text-red-300"></i>
                <div>
                  <p className="text-xs font-medium text-gray-600 dark:text-gray-400">Overdue</p>
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.overdue}</p>
                </div>
              </div>

              <div className="flex items-center justify-center space-x-3">
                <i className="fas fa-clock text-xl text-yellow-600 dark:text-yellow-300"></i>
                <div>
                  <p className="text-xs font-medium text-gray-600 dark:text-gray-400">Due Soon</p>
                  <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{stats.dueSoon}</p>
                </div>
              </div>

              <div className="flex items-center justify-center space-x-3">
                <i className="fas fa-check-circle text-xl text-green-600 dark:text-green-300"></i>
                <div>
                  <p className="text-xs font-medium text-gray-600 dark:text-gray-400">Current</p>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.current}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card animate-fade-in">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search by Employee ID or Name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input pl-10 w-full"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>
          
          <div className="p-4 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
            <div className="flex flex-wrap gap-3 items-end">
              <div className="flex-1 min-w-[150px]">
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Clearance Type</label>
                <select
                  value={filterClearance}
                  onChange={(e) => setFilterClearance(e.target.value)}
                  className="input text-sm py-1.5"
                >
                  <option value="">All</option>
                  <option value="Secret">Secret</option>
                  <option value="Top Secret">Top Secret</option>
                  <option value="TS/SCI">TS/SCI</option>
                </select>
              </div>

              <div className="flex-1 min-w-[150px]">
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="input text-sm py-1.5"
                >
                  <option value="">All</option>
                  <option value="current">Current</option>
                  <option value="due-soon">Due Soon</option>
                  <option value="overdue">Overdue</option>
                </select>
              </div>

              <div className="flex-1 min-w-[120px]">
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">NBIS</label>
                <select
                  value={filterNbis}
                  onChange={(e) => setFilterNbis(e.target.value)}
                  className="input text-sm py-1.5"
                >
                  <option value="">All</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>

              <div className="flex-1 min-w-[120px]">
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">FS-86</label>
                <select
                  value={filterFs86}
                  onChange={(e) => setFilterFs86(e.target.value)}
                  className="input text-sm py-1.5"
                >
                  <option value="">All</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>

              <div className="flex-1 min-w-[150px]">
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Follow-Up</label>
                <select
                  value={filterFollowUp}
                  onChange={(e) => setFilterFollowUp(e.target.value)}
                  className="input text-sm py-1.5"
                >
                  <option value="">All</option>
                  <option value="Open">Open</option>
                  <option value="Completed">Completed</option>
                  <option value="Escalated">Escalated</option>
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  onClick={handleClearFilters}
                  className="btn btn-secondary text-sm py-1.5 whitespace-nowrap"
                >
                  <svg className="w-4 h-4 mr-1 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          <div className="table-container scrollbar-thin">
            <table className="table">
              <thead className="table-header">
                <tr>
                  <SortableHeader column="employeeId" label="Employee ID" />
                  <SortableHeader column="name" label="Name" />
                  <SortableHeader column="clearanceType" label="Clearance" />
                  <SortableHeader column="lastVettingDate" label="Last Vetting" />
                  <SortableHeader column="dueDate" label="Due Date" />
                  <SortableHeader column="daysUntilDue" label="Days Until Due" />
                  <SortableHeader column="status" label="Status" />
                  <SortableHeader column="nbisInitiated" label="NBIS" />
                  <SortableHeader column="fs86Submitted" label="FS-86" />
                  <SortableHeader column="followUpStatus" label="Follow-Up" />
                  <th className="table-header-cell">Actions</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {sortedEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-6 py-12">
                      <div className="empty-state">
                        <svg className="empty-state-icon mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                        </svg>
                        <h3 className="empty-state-title">No clearances yet</h3>
                        <p className="empty-state-description">Get started by adding your first employee clearance.</p>
                        <button
                          onClick={() => setShowForm(true)}
                          className="btn btn-primary mt-4"
                        >
                          Add Your First Employee
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  sortedEmployees.map((employee) => {
                    const daysUntilDue = calculateDaysUntilDue(employee.lastVettingDate);
                    const dueDate = calculateReinvestigationDueDate(employee.lastVettingDate);

                    return (
                      <tr key={employee.id} className="table-row">
                        <td className="table-cell font-medium">{employee.employeeId}</td>
                        <td className="table-cell font-medium">{employee.name}</td>
                        <td className="table-cell">
                          <span className="badge badge-info">{employee.clearanceType}</span>
                        </td>
                        <td className="table-cell">{formatDate(employee.lastVettingDate)}</td>
                        <td className="table-cell">{formatDate(dueDate)}</td>
                        <td className="table-cell">
                          <span className={daysUntilDue < 0 ? 'text-red-600 font-semibold' : daysUntilDue < 90 ? 'text-yellow-600 font-semibold' : 'text-green-600'}>
                            {daysUntilDue} days
                          </span>
                        </td>
                        <td className="table-cell">
                          {getStatusBadge(daysUntilDue)}
                        </td>
                        <td className="table-cell">
                          <span className={`badge ${employee.nbisInitiated ? 'badge-success' : 'badge-neutral'}`}>
                            {employee.nbisInitiated ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td className="table-cell">
                          <span className={`badge ${employee.fs86Submitted === 'Yes' ? 'badge-success' : employee.fs86Submitted === 'Expired' ? 'badge-danger' : 'badge-neutral'}`}>
                            {employee.fs86Submitted}
                          </span>
                        </td>
                        <td className="table-cell">
                          <span className={`badge ${employee.followUpStatus === 'Completed' ? 'badge-success' : employee.followUpStatus === 'Escalated' ? 'badge-danger' : 'badge-warning'}`}>
                            {employee.followUpStatus}
                          </span>
                        </td>
                        <td className="table-cell">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => handleEdit(employee)}
                              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium transition-colors"
                              title="Edit"
                            >
                              <i className="fas fa-edit text-lg"></i>
                            </button>
                            <button
                              onClick={() => handleDelete(employee.id)}
                              className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 font-medium transition-colors"
                              title="Delete"
                            >
                              <i className="fas fa-trash-alt text-lg"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card mt-6">
          <div className="card-body">
            <div className="flex items-start space-x-3">
              <svg className="w-6 h-6 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">Status Legend & Reinvestigation Rules</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-700 dark:text-gray-300">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <span className="badge badge-danger">Overdue</span>
                      <span>Reinvestigation past due date (0 or negative days remaining)</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="badge badge-warning">Due Soon</span>
                      <span>Less than 90 days until reinvestigation due</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="badge badge-success">Current</span>
                      <span>More than 90 days until reinvestigation due</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="dark:text-gray-200"><strong>Reinvestigation Timeline:</strong></p>
                    <ul className="list-disc list-inside space-y-1 text-gray-600 dark:text-gray-400">
                      <li>Periodic Reinvestigation (PR) required every <strong>5 years</strong></li>
                      <li>Initiate FS-86 process at <strong>120 days</strong> before due date</li>
                      <li>Send follow-up reminders if no employee action within <strong>10 business days</strong></li>
                      <li>Escalate to HR after <strong>2 reminder attempts</strong></li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-auto sticky bottom-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row justify-between items-center text-sm text-gray-600 dark:text-gray-400">
            <div>
              <p>© 2025 Clearance Tracker (CTR) - Security Clearance Management System</p>
            </div>
            <div className="mt-2 sm:mt-0 text-right">
              <p>Compliance: ISO 9001 | ISO 21001</p>
              <p className="text-xs mt-1 text-orange-500">Your IP Address is: {userIp}</p>
            </div>
          </div>
        </div>
      </footer>

      {showImport && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && handleCloseImport()}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="text-xl font-bold text-gray-900">Import from Excel</h2>
              <p className="text-sm text-gray-600 mt-1">Upload a Subject Report or similar Excel file</p>
            </div>
            <div className="modal-body">
              {!importResult ? (
                <form onSubmit={handleImport} className="space-y-4">
                  <div className="form-group">
                    <label className="label">Select Excel File (.xlsx, .xls)</label>
                    <input
                      type="file"
                      name="file"
                      accept=".xlsx,.xls"
                      required
                      className="input"
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      Expected columns: LAST NAME, FIRST NAME, EDIPI, ELGB DATE (or INV CLOSE DATE), ELIGIBILITY (or ACCESS), NBIS
                    </p>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <div className="text-sm text-blue-800">
                        <p className="font-semibold mb-1">Import Notes:</p>
                        <ul className="list-disc list-inside space-y-1">
                          <li>Duplicate employees (by EDIPI) will be skipped</li>
                          <li>Missing required fields will be skipped</li>
                          <li>Clearance type will be automatically determined</li>
                          <li>NBIS status will be parsed from the NBIS column</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="modal-footer">
                    <button
                      type="button"
                      onClick={handleCloseImport}
                      className="btn btn-secondary"
                      disabled={importing}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={importing}
                    >
                      {importing ? (
                        <>
                          <span className="loading-spinner mr-2"></span>
                          Importing...
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5 mr-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                          </svg>
                          Import File
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  {importResult.error ? (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <div className="flex items-start space-x-3">
                        <svg className="w-6 h-6 text-red-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <div>
                          <h3 className="font-semibold text-red-900">Import Failed</h3>
                          <p className="text-sm text-red-700 mt-1">{importResult.error}</p>
                          {importResult.details && (
                            <p className="text-xs text-red-600 mt-2">{importResult.details}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <div className="flex items-start space-x-3">
                          <svg className="w-6 h-6 text-green-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <div className="flex-1">
                            <h3 className="font-semibold text-green-900">Import Complete</h3>
                            <div className="mt-3 grid grid-cols-3 gap-4">
                              <div className="text-center">
                                <p className="text-2xl font-bold text-green-700">{importResult.imported}</p>
                                <p className="text-xs text-green-600">Imported</p>
                              </div>
                              <div className="text-center">
                                <p className="text-2xl font-bold text-yellow-700">{importResult.skipped}</p>
                                <p className="text-xs text-yellow-600">Skipped</p>
                              </div>
                              <div className="text-center">
                                <p className="text-2xl font-bold text-red-700">{importResult.errors}</p>
                                <p className="text-xs text-red-600">Errors</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {importResult.details?.skipped?.length > 0 && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                          <h4 className="font-semibold text-yellow-900 mb-2">Skipped Records</h4>
                          <ul className="text-sm text-yellow-800 space-y-1">
                            {importResult.details.skipped.map((item: any, idx: number) => (
                              <li key={idx}>
                                Row {item.row}: {item.name || 'Unknown'} - {item.reason}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {importResult.details?.errors?.length > 0 && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <h4 className="font-semibold text-red-900 mb-2">Errors</h4>
                          <ul className="text-sm text-red-800 space-y-1">
                            {importResult.details.errors.map((item: any, idx: number) => (
                              <li key={idx}>
                                Row {item.row}: {item.error}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="modal-footer">
                    <button
                      onClick={handleCloseImport}
                      className="btn btn-primary"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && handleCloseForm()}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="text-xl font-bold text-gray-900">
                {editingEmployee ? 'Edit Employee Clearance' : 'Add New Employee Clearance'}
              </h2>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="label">Employee ID *</label>
                    <input
                      type="text"
                      name="employeeId"
                      defaultValue={editingEmployee?.employeeId}
                      required
                      className="input"
                      placeholder="E001"
                    />
                  </div>
                  <div className="form-group">
                    <label className="label">Name *</label>
                    <input
                      type="text"
                      name="name"
                      defaultValue={editingEmployee?.name}
                      required
                      className="input"
                      placeholder="John Doe"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="label">Clearance Type *</label>
                    <select
                      name="clearanceType"
                      defaultValue={editingEmployee?.clearanceType}
                      required
                      className="input"
                    >
                      <option value="">Select clearance type...</option>
                      <option value="Secret">Secret</option>
                      <option value="Top Secret">Top Secret</option>
                      <option value="TS/SCI">TS/SCI</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="label">Last Vetting Date *</label>
                    <input
                      type="date"
                      name="lastVettingDate"
                      defaultValue={editingEmployee?.lastVettingDate}
                      required
                      className="input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="label">NBIS Initiated?</label>
                    <select
                      name="nbisInitiated"
                      defaultValue={editingEmployee?.nbisInitiated ? 'true' : 'false'}
                      className="input"
                    >
                      <option value="false">No</option>
                      <option value="true">Yes</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="label">FS-86 Submitted</label>
                    <select
                      name="fs86Submitted"
                      defaultValue={editingEmployee?.fs86Submitted}
                      className="input"
                    >
                      <option value="No">No</option>
                      <option value="Yes">Yes</option>
                      <option value="Expired">Expired</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="label">Follow-Up Sent</label>
                    <input
                      type="date"
                      name="followUpSent"
                      defaultValue={editingEmployee?.followUpSent || ''}
                      className="input"
                    />
                  </div>
                  <div className="form-group">
                    <label className="label">Follow-Up Status</label>
                    <select
                      name="followUpStatus"
                      defaultValue={editingEmployee?.followUpStatus}
                      className="input"
                    >
                      <option value="Open">Open</option>
                      <option value="Completed">Completed</option>
                      <option value="Escalated">Escalated</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="label">Notes</label>
                  <textarea
                    name="notes"
                    defaultValue={editingEmployee?.notes || ''}
                    rows={3}
                    className="input"
                    placeholder="Additional notes or comments..."
                  />
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    onClick={handleCloseForm}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                  >
                    {editingEmployee ? 'Update Employee' : 'Add Employee'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Floating Tab Button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="fixed right-0 top-1/2 -translate-y-1/2 bg-blue-600 dark:bg-blue-700 text-white px-2 py-4 shadow-lg hover:bg-blue-700 dark:hover:bg-blue-800 transition-colors z-50"
        title="Quick Links"
      >
        <i className="fas fa-link text-lg"></i>
      </button>

      {/* Slide-out Sidebar */}
      <div
        className={`fixed top-0 right-0 h-full w-80 bg-white dark:bg-gray-800 shadow-2xl transform transition-transform duration-300 ease-in-out z-50 ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Quick Links</h2>
            <button
              onClick={() => setSidebarOpen(false)}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <div className="space-y-2">
              <a
                href="https://atcgcc.sharepoint.com/sites/FSO/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-3 p-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border border-gray-200 dark:border-gray-700 bg-blue-50 dark:bg-blue-900/20"
              >
                <i className="fas fa-home text-lg text-blue-600 dark:text-blue-400"></i>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-gray-100">FSO SharePoint</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Internal Facility Security Officer site</p>
                </div>
              </a>

              <a
                href="https://www.disa.mil/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-3 p-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border border-gray-200 dark:border-gray-700"
              >
                <i className="fas fa-network-wired text-lg text-blue-600 dark:text-blue-400"></i>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-gray-100">DISA</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Defense Information Systems Agency</p>
                </div>
              </a>

              <a
                href="https://www.dcsa.mil/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-3 p-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border border-gray-200 dark:border-gray-700"
              >
                <i className="fas fa-globe text-lg text-blue-600 dark:text-blue-400"></i>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-gray-100">DCSA</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Defense Counterintelligence and Security Agency</p>
                </div>
              </a>

              <a
                href="https://nbis.mil/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-3 p-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border border-gray-200 dark:border-gray-700"
              >
                <i className="fas fa-clipboard-list text-lg text-blue-600 dark:text-blue-400"></i>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-gray-100">NBIS</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">National Background Investigation Services</p>
                </div>
              </a>

              <a
                href="https://www.opm.gov/forms/pdf_fill/sf86.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-3 p-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border border-gray-200 dark:border-gray-700"
              >
                <i className="fas fa-file-pdf text-lg text-blue-600 dark:text-blue-400"></i>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-gray-100">SF-86 Form</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Questionnaire for National Security Positions</p>
                </div>
              </a>

              <a
                href="https://www.dss.mil/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-3 p-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border border-gray-200 dark:border-gray-700"
              >
                <i className="fas fa-shield-alt text-lg text-blue-600 dark:text-blue-400"></i>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-gray-100">DSS</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Defense Security Service</p>
                </div>
              </a>

              <a
                href="https://www.iso.org/standard/45001.html"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-3 p-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border border-gray-200 dark:border-gray-700"
              >
                <i className="fas fa-certificate text-lg text-blue-600 dark:text-blue-400"></i>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-gray-100">ISO Standards</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">ISO 9001 & ISO 21001 Information</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
