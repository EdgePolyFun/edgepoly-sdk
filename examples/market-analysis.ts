/**
 * EdgePoly SDK - Market Analysis Examples
 * 
 * This file demonstrates market data analysis and utilities.
 */

import { EdgePoly, formatCurrency, formatPercentage, formatCompact } from '../src';

async function analyzeMarkets() {
  const client = new EdgePoly({
    apiKey: process.env.EDGEPOLY_API_KEY!,
    environment: 'mainnet',
  });

  await client.connect();

  // ============================================================================
  // 1. Market Discovery
  // ============================================================================

  console.log('\n=== Market Discovery ===\n');

  // Get platform statistics
  const stats = await client.markets.getStats();
  console.log('Platform Stats:');
  console.log(`  Total Markets: ${formatCompact(stats.totalMarkets)}`);
  console.log(`  Active Markets: ${formatCompact(stats.activeMarkets)}`);
  console.log(`  Total Volume: ${formatCurrency(stats.totalVolume)}`);
  console.log(`  24h Volume: ${formatCurrency(stats.volume24h)}`);

  // Get trending markets
  const trending = await client.markets.getTrendingMarkets(5);
  console.log('\nTrending Markets:');
  for (const market of trending) {
    console.log(`  - ${market.question}`);
    console.log(`    Volume: ${formatCurrency(market.volume)} | Liquidity: ${formatCurrency(market.liquidity)}`);
  }

  // Search for specific markets
  const btcMarkets = await client.markets.searchMarkets('Bitcoin price', 5);
  console.log('\nBitcoin Markets:');
  for (const market of btcMarkets) {
    console.log(`  - ${market.question}`);
  }

  // ============================================================================
  // 2. Odds Analysis
  // ============================================================================

  console.log('\n=== Odds Analysis ===\n');

  const market = await client.markets.getMarket('example-market-id');
  
  for (const outcome of market.outcomes) {
    const odds = client.markets.priceToOdds(outcome.price);
    const impliedProb = client.markets.impliedProbability(outcome.price);
    const breakEven = client.markets.breakEvenProbability(outcome.price);

    console.log(`Outcome: ${outcome.name}`);
    console.log(`  Current Price: ${formatPercentage(outcome.price / 100)}`);
    console.log(`  Implied Probability: ${formatPercentage(impliedProb)}`);
    console.log(`  Break-even Probability: ${formatPercentage(breakEven)}`);
    console.log(`  Odds:`);
    console.log(`    Decimal: ${odds.decimal}`);
    console.log(`    Fractional: ${odds.fractional}`);
    console.log(`    American: ${odds.american > 0 ? '+' : ''}${odds.american}`);
    console.log('');
  }

  // ============================================================================
  // 3. Expected Value Calculation
  // ============================================================================

  console.log('\n=== Expected Value Analysis ===\n');

  // Example: You believe YES has 70% chance, current price is 0.55
  const yourProbability = 0.70;
  const currentPrice = 0.55;
  const betSize = 100;

  const winAmount = betSize * (1 - currentPrice) / currentPrice; // Profit if win
  const lossAmount = betSize; // Loss if lose

  const ev = client.markets.expectedValue(yourProbability, winAmount, lossAmount);
  const edgePercent = ((yourProbability - currentPrice) / currentPrice) * 100;

  console.log('Your Analysis:');
  console.log(`  Your Probability: ${formatPercentage(yourProbability)}`);
  console.log(`  Market Price: ${formatPercentage(currentPrice)}`);
  console.log(`  Potential Win: ${formatCurrency(winAmount)}`);
  console.log(`  Potential Loss: ${formatCurrency(lossAmount)}`);
  console.log(`  Expected Value: ${formatCurrency(ev)}`);
  console.log(`  Edge: ${edgePercent > 0 ? '+' : ''}${edgePercent.toFixed(2)}%`);

  if (ev > 0) {
    console.log('\n  Recommendation: Positive EV - Consider betting');
    
    // Calculate optimal Kelly bet
    const kellySize = client.risk.calculateKellySize(
      yourProbability,
      winAmount,
      lossAmount,
      1000, // Bankroll
      0.25  // Quarter Kelly
    );
    console.log(`  Optimal Bet (Quarter Kelly): ${formatCurrency(kellySize)}`);
  } else {
    console.log('\n  Recommendation: Negative EV - Avoid betting');
  }

  // ============================================================================
  // 4. P&L Calculations
  // ============================================================================

  console.log('\n=== Position P&L ===\n');

  const position = {
    entryPrice: 0.45,
    size: 200,
    currentPrice: 0.58,
    side: 'buy' as const,
  };

  const pnl = client.markets.calculatePnL(
    position.entryPrice,
    position.size,
    position.currentPrice,
    position.side
  );

  console.log('Position:');
  console.log(`  Entry Price: ${formatPercentage(position.entryPrice)}`);
  console.log(`  Current Price: ${formatPercentage(position.currentPrice)}`);
  console.log(`  Size: ${position.size} shares`);
  console.log(`  Unrealized P&L: ${formatCurrency(pnl.unrealizedPnl)}`);
  console.log(`  % Change: ${pnl.percentChange > 0 ? '+' : ''}${pnl.percentChange.toFixed(2)}%`);

  // ============================================================================
  // 5. Slippage Estimation
  // ============================================================================

  console.log('\n=== Slippage Analysis ===\n');

  const slippageSmall = await client.markets.estimateSlippage(
    'example-market-id',
    'yes',
    100,  // Small order
    'buy'
  );

  const slippageLarge = await client.markets.estimateSlippage(
    'example-market-id',
    'yes',
    1000, // Large order
    'buy'
  );

  console.log('Small Order (100 shares):');
  console.log(`  Estimated Price: ${formatPercentage(slippageSmall.estimatedPrice)}`);
  console.log(`  Slippage: ${formatPercentage(slippageSmall.slippage)}`);
  console.log(`  Market Impact: ${slippageSmall.impact.toFixed(2)}%`);

  console.log('\nLarge Order (1000 shares):');
  console.log(`  Estimated Price: ${formatPercentage(slippageLarge.estimatedPrice)}`);
  console.log(`  Slippage: ${formatPercentage(slippageLarge.slippage)}`);
  console.log(`  Market Impact: ${slippageLarge.impact.toFixed(2)}%`);

  // ============================================================================
  // 6. Order Book Analysis
  // ============================================================================

  console.log('\n=== Order Book ===\n');

  const orderBook = await client.markets.getOrderBook('example-market-id', 'yes');

  console.log('Order Book:');
  console.log(`  Mid Price: ${formatPercentage(orderBook.midPrice)}`);
  console.log(`  Spread: ${formatPercentage(orderBook.spread)}`);
  
  console.log('\n  Top Bids:');
  for (const bid of orderBook.bids.slice(0, 3)) {
    console.log(`    ${formatPercentage(bid.price)} - ${bid.size} shares`);
  }

  console.log('\n  Top Asks:');
  for (const ask of orderBook.asks.slice(0, 3)) {
    console.log(`    ${formatPercentage(ask.price)} - ${ask.size} shares`);
  }

  // ============================================================================
  // 7. Category & Tag Exploration
  // ============================================================================

  console.log('\n=== Categories & Tags ===\n');

  const categories = await client.markets.getCategories();
  console.log('Categories:', categories.join(', '));

  const popularTags = await client.markets.getPopularTags(10);
  console.log('\nPopular Tags:');
  for (const tag of popularTags) {
    console.log(`  #${tag.tag} (${tag.count} markets)`);
  }

  await client.disconnect();
}

analyzeMarkets().catch(console.error);
