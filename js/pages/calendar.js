import { requireAuth } from "../auth.js";
import { setupShell } from "../ui.js";

const session = requireAuth();
if (session) {
  setupShell(session);
}
