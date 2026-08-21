import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.splitConfig.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", fundPercent: 60, savingsPercent: 40 },
  });

  const accounts: { type: "FUND" | "BILLS" | "SAVINGS"; name: string }[] = [
    { type: "FUND", name: "Fund" },
    { type: "BILLS", name: "Bills" },
    { type: "SAVINGS", name: "Savings" },
  ];

  for (const account of accounts) {
    await prisma.account.upsert({
      where: { type: account.type },
      update: {},
      create: account,
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
