import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from './pages/login_pages/LoginPage'
import { BrowserRouter as Router } from 'react-router-dom'
import ForgotPassword from './pages/login_pages/ForgotPassword'
import ResetPassword from './pages/login_pages/ResetPassword'
import { ToastContainer } from './components/ui/toast/ToastContainer'
import ProjectMain from './pages/projects/ProjectMain'
import RegisterOrganization from './pages/organization/RegisterOrganization'
import { useAuthCheck } from './hooks/useAuthCheck'
import { ProtectedRoute } from './components/shared/ProtectedRoute'
import { MANAGEMENT_ONLY, PROJECT_ACCESS_ROLES } from './constants/constants'
import { AppLayout } from './layout/AppLayout'
import { OrganizationSettings } from './pages/organization/OrganizationSettings'
import RateConfigurationMaterialMain from './pages/materialRate_pages/materialRateCategory/RateConfigurationMaterialMain'
import { RateConfigurationItemsMain } from './pages/materialRate_pages/materialRateItems_pages/RateConfigurationItemsMain'
import { RateConfigBackupMaterialCategoryMain } from './pages/materialRate_pages/materialRateCategory/backup/RateConfigBackupMaterialCategoryMain'
import { RateConfigBackupItemsMain } from './pages/materialRate_pages/materialRateItems_pages/backups/RateConfigBackupItemsMain'
import LabourCategoryMain from './pages/labourRate_pages/labourCategory_pages/LabourCategoryMain'
import { LabourItemBackupMain } from './pages/labourRate_pages/labourItem_pages/backup/LabourItemBackupMain'
import { LabourItemMain } from './pages/labourRate_pages/labourItem_pages/LabourItemMain'
import { LabourCategoryBackupMain } from './pages/labourRate_pages/labourCategory_pages/backup/LabourCategoryBackupMain'
import { BoqMain } from './pages/boq_pages/BoqMain'
import BoqSingle from './pages/boq_pages/BoqSingle'
import ProjectClassification from './pages/projectClassification_pages/ProjectClassification'
import { ProjectLayout } from './layout/ProjectLayout'
import Evidence from './pages/evidence_pages/Evidence'
import LifeCycle from './pages/lifeCycle_pages/LifeCycle'
import LifeCycleGate from './pages/lifeCycle_pages/LifeCycleGate'
import constructionRoutes from './pages/construction/routes/constructionRoutes'
import LegalsourceAndStandards from './pages/LegalsourceAndStandards/LegalsourceAndStandards'
import StatutoryForms from './pages/statutoryForm_pages/StatutoryForms'
import StatutoryFormSingle from './pages/statutoryForm_pages/StatutoryFormSingle'
import ProjectAppointments from './pages/projectAppointment_pages/ProjectAppointments'
import InspectionLots from './pages/inspectionLot_pages/InspectionLots'
import ProjectAudit from './pages/projectAudit_pages/ProjectAudit'
import Control from './pages/control_pages/Control'
import DefectsMain from './pages/defects_pages/DefectsMain'
import DefectsAnalytics from './pages/defects_pages/DefectsAnalytics'
import Expense from './pages/expense_pages/Expense'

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
        <Routes>
          <Route path="/" element={<Navigate to={'/layout'} replace={true} />} />
          <Route path="/register-organization" element={<RegisterOrganization />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:id/:token" element={<ResetPassword />} />

          <Route path='/layout' element={<AppLayout />}>

            <Route element={<ProtectedRoute allowedRoles={MANAGEMENT_ONLY} />}>
              <Route index path="projects" element={<ProjectMain />} />
              <Route path="defects" element={<DefectsMain />} />
              <Route path="defects/analytics" element={<DefectsAnalytics />} />
              <Route path="expenses" element={<Expense />} />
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
            </Route>


            <Route path="boq" element={<BoqMain />} >
              <Route path="single/:boqId" element={<BoqSingle />} />
            </Route>


            {constructionRoutes.map((route) => (
              <Route key={route.path} path={route.path} element={route.element} />
            ))}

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


        <ToastContainer />
      </Router>
    </>
  )
}

export default App