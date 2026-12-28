// pages/boq_pages/BoqMain.tsx
import React, { useMemo, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Eye,
  FileSpreadsheet,
  Filter as FilterIcon,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import { useGetAllBOQ, type IBOQ } from "../../api_service/boq_api/boqApi";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Label } from "../../components/ui/Label";
import { Notice } from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { SearchSelect, type SelectOption } from "../../components/ui/SearchSelect";
import { Skeleton } from "../../components/ui/Skeleton";
import { TableContainer, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { cn } from "../../lib/cn";

type BoqStatusFilter = "all" | "draft" | "approved" | "superseded";

const STATUS_TABS: { label: string; value: BoqStatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Approved", value: "approved" },
  { label: "Superseded", value: "superseded" },
];

const STATUS_FILTER_OPTIONS: SelectOption[] = [
  { label: "All Statuses", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Approved", value: "approved" },
  { label: "Superseded", value: "superseded" },
];

function getStatusBadge(status: string) {
  switch (status) {
    case "approved":
      return (
        <span className="inline-flex items-center rounded-full border border-green-500/20 bg-green-500/10 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-green-600">
          Approved
        </span>
      );
    case "superseded":
      return (
        <span className="inline-flex items-center rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-amber-600">
          Superseded
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded-full border border-border bg-surface-hover px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-body">
          Draft
        </span>
      );
  }
}

const BoqMain: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<BoqStatusFilter>("all");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const { data: boqs = [], isLoading, isFetching, isError, error } = useGetAllBOQ();

  const counts = useMemo(
    () => ({
      all: boqs.length,
      draft: boqs.filter((b: IBOQ) => b.status === "draft").length,
      approved: boqs.filter((b: IBOQ) => b.status === "approved").length,
      superseded: boqs.filter((b: IBOQ) => b.status === "superseded").length,
    }),
    [boqs]
  );

  const filteredBoqs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return boqs.filter((boq: IBOQ) => {
      const matchesSearch = !q || boq.boqNo?.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "all" || boq.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [boqs, searchTerm, statusFilter]);

  const handleCreateBOQ = () => {
    navigate("single/new?isCreated=true");
  };

  const handleView = (boqId: string) => {
    navigate(`single/${boqId}?isCreated=false&boqId=${boqId}`);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
  };

  const isChild = location.pathname.includes("single");
  if (isChild) {
    return <Outlet />;
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        id="boq-heading"
        icon={FileSpreadsheet}
        title="Bill of Quantities (BOQ)"
        description="Manage estimates, generation pipelines, and cost calculations."
        action={
          <Button
            type="button"
            leftIcon={<Plus className="size-4" />}
            onClick={handleCreateBOQ}
          >
            Create BOQ
          </Button>
        }
      />

      <Button
        type="button"
        variant="outline"
        size="sm"
        leftIcon={<SlidersHorizontal className="size-3.5" />}
        onClick={() => setShowMobileFilters((p) => !p)}
        className="w-full lg:hidden"
      >
        {showMobileFilters ? "Hide filters" : "Show filters"}
      </Button>

      <div className="grid gap-4 lg:grid-cols-10">
        {/* Filters — ~30% on desktop, matching DefectsMain & Expense */}
        <aside
          className={cn(
            "flex-col gap-3.5 rounded-xl border border-border bg-surface p-4 shadow-sm lg:col-span-3 lg:flex lg:self-start",
            showMobileFilters ? "flex" : "hidden"
          )}
        >
          <div className="flex items-center gap-2">
            <FilterIcon className="size-4 text-muted" />
            <h2 className="text-sm font-semibold text-heading">Advanced Filters</h2>
          </div>
          <hr className="border-border" />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="search-boq" className="text-xs font-medium">
              Search BOQ No.
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
              <Input
                id="search-boq"
                placeholder="e.g., BOQ-001..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          <SearchSelect
            label="Status"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={(opt) => setStatusFilter(opt.value as BoqStatusFilter)}
            isClearable={false}
          />

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={clearFilters}
            className="mt-1 w-full"
          >
            Clear Filters
          </Button>
        </aside>

        {/* Main Content — ~70% */}
        <section className="flex flex-col gap-3 lg:col-span-7">
          {/* Status tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-1">
            <div className="flex items-center gap-1 overflow-x-auto" role="tablist">
              {STATUS_TABS.map((t) => {
                const active = statusFilter === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(t.value)}
                    className={cn(
                      "relative flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors",
                      active ? "text-primary" : "text-muted hover:text-body"
                    )}
                  >
                    {t.label}
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                        active ? "bg-primary/10 text-primary" : "bg-surface-hover text-muted"
                      )}
                    >
                      {counts[t.value]}
                    </span>
                    {active && (
                      <span
                        className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="px-1 text-xs text-muted">
              Showing <span className="font-semibold text-heading">{filteredBoqs.length}</span>{" "}
              BOQ{filteredBoqs.length === 1 ? "" : "s"}
            </div>
          </div>

          {isError && (
            <Notice tone="danger" title="Unable to load BOQs">
              <span>{(error as Error | null)?.message ?? "Something went wrong"}</span>
            </Notice>
          )}

          {!isError && (
            <>
              {/* Desktop table */}
              <div className="hidden sm:block">
                <TableContainer
                  ariaLabel="Bill of Quantities List"
                  caption="List of Bill of Quantities"
                >
                  <THead>
                    <tr>
                      <Th className="w-14">S.No</Th>
                      <Th>BOQ No.</Th>
                      <Th>Status</Th>
                      <Th>Version</Th>
                      <Th className="text-right">Materials Cost</Th>
                      <Th className="text-right">Labour Cost</Th>
                      <Th className="text-right">Total Cost</Th>
                      <Th className="text-right">Actions</Th>
                    </tr>
                  </THead>
                  <TBody>
                    {isLoading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i}>
                          <Td colSpan={8}>
                            <Skeleton className="h-5 w-full" />
                          </Td>
                        </tr>
                      ))
                    ) : filteredBoqs.length === 0 ? (
                      <tr>
                        <Td colSpan={8} className="text-center text-muted">
                          No BOQs match the current filters.
                        </Td>
                      </tr>
                    ) : (
                      filteredBoqs.map((boq: IBOQ, idx: number) => (
                        <Tr
                          key={boq._id}
                          onClick={() => handleView(boq._id)}
                          ariaLabel={`View BOQ ${boq.boqNo || "Draft"}`}
                        >
                          <Td className="text-muted">{idx + 1}</Td>
                          <Td className="font-medium text-heading">{boq.boqNo || "Draft"}</Td>
                          <Td>{getStatusBadge(boq.status)}</Td>
                          <Td className="text-muted">v{boq.version}</Td>
                          <Td className="text-right text-muted">
                            ₹{boq.materialsTotal?.toLocaleString("en-IN") || "0"}
                          </Td>
                          <Td className="text-right text-muted">
                            ₹{boq.labourTotal?.toLocaleString("en-IN") || "0"}
                          </Td>
                          <Td className="text-right font-medium text-heading">
                            ₹{boq.totalCost?.toLocaleString("en-IN") || "0"}
                          </Td>
                          <Td className="text-right">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              leftIcon={<Eye className="size-3.5" />}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleView(boq._id);
                              }}
                              className="h-7 px-2 text-xs"
                              aria-label={`View ${boq.boqNo || "Draft"}`}
                            >
                              View
                            </Button>
                          </Td>
                        </Tr>
                      ))
                    )}
                  </TBody>
                </TableContainer>
              </div>

              {/* Mobile cards */}
              <div className="flex flex-col gap-2 sm:hidden">
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-xl" />
                  ))
                ) : filteredBoqs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-surface px-4 py-10 text-center text-sm text-muted">
                    No BOQs match the current filters.
                  </div>
                ) : (
                  filteredBoqs.map((boq: IBOQ, idx: number) => (
                    <div
                      key={boq._id}
                      onClick={() => handleView(boq._id)}
                      className="flex cursor-pointer flex-col gap-1.5 rounded-xl border border-border bg-surface p-3 shadow-sm active:bg-surface-hover"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-heading">
                          #{idx + 1} · {boq.boqNo || "Draft"}
                        </span>
                        {getStatusBadge(boq.status)}
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted">
                        <span>Version v{boq.version}</span>
                        <span className="font-semibold text-heading">
                          ₹{boq.totalCost?.toLocaleString("en-IN") || "0"}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {isFetching && !isLoading && (
            <p className="text-right text-[11px] text-muted">Refreshing…</p>
          )}
        </section>
      </div>
    </div>
  );
};

export default BoqMain;
