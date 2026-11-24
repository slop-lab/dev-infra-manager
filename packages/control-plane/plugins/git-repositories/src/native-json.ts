export function parseNativeJson(text: string, invalid: (cause: SyntaxError) => Error): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) throw invalid(error);
    throw error;
  }
}
