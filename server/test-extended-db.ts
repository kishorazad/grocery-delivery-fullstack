import { extendedMedicinePrisma } from "./config/extendedMedicinePrisma.js";

async function main() {
  await extendedMedicinePrisma.$connect();

  const tables = await extendedMedicinePrisma.$queryRaw<
    { table_name: string }[]
  >`
    SELECT table_name::text
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name
  `;

  console.log("DATABASE 3 TABLES:", tables);
}

main()
  .catch(console.error)
  .finally(() => extendedMedicinePrisma.$disconnect());
