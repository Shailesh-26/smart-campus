// Reads the actual error body the backend sent — either a plain string
// (from our typed-exception handlers) or a { field: "message" } map
// (from Jakarta validation errors) — instead of throwing a generic,
// uninformative error. Shared by api.js and authService.js so both
// fetch wrappers surface real backend messages consistently.
export const extractErrorMessage = async (res) => {
  const contentType = res.headers.get("content-type") || "";

  try {
    if (contentType.includes("application/json")) {
      const body = await res.json();

      if (body && typeof body === "object" && !Array.isArray(body)) {
        const messages = Object.values(body).filter((v) => typeof v === "string");
        if (messages.length > 0) return messages.join(", ");
      }

      if (typeof body === "string") return body;
    } else {
      const text = await res.text();
      if (text) return text;
    }
  } catch {
    // body wasn't readable/parseable — fall through to the default below
  }

  return null;
};

export const buildHttpError = async (res, fallbackMessage) => {
  const backendMessage = await extractErrorMessage(res);
  const error = new Error(backendMessage || fallbackMessage);
  error.status = res.status;
  return error;
};