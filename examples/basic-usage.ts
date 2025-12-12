/**
 * EdgePoly SDK - Basic Usage Examples
 * 
 * This file demonstrates the fundamental features of the EdgePoly SDK.
 */

import { EdgePoly, ChainTemplates } from '../src';

async function main() {
  // ============================================================================
  // 1. Initialize the Client
  // ============================================================================

  const client = new EdgePoly({
    apiKey: process.env.EDGEPOLY_API_KEY || 'your-api-key',
    environment: 'testnet', // Use 'mainnet' for production
    logging: {
      level: 'debug',
      format: 'text',
    },
  });

  // Connect to the platform
  await client.connect();
  console.log('Connected to EdgePoly');

  // ============================================================================
  // 2. Explore Markets
  // ============================================================================

  // Get trending markets
  const trendingMarkets = await client.markets.getTrendingMarkets(5);
  console.log('Trending markets:', trendingMarkets.map(m => m.question));

  // Search for specific markets
  const btcMarkets = await client.markets.searchMarkets('Bitcoin', 10);
  console.log('BTC markets found:', btcMarkets.length);

  // Get a specific market
  const market = await client.markets.getMarket('market-id-here');
  console.log('Market:', market.question);
  console.log('Outcomes:', market.outcomes);

  // ============================================================================
  // 3. Create a Simple Chain
  // ============================================================================

  // Using the fluent builder API
  const simpleChain = await client
    .chain('My First Link Order')
    .description('Buy YES on Market B when Market A resolves')
    .type('link_order')
    .whenResolved('market-a-id')
    .thenBuy('market-b-id', 'yes', {
      amount: 50,
      orderType: 'market',
      slippage: 0.02,
    })
    .maxAllocation(50)
    .deploy();

  console.log('Chain deployed:', simpleChain.id);

  // ============================================================================
  // 4. Create a Price-Based Chain
  // ============================================================================

  const priceChain = await client
    .chain('Price Alert Trading')
    .description('Execute trade when price crosses threshold')
    .whenPriceAbove('market-id', 'yes', 0.65)
    .thenBuy('market-id', 'yes', {
      amount: 100,
      orderType: 'limit',
      limitPrice: 0.67,
    })
    .thenNotify('Price crossed 65%, buying more!', {
      channels: ['email', 'telegram'],
      severity: 'info',
    })
    .maxAllocation(100)
    .stopLoss(20)
    .takeProfit(50)
    .deploy();

  console.log('Price chain deployed:', priceChain.id);

  // ============================================================================
  // 5. Create a Hedge Chain
  // ============================================================================

  const hedgeChain = await client
    .chain('Auto Hedge')
    .type('hedge_link')
    .whenLoss('source-market-id', 15)
    .thenHedge('source-market-id', 'hedge-market-id', {
      hedgeRatio: 0.5,
      maxAllocation: 200,
    })
    .thenNotify('Hedge triggered due to 15% loss', {
      severity: 'warning',
    })
    .maxAllocation(200)
    .deploy();

  console.log('Hedge chain deployed:', hedgeChain.id);

  // ============================================================================
  // 6. Create a Split Order Chain
  // ============================================================================

  const splitChain = await client
    .chain('Diversification Split')
    .type('split_order')
    .whenResolved('trigger-market-id', 'yes')
    .thenSplit(500, [
      { marketId: 'market-1', outcomeId: 'yes', percentage: 40 },
      { marketId: 'market-2', outcomeId: 'no', percentage: 30 },
      { marketId: 'market-3', outcomeId: 'yes', percentage: 30 },
    ])
    .maxAllocation(500)
    .deploy();

  console.log('Split chain deployed:', splitChain.id);

  // ============================================================================
  // 7. Use Chain Templates
  // ============================================================================

  // Take profit template
  const takeProfitChain = await ChainTemplates
    .takeProfit(client, client['logger'], 'market-id', 'yes', 30)
    .maxAllocation(100)
    .deploy();

  console.log('Take profit chain:', takeProfitChain.id);

  // Stop loss template
  const stopLossChain = await ChainTemplates
    .stopLoss(client, client['logger'], 'market-id', 'yes', 15)
    .maxAllocation(100)
    .deploy();

  console.log('Stop loss chain:', stopLossChain.id);

  // ============================================================================
  // 8. Manage Chains
  // ============================================================================

  // Get all chains
  const chains = await client.getChains();
  console.log('Total chains:', chains.length);

  // Pause a chain
  const pausedChain = await client.pauseChain(simpleChain.id);
  console.log('Chain paused:', pausedChain.status);

  // Resume a chain
  const resumedChain = await client.resumeChain(simpleChain.id);
  console.log('Chain resumed:', resumedChain.status);

  // Cancel a chain
  const cancelledChain = await client.cancelChain(simpleChain.id);
  console.log('Chain cancelled:', cancelledChain.status);

  // ============================================================================
  // 9. Portfolio Management
  // ============================================================================

  // Get portfolio summary
  const portfolio = await client.getPortfolio();
  console.log('Portfolio value:', portfolio.totalValue);
  console.log('Unrealized P&L:', portfolio.totalUnrealizedPnl);

  // Get open positions
  const positions = await client.getPositions();
  console.log('Open positions:', positions.length);

  // ============================================================================
  // 10. Risk Management
  // ============================================================================

  // Set custom risk limits
  client.risk.setLimits({
    maxTotalExposure: 5000,
    maxSinglePosition: 500,
    maxDailyLoss: 250,
    maxSlippage: 0.03,
  });

  // Calculate position size using Kelly Criterion
  const kellySize = client.risk.calculateKellySize(
    0.6,    // 60% win probability
    100,    // Win amount
    50,     // Loss amount
    1000,   // Max available size
    0.25    // Quarter Kelly
  );
  console.log('Kelly-optimal size:', kellySize);

  // Get remaining daily loss allowance
  const remainingLoss = client.risk.getRemainingDailyLoss();
  console.log('Remaining daily loss allowance:', remainingLoss);

  // ============================================================================
  // 11. Event Handling
  // ============================================================================

  // Subscribe to events
  client.on('chain:triggered', (chain) => {
    console.log('Chain triggered:', chain.name);
  });

  client.on('chain:completed', (chain) => {
    console.log('Chain completed:', chain.name);
  });

  client.on('market:price_update', (marketId, price) => {
    console.log(`Price update for ${marketId}: ${price}`);
  });

  client.on('error', (error) => {
    console.error('SDK error:', error);
  });

  // Subscribe to specific market updates
  client.subscribeToMarket('market-id-to-watch');

  // ============================================================================
  // 12. Cleanup
  // ============================================================================

  // Disconnect when done
  await client.disconnect();
  console.log('Disconnected from EdgePoly');
}

// Run the example
main().catch(console.error);
