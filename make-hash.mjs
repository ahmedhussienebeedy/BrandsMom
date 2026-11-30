import { randomBytes, scryptSync } from "node:crypto";

const password = randomBytes(12).toString("base64url");
const salt = randomBytes(16).toString("base64url");
const digest = scryptSync(password, salt, 64).toString("base64url");

console.log("\n1) باسورد الأدمن (احفظه في مكان آمن، مش هيظهر تاني):");
console.log(password);
console.log("\n2) ADMIN_PASSWORD_HASH (ده اللي هتحطه في Vercel):");
console.log(`scrypt$${salt}$${digest}\n`);