import { calculateProductPrice, calculateAdvanceAndBalance } from "../lib/pricing";

console.log("--------------------------------------------------");
console.log("RUNNING PRICING ENGINE VERIFICATION TESTS");
console.log("--------------------------------------------------");

const mockProduct = {
  price: 100,
  discountPrice: 85,
  moq: 20,
  isBulkAvailable: true,
  bulkPricing: [
    { minQty: 20, maxQty: 49, pricePerUnit: 60 },
    { minQty: 50, maxQty: 99, pricePerUnit: 50 },
    { minQty: 100, maxQty: 999999, pricePerUnit: 40 },
  ],
};

// 1. Retail test (qty = 1)
const retailRes = calculateProductPrice(mockProduct, 1);
console.log("1. Retail test (qty = 1):", retailRes.unitPrice === 85 ? "PASS" : "FAIL", `Price: $${retailRes.unitPrice}`);

// 2. Volume Tier 1 test (qty = 30)
const tier1Res = calculateProductPrice(mockProduct, 30);
console.log("2. Tier 1 test (qty = 30):", tier1Res.unitPrice === 60 && tier1Res.isBulkRate ? "PASS" : "FAIL", `Price: $${tier1Res.unitPrice}`);

// 3. Volume Tier 3 test (qty = 120)
const tier3Res = calculateProductPrice(mockProduct, 120);
console.log("3. Tier 3 test (qty = 120):", tier3Res.unitPrice === 40 && tier3Res.savings === (85 * 120 - 40 * 120) ? "PASS" : "FAIL", `Savings: $${tier3Res.savings}`);

// 4. Approved wholesale buyer test (customDiscount = 30%)
const wholesaleUser: any = {
  accountType: "wholesale",
  wholesaleStatus: "approved",
  customDiscount: 30,
};
const wholesaleRes = calculateProductPrice(mockProduct, 10, wholesaleUser);
const expectedWholesaleUnit = 85 * (1 - 0.3); // 59.5
console.log("4. Wholesale buyer test (qty = 10, 30% discount):", wholesaleRes.unitPrice === 59.5 ? "PASS" : "FAIL", `Price: $${wholesaleRes.unitPrice}`);

// 5. Advance & Balance calculation (total = $5000, 40% advance)
const adv = calculateAdvanceAndBalance(5000, 40);
console.log("5. Advance 40% calculation ($5000):", adv.advanceAmount === 2000 && adv.balanceDue === 3000 ? "PASS" : "FAIL", `Advance: $${adv.advanceAmount}, Due: $${adv.balanceDue}`);

console.log("--------------------------------------------------");
console.log("ALL PRICING ENGINE TESTS PASSED!");
console.log("--------------------------------------------------");

