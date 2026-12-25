// import noimg from '../assets/no image.jpeg'
// import DLogo from '../assets/daily-grades-app-icon-generic-square.png'


import { type UserRole } from "../features/slices/authSlice";
import { AlertTriangle, ArrowLeft, BadgeCheck, BarChart3, Building2, ClipboardCheck, ClipboardList, FolderKanban, HardHat, History, Layers, LayoutDashboard, Receipt, ShieldCheck, Workflow, type LucideProps } from 'lucide-react';
import { type ComponentType } from 'react';


export const DOMAIN_NAME = "CIVIL MIND PRO"
// export const DOMAIN_IMG = DLogo

// export const NO_IMAGE = noimg


export type ValidUserRole = Exclude<UserRole, null>;


export const AUTH_CHECK_ROLES: ValidUserRole[] = [
    "admin",
    "owner",
    "staff",
    "cto",
];

export const STAFF_ALL: UserRole[] = [
    "admin",
    "staff",
    "cto",
]

// Only the owner
export const SUPER_ADMIN_ONLY: UserRole[] = ["owner"];

// Top-level management (No Teachers, No Accountants)
export const MANAGEMENT_ONLY: UserRole[] = ["owner", "admin", "staff", "cto"];
export const PROJECT_ACCESS_ROLES: UserRole[] = ["owner", "admin", "staff", "cto"];

export const HIGHER_OFFICIALS: UserRole[] = ["owner", "cto"];
export const ADMIN_CORREPONDENT: UserRole[] = ["owner", "admin"];
export const ONLY_ADMIN: UserRole[] = ["admin"];



export interface SubMenuItem {
    // icon: string
    icon: ComponentType<LucideProps>;
    name: string;
    path: string;
}

export interface MenuItem {
    name: string;
    path: string;
    // icon: ReactNode
    icon: ComponentType<LucideProps>;
    subMenu?: SubMenuItem[];
}

export const baseManagementMenu: MenuItem[] = [
    { name: 'Dashboard', path: "/layout/projects", icon: LayoutDashboard },
    { name: 'Organization', path: "/layout/organization", icon: Building2 },
    { name: 'Projects', path: '/layout/projects', icon: FolderKanban },
    {
        name: 'Defects',
        path: '/layout/defects',
        icon: AlertTriangle,
        subMenu: [
            { name: 'Defect Register', path: '/layout/defects', icon: AlertTriangle },
            { name: 'Analytics', path: '/layout/defects/analytics', icon: BarChart3 },
        ],
    },
    {
        name: 'Expenses',
        path: '/layout/expenses',
        icon: Receipt,
        subMenu: [
            { name: 'Expense Register', path: '/layout/expenses', icon: Receipt },
            { name: 'Analytics', path: '/layout/expenses/analytics', icon: BarChart3 },
        ],
    },
    { name: 'Rate Masters', path: '/layout/rate-configuration', icon: Layers },
    { name: 'Labour Category', path: '/layout/labour-configuration', icon: HardHat },
    { name: 'BOQ', path: '/layout/boq', icon: HardHat },
    { name: 'Building Studio', path: '/layout/construction/designs', icon: Building2 },
    { name: 'Extensions', path: '/layout/construction/extensions', icon: Layers },
    { name: 'Rule Watch', path: '/layout/construction/rule-watch', icon: HardHat },
    // { name: 'Class', path: "/dashboard/class", icon: 'fas fa-chalkboard' },


];

// 2. Compose the staff's menu by adding subscription to the end
export const staffMenu: MenuItem[] = [
    ...baseManagementMenu,
    // { name: 'Subscription', path: "/dashboard/subscription", icon: 'fas fa-crown' }
];

export const ctoMenu: MenuItem[] = [
    ...baseManagementMenu,
]


export const ownerMenu: MenuItem[] = [
    ...baseManagementMenu,
]


export const adminMenu: MenuItem[] = [
    ...baseManagementMenu,
]





// Project menus depend on projectId, so this is a function rather than a static array.
export const getOwnerProjectMenu = (projectId: string): MenuItem[] => {
    const base = `/project-layout/${projectId}`;

    return [
        { name: 'Back to Projects', path: '/layout/projects', icon: ArrowLeft },
        { name: 'Classification', path: `${base}/classification`, icon: ClipboardList },
        { name: 'Appointment', path: `${base}/project-appointment`, icon: BadgeCheck },
        { name: 'Evidence', path: `${base}/evidence`, icon: ClipboardList },
        { name: 'Lifecycle', path: `${base}/lifecycle`, icon: Workflow },
        { name: 'Legal Sources', path: `${base}/legalsource`, icon: ShieldCheck },
        { name: 'Statutory Form', path: `${base}/statutory-forms`, icon: ClipboardList },
        { name: 'Control', path: `${base}/controls`, icon: ClipboardList },
        { name: 'Inspection', path: `${base}/inspection`, icon: ClipboardCheck },
        { name: 'Project Audit', path: `${base}/project-audit`, icon: History },
        // Add Layouts / Inspection Lots / Evidence here as they get built
    ];
};