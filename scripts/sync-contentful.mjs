import fs from "node:fs/promises";

const space = process.env.CONTENTFUL_SPACE;
const environment = process.env.CONTENTFUL_ENVIRONMENT || "master";
const token = process.env.CONTENTFUL_DELIVERY_TOKEN;
if (!space || !token) throw new Error("Set CONTENTFUL_SPACE and CONTENTFUL_DELIVERY_TOKEN.");

const base = `https://cdn.contentful.com/spaces/${space}/environments/${environment}`;
const params = new URLSearchParams({
  access_token: token,
  content_type: "freeWriting",
  include: "2",
  order: "-sys.createdAt",
});

const response = await fetch(`${base}/entries?${params}`);
if (!response.ok) throw new Error(`Contentful returned ${response.status}`);

const data = await response.json();
await fs.writeFile("public/articles.json", `${JSON.stringify(data, null, 2)}\n`, "utf8");
console.log(`Synced ${data.items?.length ?? 0} entries and ${data.includes?.Asset?.length ?? 0} assets.`);
