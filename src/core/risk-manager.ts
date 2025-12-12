/**
 * EdgePoly SDK - Risk Manager
 * 
 * Comprehensive risk management for chain-reaction automation.
 */

import type {
  Chain,
  RiskParameters,
  Position,
  ActionParams,
  TradeActionParams,
} from '../types';
import { ChainValidationError, InsufficientFundsError } from '../types';
import type { Logger } from '../utils/logger';
import type { EdgePolyConfig } from '../types';

export interface RiskAssessment {
  approved: boolean;
  riskScore: number; // 0-100
  warnings: string[];
  blocks: string[];
  suggestions: string[];
  maxRecommendedSize: number;
  estimatedImpact: {
    worstCase: number;
    expectedCase: number;
    bestCase: number;
  };
}

export interface RiskLimits {
  maxTotalExposure: number;
  maxSinglePosition: number;
  maxDailyLoss: number;
  maxOpenChains: number;
  maxConcurrentActions: number;
  minLiquidity: number;
  maxSlippage: number;
}

export class RiskManager {
  private config: EdgePolyConfig;
  private logger: Logger;
  private dailyLoss = 0;
  private dailyLossResetTime: Date;
  private openPositionsValue = 0;

  private defaultLimits: RiskLimits = {
    maxTotalExposure: 10000,
    maxSinglePosition: 1000,
    maxDailyLoss: 500,
    maxOpenChains: 50,
    maxConcurrentActions: 10,
    minLiquidity: 100,
    maxSlippage: 0.05,
  };

  private customLimits: Partial<RiskLimits> = {};

  constructor(config: EdgePolyConfig, logger: Logger) {
    this.config = config;
    this.logger = logger;
    this.dailyLossResetTime = this.getNextMidnight();
  }

  // ============================================================================
  // Configuration
  // ============================================================================

  /**
   * Set custom risk limits
   */
  setLimits(limits: Partial<RiskLimits>): void {
    this.customLimits = { ...this.customLimits, ...limits };
    this.logger.info('Risk limits updated', { limits: this.getLimits() });
  }

  /**
   * Get current risk limits
   */
  getLimits(): RiskLimits {
    return { ...this.defaultLimits, ...this.customLimits };
  }

  /**
   * Reset risk limits to defaults
   */
  resetLimits(): void {
    this.customLimits = {};
    this.logger.info('Risk limits reset to defaults');
  }

  // ============================================================================
  // Chain Validation
  // ============================================================================

  /**
   * Validate a chain before deployment
   */
  validateChain(chain: Chain): void {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate basic structure
    if (!chain.name || chain.name.trim().length === 0) {
      errors.push('Chain must have a name');
    }

    if (!chain.conditions || chain.conditions.length === 0) {
      errors.push('Chain must have at least one condition');
    }

    if (!chain.actions || chain.actions.length === 0) {
      errors.push('Chain must have at least one action');
    }

    // Validate risk parameters
    if (chain.riskParams) {
      this.validateRiskParams(chain.riskParams, errors, warnings);
    } else {
      warnings.push('No risk parameters specified, using defaults');
    }

    // Validate actions
    for (const action of chain.actions) {
      this.validateAction(action.params, errors, warnings);
    }

    if (chain.elseActions) {
      for (const action of chain.elseActions) {
        this.validateAction(action.params, errors, warnings);
      }
    }

    // Log warnings
    for (const warning of warnings) {
      this.logger.warn('Chain validation warning', { chainId: chain.id, warning });
    }

    // Throw if errors
    if (errors.length > 0) {
      throw new ChainValidationError(
        `Chain validation failed: ${errors.join('; ')}`,
        { errors, warnings }
      );
    }
  }

  private validateRiskParams(
    params: RiskParameters,
    errors: string[],
    warnings: string[]
  ): void {
    const limits = this.getLimits();

    if (params.maxAllocation > limits.maxTotalExposure) {
      errors.push(
        `Max allocation (${params.maxAllocation}) exceeds limit (${limits.maxTotalExposure})`
      );
    }

    if (params.maxPositionSize > limits.maxSinglePosition) {
      errors.push(
        `Max position size (${params.maxPositionSize}) exceeds limit (${limits.maxSinglePosition})`
      );
    }

    if (params.maxSlippage > limits.maxSlippage) {
      warnings.push(
        `Max slippage (${params.maxSlippage}) is higher than recommended (${limits.maxSlippage})`
      );
    }

    if (params.stopLossPercent && params.stopLossPercent > 50) {
      warnings.push('Stop loss is set above 50%, consider reducing');
    }

    if (!params.requireConfirmation && params.maxAllocation > 500) {
      warnings.push('Consider enabling confirmation for high-value chains');
    }
  }

  private validateAction(
    params: ActionParams,
    errors: string[],
    warnings: string[]
  ): void {
    if ('size' in params || 'amount' in params) {
      const tradeParams = params as TradeActionParams;
      const limits = this.getLimits();

      if (tradeParams.size && tradeParams.size > limits.maxSinglePosition) {
        errors.push(
          `Trade size (${tradeParams.size}) exceeds limit (${limits.maxSinglePosition})`
        );
      }

      if (tradeParams.amount && tradeParams.amount > limits.maxSinglePosition) {
        errors.push(
          `Trade amount (${tradeParams.amount}) exceeds limit (${limits.maxSinglePosition})`
        );
      }

      if (tradeParams.slippage && tradeParams.slippage > limits.maxSlippage) {
        warnings.push(
          `Trade slippage (${tradeParams.slippage}) is higher than recommended`
        );
      }
    }
  }

  // ============================================================================
  // Risk Assessment
  // ============================================================================

  /**
   * Assess the risk of executing a chain
   */
  assessChainRisk(
    chain: Chain,
    currentPositions: Position[],
    availableBalance: number
  ): RiskAssessment {
    const warnings: string[] = [];
    const blocks: string[] = [];
    const suggestions: string[] = [];
    const limits = this.getLimits();

    let riskScore = 0;

    // Check daily loss limit
    this.checkDailyLossReset();
    const remainingDailyLoss = limits.maxDailyLoss - this.dailyLoss;
    if (remainingDailyLoss <= 0) {
      blocks.push('Daily loss limit reached');
      riskScore += 50;
    } else if (remainingDailyLoss < limits.maxDailyLoss * 0.2) {
      warnings.push(`Only ${remainingDailyLoss.toFixed(2)} remaining in daily loss limit`);
      riskScore += 20;
    }

    // Check total exposure
    const currentExposure = currentPositions.reduce((sum, p) => sum + Math.abs(p.size * p.currentPrice), 0);
    const estimatedNewExposure = this.estimateChainExposure(chain);
    const totalExposure = currentExposure + estimatedNewExposure;

    if (totalExposure > limits.maxTotalExposure) {
      blocks.push(`Total exposure would exceed limit: ${totalExposure.toFixed(2)} > ${limits.maxTotalExposure}`);
      riskScore += 30;
    } else if (totalExposure > limits.maxTotalExposure * 0.8) {
      warnings.push('Approaching total exposure limit');
      riskScore += 15;
    }

    // Check balance
    if (estimatedNewExposure > availableBalance) {
      blocks.push(`Insufficient balance for chain execution`);
      riskScore += 40;
    } else if (estimatedNewExposure > availableBalance * 0.8) {
      warnings.push('Chain would use more than 80% of available balance');
      riskScore += 10;
    }

    // Check concentration risk
    const concentrationRisk = this.assessConcentrationRisk(chain, currentPositions);
    if (concentrationRisk > 0.5) {
      warnings.push('High concentration in similar markets');
      riskScore += 15;
      suggestions.push('Consider diversifying across different market categories');
    }

    // Check market liquidity
    // This would typically query the market service
    if (chain.riskParams.maxAllocation > 1000) {
      warnings.push('Large orders may experience slippage in low-liquidity markets');
      suggestions.push('Consider splitting into smaller orders or using limit orders');
      riskScore += 10;
    }

    // Calculate max recommended size
    const maxRecommendedSize = Math.min(
      limits.maxSinglePosition,
      availableBalance * 0.2,
      remainingDailyLoss
    );

    // Calculate estimated impact
    const estimatedImpact = this.calculateEstimatedImpact(chain, currentPositions);

    return {
      approved: blocks.length === 0,
      riskScore: Math.min(100, riskScore),
      warnings,
      blocks,
      suggestions,
      maxRecommendedSize,
      estimatedImpact,
    };
  }

  private estimateChainExposure(chain: Chain): number {
    let exposure = 0;

    for (const action of chain.actions) {
      if ('amount' in action.params) {
        exposure += (action.params as TradeActionParams).amount || 0;
      }
      if ('size' in action.params) {
        // Assume average price of 0.5 for exposure calculation
        exposure += ((action.params as TradeActionParams).size || 0) * 0.5;
      }
      if ('percentage' in action.params) {
        exposure += chain.riskParams.maxAllocation * ((action.params as TradeActionParams).percentage || 0) / 100;
      }
    }

    return exposure || chain.riskParams.maxAllocation;
  }

  private assessConcentrationRisk(chain: Chain, positions: Position[]): number {
    // Calculate concentration based on market overlap
    const chainMarkets = new Set<string>();
    
    for (const action of chain.actions) {
      if ('marketId' in action.params) {
        chainMarkets.add((action.params as TradeActionParams).marketId);
      }
    }

    const existingMarkets = new Set(positions.map(p => p.marketId));
    const overlap = [...chainMarkets].filter(m => existingMarkets.has(m)).length;

    return chainMarkets.size > 0 ? overlap / chainMarkets.size : 0;
  }

  private calculateEstimatedImpact(
    chain: Chain,
    _positions: Position[]
  ): { worstCase: number; expectedCase: number; bestCase: number } {
    const maxAllocation = chain.riskParams.maxAllocation;
    const stopLoss = chain.riskParams.stopLossPercent || 100;
    const takeProfit = chain.riskParams.takeProfitPercent || 100;

    return {
      worstCase: -(maxAllocation * (stopLoss / 100)),
      expectedCase: maxAllocation * 0.1, // Assume 10% expected return
      bestCase: maxAllocation * (takeProfit / 100),
    };
  }

  // ============================================================================
  // Position Sizing
  // ============================================================================

  /**
   * Calculate optimal position size using Kelly Criterion
   */
  calculateKellySize(
    winProbability: number,
    winAmount: number,
    lossAmount: number,
    maxSize: number,
    kellyFraction = 0.25 // Use quarter Kelly for safety
  ): number {
    if (winProbability <= 0 || winProbability >= 1) {
      throw new Error('Win probability must be between 0 and 1');
    }

    const lossProbability = 1 - winProbability;
    const winRatio = winAmount / lossAmount;

    // Kelly formula: f* = (bp - q) / b
    // where b = win ratio, p = win probability, q = loss probability
    const kellyPercentage = (winRatio * winProbability - lossProbability) / winRatio;

    if (kellyPercentage <= 0) {
      return 0; // Negative edge, don't bet
    }

    const adjustedKelly = kellyPercentage * kellyFraction;
    const recommendedSize = maxSize * adjustedKelly;

    return Math.min(recommendedSize, this.getLimits().maxSinglePosition);
  }

  /**
   * Calculate position size based on risk percentage
   */
  calculateRiskBasedSize(
    accountBalance: number,
    riskPercentage: number,
    entryPrice: number,
    stopLossPrice: number
  ): number {
    const riskAmount = accountBalance * (riskPercentage / 100);
    const riskPerShare = Math.abs(entryPrice - stopLossPrice);

    if (riskPerShare === 0) {
      throw new Error('Stop loss price cannot equal entry price');
    }

    const positionSize = riskAmount / riskPerShare;
    return Math.min(positionSize, this.getLimits().maxSinglePosition / entryPrice);
  }

  // ============================================================================
  // Tracking
  // ============================================================================

  /**
   * Record a loss for daily tracking
   */
  recordLoss(amount: number): void {
    this.checkDailyLossReset();
    this.dailyLoss += amount;
    this.logger.debug('Loss recorded', { amount, totalDailyLoss: this.dailyLoss });
  }

  /**
   * Update open positions value
   */
  updatePositionsValue(value: number): void {
    this.openPositionsValue = value;
  }

  /**
   * Get current daily loss
   */
  getDailyLoss(): number {
    this.checkDailyLossReset();
    return this.dailyLoss;
  }

  /**
   * Get remaining daily loss allowance
   */
  getRemainingDailyLoss(): number {
    this.checkDailyLossReset();
    return Math.max(0, this.getLimits().maxDailyLoss - this.dailyLoss);
  }

  private checkDailyLossReset(): void {
    if (new Date() >= this.dailyLossResetTime) {
      this.dailyLoss = 0;
      this.dailyLossResetTime = this.getNextMidnight();
      this.logger.info('Daily loss counter reset');
    }
  }

  private getNextMidnight(): Date {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow;
  }
}
