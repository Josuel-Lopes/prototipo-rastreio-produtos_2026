/**
 * Contrato do repositório de propostas (implementação atual: JSON; futura: DB).
 * Nenhum método devolve o par de acesso em claro.
 *
 * getAccessDigests(): Promise<{ pid, pv, companyDigest: Buffer, idDigest: Buffer }>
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
