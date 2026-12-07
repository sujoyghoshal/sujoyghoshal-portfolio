export function safeAuthRedirect(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/") || value.length > 2048 || /[\\\u0000-\u001f\u007f]/.test(value)) return "/dashboard";
  const origin = "https://local.invalid";
  return new URL(value, origin).origin === origin && !value.startsWith("//") ? value : "/dashboard";
}
