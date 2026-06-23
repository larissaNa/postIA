/**
 * Utilitários de validação pós-geração para termos proibidos.
 *
 * Funções puras (sem side effects, sem chamadas de API) utilizadas após
 * a geração de conteúdo pela IA para verificar se o output não contém
 * termos proibidos configurados no Brand Knowledge.
 *
 * @see Requirements 5.6, 5.13
 */

/**
 * Faz o parsing de uma string com termos separados por vírgula.
 *
 * - Divide a string por vírgulas
 * - Remove espaços em branco das extremidades de cada termo
 * - Filtra strings vazias
 * - Retorna apenas termos com entre 2 e 100 caracteres após trimming
 *
 * @param termsString - String com termos separados por vírgula (ex: "grátis, barato, promoção")
 * @returns Array de termos limpos e válidos
 */
export function parseCommaSeparatedTerms(termsString: string): string[] {
  if (!termsString) {
    return [];
  }

  return termsString
    .split(',')
    .map((term) => term.trim())
    .filter((term) => term.length >= 2 && term.length <= 100);
}

/**
 * Valida se o conteúdo gerado contém termos proibidos.
 *
 * - Faz o parsing dos termos proibidos via parseCommaSeparatedTerms
 * - Verifica se algum dos termos aparece no conteúdo (case-insensitive)
 * - Utiliza busca por substring (case-insensitive) para máxima cobertura
 * - Retorna se o conteúdo é válido (sem termos proibidos) e quais termos foram encontrados
 *
 * @param content - Conteúdo gerado pela IA a ser validado
 * @param forbiddenTermsString - String de termos proibidos separados por vírgula
 * @returns Objeto com isValid (true se nenhum termo proibido encontrado) e foundTerms (termos encontrados)
 */
export function validateForbiddenTerms(
  content: string,
  forbiddenTermsString: string
): { isValid: boolean; foundTerms: string[] } {
  const forbiddenTerms = parseCommaSeparatedTerms(forbiddenTermsString);

  if (forbiddenTerms.length === 0 || !content) {
    return { isValid: true, foundTerms: [] };
  }

  const contentLower = content.toLowerCase();

  const foundTerms = forbiddenTerms.filter((term) =>
    contentLower.includes(term.toLowerCase())
  );

  return {
    isValid: foundTerms.length === 0,
    foundTerms,
  };
}
