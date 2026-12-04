export async function readJsonBody(
  request: Request,
): Promise<{ valid: true; value: unknown } | { valid: false }> {
  try {
    return { valid: true, value: await request.json() };
  } catch (error) {
    if (error instanceof SyntaxError) return { valid: false };
    throw error;
  }
}
