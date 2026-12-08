import { extendedMedicinePrisma } from "./config/extendedMedicinePrisma.js";

async function main() {
  await extendedMedicinePrisma.$connect();

  const result = await extendedMedicinePrisma.$queryRaw`
   SELECT current_database()::text AS database_name
  `;

  console.log("Database 3 connected:", result);
}

main()
  .catch(console.error)
  .finally(() => extendedMedicinePrisma.$disconnect());
