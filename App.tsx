
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  TrendingUp, 
  BarChart3, 
  ShieldAlert, 
  Target, 
  ChevronDown, 
  Play, 
  RefreshCw, 
  FileText,
  MessageSquare,
  Globe,
  PieChart,
  ArrowRight,
  User as UserIcon,
  LogOut,
  Save,
  FolderOpen,
  X,
  Plus
} from 'lucide-react';
import { runSimulation } from './engine';
import { DistributionType, SimulationConfig, SimulationResult, VariableInput, User, Project } from './types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ReferenceLine,
  Cell
} from 'recharts';

const PRIMARY_COLOR = '#0B2A5B';
const ACCENT_COLOR = '#F4B400';

const App: React.FC = () => {
  const [config, setConfig] = useState<SimulationConfig>({
    revenuePerUnit: { name: 'سعر البيع', mean: 150, min: 120, max: 180, distType: DistributionType.NORMAL },
    demandVolume: { name: 'حجم الطلب', mean: 5000, min: 3000, max: 7000, distType: DistributionType.TRIANGULAR },
    growthRate: { name: 'معدل النمو', mean: 5, min: -2, max: 10, distType: DistributionType.NORMAL },
    variableCost: { name: 'تكلفة الوحدة', mean: 80, min: 70, max: 100, distType: DistributionType.NORMAL },
    fixedCosts: 150000,
    capex: 500000,
    discountRate: 12,
    years: 5,
    taxRate: 15,
    iterations: 1000
  });

  const [results, setResults] = useState<SimulationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [activeTab, setActiveTab] = useState<'revenues' | 'costs' | 'finance'>('revenues');
  
  // Auth & Project State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [showProjectsPanel, setShowProjectsPanel] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem('bs_user');
    if (savedUser) setCurrentUser(JSON.parse(savedUser));
    const savedProjects = localStorage.getItem('bs_projects');
    if (savedProjects) setProjects(JSON.parse(savedProjects));
  }, []);

  const handleRunSimulation = () => {
    setIsSimulating(true);
    setTimeout(() => {
      const res = runSimulation(config);
      setResults(res);
      setIsSimulating(false);
      document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 800);
  };

  const handleSaveProject = () => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    const projectName = prompt('أدخل اسم المشروع:');
    if (!projectName) return;

    const newProject: Project = {
      id: Math.random().toString(36).substr(2, 9),
      ownerEmail: currentUser.email,
      name: projectName,
      config,
      createdAt: Date.now()
    };

    const updated = [...projects, newProject];
    setProjects(updated);
    localStorage.setItem('bs_projects', JSON.stringify(updated));
    alert('تم حفظ المشروع بنجاح');
  };

  const loadProject = (p: Project) => {
    setConfig(p.config);
    setShowProjectsPanel(false);
    setResults(null);
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('bs_user');
  };

  const fillExampleData = () => {
    setConfig({
      revenuePerUnit: { name: 'سعر البيع', mean: 200, min: 180, max: 220, distType: DistributionType.NORMAL },
      demandVolume: { name: 'حجم الطلب', mean: 10000, min: 7000, max: 13000, distType: DistributionType.TRIANGULAR },
      growthRate: { name: 'معدل النمو', mean: 8, min: 2, max: 15, distType: DistributionType.NORMAL },
      variableCost: { name: 'تكلفة الوحدة', mean: 90, min: 85, max: 110, distType: DistributionType.NORMAL },
      fixedCosts: 250000,
      capex: 1200000,
      discountRate: 10,
      years: 5,
      taxRate: 15,
      iterations: 5000
    });
  };

  const getHistogramData = () => {
    if (!results) return [];
    const bins = 30;
    const min = results.npvValues[0];
    const max = results.npvValues[results.npvValues.length - 1];
    const binWidth = (max - min) / bins;
    
    const histogram = Array.from({ length: bins }, (_, i) => ({
      rangeStart: min + i * binWidth,
      count: 0,
      label: `${Math.round((min + i * binWidth) / 1000)}k`
    }));

    results.npvValues.forEach(val => {
      const binIndex = Math.min(Math.floor((val - min) / binWidth), bins - 1);
      histogram[binIndex].count++;
    });

    return histogram;
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('ar-SA', { style: 'currency', currency: 'SAR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-[#0B2A5B] p-2 rounded-lg">
              <TrendingUp className="text-white w-6 h-6" />
            </div>
            <span className="text-2xl font-bold text-[#0B2A5B]">Business Spike</span>
          </div>
          
          <div className="flex items-center gap-4">
            {currentUser ? (
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setShowProjectsPanel(true)}
                  className="p-2 text-gray-500 hover:bg-gray-100 rounded-full"
                  title="مشاريعي المحفوظة"
                >
                  <FolderOpen className="w-5 h-5" />
                </button>
                <div className="flex flex-col text-left items-end">
                  <span className="text-sm font-bold">{currentUser.name}</span>
                  <button onClick={logout} className="text-[10px] text-red-500 font-bold hover:underline flex items-center gap-1">
                    <LogOut className="w-2 h-2" /> خروج
                  </button>
                </div>
              </div>
            ) : (
              <button 
                onClick={() => setShowAuthModal(true)}
                className="bg-gray-100 text-gray-700 px-6 py-2 rounded-full font-bold hover:bg-gray-200 transition flex items-center gap-2"
              >
                <UserIcon className="w-4 h-4" />
                تسجيل الدخول
              </button>
            )}
            <button className="bg-[#0B2A5B] text-white px-6 py-2 rounded-full font-bold hover:opacity-90 transition hidden md:block">
              اطلب دراسة كاملة
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="gradient-bg text-white py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-3xl md:text-5xl font-extrabold mb-6 leading-tight">
            اختبر جدوى مشروعك تحت المخاطر خلال 60 ثانية
          </h1>
          <p className="text-lg md:text-xl opacity-90 mb-8 max-w-2xl mx-auto leading-relaxed">
            محاكاة Monte Carlo المتقدمة مع توزيعات Beta و Gamma و Exponential 
            لتوقعات مالية أكثر دقة وواقعية.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
              onClick={() => document.getElementById('simulation-tool')?.scrollIntoView({ behavior: 'smooth' })}
              className="accent-btn text-[#0B2A5B] px-8 py-4 rounded-xl text-lg font-bold shadow-xl flex items-center justify-center gap-2"
            >
              <Play className="w-5 h-5" />
              ابدأ المحاكاة الآن
            </button>
            <button 
              onClick={handleSaveProject}
              className="bg-white/10 backdrop-blur-md border border-white/20 px-8 py-4 rounded-xl text-lg font-bold hover:bg-white/20 transition flex items-center gap-2"
            >
              <Save className="w-5 h-5" />
              حفظ المشروع الحالي
            </button>
          </div>
        </div>
      </section>

      {/* Main Tool Area */}
      <main id="simulation-tool" className="flex-grow max-w-7xl mx-auto w-full px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Input Panel */}
          <div className="lg:col-span-5 bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
            <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Target className="text-[#0B2A5B]" />
                فرضيات المشروع
              </h2>
              <button onClick={fillExampleData} className="text-sm text-[#0B2A5B] hover:underline flex items-center gap-1 font-semibold">
                <RefreshCw className="w-3 h-3" />
                بيانات تجريبية
              </button>
            </div>

            <div className="flex border-b border-gray-100 overflow-x-auto">
              {(['revenues', 'costs', 'finance'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-4 px-2 font-bold text-sm transition-all whitespace-nowrap ${
                    activeTab === tab 
                    ? 'text-[#0B2A5B] border-b-2 border-[#0B2A5B] bg-white' 
                    : 'text-gray-400 hover:text-gray-600 bg-gray-50'
                  }`}
                >
                  {tab === 'revenues' ? 'الإيرادات' : tab === 'costs' ? 'التكاليف' : 'التمويل'}
                </button>
              ))}
            </div>

            <div className="p-6 space-y-6 max-h-[600px] overflow-y-auto">
              {activeTab === 'revenues' && (
                <div className="space-y-6 animate-fadeIn">
                  <InputCard label="سعر البيع المتوقع" value={config.revenuePerUnit} onChange={v => setConfig({...config, revenuePerUnit: v})} />
                  <InputCard label="حجم الطلب السنوي" value={config.demandVolume} onChange={v => setConfig({...config, demandVolume: v})} />
                  <InputCard label="نمو الطلب السنوي (%)" value={config.growthRate} onChange={v => setConfig({...config, growthRate: v})} />
                </div>
              )}

              {activeTab === 'costs' && (
                <div className="space-y-6 animate-fadeIn">
                  <InputCard label="تكلفة الوحدة المتغيرة" value={config.variableCost} onChange={v => setConfig({...config, variableCost: v})} />
                  <div className="bg-gray-50 p-4 rounded-2xl">
                    <label className="block text-sm font-bold text-gray-700 mb-2">مصاريف ثابتة سنوية</label>
                    <input type="number" value={config.fixedCosts} onChange={e => setConfig({...config, fixedCosts: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2" />
                  </div>
                  <div className="bg-gray-50 p-4 rounded-2xl">
                    <label className="block text-sm font-bold text-gray-700 mb-2">CAPEX</label>
                    <input type="number" value={config.capex} onChange={e => setConfig({...config, capex: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2" />
                  </div>
                </div>
              )}

              {activeTab === 'finance' && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-4 rounded-2xl">
                      <label className="block text-sm font-bold text-gray-700 mb-2">السنوات</label>
                      <input type="number" value={config.years} onChange={e => setConfig({...config, years: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2" />
                    </div>
                    <div className="bg-gray-50 p-4 rounded-2xl">
                      <label className="block text-sm font-bold text-gray-700 mb-2">الخصم %</label>
                      <input type="number" value={config.discountRate} onChange={e => setConfig({...config, discountRate: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2" />
                    </div>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-2xl">
                    <label className="block text-sm font-bold text-gray-700 mb-2">المحاولات</label>
                    <select value={config.iterations} onChange={e => setConfig({...config, iterations: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2 font-bold">
                      <option value={1000}>1,000</option>
                      <option value={5000}>5,000</option>
                      <option value={10000}>10,000</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6">
              <button 
                onClick={handleRunSimulation} 
                disabled={isSimulating}
                className="w-full bg-[#0B2A5B] text-white py-4 rounded-2xl text-xl font-bold shadow-lg hover:bg-[#1a4a8d] transition disabled:opacity-70"
              >
                {isSimulating ? 'جاري التحليل...' : 'تشغيل محاكاة Monte Carlo'}
              </button>
            </div>
          </div>

          {/* Results Area */}
          <div className="lg:col-span-7 space-y-6">
            {!results ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-white rounded-3xl border-2 border-dashed border-gray-200 text-gray-400">
                <PieChart className="w-16 h-16 mb-4 opacity-20" />
                <h3 className="text-xl font-bold text-gray-500">اضغط لتشغيل المحاكاة</h3>
              </div>
            ) : (
              <div id="results-section" className="space-y-6 animate-fadeIn">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white p-6 rounded-3xl shadow-lg border border-gray-100">
                    <p className="text-gray-500 text-sm font-bold mb-1">متوسط NPV</p>
                    <h4 className={`text-2xl font-extrabold ${results.meanNPV >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(results.meanNPV)}
                    </h4>
                  </div>
                  <div className="bg-white p-6 rounded-3xl shadow-lg border border-gray-100">
                    <p className="text-gray-500 text-sm font-bold mb-1">احتمالية الخسارة</p>
                    <h4 className={`text-2xl font-extrabold ${results.probOfLoss < 20 ? 'text-green-600' : 'text-red-600'}`}>
                      {results.probOfLoss.toFixed(1)}%
                    </h4>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl shadow-lg border border-gray-100">
                  <h3 className="text-lg font-bold mb-4">توزيع النتائج (Histogram)</h3>
                  <div className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={getHistogramData()}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis dataKey="label" fontSize={10} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                          {getHistogramData().map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.rangeStart < 0 ? '#ef4444' : '#10b981'} />
                          ))}
                        </Bar>
                        <ReferenceLine x={0} stroke="#374151" strokeWidth={2} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-[#0B2A5B] text-white p-6 rounded-3xl shadow-xl">
                  <h4 className="font-bold mb-4">تحليل السيناريوهات</h4>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white/10 p-3 rounded-xl">
                      <p className="text-[10px] opacity-70">P10 (متشائم)</p>
                      <p className="font-bold text-sm text-red-300">{formatCurrency(results.p10)}</p>
                    </div>
                    <div className="bg-white/10 p-3 rounded-xl">
                      <p className="text-[10px] opacity-70">P50 (واقعي)</p>
                      <p className="font-bold text-sm">{formatCurrency(results.p50)}</p>
                    </div>
                    <div className="bg-white/10 p-3 rounded-xl">
                      <p className="text-[10px] opacity-70">P90 (متفائل)</p>
                      <p className="font-bold text-sm text-green-300">{formatCurrency(results.p90)}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Panels & Modals */}
      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} onAuth={setCurrentUser} />}
      {showProjectsPanel && (
        <ProjectsPanel 
          projects={projects.filter(p => p.ownerEmail === currentUser?.email)} 
          onLoad={loadProject} 
          onClose={() => setShowProjectsPanel(false)} 
        />
      )}

      {/* Lead Section */}
      <section className="bg-gray-100 py-16 px-4">
        <div className="max-w-4xl mx-auto bg-white rounded-[40px] shadow-2xl p-8 md:p-12 flex flex-col md:flex-row gap-8 items-center">
           <div className="md:w-1/2 space-y-4">
              <h2 className="text-3xl font-extrabold text-[#0B2A5B]">ابدأ دراستك الاحترافية اليوم</h2>
              <p className="text-gray-600">فريق بيزنس سبايك يساعدك في تحويل هذه الأرقام إلى خطة عمل حقيقية مقبولة تمويلياً.</p>
              <button className="accent-btn text-[#0B2A5B] w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2">
                 اطلب استشارة مجانية
                 <ArrowRight className="w-4 h-4 rotate-180" />
              </button>
           </div>
           <div className="md:w-1/2 bg-gray-50 p-6 rounded-3xl w-full">
              <h4 className="font-bold mb-4">سجل اهتمامك</h4>
              <div className="space-y-3">
                 <input type="text" placeholder="الاسم" className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3" />
                 <input type="tel" placeholder="رقم الواتساب" className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3" />
                 <button className="bg-[#0B2A5B] text-white w-full py-3 rounded-xl font-bold">إرسال</button>
              </div>
           </div>
        </div>
      </section>

      <footer className="bg-[#0B2A5B] text-white/60 py-8 text-center text-sm border-t border-white/10">
        <p>© 2024 Business Spike – Feasibility Studies Powered by AI & Risk Modeling.</p>
      </footer>
    </div>
  );
};

const InputCard: React.FC<{ label: string, value: VariableInput, onChange: (v: VariableInput) => void }> = ({ label, value, onChange }) => {
  return (
    <div className="bg-gray-50 p-5 rounded-3xl border border-gray-100">
      <div className="flex justify-between items-center mb-4">
        <label className="text-sm font-bold text-gray-700">{label}</label>
        <select 
          value={value.distType} 
          onChange={e => onChange({...value, distType: e.target.value as DistributionType})}
          className="text-[10px] bg-white border border-gray-200 rounded-lg px-2 py-1 font-bold text-[#0B2A5B] outline-none"
        >
          {Object.values(DistributionType).map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <span className="text-[9px] text-gray-400 block mb-1">المتوسط</span>
          <input type="number" value={value.mean} onChange={e => onChange({...value, mean: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl px-2 py-1.5 text-xs outline-none" />
        </div>
        <div>
          <span className="text-[9px] text-gray-400 block mb-1">الأقل</span>
          <input type="number" value={value.min} onChange={e => onChange({...value, min: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl px-2 py-1.5 text-xs outline-none" />
        </div>
        <div>
          <span className="text-[9px] text-gray-400 block mb-1">الأعلى</span>
          <input type="number" value={value.max} onChange={e => onChange({...value, max: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl px-2 py-1.5 text-xs outline-none" />
        </div>
      </div>
      {(value.distType === DistributionType.NORMAL || value.distType === DistributionType.GAMMA || value.distType === DistributionType.BETA) && (
        <div className="mt-2">
           <span className="text-[9px] text-gray-400 block mb-1">الانحراف المعياري (Std Dev)</span>
           <input type="number" value={value.stdDev || 10} onChange={e => onChange({...value, stdDev: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl px-2 py-1.5 text-xs outline-none" />
        </div>
      )}
    </div>
  );
};

const AuthModal: React.FC<{ onClose: () => void, onAuth: (u: User) => void }> = ({ onClose, onAuth }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    const user = { email, name: name || email.split('@')[0] };
    localStorage.setItem('bs_user', JSON.stringify(user));
    onAuth(user);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-[32px] w-full max-w-md p-8 relative animate-fadeIn">
        <button onClick={onClose} className="absolute top-6 left-6 text-gray-400 hover:text-gray-600"><X /></button>
        <h2 className="text-2xl font-bold mb-2">{isLogin ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}</h2>
        <p className="text-gray-500 text-sm mb-8">احفظ مشاريعك وقم بمقارنتها لاحقاً.</p>
        
        <form onSubmit={handleAuth} className="space-y-4">
          {!isLogin && (
             <input type="text" placeholder="الاسم" required className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3" value={name} onChange={e => setName(e.target.value)} />
          )}
          <input type="email" placeholder="البريد الإلكتروني" required className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3" value={email} onChange={e => setEmail(e.target.value)} />
          <input type="password" placeholder="كلمة المرور" required className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3" />
          <button type="submit" className="w-full bg-[#0B2A5B] text-white py-4 rounded-xl font-bold text-lg shadow-lg">
            {isLogin ? 'دخول' : 'تسجيل'}
          </button>
        </form>
        
        <button onClick={() => setIsLogin(!isLogin)} className="w-full mt-6 text-sm font-bold text-[#0B2A5B]">
          {isLogin ? 'لا تملك حساباً؟ سجل الآن' : 'تملك حساباً بالفعل؟ سجل دخولك'}
        </button>
      </div>
    </div>
  );
};

const ProjectsPanel: React.FC<{ projects: Project[], onLoad: (p: Project) => void, onClose: () => void }> = ({ projects, onLoad, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-[32px] w-full max-w-2xl p-8 relative animate-fadeIn max-h-[80vh] flex flex-col">
        <button onClick={onClose} className="absolute top-6 left-6 text-gray-400 hover:text-gray-600"><X /></button>
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
           <FolderOpen className="text-[#0B2A5B]" />
           مشاريعي المحفوظة
        </h2>
        
        <div className="overflow-y-auto space-y-3 flex-grow">
          {projects.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
               <Plus className="w-12 h-12 mx-auto mb-2 opacity-20" />
               <p>لا توجد مشاريع محفوظة بعد.</p>
            </div>
          ) : (
            projects.map(p => (
              <div key={p.id} className="bg-gray-50 p-5 rounded-2xl flex justify-between items-center hover:bg-gray-100 transition cursor-pointer" onClick={() => onLoad(p)}>
                 <div>
                    <h4 className="font-bold">{p.name}</h4>
                    <p className="text-[10px] text-gray-400">بتاريخ: {new Date(p.createdAt).toLocaleDateString('ar-SA')}</p>
                 </div>
                 <ArrowRight className="text-[#0B2A5B] rotate-180" />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default App;
