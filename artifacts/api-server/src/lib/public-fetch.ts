import { lookup } from "node:dns/promises";
import { BlockList, isIPv6 } from "node:net";

const internal = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.168.0.0", 16], ["224.0.0.0", 3],
] as const) internal.addSubnet(net, prefix, "ipv4");
for (const [net, prefix] of [["::", 127], ["fc00::", 7], ["fe80::", 10], ["::ffff:0:0", 96]] as const) {
  internal.addSubnet(net, prefix, "ipv6");
}

/** Fetches a page the user pasted, refusing addresses inside the server's own network. */
export async function fetchPublicPage(input: string): Promise<Response> {
  let url = new URL(input);
  for (let hop = 0; hop < 5; hop++) {
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Only http and https links work.");
    const addresses = await lookup(url.hostname.replace(/^\[|\]$/g, ""), { all: true });
    if (addresses.some(({ address }) => internal.check(address, isIPv6(address) ? "ipv6" : "ipv4"))) {
      throw new Error("That address is not public.");
    }
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; COHERENT/1.0)" },
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    const location = response.headers.get("location");
    if (response.status < 300 || response.status >= 400 || !location) return response;
    url = new URL(location, url);
  }
  throw new Error("Too many redirects.");
}
