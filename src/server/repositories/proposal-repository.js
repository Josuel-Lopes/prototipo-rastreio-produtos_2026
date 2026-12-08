/**
 * Contrato do repositório de propostas (implementação atual: JSON; futura: DB).
 * Nenhum método devolve o par de acesso em claro.
 *
 * getAllAccessDigests(): Promise<Array<{ pid, pv, companyDigests: Buffer[], idDigest: Buffer }>>
 *   Lista de digests de acesso para todas as propostas autorizadas (multi-proposta).
 * getAccessDigests(): Promise<{ pid, pv, companyDigests: Buffer[], idDigest: Buffer }>
 *   Compatibilidade: retorna o digest da proposta primária.
 *   companyDigests: SHA-256 dos nomes aceitos (completo e primeiro nome), via companyAliases();
 *   o primeiro item é sempre o nome completo.
 * listVersions(pid): Promise<{ proposalId: string, defaultVersion: string, versions: Array<object> }|null>
 * getProposalJson(pid, pv): Promise<string|null>   JSON serializado
 * getPrint(pid, pv, relPath): Promise<{ data: Buffer, contentType: string }|null>
 * getAppBuild(pid, pv): Promise<{ version?: string, url: string, bundlePath: string, customBundleFile: string|null, target: string }|null>
 */

class RepositoryUnavailableError extends Error {
  constructor(message = 'repository unavailable') {
    super(message);
    this.name = 'RepositoryUnavailableError';
  }
}

module.exports = { RepositoryUnavailableError };
