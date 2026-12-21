function publicOrigin(value: string | undefined) {
  if (!value?.trim()) return undefined;
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    url.username ||
    url.password ||
    /^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname)
  ) {
    throw new Error(
      "NEXT_PUBLIC_SITE_URL must be a public HTTPS origin without a path, credentials, query or fragment.",
    );
  }
  return url;
}

export const publicSite = publicOrigin(process.env.NEXT_PUBLIC_SITE_URL);

// Retain the original signature on locally exported tradition cards only.
export const siteUrl =
  publicSite ??
  new URL("https://hello-2027-make-a-wish.vireshsharma967.chatgpt.site");
