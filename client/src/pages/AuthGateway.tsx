import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function AuthGateway() {
  const navigate = useNavigate();
  
  // Tab control: 'signin' | 'signup'
  const [activeMode, setActiveMode] = useState<'signin' | 'signup'>('signin');
  
  // Sign In / General States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Sign Up Specific States
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [registerRole, setRegisterRole] = useState<'EMPLOYEE' | 'HR'>('EMPLOYEE');
  const [verificationCode, setVerificationCode] = useState('');
  const [showVerificationStep, setShowVerificationStep] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Sign In submit handler
  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('role', res.data.role);
      localStorage.setItem('userId', res.data.userId.toString());
      toast.success('Logged in successfully!');
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Login failed. Please verify credentials.');
      toast.error('Login failed.');
    }
  };

  // Sign Up step 1 trigger
  const handleSignUpInit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    
    // Safety checks
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (!firstName || !lastName || !email) {
      setErrorMsg('All fields are required.');
      return;
    }
    
    // Simulate sending email verification code
    setShowVerificationStep(true);
    toast.success('Simulated verification code sent to your email.');
  };

  // Sign Up step 2 verify trigger
  const handleVerifyAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    
    try {
      const res = await api.post('/auth/register', {
        firstName,
        lastName,
        email,
        password,
        role: registerRole,
        code: verificationCode,
      });

      localStorage.setItem('token', res.data.token);
      localStorage.setItem('role', res.data.role);
      localStorage.setItem('userId', res.data.userId.toString());
      
      toast.success('Account created successfully!');
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Registration failed.');
      toast.error(err.response?.data?.message || 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const autofill = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('password123');
    setActiveMode('signin');
    setShowVerificationStep(false);
  };

  const demoAccounts = [
    { name: 'Jane Smith (Admin)', email: 'jane.admin@hrpilot.com' },
    { name: 'Elena Rodriguez (HR)', email: 'elena.rodriguez@hrpilot.com' },
    { name: 'Marcus Thorne (Designer)', email: 'marcus.thorne@hrpilot.com' },
    { name: 'Arjun Deshmukh (Developer)', email: 'arjun.deshmukh@hrpilot.com' }
  ];

  return (
    <div className="bg-background min-h-screen flex items-center justify-center font-body-md text-on-background overflow-y-auto py-16 relative">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-500/5 rounded-full blur-[120px]" style={{ animation: "pulse-glow 8s infinite" }}></div>
      </div>
      
      {/* Top Banner Updates */}
      <div className="fixed top-0 left-0 w-full bg-enterprise-navy text-white/80 py-2 border-b border-white/10 z-50 animate-fade-in-up">
        <div className="ticker-container container mx-auto px-6 flex items-center gap-6">
          <span className="bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">Updates</span>
          <div className="ticker-content flex gap-12 font-label-sm text-[12px]">
            <span>Q3 Workforce Diversity Report now available for HR Leads • New Security Protocols: MFA required for all administrative accounts starting Oct 1st • Platform Latency optimization complete: 15% speed increase in global payroll processing • HRPilot nominated for "Enterprise Tool of the Year" 2024</span>
          </div>
        </div>
      </div>

      <div className="fixed top-12 right-8 z-50 animate-fade-in-up" style={{ animationDelay: "1.2s" }}>
        <div className="flex items-center gap-3 bg-white/80 backdrop-blur-md px-5 py-2.5 rounded-full border border-slate-200 shadow-sm">
          <div className="relative flex h-2 w-2">
            <span className="status-dot-pulse absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </div>
          <span className="font-label-sm text-label-sm text-secondary font-medium">Cloud Core Operational</span>
        </div>
      </div>

      <div className="container mx-auto px-6 flex flex-col lg:flex-row items-center justify-center gap-12 relative z-10 w-full max-w-7xl">
        
        {/* Left Side: Demo Credentials */}
        <aside className="flex flex-col gap-6 w-full lg:w-[340px] animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
          <div className="glass-card rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4 text-enterprise-navy">
              <span className="material-symbols-outlined text-[20px] text-primary">key</span>
              <h3 className="font-display font-bold text-sm uppercase tracking-wider">Demo Accounts</h3>
            </div>
            <p className="text-[12px] text-secondary mb-4 leading-relaxed">
              Click any account below to autofill and test different roles in the HRPilot workspace:
            </p>
            <div className="space-y-2">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => autofill(acc.email)}
                  className="w-full text-left p-3 rounded-lg border border-slate-200 bg-white/80 hover:border-primary hover:bg-slate-50 transition-all flex justify-between items-center group shadow-sm"
                >
                  <div>
                    <p className="text-[12px] font-bold text-enterprise-navy">{acc.name}</p>
                    <p className="text-[10px] text-secondary">{acc.email}</p>
                  </div>
                  <span className="material-symbols-outlined text-[16px] text-slate-400 group-hover:text-primary transition-colors">input</span>
                </button>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between text-[10px] text-slate-400 font-bold uppercase">
              <span>Password:</span>
              <span className="text-primary font-body-md font-normal">password123</span>
            </div>
          </div>
        </aside>

        {/* Right Side: Login/Register Card */}
        <main className="w-full max-w-[480px]">
          <div className="glass-card rounded-xl p-10 animate-blur-in">
            <div className="flex flex-col items-center mb-6">
              <div className="text-enterprise-navy font-display text-[32px] font-black tracking-tighter mb-1">HRPilot</div>
              <div className="text-secondary font-label-sm text-label-sm uppercase tracking-[0.2em] opacity-60 font-semibold text-[11px]">
                {activeMode === 'signin' ? 'Secure Access Gateway' : 'Create Workforce Account'}
              </div>
            </div>

            {/* Error alerts */}
            {errorMsg && (
              <div className="bg-rose-50 border border-rose-100 p-3 rounded-lg text-rose-700 text-sm text-center mb-6 animate-fade-in-up">
                {errorMsg}
              </div>
            )}

            {/* Switch Mode Tab */}
            <div className="bg-slate-200/40 p-1.5 rounded-xl flex mb-6">
              <button 
                type="button"
                className={`flex-1 py-2.5 text-label-md font-bold rounded-lg transition-all duration-300 text-xs ${activeMode === 'signin' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-800'}`} 
                onClick={() => {
                  setActiveMode('signin');
                  setShowVerificationStep(false);
                  setErrorMsg('');
                }}
              >
                Sign In
              </button>
              <button 
                type="button"
                className={`flex-1 py-2.5 text-label-md font-bold rounded-lg transition-all duration-300 text-xs ${activeMode === 'signup' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-800'}`} 
                onClick={() => {
                  setActiveMode('signup');
                  setShowVerificationStep(false);
                  setErrorMsg('');
                }}
              >
                Sign Up
              </button>
            </div>

            {/* MODE: SIGN IN */}
            {activeMode === 'signin' && (
              <form onSubmit={handleSignInSubmit} className="space-y-6">
                <div>
                  <label className="block font-label-sm text-label-sm text-slate-600 mb-2 px-1 font-semibold" htmlFor="email">Email Address</label>
                  <div className="relative group input-glow rounded-xl transition-all duration-300">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-primary transition-colors">
                      <span className="material-symbols-outlined text-[20px]">person</span>
                    </div>
                    <input 
                      className="w-full pl-11 pr-4 py-3 bg-white/80 border border-slate-200/60 rounded-xl text-body-md focus:outline-none focus:border-primary focus:bg-white transition-all placeholder:text-slate-400" 
                      id="email" type="email" placeholder="john.doe@hrpilot.com"
                      value={email} onChange={e => setEmail(e.target.value)} required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-label-sm text-label-sm text-slate-600 mb-2 px-1 font-semibold" htmlFor="password">Password</label>
                  <div className="relative group input-glow rounded-xl transition-all duration-300">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-primary transition-colors">
                      <span className="material-symbols-outlined text-[20px]">lock</span>
                    </div>
                    <input 
                      className="w-full pl-11 pr-12 py-3 bg-white/80 border border-slate-200/60 rounded-xl text-body-md focus:outline-none focus:border-primary focus:bg-white transition-all placeholder:text-slate-400" 
                      id="password" type={showPassword ? 'text' : 'password'} placeholder="••••••••"
                      value={password} onChange={e => setPassword(e.target.value)} required
                    />
                    <button 
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-primary transition-colors" 
                      onClick={() => setShowPassword(!showPassword)} type="button"
                    >
                      <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
                    </button>
                  </div>
                </div>

                <button className="w-full bg-enterprise-navy hover:bg-slate-800 text-white font-bold py-3.5 rounded-xl shadow-lg hover:shadow-xl transition-all flex justify-center items-center gap-3 group" type="submit">
                  <span>Sign In to Dashboard</span>
                  <span className="material-symbols-outlined text-[20px] group-hover:translate-x-1.5 transition-transform duration-300">arrow_forward</span>
                </button>
              </form>
            )}

            {/* MODE: SIGN UP */}
            {activeMode === 'signup' && !showVerificationStep && (
              <form onSubmit={handleSignUpInit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-label-sm text-label-sm text-slate-600 mb-1.5 px-1 font-semibold">First Name</label>
                    <input 
                      className="w-full px-4 py-2.5 bg-white/80 border border-slate-200/60 rounded-xl focus:outline-none focus:border-primary focus:bg-white transition-all text-sm" 
                      type="text" placeholder="John" value={firstName} onChange={e => setFirstName(e.target.value)} required
                    />
                  </div>
                  <div>
                    <label className="block font-label-sm text-label-sm text-slate-600 mb-1.5 px-1 font-semibold">Last Name</label>
                    <input 
                      className="w-full px-4 py-2.5 bg-white/80 border border-slate-200/60 rounded-xl focus:outline-none focus:border-primary focus:bg-white transition-all text-sm" 
                      type="text" placeholder="Doe" value={lastName} onChange={e => setLastName(e.target.value)} required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-label-sm text-label-sm text-slate-600 mb-1.5 px-1 font-semibold">Email Address</label>
                  <input 
                    className="w-full px-4 py-2.5 bg-white/80 border border-slate-200/60 rounded-xl focus:outline-none focus:border-primary focus:bg-white transition-all text-sm" 
                    type="email" placeholder="john.doe@company.com" value={email} onChange={e => setEmail(e.target.value)} required
                  />
                </div>

                <div>
                  <label className="block font-label-sm text-label-sm text-slate-600 mb-1.5 px-1 font-semibold">Password (min 6 characters)</label>
                  <input 
                    className="w-full px-4 py-2.5 bg-white/80 border border-slate-200/60 rounded-xl focus:outline-none focus:border-primary focus:bg-white transition-all text-sm" 
                    type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required minLength={6}
                  />
                </div>

                <div>
                  <label className="block font-label-sm text-label-sm text-slate-600 mb-1.5 px-1 font-semibold">Workplace Role</label>
                  <select 
                    value={registerRole}
                    onChange={e => setRegisterRole(e.target.value as 'EMPLOYEE' | 'HR')}
                    className="w-full px-4 py-2.5 bg-white/80 border border-slate-200/60 rounded-xl focus:outline-none focus:border-primary focus:bg-white transition-all text-sm"
                  >
                    <option value="EMPLOYEE">Employee (Regular)</option>
                    <option value="HR">HR Officer / Partner</option>
                  </select>
                </div>

                <button className="w-full bg-primary hover:bg-primary/95 text-white font-bold py-3.5 rounded-xl shadow-lg hover:shadow-xl transition-all flex justify-center items-center gap-3 group mt-2" type="submit">
                  <span>Send Verification Code</span>
                  <span className="material-symbols-outlined text-[20px] group-hover:translate-x-1.5 transition-transform duration-300">mail</span>
                </button>
              </form>
            )}

            {/* SIGN UP: EMAIL VERIFICATION STEP */}
            {activeMode === 'signup' && showVerificationStep && (
              <form onSubmit={handleVerifyAndRegister} className="space-y-6">
                <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl text-blue-800 text-xs leading-relaxed">
                  <p className="font-bold flex items-center gap-1.5 mb-1 text-primary">
                    <span className="material-symbols-outlined text-[16px]">info</span>
                    Email Verification Required
                  </p>
                  We have simulated sending a code to <span className="font-bold">{email}</span>. 
                  <br />Please enter the demo registration code: <span className="font-bold bg-white px-2 py-0.5 rounded border border-blue-200 text-primary">123456</span> to complete.
                </div>

                <div>
                  <label className="block font-label-sm text-label-sm text-slate-600 mb-2 px-1 font-semibold text-center">Enter 6-Digit Code</label>
                  <input 
                    className="w-full text-center px-4 py-3 bg-white/80 border border-slate-200/60 rounded-xl focus:outline-none focus:border-primary focus:bg-white transition-all text-lg font-bold letter-spacing-lg placeholder:font-normal" 
                    type="text" placeholder="123456" maxLength={6} required value={verificationCode} onChange={e => setVerificationCode(e.target.value)}
                  />
                </div>

                <div className="flex gap-3">
                  <button 
                    type="button" 
                    onClick={() => setShowVerificationStep(false)}
                    className="flex-1 py-3 border border-slate-200 rounded-xl font-bold hover:bg-slate-50 transition-all text-xs"
                  >
                    Back
                  </button>
                  <button 
                    type="submit" 
                    disabled={submitting}
                    className="flex-1 bg-primary hover:bg-primary/95 text-white font-bold py-3 rounded-xl shadow-lg hover:shadow-xl transition-all text-xs flex justify-center items-center gap-2"
                  >
                    <span>{submitting ? 'Creating Account...' : 'Complete Register'}</span>
                  </button>
                </div>
              </form>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
