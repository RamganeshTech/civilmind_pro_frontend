import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { BarChart3, Receipt, RefreshCw } from "lucide-react";

import {
  expenseAnalyticsKeys,
  type ExpenseAnalyticsPeriod,
  type IExpenseAnalyticsFilterParams,
} from "../../api_service/expense_api/expenseAnalyticsApi";
import { useGetProjectsDropdown } from "../../api_service/project_api/projectApi";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Label } from "../../components/ui/Label";
import { Notice } from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { SearchSelect, type SelectOption } from "../../components/ui/SearchSelect";

import { ExpenseSectionHeader } from "./analytics/ExpenseAnalyticsPrimitives";
import { ExpenseKpiStrip } from "./analytics/ExpenseKpiStrip";
import { CategoryWiseExpenseCard } from "./analytics/CategoryWiseExpenseCard";
import { StatusWiseExpenseCard } from "./analytics/StatusWiseExpenseCard";
import { PaymentModeExpenseCard } from "./analytics/PaymentModeExpenseCard";
import { ProjectWiseExpenseCard } from "./analytics/ProjectWiseExpenseCard";
import { ExpenseRiskFlagsCard } from "./analytics/ExpenseRiskFlagsCard";

interface IProjectDropdownItem {
  _id: string;
  projectName: string;
  projectCode: string;
}

const PERIOD_OPTIONS: SelectOption[] = [
  { label: "This Week", value: "week" },
  { label: "This Month", value: "month" },
  { label: "This Year", value: "year" },
  { label: "All Time", value: "all" },
  { label: "Custom Range", value: "custom" },
];

function getMonthStartDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

function getTodayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function ExpenseAnalytics() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [projectId, setProjectId] = useState<string>("all");
  const [period, setPeriod] = useState<ExpenseAnalyticsPeriod>("month");
  const [startDate, setStartDate] = useState<string>(getMonthStartDate);
  const [endDate, setEndDate] = useState<string>(getTodayDate);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: projectsData, isLoading: isLoadingProjects } = useGetProjectsDropdown();
  const projectOptions: SelectOption[] = useMemo(() => {
    const rawList = Array.isArray(projectsData)
      ? projectsData
      : (projectsData as { projects?: IProjectDropdownItem[]; data?: IProjectDropdownItem[] } | undefined)
          ?.projects ??
        (projectsData as { data?: IProjectDropdownItem[] } | undefined)?.data ??
        [];

    return [
      { label: "All Projects", value: "all" },
      ...(rawList as IProjectDropdownItem[]).map((p) => ({
        label: `${p.projectName} (${p.projectCode})`,
        value: p._id,
      })),
    ];
  }, [projectsData]);

  const filters: IExpenseAnalyticsFilterParams = useMemo(
    () => ({
      projectId: projectId === "all" ? undefined : projectId,
      period,
      startDate: period === "custom" ? startDate : undefined,
      endDate: period === "custom" ? endDate : undefined,
    }),
    [projectId, period, startDate, endDate]
  );

  const projectWiseFilters = useMemo(
    () => ({
      period,
      startDate: period === "custom" ? startDate : undefined,
      endDate: period === "custom" ? endDate : undefined,
    }),
    [period, startDate, endDate]
  );

  const selectedProjectLabel =
    projectOptions.find((p) => String(p.value) === projectId)?.label ?? "All Projects";
  const selectedPeriodLabel =
    PERIOD_OPTIONS.find((p) => p.value === period)?.label ?? "This Month";
  const isCustomIncomplete = period === "custom" && (!startDate || !endDate);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await queryClient.invalidateQueries({ queryKey: expenseAnalyticsKeys.all });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        id="expense-analytics-heading"
        icon={BarChart3}
        title="Expense Analytics"
        description={`${selectedProjectLabel} · ${selectedPeriodLabel}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="size-4" />}
              isLoading={isRefreshing}
              onClick={() => void handleRefresh()}
            >
              Refresh
            </Button>
            <Button
              type="button"
              size="sm"
              leftIcon={<Receipt className="size-4" />}
              onClick={() => navigate("/layout/expenses")}
            >
              Expense Register
            </Button>
          </div>
        }
      />

      {/* Global Analytics Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <SearchSelect
          label="Project Scope"
          options={projectOptions}
          value={projectId}
          onChange={(opt) => setProjectId(String(opt.value))}
          isClearable={false}
          disabled={isLoadingProjects}
          placeholder={isLoadingProjects ? "Loading projects..." : "Select project"}
        />

        <SearchSelect
          label="Time Window"
          options={PERIOD_OPTIONS}
          value={period}
          onChange={(opt) => setPeriod(opt.value as ExpenseAnalyticsPeriod)}
          isClearable={false}
        />

        {period === "custom" && (
          <>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="expense-analytics-start">Start Date</Label>
              <Input
                id="expense-analytics-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="expense-analytics-end">End Date</Label>
              <Input
                id="expense-analytics-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </>
        )}
      </div>

      {isCustomIncomplete ? (
        <Notice tone="info" title="Select both start and end dates">
          <span>Choose a custom start and end date to load analytics.</span>
        </Notice>
      ) : (
        <>
          {/* KPI Overview Strip */}
          <ExpenseKpiStrip filters={filters} />

          {/* Section 1: Category & Status Breakdown */}
          <ExpenseSectionHeader title="Spend Breakdown by Category & Status" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <CategoryWiseExpenseCard filters={filters} />
            </div>
            <div className="lg:col-span-2">
              <StatusWiseExpenseCard filters={filters} />
            </div>
          </div>

          {/* Section 2: Payment Modes & Risk Flags */}
          <ExpenseSectionHeader title="Payment Channels & Compliance Risks" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <PaymentModeExpenseCard filters={filters} />
            <ExpenseRiskFlagsCard filters={filters} />
          </div>

          {/* Section 3: Organization Project Breakdown */}
          <ExpenseSectionHeader title="Cross-Project Spend Distribution" />
          <ProjectWiseExpenseCard filters={projectWiseFilters} />
        </>
      )}
    </div>
  );
}

