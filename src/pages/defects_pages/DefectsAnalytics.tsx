import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, BarChart3, RefreshCw } from "lucide-react";

import {
  defectAnalyticsKeys,
  useGetDefectsByStage,
} from "../../api_service/defect_api/defectAnalyticsApi";
import { useGetProjectsDropdown } from "../../api_service/project_api/projectApi";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Label } from "../../components/ui/Label";
import { PageHeader } from "../../components/ui/PageHeader";
import { SearchSelect, type SelectOption } from "../../components/ui/SearchSelect";

import { AnalyticsSectionHeader } from "./analytics/AnalyticsCardPrimitives";
import { DefectKpiStrip } from "./analytics/DefectKpiStrip";
import { DefectStatusFunnelCard } from "./analytics/DefectStatusFunnelCard";
import { SeverityBreakdownCard } from "./analytics/SeverityBreakdownCard";
import { StageDefectsChartCard } from "./analytics/StageDefectsChartCard";
import { StageSeverityHeatmapCard } from "./analytics/StageSeverityHeatmapCard";
import { ContractorScorecardCard } from "./analytics/ContractorScorecardCard";
import { ContractorVolumeCard } from "./analytics/ContractorVolumeCard";
import { GovtCodeMatrixCard } from "./analytics/GovtCodeMatrixCard";
import { DefectTimelineTrendCard } from "./analytics/DefectTimelineTrendCard";
import { DefectDailyCalendarCard } from "./analytics/DefectDailyCalendarCard";
import { ResolutionDistributionCard } from "./analytics/ResolutionDistributionCard";
import { PhotoComplianceCard } from "./analytics/PhotoComplianceCard";
import { OverdueRiskRegisterCard } from "./analytics/OverdueRiskRegisterCard";
import { DefectHealthSummaryCard } from "./analytics/DefectHealthSummaryCard";
import { DefectRecommendationsCard } from "./analytics/DefectRecommendationsCard";

interface IProjectDropdownItem {
  _id: string;
  projectName: string;
  projectCode: string;
}

function getCurrentMonthValue(): string {
  return new Date().toISOString().slice(0, 7);
}

export default function DefectsAnalytics() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [projectId, setProjectId] = useState<string>("all");
  const [stage, setStage] = useState<string>("all");
  const [month, setMonth] = useState<string>(getCurrentMonthValue);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: projectsData, isLoading: isLoadingProjects } = useGetProjectsDropdown();
  const projectOptions: SelectOption[] = useMemo(() => {
    const rawList = Array.isArray(projectsData)
      ? projectsData
      : (projectsData as { projects?: IProjectDropdownItem[]; data?: IProjectDropdownItem[] } | undefined)?.projects ??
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

  const { data: stageData } = useGetDefectsByStage(projectId);
  const stageOptions: SelectOption[] = useMemo(() => {
    const stageNames = (stageData?.stages ?? [])
      .map((s) => s.stage)
      .filter((s) => s && s !== "Unspecified");

    return [
      { label: "All Stages", value: "all" },
      ...stageNames.map((name) => ({ label: name, value: name })),
    ];
  }, [stageData]);

  const stageParam = stage === "all" ? undefined : stage;
  const selectedProjectLabel =
    projectOptions.find((p) => String(p.value) === projectId)?.label ?? "All Projects";

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await queryClient.invalidateQueries({ queryKey: defectAnalyticsKeys.all });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        id="defects-analytics-heading"
        icon={BarChart3}
        title="Defects Analytics"
        description={`${selectedProjectLabel}${stageParam ? ` · Stage: ${stageParam}` : " · All stages"}`}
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
              leftIcon={<AlertTriangle className="size-4" />}
              onClick={() => navigate("/layout/defects")}
            >
              Defect Register
            </Button>
          </div>
        }
      />

      {/* Global Analytics Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm sm:grid-cols-3">
        <SearchSelect
          label="Project Scope"
          options={projectOptions}
          value={projectId}
          onChange={(opt) => {
            setProjectId(String(opt.value));
            setStage("all");
          }}
          isClearable={false}
          disabled={isLoadingProjects}
          placeholder={isLoadingProjects ? "Loading projects..." : "Select project"}
        />

        <SearchSelect
          label="Construction Stage"
          options={stageOptions}
          value={stage}
          onChange={(opt) => setStage(String(opt.value))}
          isClearable={false}
        />

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="analytics-month-picker">Timeline Month</Label>
          <Input
            id="analytics-month-picker"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value || getCurrentMonthValue())}
          />
        </div>
      </div>

      {/* KPI Strip */}
      <DefectKpiStrip projectId={projectId} stage={stageParam} />

      {/* Section 1: Status Flow & Severity Distribution */}
      <AnalyticsSectionHeader title="Status Flow & Severity Distribution" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <DefectStatusFunnelCard projectId={projectId} stage={stageParam} />
        </div>
        <div className="lg:col-span-2">
          <SeverityBreakdownCard projectId={projectId} stage={stageParam} />
        </div>
      </div>

      {/* Section 2: Stage-wise Defect Analysis */}
      <AnalyticsSectionHeader title="Stage-wise Defect Analysis" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <StageDefectsChartCard projectId={projectId} />
        <StageSeverityHeatmapCard projectId={projectId} />
      </div>

      {/* Section 3: Contractor Performance Analysis */}
      <AnalyticsSectionHeader title="Contractor Performance Analysis" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <ContractorScorecardCard projectId={projectId} stage={stageParam} />
        </div>
        <div className="lg:col-span-2">
          <ContractorVolumeCard projectId={projectId} stage={stageParam} />
        </div>
      </div>

      {/* Section 4: IS / Govt Code Matrix */}
      <AnalyticsSectionHeader title="IS / Govt Code Reference Analysis" />
      <GovtCodeMatrixCard projectId={projectId} stage={stageParam} />

      {/* Section 5: Timeline & Trend Analysis */}
      <AnalyticsSectionHeader title="Timeline & Trend Analysis" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <DefectTimelineTrendCard projectId={projectId} stage={stageParam} month={month} />
        <DefectDailyCalendarCard projectId={projectId} stage={stageParam} month={month} />
      </div>

      {/* Section 6: Resolution Time, Photo Compliance & Overdue Risk */}
      <AnalyticsSectionHeader title="Resolution Time, Photo Compliance & Risk" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <ResolutionDistributionCard projectId={projectId} stage={stageParam} />
        <PhotoComplianceCard projectId={projectId} stage={stageParam} />
        <OverdueRiskRegisterCard projectId={projectId} stage={stageParam} />
      </div>

      {/* Section 7: Project Health Summary & Recommended Actions */}
      <AnalyticsSectionHeader title="Project Health Summary" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <DefectHealthSummaryCard projectId={projectId} stage={stageParam} />
        <DefectRecommendationsCard projectId={projectId} stage={stageParam} />
      </div>
    </div>
  );
}

