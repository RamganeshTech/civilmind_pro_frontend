// // pages/LoginPage.tsx
// import { useState, type FormEvent } from 'react';
// import { Building2, Mail, Lock } from 'lucide-react';
// import { toast } from '../../components/ui/toast/Toast';
// import { Input } from '../../components/ui/Input';
// import { Button } from '../../components/ui/Button';
// import { useLoginUser } from '../../api_service/auth_api/authApi';
// import { useNavigate } from 'react-router-dom';
// import { useDispatch } from 'react-redux';
// import { setAuthCredentials } from '../../features/slices/authSlice';


// export default function LoginPage() {
//   const navigate = useNavigate();
//   const dispatch = useDispatch(); // <-- Add this

//   const [email, setEmail] = useState('');
//   const [password, setPassword] = useState('');
//   const [rememberMe, setRememberMe] = useState(false);
//   const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

//   const { mutateAsync: loginUserAsync, isPending } = useLoginUser();

//   const validate = () => {
//     const next: typeof errors = {};
//     if (!email.trim()) next.email = 'Email is required';
//     else if (!/^\S+@\S+\.\S+$/.test(email)) next.email = 'Enter a valid email address';
//     if (!password) next.password = 'Password is required';
//     setErrors(next);
//     return Object.keys(next).length === 0;
//   };

//  const handleSubmit = async (e: FormEvent) => {
//     e.preventDefault();
//     if (!validate()) return;

//     try {
//       // 1. Await the response from your hook
//       const response = await loginUserAsync({ email: email.trim(), password });
      
//       // 2. Extract token and user data (backend returns { ok: true, token, data: user })
//       // Notice we alias 'data' to 'user' for clarity
//       const {  data: user } = response as any; 

//       // 3. Dispatch to Redux store
//       dispatch(
//         setAuthCredentials({
//           _id: user._id,
//           userName: user.userName, // Adjust based on your exact DB field
//           organizationId: user.organizationId._id || null,
//           role: user.role,
//           profileImageUrl: user.profileImageUrl || null,
//           isPlatformAdmin: user.isPlatformAdmin || false,
          
//           // If your backend populates organization details, map them here. 
//           // Otherwise, default to null as per your slice.
//           organizationName: user.organizationId?.name ||  null,
//           organizationUrl: user.organizationId?.logo?.url || null,
//         })
//       );

//       toast.success('Signed in successfully');
//       navigate('/layout/projects'); // Navigate to dashboard
//     } catch (err: any) {
//       toast.error(err?.message || 'Invalid email or password');
//     }
//   };

//   return (
//     <div className="min-h-screen flex bg-page">
//       {/* Left panel — brand side, hidden on mobile */}
//       <div className="hidden lg:flex lg:w-1/2 relative bg-primary overflow-hidden">
//         {/* Blueprint grid pattern */}
//         <div
//           className="absolute inset-0 opacity-[0.07]"
//           style={{
//             backgroundImage:
//               'linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)',
//             backgroundSize: '40px 40px',
//           }}
//         />

//         <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
//           <div className="flex items-center gap-2.5">
//             <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center">
//               <Building2 size={20} aria-hidden="true" />
//             </div>
//             <span className="text-lg font-semibold tracking-tight">Civil Mind Pro</span>
//           </div>

//           <div className="max-w-md">
//             <h1 className="text-3xl font-semibold leading-tight mb-4">
//               Run every construction project from one place.
//             </h1>
//             <p className="text-white/70 text-base leading-relaxed">
//               Track budgets, timelines, and site progress across all your projects —
//               built for civil engineers who need clarity, not clutter.
//             </p>
//           </div>

//           <p className="text-sm text-white/50">
//             © {new Date().getFullYear()} Civil Mind Pro. All rights reserved.
//           </p>
//         </div>
//       </div>

//       {/* Right panel — form */}
//       <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-12">
//         <div className="w-full max-w-sm">
//           {/* Mobile-only logo */}
//           <div className="flex lg:hidden items-center gap-2.5 mb-10">
//             <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
//               <Building2 size={20} className="text-white" aria-hidden="true" />
//             </div>
//             <span className="text-lg font-semibold text-heading tracking-tight">
//               Civil Mind Pro
//             </span>
//           </div>

//           <h2 className="text-2xl font-semibold text-heading mb-1.5">Welcome back</h2>
//           <p className="text-sm text-muted mb-8">
//             Sign in to your account to continue
//           </p>

//           <form onSubmit={handleSubmit} noValidate className="space-y-5">
//             <Input
//               label="Email address"
//               type="email"
//               placeholder="you@company.com"
//               leftIcon={<Mail size={18} />}
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//               error={errors.email}
//               autoComplete="email"
//               required
//             />

//             <Input
//               label="Password"
//               type="password"
//               placeholder="Enter your password"
//               leftIcon={<Lock size={18} />}
//               value={password}
//               onChange={(e) => setPassword(e.target.value)}
//               error={errors.password}
//               autoComplete="current-password"
//               required
//             />

//             <div className="flex items-center justify-between">
//               <label className="flex items-center gap-2 text-sm text-body cursor-pointer select-none">
//                 <input
//                   type="checkbox"
//                   checked={rememberMe}
//                   onChange={(e) => setRememberMe(e.target.checked)}
//                   className="w-4 h-4 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-primary/30"
//                 />
//                 Remember me
//               </label>

//               <a
//                 href="/forgot-password"
//                 className="text-sm text-primary hover:text-primary-hover font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 rounded"
//               >
//                 Forgot password?
//               </a>
//             </div>

//             <Button type="submit" fullWidth isLoading={isPending} loadingText="Signing in...">
//               Sign in
//             </Button>
//           </form>

//           <p className="text-sm text-muted text-center mt-8">
//             Don't have an account?{' '}

//             <a href="/signup"
//               className="text-primary hover:text-primary-hover font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 rounded"
//             >

//               Contact your administrator
//             </a>
//           </p>
//         </div>
//       </div>
//     </div>
//   );
// }




// pages/LoginPage.tsx
import { useState, type FormEvent } from 'react';
import { Building2, Mail, Lock } from 'lucide-react';
import { toast } from '../../components/ui/toast/Toast';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useLoginUser } from '../../api_service/auth_api/authApi';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setAuthCredentials } from '../../features/slices/authSlice';

export default function LoginPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const { mutateAsync: loginUserAsync, isPending } = useLoginUser();

  const validate = () => {
    const next: typeof errors = {};
    if (!email.trim()) next.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(email)) next.email = 'Enter a valid email address';
    if (!password) next.password = 'Password is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      const response = await loginUserAsync({ email: email.trim(), password });
      const { data: user } = response as any;

      dispatch(
        setAuthCredentials({
          _id: user._id,
          userName: user.userName,
          organizationId: user.organizationId._id || null,
          role: user.role,
          profileImageUrl: user.profileImageUrl || null,
          isPlatformAdmin: user.isPlatformAdmin || false,
          organizationName: user.organizationId?.name || null,
          organizationUrl: user.organizationId?.logo?.url || null,
        })
      );

      toast.success('Signed in successfully');
      navigate('/layout/projects');
    } catch (err: any) {
      toast.error(err?.message || 'Invalid email or password');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-page p-6">
      <div
        className="flex w-full max-w-[920px] min-h-[560px] bg-surface border border-border rounded-[28px] overflow-hidden"
        style={{ boxShadow: '0 1px 2px rgba(28,33,40,0.04), 0 16px 40px rgba(28,33,40,0.10)' }}
      >
        {/* LEFT — brand / illustration panel (hidden on mobile, same as before) */}
        <div
          className="hidden lg:flex relative flex-[0_0_42%] flex-col justify-between overflow-hidden text-primary-text p-10"
          style={{
            background:
              'linear-gradient(160deg, var(--color-primary) 0%, var(--color-primary-hover) 100%)',
          }}
        >
          {/* one quiet accent glow behind the illustration */}
          <div
            className="pointer-events-none absolute rounded-full"
            style={{
              width: 380,
              height: 380,
              right: -170,
              bottom: -190,
              background:
                'radial-gradient(circle, rgba(184,132,46,0.20) 0%, rgba(184,132,46,0) 70%)',
            }}
          />

          <div className="relative z-10 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center">
              <Building2 size={20} aria-hidden="true" />
            </div>
            <span className="text-[15px] font-semibold tracking-tight">Civil Mind Pro</span>
          </div>

          <div className="relative z-10 max-w-[280px]">
            <h1 className="text-[26px] leading-[1.3] font-semibold tracking-tight mb-3">
              Run every construction project from one place.
            </h1>
            <p className="text-sm leading-relaxed text-white/70">
              Track budgets, timelines, and site progress across all your projects —
              built for civil engineers who need clarity, not clutter.
            </p>

            {/* Illustration: two finished buildings, one under construction, a crane */}
            <div className="relative mt-7 w-full max-w-[280px]">
              <svg viewBox="0 0 320 200" className="block w-full h-auto" aria-hidden="true">
                <line x1="8" y1="190" x2="300" y2="190" stroke="rgba(255,255,255,0.2)" strokeWidth={1.2} />

                {/* Building A */}
                <rect x="20" y="115" width="50" height="75" rx="3" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.22)" strokeWidth={1} />
                <rect x="28" y="122" width="10" height="12" fill="rgba(255,255,255,0.3)" />
                <rect x="46" y="122" width="10" height="12" fill="rgba(255,255,255,0.3)" />
                <rect x="28" y="142" width="10" height="12" fill="rgba(255,255,255,0.3)" />
                <rect x="46" y="142" width="10" height="12" fill="rgba(255,255,255,0.3)" />
                <rect x="28" y="162" width="10" height="12" fill="rgba(255,255,255,0.3)" />
                <rect x="46" y="162" width="10" height="12" fill="rgba(255,255,255,0.3)" />

                {/* Building B */}
                <rect x="85" y="65" width="58" height="125" rx="3" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.24)" strokeWidth={1} />
                <rect x="93" y="75" width="10" height="13" fill="rgba(255,255,255,0.3)" />
                <rect x="115" y="75" width="10" height="13" className="fill-accent" fillOpacity={0.9} />
                <rect x="93" y="97" width="10" height="13" fill="rgba(255,255,255,0.3)" />
                <rect x="115" y="97" width="10" height="13" fill="rgba(255,255,255,0.3)" />
                <rect x="93" y="119" width="10" height="13" fill="rgba(255,255,255,0.3)" />
                <rect x="115" y="119" width="10" height="13" fill="rgba(255,255,255,0.3)" />
                <rect x="93" y="141" width="10" height="13" fill="rgba(255,255,255,0.3)" />
                <rect x="115" y="141" width="10" height="13" fill="rgba(255,255,255,0.3)" />

                {/* Building C — under construction */}
                <rect x="160" y="100" width="48" height="90" rx="3" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.35)" strokeWidth={1.2} strokeDasharray="4 4" />
                <line x1="160" y1="125" x2="208" y2="125" stroke="rgba(255,255,255,0.18)" strokeWidth={1} />
                <line x1="160" y1="155" x2="208" y2="155" stroke="rgba(255,255,255,0.18)" strokeWidth={1} />

                {/* Crane */}
                <line x1="255" y1="190" x2="255" y2="30" stroke="rgba(255,255,255,0.42)" strokeWidth={2} />
                <line x1="255" y1="190" x2="232" y2="162" stroke="rgba(255,255,255,0.26)" strokeWidth={1.3} />
                <line x1="255" y1="30" x2="150" y2="30" stroke="rgba(255,255,255,0.42)" strokeWidth={2} />
                <line x1="255" y1="30" x2="275" y2="40" stroke="rgba(255,255,255,0.26)" strokeWidth={1.3} />
                <rect x="263" y="22" width="16" height="12" fill="rgba(255,255,255,0.2)" />
                <line x1="255" y1="30" x2="178" y2="48" stroke="rgba(255,255,255,0.22)" strokeWidth={1} />
                <line x1="178" y1="30" x2="178" y2="96" stroke="rgba(255,255,255,0.32)" strokeWidth={1} strokeDasharray="3 3" />
                <rect x="171" y="96" width="14" height="12" rx="2" className="fill-accent" />

                <circle cx="255" cy="26" r="6" className="fill-accent" fillOpacity={0.25} />
                <circle cx="255" cy="26" r="2.5" className="fill-accent" />
              </svg>

              {/* floating stat card — ties the illustration back to the product */}
              <div
                className="absolute -top-3.5 right-0 min-w-[112px] rounded-xl bg-surface px-3 py-2"
                style={{ boxShadow: '0 12px 26px rgba(0,0,0,0.22)' }}
              >
                <div className="mb-1.5 text-[10px] font-semibold text-muted">Site progress</div>
                <div className="mb-1.5 text-[15px] font-bold tracking-tight text-heading">68%</div>
                <div className="h-[5px] w-full overflow-hidden rounded-full bg-border">
                  <div className="h-full w-[68%] rounded-full bg-accent" />
                </div>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-sm text-white/[0.46]">
            © {new Date().getFullYear()} Civil Mind Pro. All rights reserved.
          </p>
        </div>

        {/* RIGHT — form panel */}
        <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
          <div className="w-full max-w-[320px]">
            {/* Mobile-only logo */}
            <div className="mb-8 flex items-center gap-2.5 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
                <Building2 size={20} className="text-white" aria-hidden="true" />
              </div>
              <span className="text-lg font-semibold tracking-tight text-heading">Civil Mind Pro</span>
            </div>

            <h2 className="mb-1.5 text-2xl font-semibold text-heading">Welcome back</h2>
            <p className="mb-7 text-sm text-muted">Sign in to your account to continue</p>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Input
                label="Email address"
                type="email"
                placeholder="you@company.com"
                leftIcon={<Mail size={18} />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                autoComplete="email"
                required
              />

              <Input
                label="Password"
                type="password"
                placeholder="Enter your password"
                leftIcon={<Lock size={18} />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                autoComplete="current-password"
                required
              />

              <div className="flex items-center justify-between">
                <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-body">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-primary/30"
                  />
                  Remember me
                </label>

                <a
                  href="/forgot-password"
                  className="rounded text-sm font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                >
                  Forgot password?
                </a>
              </div>

              <Button type="submit" fullWidth isLoading={isPending} loadingText="Signing in...">
                Sign in
              </Button>
            </form>

            {/* <p className="mt-7 text-center text-sm text-muted">
              Don't have an account?{' '}
              <Link
                to="/signup"
                className="rounded font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              >
                Contact your administrator
              </Link>
            </p> */}
          </div>
        </div>
      </div>
    </div>
  );
}