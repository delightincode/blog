function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function encodeBase64Utf8(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function requiredEnv(env, names) {
  const missing = names.filter((name) => !env[name]);
  if (missing.length) {
    throw new Error(`Missing Cloudflare secret: ${missing.join(", ")}`);
  }
}

export function onRequest(context) {
  return jsonResponse({ error: "Method not allowed" }, 405);
}

export async function onRequestPost(context) {
  try {
    requiredEnv(context.env, [
      "CONTENTFUL_SPACE",
      "CONTENTFUL_DELIVERY_TOKEN",
      "GITHUB_TOKEN",
      "GITHUB_OWNER",
      "GITHUB_REPO",
    ]);

    const environment = context.env.CONTENTFUL_ENVIRONMENT || "master";
    const branch = context.env.GITHUB_BRANCH || "main";
    const contentfulParams = new URLSearchParams({
      access_token: context.env.CONTENTFUL_DELIVERY_TOKEN,
      content_type: "freeWriting",
      include: "2",
      order: "-sys.createdAt",
    });

    const contentfulUrl = `https://cdn.contentful.com/spaces/${encodeURIComponent(context.env.CONTENTFUL_SPACE)}/environments/${encodeURIComponent(environment)}/entries?${contentfulParams}`;
    const contentfulResponse = await fetch(contentfulUrl);

    if (!contentfulResponse.ok) {
      throw new Error(`Contentful returned ${contentfulResponse.status}`);
    }

    const articleData = await contentfulResponse.json();
    const owner = encodeURIComponent(context.env.GITHUB_OWNER);
    const repo = encodeURIComponent(context.env.GITHUB_REPO);
    const githubApi = `https://api.github.com/repos/${owner}/${repo}/contents/public/articles.json`;
    const githubHeaders = {
      Authorization: `Bearer ${context.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "cloudflare-blog-sync",
    };

    const existingResponse = await fetch(`${githubApi}?ref=${encodeURIComponent(branch)}`, {
      headers: githubHeaders,
    });

    if (!existingResponse.ok && existingResponse.status !== 404) {
      throw new Error(`GitHub file lookup returned ${existingResponse.status}`);
    }

    const existingFile = existingResponse.ok ? await existingResponse.json() : null;
    const commitResponse = await fetch(githubApi, {
      method: "PUT",
      headers: githubHeaders,
      body: JSON.stringify({
        message: `Sync Contentful articles (${new Date().toISOString().slice(0, 10)})`,
        content: encodeBase64Utf8(`${JSON.stringify(articleData, null, 2)}\n`),
        branch,
        ...(existingFile?.sha ? { sha: existingFile.sha } : {}),
      }),
    });

    if (!commitResponse.ok) {
      const detail = await commitResponse.json().catch(() => ({}));
      throw new Error(detail.message || `GitHub commit returned ${commitResponse.status}`);
    }

    const commit = await commitResponse.json();
    return jsonResponse({
      entries: articleData.items?.length ?? 0,
      assets: articleData.includes?.Asset?.length ?? 0,
      commit: commit.commit?.sha?.slice(0, 7) || "created",
    });
  } catch (error) {
    return jsonResponse({ error: error instanceof Error ? error.message : "Sync failed" }, 500);
  }
}
