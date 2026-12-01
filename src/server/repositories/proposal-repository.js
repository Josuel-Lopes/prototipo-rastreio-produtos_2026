/**
 * Contrato do repositório de propostas (implementação atual: JSON; futura: DB).
 * Nenhum método devolve o par de acesso em claro.
 *
 * getAccessDigests(): Promise<{ pid, pv, companyDigests: Buffer[], idDigest: Buffer }>
 *   companyDigests: SHA-256 dos nomes aceitos (completo e primeiro nome), via companyAliases();
 *   o primeiro item é sempre o nome completo.
 * getProposalJson(pid, pv): Promise<string|null>   JSON serializado
 * getPrint(pid, pv, relPath): Promise<{ data: Buffer, contentType: string }|null>
 */

class RepositoryUnavailableError extends Error {
  constructor(message = 'repository unavailable') {
    super(message);
    this.name = 'RepositoryUnavailableError';
  }
}

module.exports = { RepositoryUnavailableError };
