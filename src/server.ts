import { app, ensureInitialized } from "./app";
import { env } from "./config/env";

async function startServer() {
  try {
    await ensureInitialized();
    app.listen(env.PORT, () => {
      console.log(`KrishiHaat server listening on port ${env.PORT}`);
    });
  } catch (error) {
    console.error("Failed to start KrishiHaat server:", error);
    process.exit(1);
  }
}

if (process.env.VERCEL !== "1") {
  startServer();
}

export default app;
