
export enum DistributionType {
  NORMAL = 'Normal',
  TRIANGULAR = 'Triangular',
  UNIFORM = 'Uniform',
  LOGNORMAL = 'Lognormal',
  EXPONENTIAL = 'Exponential',
  GAMMA = 'Gamma',
  BETA = 'Beta'
}

export interface VariableInput {
  name: string;
  mean: number;
  min: number;
  max: number;
  stdDev?: number;
  distType: DistributionType;
  // For Beta/Gamma specific parameters if needed, otherwise derived
  alpha?: number;
  beta?: number;
}

export interface SimulationConfig {
  revenuePerUnit: VariableInput;
  demandVolume: VariableInput;
  growthRate: VariableInput;
  variableCost: VariableInput;
  fixedCosts: number;
  capex: number;
  discountRate: number;
  years: number;
  taxRate: number;
  iterations: number;
}

export interface SimulationResult {
  npvValues: number[];
  meanNPV: number;
  medianNPV: number;
  probOfLoss: number;
  p10: number;
  p50: number;
  p90: number;
  standardDeviation: number;
}

export interface User {
  email: string;
  name: string;
}

export interface Project {
  id: string;
  ownerEmail: string;
  name: string;
  config: SimulationConfig;
  createdAt: number;
}
