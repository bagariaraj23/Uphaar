import assert from "node:assert/strict";
import { SHAGUN_SUGGESTED_PAISE, shagunSuggestedLabel } from "./shagun";
import { formatInr } from "./money";

assert.deepEqual(SHAGUN_SUGGESTED_PAISE, [50_100, 110_100, 210_100]);
assert.equal(shagunSuggestedLabel(50_100), formatInr(50_100));
assert.equal(formatInr(50_100), "₹501");
assert.equal(formatInr(110_100), "₹1,101");
assert.equal(formatInr(210_100), "₹2,101");

console.log("shagun.test.ts ok");
