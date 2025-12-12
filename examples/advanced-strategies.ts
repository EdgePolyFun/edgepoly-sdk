/**
 * EdgePoly SDK - Advanced Strategy Examples
 * 
 * This file demonstrates advanced trading strategies using the EdgePoly SDK.
 */

import { EdgePoly, type Chain, type Market } from '../src';

// ============================================================================
// Strategy 1: Cascading Narrative Play
// ============================================================================

/**
 * Creates a cascade of trades based on related market outcomes.
 * When a primary market resolves, trigger trades across correlated markets.
 */
async function narrativeCascadeStrategy(
  client: EdgePoly,
  primaryMarket: string,
  correlatedMarkets: Array<{
    marketId: string;
    outcomeId: string;
    correlation: 'positive' | 'negative';
    weight: number;
  }>,
  totalAllocation: number
): Promise<Chain> {
  let chain = client
    .chain('Narrative Cascade')
    .description('Multi-market cascade based on primary market resolution')
    .type('cascade')
    .whenResolved(primaryMarket);

  // Add split action for correlated markets
  const targets = correlatedMarkets.map(cm => ({
    marketId: cm.marketId,
    outcomeId: cm.correlation === 'positive' ? cm.outcomeId : 
      (cm.outcomeId === 'yes' ? 'no' : 'yes'),
    percentage: cm.weight * 100,
  }));

  chain = chain
    .thenSplit(totalAllocation, targets)
    .thenNotify('Narrative cascade executed across all correlated markets', {
      channels: ['telegram'],
      severity: 'info',
    })
    .maxAllocation(totalAllocation)
    .requireConfirmation(totalAllocation > 500);

  return chain.deploy();
}

// ============================================================================
// Strategy 2: Market Making / Range Trading
// ============================================================================

/**
 * Creates buy and sell orders at specific price levels.
 * Profits from market oscillation within a range.
 */
async function rangeTradeStrategy(
  client: EdgePoly,
  marketId: string,
  outcomeId: string,
  options: {
    lowerBound: number;
    upperBound: number;
    orderSize: number;
    maxPositionSize: number;
  }
): Promise<{ buyChain: Chain; sellChain: Chain }> {
  // Buy when price drops to lower bound
  const buyChain = await client
    .chain(`Range Buy - ${marketId}`)
    .description(`Buy when price drops to ${options.lowerBound}`)
    .type('conditional')
    .whenPriceBelow(marketId, outcomeId, options.lowerBound)
    .thenBuy(marketId, outcomeId, {
      amount: options.orderSize,
      orderType: 'limit',
      limitPrice: options.lowerBound,
    })
    .maxPositionSize(options.maxPositionSize)
    .deploy();

  // Sell when price rises to upper bound
  const sellChain = await client
    .chain(`Range Sell - ${marketId}`)
    .description(`Sell when price rises to ${options.upperBound}`)
    .type('conditional')
    .whenPriceAbove(marketId, outcomeId, options.upperBound)
    .thenSell(marketId, outcomeId, {
      percentage: 50, // Sell half the position
      orderType: 'limit',
      limitPrice: options.upperBound,
    })
    .maxPositionSize(options.maxPositionSize)
    .deploy();

  return { buyChain, sellChain };
}

// ============================================================================
// Strategy 3: Multi-Leg Conditional
// ============================================================================

/**
 * Creates a chain with multiple conditions that must all be met.
 * Only executes when all conditions align.
 */
async function multiConditionStrategy(
  client: EdgePoly,
  marketId: string,
  outcomeId: string,
  conditions: {
    minPrice: number;
    maxPrice: number;
    minVolume: number;
    minLiquidity: number;
  },
  orderAmount: number
): Promise<Chain> {
  return client
    .chain('Multi-Condition Entry')
    .description('Execute only when all market conditions are met')
    .type('conditional')
    .condition()
      .priceBetween(marketId, outcomeId, conditions.minPrice, conditions.maxPrice)
      .and()
      .volumeAbove(marketId, conditions.minVolume, '24h')
      .and()
      .liquidityAbove(marketId, conditions.minLiquidity)
      .done()
    .thenBuy(marketId, outcomeId, { amount: orderAmount })
    .thenNotify('Multi-condition entry triggered', { severity: 'info' })
    .maxAllocation(orderAmount)
    .deploy();
}

// ============================================================================
// Strategy 4: Trailing Stop with Profit Lock
// ============================================================================

/**
 * Creates a dynamic stop loss that moves up as price increases,
 * locking in profits while allowing continued upside.
 */
async function trailingStopStrategy(
  client: EdgePoly,
  marketId: string,
  outcomeId: string,
  options: {
    initialStopPercent: number;
    profitLockLevels: Array<{ profitPercent: number; newStopPercent: number }>;
  }
): Promise<Chain[]> {
  const chains: Chain[] = [];

  // Initial stop loss
  const initialStop = await client
    .chain('Initial Stop Loss')
    .type('conditional')
    .whenLoss(marketId, options.initialStopPercent)
    .thenClose(marketId, outcomeId)
    .thenNotify(`Stop loss hit at ${options.initialStopPercent}%`, {
      severity: 'warning',
    })
    .deploy();
  chains.push(initialStop);

  // Progressive profit locks
  for (const level of options.profitLockLevels) {
    const lockChain = await client
      .chain(`Profit Lock at ${level.profitPercent}%`)
      .type('conditional')
      .whenProfit(marketId, level.profitPercent)
      .thenNotify(`Profit level ${level.profitPercent}% reached, updating stop`, {
        severity: 'info',
      })
      .thenTriggerChain(initialStop.id, 'cancel') // Cancel old stop
      .deploy();

    chains.push(lockChain);

    // Create new tighter stop
    const newStop = await client
      .chain(`Trailing Stop at ${level.newStopPercent}% loss from peak`)
      .type('conditional')
      .whenLoss(marketId, level.newStopPercent)
      .thenClose(marketId, outcomeId)
      .deploy();
    chains.push(newStop);
  }

  return chains;
}

// ============================================================================
// Strategy 5: Arbitrage Detection
// ============================================================================

/**
 * Monitors related markets for arbitrage opportunities.
 * Executes trades when price discrepancy exceeds threshold.
 */
async function arbitrageStrategy(
  client: EdgePoly,
  market1: { id: string; outcomeId: string },
  market2: { id: string; outcomeId: string },
  options: {
    minSpread: number; // Minimum price difference to trigger
    tradeAmount: number;
  }
): Promise<Chain> {
  // Create a custom condition for price spread
  const spreadExpression = `abs(market1_price - market2_price) > ${options.minSpread}`;

  return client
    .chain('Arbitrage Play')
    .description('Exploit price discrepancy between correlated markets')
    .type('conditional')
    .when(spreadExpression, {
      market1_price: `price(${market1.id}, ${market1.outcomeId})`,
      market2_price: `price(${market2.id}, ${market2.outcomeId})`,
    })
    .thenBuy(market1.id, market1.outcomeId, {
      amount: options.tradeAmount / 2,
      orderType: 'market',
    })
    .thenBuy(market2.id, market2.outcomeId, {
      amount: options.tradeAmount / 2,
      orderType: 'market',
    })
    .thenNotify('Arbitrage opportunity executed', { severity: 'critical' })
    .maxAllocation(options.tradeAmount)
    .requireConfirmation(false) // Fast execution needed
    .deploy();
}

// ============================================================================
// Strategy 6: DCA (Dollar Cost Averaging) on Resolution Events
// ============================================================================

/**
 * Gradually builds a position across multiple related market resolutions.
 * Averages into a position rather than going all-in.
 */
async function dcaStrategy(
  client: EdgePoly,
  triggerMarkets: string[],
  targetMarket: { id: string; outcomeId: string },
  amountPerTrigger: number
): Promise<Chain[]> {
  const chains: Chain[] = [];

  for (let i = 0; i < triggerMarkets.length; i++) {
    const chain = await client
      .chain(`DCA Entry ${i + 1}/${triggerMarkets.length}`)
      .description(`Buy tranche when market ${i + 1} resolves`)
      .type('link_order')
      .whenResolved(triggerMarkets[i])
      .thenBuy(targetMarket.id, targetMarket.outcomeId, {
        amount: amountPerTrigger,
        orderType: 'market',
      })
      .thenNotify(`DCA tranche ${i + 1} executed`, { severity: 'info' })
      .maxAllocation(amountPerTrigger)
      .deploy();

    chains.push(chain);
  }

  return chains;
}

// ============================================================================
// Strategy 7: Event-Driven Rebalancing
// ============================================================================

/**
 * Automatically rebalances portfolio when market conditions change.
 */
async function rebalanceStrategy(
  client: EdgePoly,
  portfolio: Array<{
    marketId: string;
    outcomeId: string;
    targetWeight: number; // 0-1
  }>,
  options: {
    rebalanceThreshold: number; // Minimum deviation to trigger rebalance
    totalValue: number;
  }
): Promise<Chain> {
  // Create rebalance actions for each position
  let chain = client
    .chain('Portfolio Rebalance')
    .description('Rebalance portfolio to target weights')
    .type('rebalance');

  // Trigger on any significant price movement
  for (const position of portfolio) {
    chain = chain.whenProfit(position.marketId, options.rebalanceThreshold);
  }

  // Rebalance each position
  for (const position of portfolio) {
    const targetAmount = options.totalValue * position.targetWeight;
    chain = chain.thenBuy(position.marketId, position.outcomeId, {
      amount: targetAmount,
      percentage: position.targetWeight * 100,
    });
  }

  return chain
    .thenNotify('Portfolio rebalanced to target weights')
    .maxAllocation(options.totalValue)
    .deploy();
}

// ============================================================================
// Strategy 8: Smart Exit with Partial Takes
// ============================================================================

/**
 * Takes profit in stages as price increases, keeping some exposure.
 */
async function ladderExitStrategy(
  client: EdgePoly,
  marketId: string,
  outcomeId: string,
  levels: Array<{ price: number; sellPercent: number }>
): Promise<Chain[]> {
  const chains: Chain[] = [];

  // Sort levels by price ascending
  const sortedLevels = [...levels].sort((a, b) => a.price - b.price);

  for (const level of sortedLevels) {
    const chain = await client
      .chain(`Ladder Exit at ${level.price}`)
      .type('conditional')
      .whenPriceAbove(marketId, outcomeId, level.price)
      .thenSell(marketId, outcomeId, {
        percentage: level.sellPercent,
        orderType: 'limit',
        limitPrice: level.price,
      })
      .thenNotify(`Sold ${level.sellPercent}% at ${level.price}`, {
        severity: 'info',
      })
      .deploy();

    chains.push(chain);
  }

  return chains;
}

// ============================================================================
// Usage Example
// ============================================================================

async function runStrategies() {
  const client = new EdgePoly({
    apiKey: process.env.EDGEPOLY_API_KEY!,
    environment: 'testnet',
  });

  await client.connect();

  // Example: Narrative Cascade
  await narrativeCascadeStrategy(
    client,
    'primary-market-id',
    [
      { marketId: 'related-1', outcomeId: 'yes', correlation: 'positive', weight: 0.4 },
      { marketId: 'related-2', outcomeId: 'no', correlation: 'negative', weight: 0.3 },
      { marketId: 'related-3', outcomeId: 'yes', correlation: 'positive', weight: 0.3 },
    ],
    1000
  );

  // Example: Range Trading
  await rangeTradeStrategy(
    client,
    'market-id',
    'yes',
    {
      lowerBound: 0.35,
      upperBound: 0.65,
      orderSize: 50,
      maxPositionSize: 200,
    }
  );

  // Example: Trailing Stop
  await trailingStopStrategy(
    client,
    'market-id',
    'yes',
    {
      initialStopPercent: 20,
      profitLockLevels: [
        { profitPercent: 20, newStopPercent: 10 },
        { profitPercent: 50, newStopPercent: 5 },
        { profitPercent: 100, newStopPercent: 0 }, // Break-even stop
      ],
    }
  );

  // Example: Ladder Exit
  await ladderExitStrategy(
    client,
    'market-id',
    'yes',
    [
      { price: 0.60, sellPercent: 25 },
      { price: 0.70, sellPercent: 25 },
      { price: 0.80, sellPercent: 25 },
      { price: 0.90, sellPercent: 25 },
    ]
  );

  await client.disconnect();
}

runStrategies().catch(console.error);
