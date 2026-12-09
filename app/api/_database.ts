export function getDatabase() {
  return { async sql<T = unknown>(_strings: TemplateStringsArray, ..._values: unknown[]): Promise<T[]> {
    throw new Error("Banco de dados ainda não configurado");
  } };
}
