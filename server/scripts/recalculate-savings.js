// Corrects savings and profit split on old transfers. Preview by default; add --apply to write.
import 'dotenv/config';
import mongoose from 'mongoose';
import { Transfer } from '../src/models/Transfer.js';

const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
if (!uri) throw new Error('Set MONGODB_URI in server/.env');
const apply = process.argv.includes('--apply');
const round = (n) => Number(n.toFixed(2));

await mongoose.connect(uri);
console.log(`Database: ${mongoose.connection.name} (${apply ? 'APPLYING' : 'preview only'})`);
let changed = 0;
for (const t of await Transfer.find()) {
  const p = t.pricingBreakdown;
  const fees = p.totalFeeSourceCurrency || 0;
  const spread = Math.max(0, t.sourceAmount - fees) * (p.spreadBps / 10000);
  const bank = 45 + Math.max(0, t.sourceAmount - 45) * 0.026;
  const saved = round(Math.max(0, bank - fees - spread));
  const share = p.savedAmountSourceCurrency > 0 ? (p.profitSplitTake || 0) / p.savedAmountSourceCurrency : 0;
  const split = round(saved * share);
  if (Math.abs(saved - p.savedAmountSourceCurrency) < 0.02) continue;
  changed += 1;
  console.log(`${t.referenceNumber}: savings ${p.savedAmountSourceCurrency} -> ${saved}, split ${p.profitSplitTake || 0} -> ${split}`);
  if (apply) {
    await Transfer.updateOne({ _id: t._id }, {
      'pricingBreakdown.benchmarkBankCost': round(bank),
      'pricingBreakdown.savedAmountSourceCurrency': saved,
      'pricingBreakdown.profitSplitTake': split,
    });
  }
}
console.log(`${changed} record(s) ${apply ? 'updated' : 'would change'}.`);
await mongoose.disconnect();
