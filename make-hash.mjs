import { randomBytes, scryptSync } from "node:crypto";
import { emitKeypressEvents } from "node:readline";
import { stdin, stdout } from "node:process";

if (!stdin.isTTY || !stdout.isTTY) {
  throw new Error("Run this script in an interactive terminal.");
}

function readPassword() {
  return new Promise((resolve, reject) => {
    emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    stdin.resume();
    stdout.write("Choose admin password (12+ characters; input is hidden): ");

    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener("keypress", onKeypress);
      stdout.write("\n");
    };

    const onKeypress = (character, key) => {
      if (key?.ctrl && key.name === "c") {
        cleanup();
        reject(new Error("Password entry cancelled."));
        return;
      }

      if (key?.name === "return" || key?.name === "enter") {
        cleanup();
        resolve(password);
        return;
      }

      if (key?.name === "backspace") {
        password = Array.from(password).slice(0, -1).join("");
        return;
      }

      if (character && !key?.ctrl && !key?.meta) {
        password += character;
      }
    };

    let password = "";
    stdin.on("keypress", onKeypress);
  });
}

const password = await readPassword();
if (typeof password !== "string" || password.length < 12) {
  throw new Error("Choose a password with at least 12 characters.");
}

const salt = randomBytes(16).toString("base64url");
const digest = scryptSync(password, salt, 64).toString("base64url");
console.log(`ADMIN_PASSWORD_HASH=scrypt$${salt}$${digest}`);
