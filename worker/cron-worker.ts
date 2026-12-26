interface Env {
  APP_BASE_URL: string;
  CRON_SECRET: string;
}

interface ScheduledController {
  cron: string;
  scheduledTime: number;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

async function callEndpoint(baseUrl: string, path: string, secret: string) {
  const res = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ trigger: "cron" }),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`${path} failed (${res.status}): ${text}`);
  }
  return text;
}

const worker = {
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    const task = (async () => {
      // AI scraping pipeline every 12 hours (00:00 & 12:00 UTC / 05:30 & 17:30 IST)
      if (controller.cron === "0 */12 * * *") {
        const result = await callEndpoint(env.APP_BASE_URL, "/api/pipeline/run", env.CRON_SECRET);
        console.log(JSON.stringify({ event: "pipeline_cron_ok", cron: controller.cron, result }));
        return;
      }

      // Weekly newsletter digest every Monday at 04:00 UTC (09:30 IST)
      if (controller.cron === "0 4 * * 1") {
        const result = await callEndpoint(env.APP_BASE_URL, "/api/newsletter/digest", env.CRON_SECRET);
        console.log(JSON.stringify({ event: "digest_cron_ok", cron: controller.cron, result }));
      }
    })();

    ctx.waitUntil(task);
  },
};

export default worker;
