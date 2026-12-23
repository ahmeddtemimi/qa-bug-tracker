/**
 * Demo seed data.
 *
 * Creates three demo users (one per role), two sample projects, realistic
 * bug reports and test cases for a fictional e-commerce store ("ShopSphere")
 * and a mobile banking app. Safe to re-run: existing demo data is removed
 * first. Demo credentials are documented in README.md — demo only, never use
 * them in a real deployment.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Reset demo data (order matters for foreign keys).
  await prisma.testExecution.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.bug.deleteMany();
  await prisma.testCase.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  const [admin, qa, dev] = await Promise.all([
    prisma.user.create({
      data: {
        name: "Amine Admin",
        email: "admin@demo.local",
        passwordHash: await bcrypt.hash("Admin123!", 12),
        role: "ADMIN",
      },
    }),
    prisma.user.create({
      data: {
        name: "Sara Quality",
        email: "qa@demo.local",
        passwordHash: await bcrypt.hash("Qa123456!", 12),
        role: "QA",
      },
    }),
    prisma.user.create({
      data: {
        name: "David Developer",
        email: "dev@demo.local",
        passwordHash: await bcrypt.hash("Dev123456!", 12),
        role: "DEVELOPER",
      },
    }),
  ]);

  const shop = await prisma.project.create({
    data: {
      name: "ShopSphere E-commerce",
      key: "SHOP",
      description:
        "Customer-facing online store: catalogue, cart, checkout and order management.",
    },
  });
  const bank = await prisma.project.create({
    data: {
      name: "NorthBank Mobile App",
      key: "BANK",
      description: "Retail mobile banking app for iOS and Android (transfers, bill pay, statements).",
    },
  });

  const bugData = [
    {
      title: "Checkout total does not include shipping when a promo code is applied",
      description:
        "When a percentage promo code is applied, the order total shown at checkout excludes the shipping fee, but the confirmation email includes it. Customers see two different totals for the same order.",
      stepsToReproduce:
        "1. Add any product over $50 to the cart.\n2. Go to checkout and choose standard shipping ($6.99).\n3. Apply promo code SAVE10.\n4. Compare the displayed total with the confirmation email total.",
      expectedBehaviour: "Displayed total = subtotal − discount + shipping, matching the email.",
      actualBehaviour: "Displayed total omits the $6.99 shipping fee; email total includes it.",
      severity: "CRITICAL",
      priority: "P1",
      status: "IN_PROGRESS",
      environment: "Chrome 131, Windows 11, staging",
      projectId: shop.id,
      reporterId: qa.id,
      assigneeId: dev.id,
    },
    {
      title: "Cart quantity can be set to a negative value via the API",
      description:
        "PATCH /api/cart/items/:id accepts quantity = -3. The cart subtotal becomes negative and checkout fails with a 500 error instead of a validation message.",
      stepsToReproduce:
        "1. Add a product to the cart.\n2. Send PATCH /api/cart/items/{id} with {\"quantity\": -3}.\n3. Open the cart page, then try to check out.",
      expectedBehaviour: "API returns 422 with a validation error; quantity must be between 1 and 99.",
      actualBehaviour: "API returns 200, subtotal goes negative, checkout returns 500.",
      severity: "MAJOR",
      priority: "P1",
      status: "TRIAGED",
      environment: "Postman, staging API",
      projectId: shop.id,
      reporterId: qa.id,
      assigneeId: dev.id,
    },
    {
      title: "Product images fail to load on Safari when file name contains spaces",
      description:
        "Product photos uploaded with spaces in the file name (e.g. 'red shoes.jpg') return 404 on Safari because the URL is not encoded. Chrome tolerates the unencoded URL.",
      stepsToReproduce:
        "1. Open the product page for 'Running Shoes Red' in Safari.\n2. Observe the main product image.",
      expectedBehaviour: "Image loads; URL is percent-encoded.",
      actualBehaviour: "Broken image icon; network tab shows 404 for /images/red shoes.jpg.",
      severity: "MAJOR",
      priority: "P2",
      status: "FIXED",
      environment: "Safari 18, macOS 15",
      projectId: shop.id,
      reporterId: qa.id,
      assigneeId: dev.id,
    },
    {
      title: "Password reset link remains valid after being used once",
      description:
        "A password reset link can be reused multiple times within its 1-hour window. It should be invalidated after the first successful password change.",
      stepsToReproduce:
        "1. Request a password reset email.\n2. Use the link to set a new password.\n3. Open the same link again and set another password.",
      expectedBehaviour: "Second use shows 'link expired or already used'.",
      actualBehaviour: "Password can be changed again with the same link.",
      severity: "CRITICAL",
      priority: "P1",
      status: "NEW",
      environment: "Chrome 131, staging",
      projectId: shop.id,
      reporterId: qa.id,
      assigneeId: null,
    },
    {
      title: "Search returns no results for queries with accented characters",
      description:
        "Searching for 'café' or 'thé' returns zero results although matching products exist. The search index strips accents on indexing but not on query.",
      stepsToReproduce: "1. Type 'café' in the search bar.\n2. Press Enter.",
      expectedBehaviour: "Coffee-related products are listed.",
      actualBehaviour: "'No results found' message.",
      severity: "MINOR",
      priority: "P3",
      status: "NEW",
      environment: "Firefox 133, Windows 11",
      projectId: shop.id,
      reporterId: qa.id,
      assigneeId: null,
    },
    {
      title: "Order confirmation page shows wrong delivery estimate on weekends",
      description:
        "Orders placed on Saturday show 'delivery in 2 business days' but the date printed is the following Monday instead of Tuesday.",
      stepsToReproduce: "1. Place an order on a Saturday.\n2. Read the delivery estimate on the confirmation page.",
      expectedBehaviour: "Estimate skips Sunday and counts business days correctly.",
      actualBehaviour: "Estimate is one day early.",
      severity: "MINOR",
      priority: "P3",
      status: "VERIFIED",
      environment: "Chrome 131, staging",
      projectId: shop.id,
      reporterId: admin.id,
      assigneeId: dev.id,
    },
    {
      title: "Session timeout during checkout loses the cart contents",
      description:
        "If the session expires while the customer is on the payment step, they are redirected to login and the cart is empty after signing back in.",
      stepsToReproduce:
        "1. Log in and add products to the cart.\n2. Go to checkout payment step.\n3. Wait for session expiry (or clear the session cookie) and submit payment.\n4. Log in again and open the cart.",
      expectedBehaviour: "Cart contents are preserved after re-login.",
      actualBehaviour: "Cart is empty; customer must start over.",
      severity: "MAJOR",
      priority: "P2",
      status: "REOPENED",
      environment: "Chrome 131, staging",
      projectId: shop.id,
      reporterId: qa.id,
      assigneeId: dev.id,
    },
    {
      title: "Footer links overlap on screens narrower than 360px",
      description:
        "On small phones the footer columns overlap and the 'Privacy' link is not tappable.",
      stepsToReproduce: "1. Open the home page at 320px width.\n2. Scroll to the footer.",
      expectedBehaviour: "Footer stacks vertically; all links tappable.",
      actualBehaviour: "Columns overlap; Privacy link covered.",
      severity: "TRIVIAL",
      priority: "P4",
      status: "CLOSED",
      environment: "iPhone SE (1st gen), Safari",
      projectId: shop.id,
      reporterId: qa.id,
      assigneeId: dev.id,
    },
    {
      title: "Biometric login prompt appears twice after app update",
      description:
        "After updating the app, the Face ID prompt is shown, dismissed, then shown again before the home screen loads.",
      stepsToReproduce: "1. Update the app from the store.\n2. Open the app and authenticate with Face ID.",
      expectedBehaviour: "Single biometric prompt, then home screen.",
      actualBehaviour: "Prompt appears twice.",
      severity: "MINOR",
      priority: "P2",
      status: "TRIAGED",
      environment: "iOS 18.2, iPhone 15",
      projectId: bank.id,
      reporterId: qa.id,
      assigneeId: null,
    },
    {
      title: "Interac e-Transfer amount field accepts more than 2 decimal places",
      description:
        "Entering 10.999 in the transfer amount is accepted and rounded silently to 11.00 without informing the user.",
      stepsToReproduce: "1. Start an e-Transfer.\n2. Enter amount 10.999.\n3. Continue to confirmation.",
      expectedBehaviour: "Validation error: maximum 2 decimal places.",
      actualBehaviour: "Amount silently rounded to 11.00.",
      severity: "MAJOR",
      priority: "P2",
      status: "IN_PROGRESS",
      environment: "Android 15, Pixel 8",
      projectId: bank.id,
      reporterId: qa.id,
      assigneeId: dev.id,
    },
  ];

  const bugs = [];
  for (const data of bugData) {
    bugs.push(await prisma.bug.create({ data }));
  }

  await prisma.comment.createMany({
    data: [
      {
        bugId: bugs[0].id,
        authorId: dev.id,
        body: "Reproduced on staging. The discount is applied after the shipping line is calculated, and the total reducer drops shipping when a promo is present. Fix in progress.",
      },
      {
        bugId: bugs[0].id,
        authorId: qa.id,
        body: "Thanks — please also check the free-shipping threshold case ($75+) once the fix is ready; TC-014 covers it.",
      },
      {
        bugId: bugs[6].id,
        authorId: qa.id,
        body: "Reopening: verified on build 1.4.2 and the cart is still cleared when the session expires on the payment step. Steps in the description reproduce it 3/3 times.",
      },
      {
        bugId: bugs[2].id,
        authorId: dev.id,
        body: "Fixed by encoding image URLs at upload time and in the product serializer. Ready for QA verification on staging.",
      },
    ],
  });

  const testCaseData = [
    {
      code: "TC-001",
      title: "User can log in with valid credentials",
      preconditions: "Registered account exists; user is logged out.",
      steps: "1. Open the login page.\n2. Enter valid email and password.\n3. Click 'Sign in'.",
      expectedResult: "User is redirected to the home page and sees their name in the header.",
      priority: "P1",
      status: "ACTIVE",
      projectId: shop.id,
    },
    {
      code: "TC-002",
      title: "Login is rejected with an incorrect password",
      preconditions: "Registered account exists; user is logged out.",
      steps: "1. Open the login page.\n2. Enter valid email and a wrong password.\n3. Click 'Sign in'.",
      expectedResult: "Generic error 'Invalid email or password'; user stays on the login page.",
      priority: "P1",
      status: "ACTIVE",
      projectId: shop.id,
    },
    {
      code: "TC-003",
      title: "Add a product to the cart from the product page",
      preconditions: "Product is in stock.",
      steps: "1. Open a product page.\n2. Select quantity 2.\n3. Click 'Add to cart'.\n4. Open the cart.",
      expectedResult: "Cart shows the product with quantity 2 and the correct subtotal.",
      priority: "P1",
      status: "ACTIVE",
      projectId: shop.id,
    },
    {
      code: "TC-004",
      title: "Cart quantity cannot be zero or negative",
      preconditions: "Cart contains at least one product.",
      steps: "1. Open the cart.\n2. Set quantity to 0, then to -1 (UI and API).\n3. Observe validation.",
      expectedResult: "Validation error; quantity stays at the last valid value.",
      priority: "P2",
      status: "ACTIVE",
      projectId: shop.id,
    },
    {
      code: "TC-005",
      title: "Checkout with a valid credit card completes the order",
      preconditions: "Logged-in user; cart has items; test card available.",
      steps: "1. Go to checkout.\n2. Enter shipping address.\n3. Pay with test card 4242 4242 4242 4242.\n4. Confirm the order.",
      expectedResult: "Order confirmation page shows order number; confirmation email is sent.",
      priority: "P1",
      status: "ACTIVE",
      projectId: shop.id,
    },
    {
      code: "TC-006",
      title: "Checkout is blocked when the card is declined",
      preconditions: "Logged-in user; cart has items.",
      steps: "1. Go to checkout.\n2. Pay with decline test card 4000 0000 0000 0002.\n3. Submit.",
      expectedResult: "Clear decline message; no order is created; cart contents are preserved.",
      priority: "P1",
      status: "ACTIVE",
      projectId: shop.id,
    },
    {
      code: "TC-007",
      title: "Promo code SAVE10 applies a 10% discount",
      preconditions: "Cart subtotal is at least $50.",
      steps: "1. Go to checkout.\n2. Apply promo code SAVE10.\n3. Check the totals.",
      expectedResult: "Discount line equals 10% of subtotal; total includes shipping.",
      priority: "P2",
      status: "ACTIVE",
      projectId: shop.id,
    },
    {
      code: "TC-008",
      title: "Expired promo code is rejected with a clear message",
      preconditions: "Cart has items; expired code WELCOME2023 exists.",
      steps: "1. Go to checkout.\n2. Apply code WELCOME2023.",
      expectedResult: "Error 'This code has expired'; totals unchanged.",
      priority: "P3",
      status: "ACTIVE",
      projectId: shop.id,
    },
    {
      code: "TC-009",
      title: "Search finds products by partial name",
      preconditions: "Catalogue contains 'Running Shoes Red'.",
      steps: "1. Type 'running' in the search bar.\n2. Press Enter.",
      expectedResult: "Running Shoes Red appears in the results.",
      priority: "P2",
      status: "ACTIVE",
      projectId: shop.id,
    },
    {
      code: "TC-010",
      title: "Password reset link can be used only once",
      preconditions: "Registered account exists.",
      steps: "1. Request a password reset.\n2. Use the link to change the password.\n3. Open the same link again.",
      expectedResult: "Second use shows 'link expired or already used'.",
      priority: "P1",
      status: "ACTIVE",
      projectId: shop.id,
    },
    {
      code: "TC-011",
      title: "Guest checkout requires an email address",
      preconditions: "User is not logged in; cart has items.",
      steps: "1. Go to checkout as guest.\n2. Leave email empty and continue.",
      expectedResult: "Validation error on the email field; checkout does not proceed.",
      priority: "P2",
      status: "DRAFT",
      projectId: shop.id,
    },
    {
      code: "TC-012",
      title: "Order history lists past orders newest first",
      preconditions: "Logged-in user with at least two completed orders.",
      steps: "1. Open 'My orders'.\n2. Check the order of the list.",
      expectedResult: "Most recent order is first, with date, total and status.",
      priority: "P3",
      status: "ACTIVE",
      projectId: shop.id,
    },
    {
      code: "TC-013",
      title: "e-Transfer amount validation rejects 3 decimal places",
      preconditions: "Logged-in user with a chequing account.",
      steps: "1. Start an e-Transfer.\n2. Enter amount 10.999.\n3. Continue.",
      expectedResult: "Validation error; transfer is not sent.",
      priority: "P2",
      status: "ACTIVE",
      projectId: bank.id,
    },
    {
      code: "TC-014",
      title: "Free shipping applies automatically over $75",
      preconditions: "Cart subtotal is $80 before shipping.",
      steps: "1. Go to checkout.\n2. Check the shipping line.",
      expectedResult: "Shipping shows $0.00 with a 'Free shipping' label.",
      priority: "P2",
      status: "ACTIVE",
      projectId: shop.id,
    },
  ];

  const testCases = [];
  for (const data of testCaseData) {
    testCases.push(
      await prisma.testCase.create({ data: { ...data, authorId: qa.id } }),
    );
  }

  const byCode = new Map(testCases.map((tc) => [tc.code, tc]));
  const executions: Array<{
    code: string;
    result: string;
    notes: string;
    linkedBugIndex?: number;
  }> = [
    { code: "TC-001", result: "PASS", notes: "Verified on staging build 1.4.2." },
    { code: "TC-002", result: "PASS", notes: "Generic error shown, no account enumeration." },
    { code: "TC-003", result: "PASS", notes: "" },
    {
      code: "TC-004",
      result: "FAIL",
      notes: "API accepts negative quantity; see linked bug.",
      linkedBugIndex: 1,
    },
    { code: "TC-005", result: "PASS", notes: "Order #1042 created, email received." },
    { code: "TC-006", result: "PASS", notes: "Decline handled, cart preserved." },
    {
      code: "TC-007",
      result: "FAIL",
      notes: "Total excludes shipping when SAVE10 is applied; see linked bug.",
      linkedBugIndex: 0,
    },
    { code: "TC-008", result: "PASS", notes: "" },
    { code: "TC-009", result: "PASS", notes: "Partial match works; accented queries tracked separately." },
    {
      code: "TC-010",
      result: "FAIL",
      notes: "Reset link reusable within the hour; see linked bug.",
      linkedBugIndex: 3,
    },
    { code: "TC-012", result: "PASS", notes: "" },
    {
      code: "TC-013",
      result: "FAIL",
      notes: "Amount silently rounded; see linked bug.",
      linkedBugIndex: 9,
    },
    { code: "TC-014", result: "BLOCKED", notes: "Blocked until the promo/shipping total bug is fixed." },
  ];

  for (const execution of executions) {
    const testCase = byCode.get(execution.code);
    if (!testCase) continue;
    await prisma.testExecution.create({
      data: {
        result: execution.result,
        notes: execution.notes,
        testCaseId: testCase.id,
        executedById: qa.id,
        linkedBugId:
          execution.linkedBugIndex !== undefined
            ? bugs[execution.linkedBugIndex].id
            : null,
      },
    });
  }

  console.log(
    `Seeded ${bugData.length} bugs, ${testCaseData.length} test cases, ${executions.length} executions, 2 projects, 3 demo users.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
