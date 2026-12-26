// OpenNext configuration for Cloudflare Workers deployment.
// Install @opennextjs/cloudflare when deploying to Cloudflare:
//   npm install -D @opennextjs/cloudflare wrangler
export default {
  default: {
    override: {
      wrapper: "cloudflare-node",
      converter: "edge",
      proxyExternalRequest: "fetch",
      incrementalCache: "dummy",
      tagCache: "dummy",
      queue: "dummy",
    },
  },
};
