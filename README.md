# EdgePoly SDK

<p align="center">
  <img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAZAAAAGQCAYAAACAvzbMAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAjESURBVHgB7dy/b9T3Hcfx9+dr40IrVV6oQiukY406wNrF8BfUURSTMWuypFH/AMpfUGdpV8aCOsDUEZgydAhDlbWuMgS1Q61ILeTM3ad3bkz4YRz7pQjw8XgM/vG9Ow+2z0+/P5/7flsd0up6Xz15crI+9FrrvZ1v1Ud9drgAOLZa1XavttV6vzdtdefheOnW9s22fcjHHuyt9/uoTacfz4LxgWAALL7W69p0Z+fq/Zuntg6834tumE8cPznx6HfT1j4uAN5AbfOrG0ufvPDW/Q5+O3XcrtkyVQHwJtvq451L+00jw7MHfvHe+Lx4APCtUVs5cfv0rA3P3vDUBGLyAOAFnptEHgdkvudxamX6uXgA8AJbD8ZLF/ZepfV4CWu+YS4eABxgNBs0rux9sjuB/H/pavL3AoDvMVvKOjdfytqdQIb+XVEA4CB9ZWX39I42mu19fLMy+XcBwGH02n6ws3RueHhisl4AcFitVk+uTH49DENbKwA4il4Xh9mb8wUAR9BaOz946S4AR9b7aHCFXQCObLYPMhQABAQEgIiAABAREAAiAgJAREAAiAgIABEBASAiIABEBASAiIAAEBEQACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAREAAiAgIABEBASAiIABEBASAiIAAEBEQACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAZLlYeJsfDrVxsRW8LNfv9Prkj9NisZlAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAREAAiAgIABEBASAiIABEBASAiIAAEBEQACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAREAAiAgIABEBASAiIABEBASAiIAAEBEQACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEg0s5sPOrFUzY/WqyufvnPXl/+y4+Zl+fs6VZnf9ZqkfzmD9PiacvFczbWFu0Xv9eNuwUvzeW1qt++t2jPo+IZlrAAiAgIABEBASAiIABEBASAiIAAEBEQACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAREAAiAgIABEBASAiIABEBASAiIAAEBEQACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAREAAiAgIAJHlgmPmpz9u9ctR8Rp7e9SKxScgHDvzePz5iuEZXjXPQgAiAgJAREAAiAgIABEBASAiIABEBASAiIAAEBEQACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAREAAiAgIABEBASAiIABEBASAiIAAEBEQACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAREAAiCwXHDN/+0evd69OCni1BIRj5+v/VH32RQGvmCUsACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAREAAiAgIABEBASAiIABEBASAiIAAEBEQACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAREAAiAgIABEBASAiIABEBASAiIAAEBEQACICAkBkuXjO9Tu9FsnZ01WX11rx+vrLX3t9/d9aGGdPt/rV27VQrt9drL8LP4R2ZuOR78qC2/xwqI2LAvI6e/fqpD77ohbG/B+W33+0WAscP788KZ5mCQuAiIAAEBEQACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAREAAiAgIABEBASAiIABEBASAiIAAEBEQACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAREAAiAgIABEBASAiIABEBASAiIAAEBEQACLtzMajXgBwRCYQACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAREAAiAgIABEBASAiIABEBASAiIAAEBEQACICAkBEQACICAgAEQEBICIgAEQEBICIgAAQERAAIgICQERAAIgICAARAQEgIiAARAQEgIiAABAREAAiAgJAREAAiAgIABEBASAiIABEBASAiIAAEBEQACICAkBEQACICAgAEQEBIDK0qu0CgKPotT2bQNpWAcBRtLY1TFvdKwA4gt77vaFav1sAcBSt7gwnHy7dtA8CwFE8HC/dGrZutu1e7VoBwCH0Xte2Z+3YfRlvH4ZPCwAOY2fn6vzdbkDu/2n+Sqy2WQBwgOm0bd6/eWpr/nHbOzha76vfrEw/n80jowKA5219dWP53N4nj89E390LGYZLzgsBYB9bfbxz6ckDT13KZL6UNfTJOyICwBNmbZi+s7d0taftd8+33u+jNp3etpwF8MbbnTyejcfcvhdTnE8iPxoPF2ysA7y55hvmD8ZLF/aLx1z7vi8wn0aqT6+03j8oABba/MTySbVrbTz+9EXheOK+h7O63ldPnpis19DWWq/zbba81WeHC4Bjax6MPtv3nl/bqtrSnYfjujU/SfAwj/0fDvoyOTgOXYcAAAAASUVORK5CYII=" alt="EdgePoly Logo" width="120" />
</p>

<p align="center">
  <strong>Official SDK for EdgePoly - Chain-Reaction Automation Platform for Prediction Markets</strong>
</p>

<p align="center">
  <a href="https://github.com/EdgePolyFun/edgepoly-sdk/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="license" /></a>
  <a href="https://docs.edgepoly.fun"><img src="https://img.shields.io/badge/docs-edgepoly.fun-blue.svg" alt="documentation" /></a>
</p>

---

## Overview

EdgePoly SDK provides a powerful, type-safe interface for building chain-reaction automations on Polymarket. Turn dead capital into continuous, narrative-driven exposure with automated trading chains.

### Key Features

- **Fluent Chain Builder** - Intuitive API for creating complex automation chains
- **Real-time Market Data** - Access live prices, order books, and trade feeds
- **Advanced Conditions** - Price triggers, time-based, resolution events, and custom expressions
- **Comprehensive Actions** - Buy, sell, hedge, split orders, notifications, webhooks
- **Risk Management** - Built-in position sizing, Kelly criterion, stop-loss, take-profit
- **Event-Driven** - Real-time WebSocket updates for chain triggers and market movements
- **Type-Safe** - Full TypeScript support with comprehensive type definitions

---

## Installation

```bash
npm install @edgepoly/sdk
# or
yarn add @edgepoly/sdk
# or
pnpm add @edgepoly/sdk
```

---

## Quick Start

```typescript
import { EdgePoly } from '@edgepoly/sdk';

// Initialize the client
const client = new EdgePoly({
  apiKey: 'your-api-key',
  environment: 'mainnet', // or 'testnet'
});

// Connect to the platform
await client.connect();

// Create your first chain
const chain = await client
  .chain('My First Chain')
  .whenPriceAbove('market-123', 'yes', 0.7)
  .thenBuy('market-456', 'yes', { amount: 100 })
  .maxAllocation(100)
  .deploy();

console.log('Chain deployed:', chain.id);
```

---

## Core Concepts

### Chains

Chains are the fundamental building blocks of EdgePoly automation. A chain consists of:
- **Conditions** - When should the chain trigger?
- **Actions** - What should happen when triggered?
- **Risk Parameters** - How much capital is at risk?

### Chain Types

| Type | Description |
|------|-------------|
| `link_order` | Simple A→B chain: when A resolves, buy B |
| `hedge_link` | Automatic hedging when position moves against you |
| `split_order` | Distribute capital across multiple markets |
| `cascade` | Multi-step cascading triggers |
| `conditional` | Complex conditional logic with multiple conditions |
| `rebalance` | Portfolio rebalancing automation |

---

## API Reference

### EdgePolyClient

The main client for interacting with the EdgePoly platform.

```typescript
import { EdgePoly } from '@edgepoly/sdk';

const client = new EdgePoly({
  apiKey: string;          // Required: Your API key
  apiSecret?: string;      // Optional: API secret for authenticated endpoints
  environment: 'mainnet' | 'testnet';
  baseUrl?: string;        // Optional: Custom API URL
  wsUrl?: string;          // Optional: Custom WebSocket URL
  timeout?: number;        // Request timeout in ms (default: 30000)
  retryAttempts?: number;  // Retry attempts (default: 3)
  logging?: {
    level: 'debug' | 'info' | 'warn' | 'error';
    format: 'json' | 'text';
  };
});
```

#### Methods

```typescript
// Connection
await client.connect();
await client.disconnect();

// Chain Management
client.chain(name: string): ChainBuilder;
await client.deployChain(chain: Chain): Promise<Chain>;
await client.getChains(): Promise<Chain[]>;
await client.getChain(chainId: string): Promise<Chain>;
await client.updateChain(chainId: string, updates: Partial<Chain>): Promise<Chain>;
await client.pauseChain(chainId: string): Promise<Chain>;
await client.resumeChain(chainId: string): Promise<Chain>;
await client.cancelChain(chainId: string): Promise<Chain>;
await client.deleteChain(chainId: string): Promise<void>;

// Portfolio
await client.getPortfolio(): Promise<PortfolioSummary>;
await client.getPositions(): Promise<Position[]>;
await client.getPosition(marketId: string): Promise<Position | null>;

// Market Subscriptions
client.subscribeToMarket(marketId: string): void;
client.unsubscribeFromMarket(marketId: string): void;
```

---

### ChainBuilder

Fluent API for building automation chains.

```typescript
const chain = client
  .chain('Chain Name')
  .description('Optional description')
  .type('link_order')
  
  // Conditions
  .whenPriceAbove(marketId, outcomeId, threshold)
  .whenPriceBelow(marketId, outcomeId, threshold)
  .whenPriceBetween(marketId, outcomeId, lower, upper)
  .whenResolved(marketId, expectedOutcome?)
  .whenTime(triggerAt: Date)
  .whenProfit(marketId, percentageThreshold)
  .whenLoss(marketId, percentageThreshold)
  .when(expression: string, variables?: object)
  
  // Actions
  .thenBuy(marketId, outcomeId, { amount?, size?, percentage?, orderType?, limitPrice?, slippage? })
  .thenSell(marketId, outcomeId, options)
  .thenClose(marketId, outcomeId)
  .thenHedge(sourceMarketId, targetMarketId, { hedgeRatio?, maxAllocation? })
  .thenSplit(sourceAmount, targets[])
  .thenNotify(message, { channels?, severity? })
  .thenWebhook(url, { method?, body?, headers? })
  .thenTriggerChain(chainId, action)
  
  // Else branch (alternative actions if conditions not met)
  .else()
  .thenSell(...)
  
  // Risk Parameters
  .maxAllocation(amount)
  .maxPositionSize(size)
  .stopLoss(percent)
  .takeProfit(percent)
  .maxSlippage(percent)
  .requireConfirmation(boolean)
  
  // Build or Deploy
  .build(): Chain;           // Build without deploying
  await .deploy(): Chain;    // Build and deploy
  await .activate(): Chain;  // Build, deploy, and activate
```

---

### MarketService

Access to Polymarket data.

```typescript
// Market Data
await client.markets.getMarket(marketId);
await client.markets.getMarkets(marketIds[]);
await client.markets.queryMarkets({ category?, tags?, resolved?, minVolume?, search?, sortBy?, limit? });
await client.markets.searchMarkets(query, limit?);
await client.markets.getTrendingMarkets(limit?);
await client.markets.getFeaturedMarkets();
await client.markets.getMarketsByCategory(category, limit?);
await client.markets.getResolvedMarkets(limit?);
await client.markets.getStats();

// Price Data
await client.markets.getPrice(marketId, outcomeId);
await client.markets.getPriceHistory(marketId, outcomeId, { from?, to?, interval? });
await client.markets.getOrderBook(marketId, outcomeId);
await client.markets.getTrades(marketId, limit?);

// Analysis Utilities
client.markets.impliedProbability(price);
client.markets.priceToOdds(price);  // { decimal, fractional, american }
client.markets.expectedValue(probability, winAmount, lossAmount);
client.markets.breakEvenProbability(price);
client.markets.calculatePnL(entryPrice, size, currentPrice, side);
await client.markets.estimateSlippage(marketId, outcomeId, size, side);
```

---

### RiskManager

Built-in risk management tools.

```typescript
// Set Risk Limits
client.risk.setLimits({
  maxTotalExposure: number;
  maxSinglePosition: number;
  maxDailyLoss: number;
  maxOpenChains: number;
  maxSlippage: number;
});

// Get Current Limits
client.risk.getLimits();
client.risk.resetLimits();

// Position Sizing
client.risk.calculateKellySize(
  winProbability,
  winAmount,
  lossAmount,
  maxSize,
  kellyFraction?  // default 0.25 for quarter Kelly
);

client.risk.calculateRiskBasedSize(
  accountBalance,
  riskPercentage,
  entryPrice,
  stopLossPrice
);

// Risk Assessment
client.risk.assessChainRisk(chain, currentPositions, availableBalance);
// Returns: { approved, riskScore, warnings, blocks, suggestions, maxRecommendedSize, estimatedImpact }

// Tracking
client.risk.getDailyLoss();
client.risk.getRemainingDailyLoss();
```

---

### Events

Subscribe to real-time events.

```typescript
// Chain Events
client.on('chain:created', (chain) => { });
client.on('chain:updated', (chain) => { });
client.on('chain:triggered', (chain) => { });
client.on('chain:completed', (chain) => { });
client.on('chain:failed', (chain, error) => { });

// Market Events
client.on('market:price_update', (marketId, price) => { });
client.on('market:resolved', (market) => { });

// Position Events
client.on('position:updated', (position) => { });

// Connection Events
client.on('connected', () => { });
client.on('disconnected', () => { });
client.on('error', (error) => { });
```

---

## Chain Templates

Pre-built chain templates for common strategies.

```typescript
import { ChainTemplates } from '@edgepoly/sdk';

// Link Order - Buy B when A resolves
ChainTemplates.linkOrder(client, logger, sourceMarket, targetMarket, targetOutcome, amount);

// Hedge Link - Automatic hedging
ChainTemplates.hedgeLink(client, logger, sourceMarket, hedgeMarket, hedgeRatio);

// Take Profit
ChainTemplates.takeProfit(client, logger, marketId, outcomeId, profitPercent);

// Stop Loss
ChainTemplates.stopLoss(client, logger, marketId, outcomeId, lossPercent);

// Price Alert
ChainTemplates.priceAlert(client, logger, marketId, outcomeId, priceThreshold, 'above' | 'below');
```

---

## Advanced Examples

### Multi-Condition Chain

```typescript
const chain = await client
  .chain('Smart Entry')
  .condition()
    .priceBetween('market-id', 'yes', 0.35, 0.45)
    .and()
    .volumeAbove('market-id', 10000, '24h')
    .and()
    .liquidityAbove('market-id', 5000)
    .done()
  .thenBuy('market-id', 'yes', { amount: 200 })
  .maxAllocation(200)
  .deploy();
```

### Cascading Narrative Play

```typescript
const chain = await client
  .chain('Election Cascade')
  .type('cascade')
  .whenResolved('primary-election-market')
  .thenSplit(1000, [
    { marketId: 'policy-market-1', outcomeId: 'yes', percentage: 40 },
    { marketId: 'policy-market-2', outcomeId: 'yes', percentage: 30 },
    { marketId: 'related-market', outcomeId: 'no', percentage: 30 },
  ])
  .thenNotify('Cascade executed', { channels: ['telegram'] })
  .maxAllocation(1000)
  .deploy();
```

### Ladder Exit Strategy

```typescript
// Take profits in stages
const levels = [
  { price: 0.60, sellPercent: 25 },
  { price: 0.70, sellPercent: 25 },
  { price: 0.80, sellPercent: 25 },
  { price: 0.90, sellPercent: 25 },
];

for (const level of levels) {
  await client
    .chain(`Exit at ${level.price}`)
    .whenPriceAbove('market-id', 'yes', level.price)
    .thenSell('market-id', 'yes', { percentage: level.sellPercent })
    .deploy();
}
```

---

## Utilities

```typescript
import { 
  formatCurrency, 
  formatPercentage, 
  formatCompact,
  truncateAddress,
  sleep,
  retry,
  debounce,
  throttle,
} from '@edgepoly/sdk';

formatCurrency(1234.56);        // "$1,234.56"
formatPercentage(0.752);        // "75.20%"
formatCompact(1500000);         // "1.5M"
truncateAddress('0x1234...5678', 4);  // "0x1234...5678"

await sleep(1000);              // Wait 1 second

await retry(async () => {       // Retry with exponential backoff
  return fetchData();
}, { maxRetries: 3 });
```

---

## Error Handling

```typescript
import { 
  EdgePolyError,
  ChainValidationError,
  MarketNotFoundError,
  InsufficientFundsError,
  RateLimitError,
  AuthenticationError,
} from '@edgepoly/sdk';

try {
  await client.deployChain(chain);
} catch (error) {
  if (error instanceof ChainValidationError) {
    console.error('Invalid chain:', error.details);
  } else if (error instanceof InsufficientFundsError) {
    console.error('Not enough balance');
  } else if (error instanceof RateLimitError) {
    console.error('Rate limited, retry after:', error.details.retryAfter);
  }
}
```

---

## TypeScript Support

The SDK is written in TypeScript and provides comprehensive type definitions:

```typescript
import type {
  Chain,
  ChainType,
  ChainStatus,
  Market,
  Outcome,
  Position,
  Condition,
  Action,
  RiskParameters,
  EdgePolyConfig,
} from '@edgepoly/sdk';
```

---

## Browser Support

The SDK works in both Node.js and browser environments. For browser usage:

```html
<script type="module">
  import { EdgePoly } from 'https://unpkg.com/@edgepoly/sdk/dist/index.mjs';
  
  const client = new EdgePoly({
    apiKey: 'your-api-key',
    environment: 'mainnet',
  });
</script>
```

---

## Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## License

MIT License - see [LICENSE](LICENSE) for details.

---

## Links

- [Documentation](https://docs.edgepoly.fun)
- [GitHub](https://github.com/EdgePolyFun/edgepoly-sdk)
- [Twitter](https://twitter.com/edgepolyfun)

---

<p align="center">
  Built with care by the <a href="https://edgepoly.fun">EdgePoly</a> team
</p>
