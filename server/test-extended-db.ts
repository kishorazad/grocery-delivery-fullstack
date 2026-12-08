import { extendedMedicinePrisma } from "./config/extendedMedicinePrisma.js";

async function main() {
  await extendedMedicinePrisma.$connect();
  console.log("DATABASE 3 CONNECTED SUCCESSFULLY");
}

main()
  .catch(console.error)
  .finally(() => extendedMedicinePrisma.$disconnect());
