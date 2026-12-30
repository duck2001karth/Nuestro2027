import { randomBytes } from "node:crypto";
console.log("Genera estos dos códigos una sola vez. Guárdalos como variables privadas:");
console.log("ROMANTIC_ADMIN_CODE="+randomBytes(24).toString("base64url"));
console.log("ROMANTIC_PARTNER_CODE="+randomBytes(24).toString("base64url"));
console.log("No publiques ni compartas ambos códigos juntos. Copia cada uno en el enlace personal correspondiente.");
