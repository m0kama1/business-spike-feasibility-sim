import { DistributionType, runSimulation } from './engine.js';

const STORAGE_USER_KEY = 'bs_user';
const STORAGE_PROJECTS_KEY = 'bs_projects';

const state = {
  activeTab: 'revenues',
  isSimulating: false,
  isLoginMode: true,
  currentUser: null,
  projects: [],
  histogramChart: null,
  config: {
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
  },
  results: null
};

const variableMeta = {
  revenuePerUnit: { label: 'سعر البيع المتوقع', mountId: 'card-revenuePerUnit' },
  demandVolume: { label: 'حجم الطلب السنوي', mountId: 'card-demandVolume' },
  growthRate: { label: 'نمو الطلب السنوي (%)', mountId: 'card-growthRate' },
  variableCost: { label: 'تكلفة الوحدة المتغيرة', mountId: 'card-variableCost' }
};

function qs(id) {
  return document.getElementById(id);
}

function formatCurrency(value) {
  return new Intl.NumberFormat('ar-SA', {
    style: 'currency',
    currency: 'SAR',
    maximumFractionDigits: 0
  }).format(value);
}

function hydrateLocalStorage() {
  const storedUser = localStorage.getItem(STORAGE_USER_KEY);
  const storedProjects = localStorage.getItem(STORAGE_PROJECTS_KEY);

  if (storedUser) {
    try {
      state.currentUser = JSON.parse(storedUser);
    } catch {
      state.currentUser = null;
    }
  }

  if (storedProjects) {
    try {
      state.projects = JSON.parse(storedProjects);
    } catch {
      state.projects = [];
    }
  }
}

function persistProjects() {
  localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(state.projects));
}

function renderIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function renderUserArea() {
  const userBox = qs('user-box');
  const loginBtn = qs('login-btn');
  const userName = qs('user-name');

  if (state.currentUser) {
    userBox.classList.remove('hidden');
    loginBtn.classList.add('hidden');
    userName.textContent = state.currentUser.name;
  } else {
    userBox.classList.add('hidden');
    loginBtn.classList.remove('hidden');
    userName.textContent = '';
  }
}

function setActiveTab(tabName) {
  state.activeTab = tabName;

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const isActive = btn.dataset.tab === tabName;
    btn.classList.toggle('active', isActive);
    btn.classList.toggle('inactive', !isActive);
  });

  document.querySelectorAll('.tab-content').forEach((panel) => {
    panel.classList.toggle('hidden', panel.id !== `tab-${tabName}`);
  });
}

function renderVariableInputCard(key) {
  const mount = qs(variableMeta[key].mountId);
  const value = state.config[key];

  mount.innerHTML = `
    <div class="bg-gray-50 p-5 rounded-3xl border border-gray-100">
      <div class="flex justify-between items-center mb-4">
        <label class="text-sm font-bold text-gray-700">${variableMeta[key].label}</label>
        <select data-key="${key}" data-field="distType" class="variable-input text-[10px] bg-white border border-gray-200 rounded-lg px-2 py-1 font-bold text-[#0B2A5B] outline-none">
          ${Object.values(DistributionType)
            .map((type) => `<option value="${type}" ${type === value.distType ? 'selected' : ''}>${type}</option>`)
            .join('')}
        </select>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <div>
          <span class="text-[9px] text-gray-400 block mb-1">المتوسط</span>
          <input data-key="${key}" data-field="mean" type="number" value="${value.mean}" class="variable-input w-full bg-white border border-gray-200 rounded-xl px-2 py-1.5 text-xs outline-none" />
        </div>
        <div>
          <span class="text-[9px] text-gray-400 block mb-1">الأقل</span>
          <input data-key="${key}" data-field="min" type="number" value="${value.min}" class="variable-input w-full bg-white border border-gray-200 rounded-xl px-2 py-1.5 text-xs outline-none" />
        </div>
        <div>
          <span class="text-[9px] text-gray-400 block mb-1">الأعلى</span>
          <input data-key="${key}" data-field="max" type="number" value="${value.max}" class="variable-input w-full bg-white border border-gray-200 rounded-xl px-2 py-1.5 text-xs outline-none" />
        </div>
      </div>

      ${
        value.distType === DistributionType.NORMAL ||
        value.distType === DistributionType.GAMMA ||
        value.distType === DistributionType.BETA
          ? `<div class="mt-2">
              <span class="text-[9px] text-gray-400 block mb-1">الانحراف المعياري (Std Dev)</span>
              <input data-key="${key}" data-field="stdDev" type="number" value="${value.stdDev || 10}" class="variable-input w-full bg-white border border-gray-200 rounded-xl px-2 py-1.5 text-xs outline-none" />
            </div>`
          : ''
      }
    </div>
  `;
}

function renderAllVariableCards() {
  renderVariableInputCard('revenuePerUnit');
  renderVariableInputCard('demandVolume');
  renderVariableInputCard('growthRate');
  renderVariableInputCard('variableCost');
}

function syncSimpleInputs() {
  qs('fixedCosts').value = state.config.fixedCosts;
  qs('capex').value = state.config.capex;
  qs('years').value = state.config.years;
  qs('discountRate').value = state.config.discountRate;
  qs('iterations').value = String(state.config.iterations);
}

function openModal(id) {
  qs(id).classList.remove('hidden');
  qs(id).classList.add('modal-open');
}

function closeModal(id) {
  qs(id).classList.add('hidden');
  qs(id).classList.remove('modal-open');
}

function renderProjectsList() {
  const mount = qs('projects-list');

  const visibleProjects = state.currentUser
    ? state.projects.filter((project) => project.ownerEmail === state.currentUser.email)
    : [];

  if (visibleProjects.length === 0) {
    mount.innerHTML = `
      <div class="text-center py-12 text-gray-400">
        <i data-lucide="plus" class="w-12 h-12 mx-auto mb-2 opacity-20"></i>
        <p>لا توجد مشاريع محفوظة بعد.</p>
      </div>
    `;
    renderIcons();
    return;
  }

  mount.innerHTML = visibleProjects
    .map(
      (project) => `
      <button class="project-item w-full bg-gray-50 p-5 rounded-2xl flex justify-between items-center hover:bg-gray-100 transition text-right" data-project-id="${project.id}">
        <div>
          <h4 class="font-bold">${project.name}</h4>
          <p class="text-[10px] text-gray-400">بتاريخ: ${new Date(project.createdAt).toLocaleDateString('ar-SA')}</p>
        </div>
        <i data-lucide="arrow-right" class="text-[#0B2A5B] rotate-180"></i>
      </button>
    `
    )
    .join('');

  mount.querySelectorAll('.project-item').forEach((button) => {
    button.addEventListener('click', () => {
      const projectId = button.dataset.projectId;
      const project = state.projects.find((item) => item.id === projectId);
      if (!project) return;

      state.config = structuredClone(project.config);
      state.results = null;
      destroyChart();
      renderAllVariableCards();
      syncSimpleInputs();
      renderResults();
      closeModal('projects-modal');
    });
  });

  renderIcons();
}

function fillExampleData() {
  state.config = {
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
  };

  renderAllVariableCards();
  syncSimpleInputs();
}

function getHistogramData(npvValues) {
  if (!npvValues || npvValues.length === 0) return [];

  const bins = 30;
  const min = npvValues[0];
  const max = npvValues[npvValues.length - 1];

  if (max === min) {
    return [{ label: `${Math.round(min / 1000)}k`, count: npvValues.length, rangeStart: min }];
  }

  const binWidth = (max - min) / bins;

  const histogram = Array.from({ length: bins }, (_, i) => ({
    label: `${Math.round((min + i * binWidth) / 1000)}k`,
    count: 0,
    rangeStart: min + i * binWidth
  }));

  npvValues.forEach((value) => {
    const index = Math.min(Math.floor((value - min) / binWidth), bins - 1);
    histogram[index].count += 1;
  });

  return histogram;
}

function destroyChart() {
  if (state.histogramChart) {
    state.histogramChart.destroy();
    state.histogramChart = null;
  }
}

function renderHistogram(npvValues) {
  destroyChart();

  const data = getHistogramData(npvValues);
  const canvas = qs('histogram-canvas');
  const ctx = canvas.getContext('2d');

  state.histogramChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.map((item) => item.label),
      datasets: [
        {
          label: 'عدد النتائج',
          data: data.map((item) => item.count),
          backgroundColor: data.map((item) => (item.rangeStart < 0 ? '#ef4444' : '#10b981')),
          borderRadius: 4,
          borderWidth: 0
        }
      ]
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 10 }, maxRotation: 0, minRotation: 0 }
        },
        y: {
          grid: { color: '#f0f0f0' }
        }
      }
    }
  });
}

function renderResults() {
  const emptyState = qs('empty-state');
  const resultsSection = qs('results-section');

  if (!state.results) {
    emptyState.classList.remove('hidden');
    resultsSection.classList.add('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  resultsSection.classList.remove('hidden');

  const mean = qs('mean-npv');
  const loss = qs('loss-prob');

  mean.textContent = formatCurrency(state.results.meanNPV);
  mean.className = `text-2xl font-extrabold ${state.results.meanNPV >= 0 ? 'text-green-600' : 'text-red-600'}`;

  loss.textContent = `${state.results.probOfLoss.toFixed(1)}%`;
  loss.className = `text-2xl font-extrabold ${state.results.probOfLoss < 20 ? 'text-green-600' : 'text-red-600'}`;

  qs('p10').textContent = formatCurrency(state.results.p10);
  qs('p50').textContent = formatCurrency(state.results.p50);
  qs('p90').textContent = formatCurrency(state.results.p90);

  renderHistogram(state.results.npvValues);
}

function runSimulationWithUI() {
  if (state.isSimulating) return;

  state.isSimulating = true;
  const runBtn = qs('run-btn');
  runBtn.disabled = true;
  runBtn.classList.add('opacity-70');
  runBtn.textContent = 'جاري التحليل...';

  window.setTimeout(() => {
    state.results = runSimulation(state.config);
    state.isSimulating = false;

    runBtn.disabled = false;
    runBtn.classList.remove('opacity-70');
    runBtn.textContent = 'تشغيل محاكاة Monte Carlo';

    renderResults();
    qs('results-section').scrollIntoView({ behavior: 'smooth' });
  }, 800);
}

function handleSaveProject() {
  if (!state.currentUser) {
    openModal('auth-modal');
    return;
  }

  const projectName = window.prompt('أدخل اسم المشروع:');
  if (!projectName) return;

  const project = {
    id: Math.random().toString(36).slice(2, 11),
    ownerEmail: state.currentUser.email,
    name: projectName,
    config: structuredClone(state.config),
    createdAt: Date.now()
  };

  state.projects.push(project);
  persistProjects();
  alert('تم حفظ المشروع بنجاح');
}

function setupStaticEventListeners() {
  qs('start-sim-btn').addEventListener('click', () => {
    qs('simulation-tool').scrollIntoView({ behavior: 'smooth' });
  });

  qs('fill-example-btn').addEventListener('click', fillExampleData);
  qs('run-btn').addEventListener('click', runSimulationWithUI);
  qs('save-project-btn').addEventListener('click', handleSaveProject);

  qs('login-btn').addEventListener('click', () => openModal('auth-modal'));
  qs('logout-btn').addEventListener('click', () => {
    state.currentUser = null;
    localStorage.removeItem(STORAGE_USER_KEY);
    renderUserArea();
  });

  qs('open-projects-btn').addEventListener('click', () => {
    renderProjectsList();
    openModal('projects-modal');
  });

  qs('close-auth-modal').addEventListener('click', () => closeModal('auth-modal'));
  qs('close-projects-modal').addEventListener('click', () => closeModal('projects-modal'));

  qs('auth-modal').addEventListener('click', (event) => {
    if (event.target === qs('auth-modal')) closeModal('auth-modal');
  });

  qs('projects-modal').addEventListener('click', (event) => {
    if (event.target === qs('projects-modal')) closeModal('projects-modal');
  });

  document.querySelectorAll('.tab-btn').forEach((button) => {
    button.addEventListener('click', () => {
      setActiveTab(button.dataset.tab);
    });
  });

  qs('fixedCosts').addEventListener('input', (event) => {
    state.config.fixedCosts = Number(event.target.value);
  });

  qs('capex').addEventListener('input', (event) => {
    state.config.capex = Number(event.target.value);
  });

  qs('years').addEventListener('input', (event) => {
    state.config.years = Number(event.target.value);
  });

  qs('discountRate').addEventListener('input', (event) => {
    state.config.discountRate = Number(event.target.value);
  });

  qs('iterations').addEventListener('change', (event) => {
    state.config.iterations = Number(event.target.value);
  });

  document.body.addEventListener('input', (event) => {
    const target = event.target;
    if (!target.classList.contains('variable-input')) return;

    const key = target.dataset.key;
    const field = target.dataset.field;

    if (!state.config[key]) return;

    if (field === 'distType') {
      state.config[key][field] = target.value;
      renderVariableInputCard(key);
      return;
    }

    state.config[key][field] = Number(target.value);
  });

  qs('auth-form').addEventListener('submit', (event) => {
    event.preventDefault();

    const email = qs('auth-email').value.trim();
    const typedName = qs('auth-name').value.trim();
    const name = typedName || email.split('@')[0];

    const user = { email, name };
    state.currentUser = user;
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));

    renderUserArea();
    closeModal('auth-modal');
    qs('auth-form').reset();
  });

  qs('toggle-auth-mode').addEventListener('click', () => {
    state.isLoginMode = !state.isLoginMode;

    const authName = qs('auth-name');
    const authTitle = qs('auth-title');
    const authSubmit = qs('auth-submit');
    const toggleBtn = qs('toggle-auth-mode');

    authName.classList.toggle('hidden', state.isLoginMode);
    authName.required = !state.isLoginMode;

    authTitle.textContent = state.isLoginMode ? 'تسجيل الدخول' : 'إنشاء حساب جديد';
    authSubmit.textContent = state.isLoginMode ? 'دخول' : 'تسجيل';
    toggleBtn.textContent = state.isLoginMode ? 'لا تملك حساباً؟ سجل الآن' : 'تملك حساباً بالفعل؟ سجل دخولك';
  });
}

function init() {
  hydrateLocalStorage();
  renderUserArea();
  renderAllVariableCards();
  syncSimpleInputs();
  setActiveTab('revenues');
  renderResults();
  setupStaticEventListeners();
  renderIcons();
}

init();
