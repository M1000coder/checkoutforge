// Dependency-free checks for CheckoutForge. Run: node tests/test.mjs
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
const check = (name, ok) => { console.log((ok ? "ok   " : "FAIL ") + name); if (!ok) failures++; };

for (const f of ["index.html", "README.md", "LICENSE", "docs/PARITY_AND_LIMITS.md", "assets/logo.svg"])
  check("exists: " + f, existsSync(join(root, f)));

const html = readFileSync(join(root, "index.html"), "utf8");
const readme = readFileSync(join(root, "README.md"), "utf8");
const parity = readFileSync(join(root, "docs/PARITY_AND_LIMITS.md"), "utf8");
const license = readFileSync(join(root, "LICENSE"), "utf8");
const logo = readFileSync(join(root, "assets/logo.svg"), "utf8");

check("doctype + lang", /^<!doctype html>/i.test(html) && html.includes('lang="en"'));
check("responsive viewport", html.includes('name="viewport"'));
check("skip link for accessibility", html.includes('class="skip"'));
check("aria-live regions present", (html.match(/aria-live/g) || []).length >= 2);
check("keyboard shortcuts wired", html.includes("addEventListener(\"keydown\""));
check("import/export present", html.includes("Export") && html.includes("Import") && html.includes("application/json"));
check("no external resources (local-first)", !/(src|href)="https?:\/\//.test(html));
check("no eval()", !/\beval\s*\(/.test(html));
for (const needle of [
  'localStorage',
  'TEST MODE',
  '4242',
  'partially_refunded',
  'payment_intent',
  'luhn'
]) check("feature present: " + needle, html.includes(needle));

const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? "";
check("inline script found", script.length > 1000);
try { new vm.Script(script); check("inline script parses", true); }
catch (e) { check("inline script parses (" + e.message + ")", false); }

check("README is a real guide", readme.length > 2500 && readme.includes("Quick start") && readme.includes("Keyboard shortcuts"));
check("parity doc is honest about backend", parity.includes("Honest limits") && parity.toLowerCase().includes("backend"));
check("MIT licence", license.includes("MIT License") && license.includes("Permission is hereby granted"));
check("logo is original inline SVG", logo.includes("<svg") && logo.includes("CheckoutForge"));
check("no personal data markers", !/(@gmail\.com|@icloud\.com)/i.test(html + readme));


check("hero artwork in README", readme.includes("assets/hero.png"));
check("whats-new v2 documented", readme.includes("What's new in v2"));
for (const [f,w,h] of [["assets/hero.png",1600,900],["assets/social-preview.png",1280,640],["assets/logo.png",512,512]]) {
  const buf = readFileSync(join(root, f));
  const isPng = buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  check("valid PNG: " + f, isPng);
  check("dimensions " + w + "x" + h + ": " + f, isPng && buf.readUInt32BE(16) === w && buf.readUInt32BE(20) === h);
}
check("v2 feature present: Coupon manager", html.includes("Coupon manager"));
check("v2 feature present: Disputes", html.includes("Disputes"));
check("v2 feature present: riskScore", html.includes("riskScore"));
check("v2 feature present: idempotency", html.includes("idempotency"));
check("v2 feature present: Partial capture", html.includes("Partial capture"));
check("v2 feature present: Saved payment methods", html.includes("Saved payment methods"));
check("v2 feature present: convertCurrency", html.includes("convertCurrency"));

// --- v2 pure-core unit tests (extracted, no DOM) ---
const core = html.match(/\/\*PRO-CORE-START\*\/([\s\S]*?)\/\*PRO-CORE-END\*\//)?.[1] ?? "";
check("pro core extracted", core.length > 500);
const ctx = {}; vm.createContext(ctx); vm.runInContext(core, ctx);
check("currency conversion EUR->USD", ctx.convertCurrency(10000, "USD") === 108);
check("currency conversion JPY rounds", Number.isInteger(ctx.convertCurrency(1000, "JPY")));
check("unknown currency is null", ctx.convertCurrency(1000, "XXX") === null);
check("coupon expired rejected", !ctx.couponValid({expires:"2020-01-01T00:00:00Z"}, 5000, "2026-01-01T00:00:00Z").ok);
check("coupon min spend enforced", !ctx.couponValid({minSpend:5000}, 1000, "2026-01-01T00:00:00Z").ok);
check("coupon usage cap enforced", !ctx.couponValid({maxUses:2,uses:2}, 9000, "2026-01-01T00:00:00Z").ok);
check("valid coupon passes", ctx.couponValid({minSpend:100,maxUses:5,uses:1}, 9000, "2026-01-01T00:00:00Z").ok);
check("risk: blocked domain blocks", ctx.riskScore({amountCents:5000,email:"a@tempmail.example",blockedDomains:["tempmail.example"]}).decision === "block");
check("risk: large amount reviews", ctx.riskScore({amountCents:50000,email:"a@example.com",reviewAboveCents:20000}).decision === "review");
check("risk: normal payment allows", ctx.riskScore({amountCents:5000,email:"a@example.com"}).decision === "allow");
const store = {k1:{amountCents:1000,result:"pi_x"}};
check("idempotency replay", ctx.idempotencyCheck(store,"k1",1000).action === "replay");
check("idempotency conflict", ctx.idempotencyCheck(store,"k1",1500).action === "conflict");
check("idempotency new key executes", ctx.idempotencyCheck(store,"k2",1000).action === "execute");
check("dispute loss debits amount + fee", ctx.disputeOutcome(10000,false).debit === 10000 && ctx.disputeOutcome(10000,false).fee === 1500);
check("dispute win releases funds", ctx.disputeOutcome(10000,true).debit === 0);


// --- v3 ledger/pricing/billing unit tests ---
check("whats-new v3 documented", readme.includes("What's new in v3"));
for (const needle of ["Ledger","priceCart","computeLedger","advanceSubscription","proration","paymentLinkEncode","sanitizeCheckoutState","netPill"])
  check("v3 feature present: " + needle, html.includes(needle));
const core3 = html.match(/\/\*V3-CORE-START\*\/([\s\S]*?)\/\*V3-CORE-END\*\//)?.[1] ?? "";
check("v3 core extracted", core3.length > 2000);
const ctx3 = {}; vm.createContext(ctx3); vm.runInContext(core3, ctx3);
const priced = ctx3.priceCart([{name:"A",price:1000,qty:1},{name:"B",price:333,qty:3}],
  {promoPct:10,shippingCents:490,taxRate:20});
check("pricing total reconciles", priced.sub===1999 && priced.discount===200 &&
  priced.total===priced.sub-priced.discount+priced.ship+priced.tax);
check("per-line allocation sums to totals",
  priced.lines.reduce((s,l)=>s+l.discount,0)===priced.discount &&
  priced.lines.reduce((s,l)=>s+l.tax,0)===priced.tax);
const incl = ctx3.priceCart([{name:"A",price:1200,qty:1}],{taxRate:20,taxInclusive:true,shippingCents:0});
check("tax-inclusive extracts tax", incl.tax===200 && incl.total===1200);
const freeShip = ctx3.priceCart([{name:"A",price:500,qty:1}],{freeShip:true,shippingCents:490,taxRate:0});
check("free shipping promo", freeShip.ship===0 && freeShip.total===500);
const ledger = ctx3.computeLedger(
  [{id:"pi_1",status:"succeeded",amount:10000,fee:320,refunded:2000},
   {id:"pi_2",status:"authorized",amount:5000,fee:175,refunded:0},
   {id:"pi_3",status:"failed",amount:999,fee:59,refunded:0}],
  [{id:"dp_1",status:"open",amount:1000},{id:"dp_2",status:"lost",amount:500}]);
check("ledger balanced + net payable", ledger.balanced && ledger.gross===10000 &&
  ledger.netPayable===10000-320-2000-1000-500-1500 && ledger.authorized===5000);
const sub0={plan:"Pro",amount:2900,customer:"Ada",status:"active",next:"2026-01-31T00:00:00.000Z",attempts:0};
const renewed=ctx3.advanceSubscription(sub0,"success","2026-01-31T00:00:00.000Z");
check("renewal clamps month end", renewed.sub.next.startsWith("2026-02-28") && renewed.invoice.status==="paid");
let dunning=sub0,last;
for(let i=0;i<4;i++){last=ctx3.advanceSubscription(dunning,"fail","2026-02-01T00:00:00.000Z");dunning=last.sub}
check("dunning exhausts to canceled", dunning.status==="canceled" && last.invoice.status==="uncollectible");
const pro=ctx3.proration(900,2900,10,30);
check("proration credit/charge/net", pro.credit===600 && pro.charge===1933 && pro.net===1333);
check("webhook retry schedule", ctx3.webhookRetrySchedule(3).map(r=>r.delaySec).join(",")==="0,60,300");
check("stable stringify sorts keys", ctx3.stableStringify({b:1,a:{d:2,c:3}})==='{"a":{"c":3,"d":2},"b":1}');
check("signature header parse", ctx3.parseSignatureHeader("t=123,v1="+"a".repeat(64)).timestamp===123 &&
  ctx3.parseSignatureHeader("garbage")===null);
const link=ctx3.paymentLinkEncode([{name:"Pro plan",qty:2}],"WELCOME10");
const decoded=ctx3.paymentLinkDecode(link);
check("payment link round-trip", decoded.items[0].name==="Pro plan" && decoded.items[0].qty===2 && decoded.promo==="WELCOME10");
let uidN=0;
const cleanState=ctx3.sanitizeCheckoutState({products:[{id:'x"><b>',name:"P",price:-5}],
  transactions:[{id:"pi_1",status:"succeeded",amount:1000,fee:59,last4:"4242424242424242",cardNumber:"4242424242424242",items:"no"}],
  coupons:[{code:"SAVE10",pct:10,uses:2}],methods:[{token:"pm_1",brand:"Visa",last4:"4242",exp:"12/34"}],
  settings:{taxRate:999,shipping:-1}},()=>"u"+(++uidN));
check("import sanitizer keeps coupons/methods, clamps, strips card numbers",
  cleanState.coupons.length===1 && cleanState.methods.length===1 &&
  cleanState.products[0].price===0 && cleanState.settings.taxRate===60 &&
  cleanState.transactions[0].last4==="4242" && !JSON.stringify(cleanState).includes("4242424242424242"));
check("no interval coupon-counting hack remains", !html.includes("__appliedPromo"));

check("no secret-shaped strings", !/(sk_live_|ghp_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16}|-----BEGIN)/.test(html + readme + parity));

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
