import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, BrowserRouter as Router } from 'react-router-dom'
import { ToastContainer } from './components/ui/toast/ToastContainer'
import { useAuthCheck } from './hooks/useAuthCheck'
import { ProtectedRoute } from './components/shared/ProtectedRoute'
import { MANAGEMENT_ONLY, PROJECT_ACCESS_ROLES } from './constants/constants'
import { AppLayout } from './layout/AppLayout'
import { ProjectLayout } from './layout/ProjectLayout'
import constructionRoutes from './pages/construction/routes/constructionRoutes'

const LoginPage = lazy(() => import('./pages/login_pages/LoginPage'))
const ForgotPassword = lazy(() => import('./pages/login_pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/login_pages/ResetPassword'))
const ProjectMain = lazy(() => import('./pages/projects/ProjectMain'))
const RegisterOrganization = lazy(() => import('./pages/organization/RegisterOrganization'))
const OrganizationSettings = lazy(() =>
  import('./pages/organization/OrganizationSettings').then((m) => ({ default: m.OrganizationSettings }))
)
const RateConfigurationMaterialMain = lazy(
  () => import('./pages/materialRate_pages/materialRateCategory/RateConfigurationMaterialMain')
)
const RateConfigurationItemsMain = lazy(() =>
  import('./pages/materialRate_pages/materialRateItems_pages/RateConfigurationItemsMain').then((m) => ({
    default: m.RateConfigurationItemsMain,
  }))
)
const RateConfigBackupMaterialCategoryMain = lazy(() =>
  import('./pages/materialRate_pages/materialRateCategory/backup/RateConfigBackupMaterialCategoryMain').then((m) => ({
    default: m.RateConfigBackupMaterialCategoryMain,
  }))
)
const RateConfigBackupItemsMain = lazy(() =>
  import('./pages/materialRate_pages/materialRateItems_pages/backups/RateConfigBackupItemsMain').then((m) => ({
    default: m.RateConfigBackupItemsMain,
  }))
)
const LabourCategoryMain = lazy(
  () => import('./pages/labourRate_pages/labourCategory_pages/LabourCategoryMain')
)
const LabourItemBackupMain = lazy(() =>
  import('./pages/labourRate_pages/labourItem_pages/backup/LabourItemBackupMain').then((m) => ({
    default: m.LabourItemBackupMain,
  }))
)
const LabourItemMain = lazy(() =>
  import('./pages/labourRate_pages/labourItem_pages/LabourItemMain').then((m) => ({
    default: m.LabourItemMain,
  }))
)
const LabourCategoryBackupMain = lazy(() =>
  import('./pages/labourRate_pages/labourCategory_pages/backup/LabourCategoryBackupMain').then((m) => ({
    default: m.LabourCategoryBackupMain,
  }))
)
const BoqMain = lazy(() =>
  import('./pages/boq_pages/BoqMain').then((m) => ({ default: m.BoqMain }))
)
const BoqSingle = lazy(() => import('./pages/boq_pages/BoqSingle'))
const ProjectClassification = lazy(() => import('./pages/projectClassification_pages/ProjectClassification'))
const Evidence = lazy(() => import('./pages/evidence_pages/Evidence'))
const LifeCycle = lazy(() => import('./pages/lifeCycle_pages/LifeCycle'))
// const LifeCycleGate = lazy(() => import('./pages/lifeCycle_pages/LifeCycleGate'))
const LegalsourceAndStandards = lazy(() => import('./pages/LegalsourceAndStandards/LegalsourceAndStandards'))
const StatutoryForms = lazy(() => import('./pages/statutoryForm_pages/StatutoryForms'))
const StatutoryFormSingle = lazy(() => import('./pages/statutoryForm_pages/StatutoryFormSingle'))
const ProjectAppointments = lazy(() => import('./pages/projectAppointment_pages/ProjectAppointments'))
const InspectionLots = lazy(() => import('./pages/inspectionLot_pages/InspectionLots'))
const ProjectAudit = lazy(() => import('./pages/projectAudit_pages/ProjectAudit'))
const Control = lazy(() => import('./pages/control_pages/Control'))
const DefectsMain = lazy(() => import('./pages/defects_pages/DefectsMain'))
const DefectsAnalytics = lazy(() => import('./pages/defects_pages/DefectsAnalytics'))
const Expense = lazy(() => import('./pages/expense_pages/Expense'))
const ExpenseAnalytics = lazy(() => import('./pages/expense_pages/ExpenseAnalytics'))

const PageLoaderFallback = () => (
  <div className="w-full h-full min-h-[240px] flex items-center justify-center bg-page">
    <div className="flex flex-col items-center gap-3">
      <div className="w-7 h-7 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      <p className="text-muted text-xs font-medium tracking-wide">Loading page...</p>
    </div>
  </div>
)

const App = () => {
  const { isLoading } = useAuthCheck();

  // Show a clean loading screen while verifying the session
  if (isLoading) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-page">
        <div className="flex flex-col items-center gap-4">
          {/* Using a Lucide-react spinner or FontAwesome */}
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-muted text-sm font-medium tracking-wide">
            Verifying Session...
          </p>
        </div>
      </div>
    );
  }


  return (
    <>
      <Router >
        <Suspense fallback={<PageLoaderFallback />}>
          <Routes>
            <Route path="/" element={<Navigate to={'/layout/projects'} replace={true} />} />
            <Route path="/register-organization" element={<RegisterOrganization />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:id/:token" element={<ResetPassword />} />

            <Route element={<ProtectedRoute allowedRoles={MANAGEMENT_ONLY} />}>
              <Route path='/layout' element={<AppLayout />}>
                <Route index element={<Navigate to="projects" replace={true} />} />
                <Route path="projects" element={<ProjectMain />} />
                <Route path="defects" element={<DefectsMain />} />
                <Route path="defects/analytics" element={<DefectsAnalytics />} />
                <Route path="expenses" element={<Expense />} />
                <Route path="expenses/analytics" element={<ExpenseAnalytics />} />
                <Route path="organization" element={<OrganizationSettings />} />

                <Route path="rate-configuration" element={<RateConfigurationMaterialMain />} >
                  <Route path="single/:categoryId" element={<RateConfigurationItemsMain />} >
                    <Route path="backup" element={<RateConfigBackupItemsMain />} />
                  </Route>
                </Route>

                <Route path="rate-configuration-backup" element={<RateConfigBackupMaterialCategoryMain />} />

                <Route path="labour-configuration" element={<LabourCategoryMain />} >
                  <Route path="single/:categoryId" element={<LabourItemMain />} >
                    <Route path="backup" element={<LabourItemBackupMain />} />
                  </Route>
                </Route>

                <Route path="labour-configuration-backup" element={<LabourCategoryBackupMain />} />

                <Route path="boq" element={<BoqMain />} >
                  <Route path="single/:boqId" element={<BoqSingle />} />
                </Route>

                {constructionRoutes.map((route) => (
                  <Route key={route.path} path={route.path} element={route.element} />
                ))}
              </Route>
            </Route>

            <Route element={<ProtectedRoute allowedRoles={PROJECT_ACCESS_ROLES} />}>
              <Route path="/project-layout/:projectId" element={<ProjectLayout />}>
                <Route index element={<Navigate to="classification" replace />} />
                <Route path="classification" element={<ProjectClassification />} />
                <Route path="project-appointment" element={<ProjectAppointments />} />
                <Route path="evidence" element={<Evidence />} />
                <Route path="lifecycle" element={<LifeCycle />} />
                <Route path="controls" element={<Control />} />
                {/* <Route path="lifecycle/:gateId" element={<LifeCycleGate />} /> */}
                <Route path="legalsource" element={<LegalsourceAndStandards />} />
                <Route path="inspection" element={<InspectionLots />} />
                <Route path="statutory-forms" element={<StatutoryForms />} />
                <Route path="statutory-forms/:formId" element={<StatutoryFormSingle />} />
                <Route path="project-audit" element={<ProjectAudit />} />
              </Route>
            </Route>


            <Route path="*" element={<div>page not found</div>} />
          </Routes>
        </Suspense>


        <ToastContainer />
      </Router>
    </>
  )
}

export default App
