
import { DistributionType, SimulationConfig, SimulationResult, VariableInput } from './types';

// Standard Normal using Box-Muller
function standardNormal(): number {
  let u = 0, v = 0;
  while(u === 0) u = Math.random();
  while(v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

// Gamma distribution using Marsaglia and Tsang method
function randomGamma(shape: number, scale: number): number {
  if (shape < 1) {
    return randomGamma(shape + 1, scale) * Math.pow(Math.random(), 1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  while (true) {
    let x, v;
    do {
      x = standardNormal();
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = Math.random();
    if (u < 1 - 0.0331 * x * x * x * x) return d * v * scale;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v * scale;
  }
}

// Beta distribution using two Gamma distributions
function randomBeta(alpha: number, beta: number): number {
  const x = randomGamma(alpha, 1);
  const y = randomGamma(beta, 1);
  return x / (x + y);
}

function getRandomValue(input: VariableInput): number {
  const { distType, mean, min, max, stdDev } = input;
  const s = stdDev || (max - min) / 6 || 1;

  switch (distType) {
    case DistributionType.NORMAL: {
      return standardNormal() * s + mean;
    }
    case DistributionType.TRIANGULAR: {
      const u = Math.random();
      const f = (mean - min) / (max - min);
      if (u < f) return min + Math.sqrt(u * (max - min) * (mean - min));
      return max - Math.sqrt((1 - u) * (max - min) * (max - mean));
    }
    case DistributionType.UNIFORM: {
      return min + Math.random() * (max - min);
    }
    case DistributionType.LOGNORMAL: {
      const mu = Math.log(mean);
      const sigma = (Math.log(max) - Math.log(min)) / 6;
      return Math.exp(mu + standardNormal() * sigma);
    }
    case DistributionType.EXPONENTIAL: {
      // Mean = 1/lambda
      return -Math.log(Math.random()) * mean;
    }
    case DistributionType.GAMMA: {
      // Derived k (shape) and theta (scale) from mean and stdDev
      const variance = s * s;
      const theta = variance / mean;
      const k = mean / theta;
      return randomGamma(k, theta);
    }
    case DistributionType.BETA: {
      // Scaled beta on [min, max]
      const variance = s * s;
      const range = max - min;
      const normalizedMean = (mean - min) / range;
      const normalizedVar = variance / (range * range);
      
      const common = (normalizedMean * (1 - normalizedMean) / normalizedVar) - 1;
      const alpha = normalizedMean * common;
      const beta = (1 - normalizedMean) * common;

      if (alpha <= 0 || beta <= 0) return mean; // Fallback if params are invalid
      return min + randomBeta(alpha, beta) * range;
    }
    default:
      return mean;
  }
}

export function runSimulation(config: SimulationConfig): SimulationResult {
  const npvs: number[] = [];

  for (let i = 0; i < config.iterations; i++) {
    let cumulativeNPV = -config.capex;
    
    const currentPrice = getRandomValue(config.revenuePerUnit);
    const initialDemand = getRandomValue(config.demandVolume);
    const growth = getRandomValue(config.growthRate) / 100;
    const vCost = getRandomValue(config.variableCost);

    for (let year = 1; year <= config.years; year++) {
      const yearDemand = initialDemand * Math.pow(1 + growth, year - 1);
      const revenue = yearDemand * currentPrice;
      const totalVarCost = yearDemand * vCost;
      const grossProfit = revenue - totalVarCost - config.fixedCosts;
      const afterTaxProfit = grossProfit * (1 - config.taxRate / 100);
      
      const discountFactor = Math.pow(1 + config.discountRate / 100, year);
      cumulativeNPV += afterTaxProfit / discountFactor;
    }
    
    npvs.push(cumulativeNPV);
  }

  npvs.sort((a, b) => a - b);
  const sum = npvs.reduce((a, b) => a + b, 0);
  const meanNPV = sum / config.iterations;
  const medianNPV = npvs[Math.floor(config.iterations / 2)];
  const probOfLoss = (npvs.filter(v => v < 0).length / config.iterations) * 100;
  
  const p10 = npvs[Math.floor(config.iterations * 0.1)];
  const p50 = medianNPV;
  const p90 = npvs[Math.floor(config.iterations * 0.9)];

  const variance = npvs.reduce((a, b) => a + Math.pow(b - meanNPV, 2), 0) / config.iterations;
  const standardDeviation = Math.sqrt(variance);

  return {
    npvValues: npvs,
    meanNPV,
    medianNPV,
    probOfLoss,
    p10,
    p50,
    p90,
    standardDeviation
  };
}
