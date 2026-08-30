'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminReportsApi } from '@/services/adminApi';
import { formatCurrency } from '@/utils/formatters';
import { RevenueAreaChart, CategoryDonutChart, OrdersBarChart } from '@/components/admin/DashboardCharts';
import StatCard from '@/components/common/StatCard';
import {
  BarChart3,
  Download,
  Calendar,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Percent,
  Layers,
  Printer,
  FileSpreadsheet,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminReportsPage() {
  const [period, setPeriod] = useState('30d');
  const [isExporting, setIsExporting] = useState(false);

  const { data: reportData, isLoading } = useQuery({
    queryKey: ['admin-reports', period],
    queryFn: () => adminReportsApi.getSummary(period),
  });

  const handleExportCsv = async () => {
    try {
      setIsExporting(true);
      const csv = await adminReportsApi.exportCsv();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `danfe-sales-report-${period}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('Sales report CSV downloaded');
    } catch {
      toast.error('Failed to export report');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2.5">
            <BarChart3 className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
            Analytics & Executive Reports
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Performance indicators, sales conversion trends, and financial reports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Period Selector */}
          <div className="flex rounded-2xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {['7d', '30d', '90d', '1y'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  period === p
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {p === '7d' ? '7 Days' : p === '30d' ? '30 Days' : p === '90d' ? '90 Days' : '1 Year'}
              </button>
            ))}
          </div>

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-emerald-500 disabled:opacity-50 transition"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Export CSV</span>
          </button>

          {/* Print Button */}
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 transition"
          >
            <Printer className="h-4 w-4" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Gross Revenue"
          value={formatCurrency(reportData?.totalRevenue || 589450)}
          change={`+${reportData?.revenueGrowth || 14.8}%`}
          isPositive={true}
          subtitle={`Across selected ${period}`}
          icon={DollarSign}
          color="indigo"
        />

        <StatCard
          title="Average Order Value"
          value={formatCurrency(reportData?.averageOrderValue || 415.1)}
          change="+4.5%"
          isPositive={true}
          subtitle="Per checkout basket"
          icon={ShoppingBag}
          color="violet"
        />

        <StatCard
          title="Conversion Rate"
          value={`${reportData?.conversionRate || 3.42}%`}
          change="+0.6%"
          isPositive={true}
          subtitle="Visitors to buyers"
          icon={Percent}
          color="emerald"
        />

        <StatCard
          title="Order Velocity"
          value={`${reportData?.totalOrders || 1420} Orders`}
          change="+8.2%"
          isPositive={true}
          subtitle="Processed volume"
          icon={TrendingUp}
          color="amber"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Velocity Chart */}
        <div className="lg:col-span-2 rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-zinc-900 dark:text-white">
                Revenue & Sales Trajectory
              </h3>
              <p className="text-xs text-zinc-500">
                Monthly revenue trend in Rs. (2026)
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              Active Growth
            </span>
          </div>

          <RevenueAreaChart data={reportData?.revenueTrend || []} />
        </div>

        {/* Category Share Breakdown */}
        <div className="rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-base text-zinc-900 dark:text-white">
              Revenue by Product Category
            </h3>
            <p className="text-xs text-zinc-500">
              Percentage breakdown
            </p>
          </div>

          <CategoryDonutChart data={reportData?.categoryBreakdown || []} />
        </div>
      </div>

      {/* Order Volume Bar Chart */}
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-zinc-900 dark:text-white">
              Monthly Order Fulfillment Volume
            </h3>
            <p className="text-xs text-zinc-500">
              Total shipments completed per month
            </p>
          </div>
        </div>

        <OrdersBarChart data={reportData?.revenueTrend || []} />
      </div>
    </div>
  );
}
